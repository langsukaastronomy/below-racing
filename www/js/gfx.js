// Mesin grafis: langit & awan, PBR, bayangan, post-processing (bloom, motion blur, ACES, vignette, grain)
const Gfx = (() => {
const SEG = 60, N = 8, segs = [];
const QL = [{ n: 'ULTRA', pr: 2, sh: 2048, post: 1, ms: 4 }, { n: 'HIGH', pr: 1.5, sh: 1024, post: 1, ms: 4 }, { n: 'MEDIUM', pr: 1, sh: 512, post: 1, ms: 0 }, { n: 'LOW', pr: .75, sh: 0, post: 0, ms: 0 }];
const WX = [
  { n: '☀ SIANG', top: 0x2f7de0, mid: 0x7fb8ee, hor: 0xcfe6f7, cc: 0xffffff, sc: 0xfff2cc, cl: .5, hs: 0xbcd8ff, hg: 0x6b6a55, hi: 1.2, si: 2.6, sun: 0xfff0d0, fn: 80, ff: 420, win: .05, lamp: .2 },
  { n: '🌅 SORE', top: 0x34407a, mid: 0xc4789a, hor: 0xffa26b, cc: 0xf0a898, sc: 0xffb070, cl: 1, hs: 0xffc0a0, hg: 0x4a3d55, hi: 1.0, si: 2.8, sun: 0xffa860, fn: 60, ff: 380, win: .3, lamp: 1.2 },
  { n: '🌙 MALAM', top: 0x03051a, mid: 0x0b1240, hor: 0x1d2a5c, cc: 0x2a3560, sc: 0x99aaff, cl: .3, hs: 0x4a5a9a, hg: 0x14161f, hi: .5, si: .6, sun: 0x8899ff, fn: 30, ff: 260, win: 1.6, lamp: 6 },
  { n: '🌧 HUJAN', top: 0x434b57, mid: 0x5f6874, hor: 0x868e98, cc: 0x6a717a, sc: 0x888888, cl: 1, hs: 0x9aa4b0, hg: 0x30343a, hi: .9, si: .5, sun: 0xb0b8c0, fn: 20, ff: 200, win: .5, lamp: 2.5, wet: 1, rain: 1 },
  { n: '🌫 KABUT', top: 0xa8b0b8, mid: 0xbcc3ca, hor: 0xcfd5da, cc: 0xdde2e6, sc: 0xffffff, cl: .6, hs: 0xdfe4e8, hg: 0x70747a, hi: 1, si: .8, sun: 0xffffff, fn: 5, ff: 120, win: .3, lamp: 1.5 }];
let R, S, C, M, sky, skyMat, envScene, pm, envRT, sun, hemi, rt, postMat, postScene, postCam, rain, usePost = true, base = { hi: 1, si: 1 }, tf = 0, GEO = null, PLATE = null;
const RN = 500;

// ---- tekstur prosedural
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, rx, ry) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
function asphalt() {
  const c = cv(512, 512), g = c.getContext('2d');
  g.fillStyle = '#33343a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { const v = 40 + Math.random() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  g.fillStyle = 'rgba(0,0,0,.2)'; [85, 256, 427].forEach(x => g.fillRect(x - 40, 0, 80, 512));
  g.fillStyle = '#e8e8e8'; g.fillRect(20, 0, 8, 512); g.fillRect(484, 0, 8, 512);
  [171, 341].forEach(x => g.fillRect(x - 3, 0, 6, 205));
  return tex(c, 1, SEG / 10);
}
function facade() {
  const a = cv(512, 512), b = cv(512, 512), g = a.getContext('2d'), e = b.getContext('2d');
  g.fillStyle = '#3a3f4c'; g.fillRect(0, 0, 512, 512); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 12; c++) {
    const x = c * 42 + 6, y = r * 32 + 6, lit = Math.random() < .3, v = 20 + Math.random() * 30 | 0;
    g.fillStyle = lit ? '#ffe2a8' : `rgb(${v},${v + 14},${v + 30})`; g.fillRect(x, y, 30, 20);
    if (lit) { e.fillStyle = Math.random() < .2 ? '#9fd0ff' : '#ffd48a'; e.fillRect(x, y, 30, 20); }
  }
  return [tex(a, 1, 1), tex(b, 1, 1)];
}
const TL = new THREE.TextureLoader();
function roadMat() {
  const m = std({ map: asphalt(), roughness: .85 });
  const tx = (k, u, srgb) => TL.load(u, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, SEG / 10); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; m[k] = t; if (k === 'roughnessMap') { m.roughness = .8; m.envMapIntensity = 1.4; } if (k === 'normalMap') m.normalScale.set(.9, .9); m.needsUpdate = true; });
  tx('map', 'assets/tex/asphalt_albedo.png', true); tx('normalMap', 'assets/tex/asphalt_normal.png'); tx('roughnessMap', 'assets/tex/asphalt_rough.png');
  return m;
}
const std = o => new THREE.MeshStandardMaterial(Object.assign({ envMapIntensity: .6 }, o));

// ---- langit
const SKY_V = 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F = `uniform vec3 cT,cM,cH,cC,cS;uniform float uT,uCl;varying vec3 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.;a*=.5;}return s;}
void main(){
 vec3 d=normalize(vP);float y=max(d.y,0.);
 vec3 col=mix(cH,cM,smoothstep(0.,.18,y));col=mix(col,cT,smoothstep(.15,.7,y));
 float s=max(dot(d,normalize(vec3(-.5,.3,-.8))),0.);
 col+=cS*(pow(s,8.)*.5+pow(s,200.)*6.);
 if(d.y>0.){vec2 uv=d.xz/(d.y+.15)*1.6+vec2(uT*.01,0.);
  float c=smoothstep(.45-uCl*.2,.8,fbm(uv));
  vec3 cc=mix(cC*.35,cC,smoothstep(0.,.6,fbm(uv+3.)*1.2));
  col=mix(col,cc+cS*pow(s,3.)*.6,c*smoothstep(0.,.1,d.y)*.9);}
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// ---- post-processing
const POST_V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const POST_F = `uniform sampler2D tD;uniform float uSpd,uT;uniform vec2 uPx;varying vec2 vUv;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 d=vUv-vec2(.5,.42);
 vec3 c=vec3(0.);
 for(int i=0;i<8;i++){c+=texture2D(tD,vUv-d*uSpd*(float(i)/8.)).rgb;}
 c/=8.;
 vec3 b=vec3(0.);
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 o=vec2(cos(a),sin(a))*uPx;
  b+=max(texture2D(tD,vUv+o*5.).rgb-.9,0.)+max(texture2D(tD,vUv+o*13.).rgb-.9,0.)*.8;}
 c+=b*.14;
 c=aces(c*1.1);
 float l=dot(c,vec3(.299,.587,.114));
 c=mix(vec3(l),c,1.12)*vec3(1.03,1.0,.95);
 c*=1.-.55*dot(d,d);
 c+=(hs(vUv*1000.+fract(uT))-.5)*.03;
 gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);
}`;

// ---- dunia
const isTun = k => { const m = k % 12; return m >= 9 && m < 11; };
function setK(g, k) { const u = g.userData, t = isTun(k); u.k = k; u.op.visible = !t; u.tn.visible = t; u.ov.visible = !t && k % 7 === 2; }
function scatter(op) {
  const n = 10, tg = new THREE.CylinderGeometry(.2, .3, 5, 6), lg = new THREE.SphereGeometry(1.8, 8, 6);
  const tr = new THREE.InstancedMesh(tg, M.trunk, n), lf = new THREE.InstancedMesh(lg, M.leaf, n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const left = i < 4, x = left ? -9 - Math.random() * 14 : 9 + Math.random() * 6, z = (Math.random() - .5) * SEG, h = left ? 1 : .7 + Math.random() * .8;
    m.compose(new THREE.Vector3(x, 2.5 * h, z), q, new THREE.Vector3(1, h, 1)); tr.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, 5 * h + .4, z), q, new THREE.Vector3(1.2 * h + .3, .6 * h + .3, 1.2 * h + .3)); lf.setMatrixAt(i, m);
  }
  tr.frustumCulled = lf.frustumCulled = false; op.add(tr, lf);
}
function makeSeg() {
  const g = new THREE.Group(), op = new THREE.Group(), tn = new THREE.Group(); g.userData = { op, tn, bl: [], st: null };
  const pl = (w, x, y, m, p) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, SEG), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, 0); o.receiveShadow = true; p.add(o); };
  const bx = (w, h, d, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  pl(12, 0, .01, M.road, g); pl(24, -18, 0, M.sand, op); pl(300, -180, -.2, M.sea, op); pl(300, 156, 0, M.land, op);
  bx(.6, .9, SEG, M.conc, 6.3, .45, 0, g); bx(.6, .9, SEG, M.conc, -6.3, .45, 0, tn);
  const bld = (w, d, h, x, z) => {
    const gm = new THREE.BoxGeometry(w, h, d), uv = gm.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * Math.max(w, d) / 10, uv.getY(j) * h / 10);
    const b = new THREE.Mesh(gm, M.bld); b.position.set(x, h / 2, z); op.add(b); return b;
  };
  for (let i = 0; i < 8; i++) {
    const far = i % 2, z = (i - 3.5) * 7.5 + Math.random() * 3, w = 7 + Math.random() * 9, d = 7 + Math.random() * 9, h = far ? 50 + Math.random() * 90 : 10 + Math.random() * 25, x = (far ? 36 : 15) + Math.random() * 8 + w / 2;
    bld(w, d, h, x, z);
    if (Math.random() < .5) bld(w * .6, d * .6, h * .3, x, z).position.y = h * 1.15;
  }
  scatter(op);
  const lz = Math.random() * 40 - 20;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 7, 6), M.trunk); pole.position.set(7.2, 3.5, lz); op.add(pole);
  bx(1.8, .1, .1, M.trunk, 6.3, 7, lz, op); bx(.9, .12, .35, M.lamp, 5.6, 6.9, lz, op);
  const ov = new THREE.Group(); ov.visible = false; g.userData.ov = ov; g.add(ov);
  bx(44, .9, 10, M.conc, 0, 7.5, 0, ov).castShadow = true;
  [-8.2, 8.2].forEach(x => { bx(1.2, 7.5, 1.6, M.conc, x, 3.75, 0, ov).castShadow = true; });
  [-4.6, 4.6].forEach(z => bx(44, .8, .3, M.conc, 0, 8.4, z, ov));
  [-6.6, 6.6].forEach(x => bx(.4, 6, SEG, M.wall, x, 3, 0, tn)); bx(13.6, .4, SEG, M.ceil, 0, 6.2, 0, tn);
  [-3, 3].forEach(x => bx(.25, .12, SEG - 4, M.tl, x, 5.95, 0, tn));
  g.add(op, tn); S.add(g); return g;
}
const resetSegs = () => segs.forEach((g, i) => { g.position.z = SEG - i * SEG; setK(g, i); });
const updateSegs = z => segs.forEach(g => { if (g.position.z - z > SEG * 1.5) { g.position.z -= SEG * N; setK(g, g.userData.k + N); } });

// ---- mobil
function geos() {
  if (GEO) return GEO;
  const ext = (pts, d, bev) => {
    const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 });
    g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); return g;
  };
  const tire = new THREE.TorusGeometry(.27, .08, 8, 20); tire.rotateY(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(.26, .26, .14, 16); rim.rotateZ(Math.PI / 2);
  GEO = { body: ext([[-2, .25], [-2, .7], [-1.5, .85], [-.9, .88], [.9, .9], [1.7, .7], [2, .5], [2, .25]], 1.7, .1),
    glass: ext([[-1, .86], [-.7, 1.3], [.5, 1.3], [1, .86]], 1.4, .04), tire, rim, spoke: new THREE.BoxGeometry(.18, .5, .05) };
  const c = cv(128, 32), g = c.getContext('2d'); g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#111'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('BELOW', 64, 24);
  PLATE = new THREE.CanvasTexture(c); PLATE.colorSpace = THREE.SRGBColorSpace;
  return GEO;
}
function makeCar(color, shadow) {
  const q = geos(), g = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color, metalness: .6, roughness: .3, clearcoat: 1, clearcoatRoughness: .05 });
  const glass = std({ color: 0x0a0e14, metalness: 1, roughness: .08 }), carbon = std({ color: 0x111114, metalness: .3, roughness: .4 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !!shadow; g.add(o); return o; };
  add(q.body, body, 0, 0, 0); add(q.glass, glass, 0, 0, .1);
  add(new THREE.BoxGeometry(1.9, .05, .5), carbon, 0, 1.25, 1.8);
  [-.95, .95].forEach(x => add(new THREE.BoxGeometry(.04, .3, .5), carbon, x, 1.12, 1.8));
  [-.5, .5].forEach(x => add(new THREE.BoxGeometry(.05, .35, .08), carbon, x, 1.05, 1.75));
  const tail = std({ color: 0x330000, emissive: 0xff1010, emissiveIntensity: 3 }), head = std({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 2.5 });
  [-.55, .55].forEach(x => { add(new THREE.BoxGeometry(.55, .1, .05), tail, x, .72, 2.06); add(new THREE.BoxGeometry(.4, .1, .05), head, x, .55, -2.06); });
  add(new THREE.BoxGeometry(1.5, .03, .05), tail, 0, .72, 2.06);
  add(new THREE.PlaneGeometry(.5, .13), new THREE.MeshBasicMaterial({ map: PLATE }), 0, .45, 2.09);
  const tm = std({ color: 0x0a0a0a, roughness: .8 }), rm = std({ color: 0x2b2d33, metalness: .8, roughness: .4 }), sm = std({ color: 0xc8ccd0, metalness: 1, roughness: .25 });
  g.userData.wh = [];
  [-.88, .88].forEach(x => [-1.25, 1.25].forEach(z => {
    const w = new THREE.Group(); w.position.set(x, .35, z);
    w.add(new THREE.Mesh(q.tire, tm), new THREE.Mesh(q.rim, rm));
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(q.spoke, sm); s.rotation.x = i * Math.PI / 5; w.add(s); }
    g.add(w); g.userData.wh.push(w);
  }));
  return g;
}
function makePerson() {
  const g = new THREE.Group();
  const cap = (r, l, m, x, y, z, p) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); o.position.set(x, y, z); o.castShadow = true; (p || g).add(o); return o; };
  const skin = std({ color: 0xd9a073, roughness: .6 }), jk = std({ color: 0x15151a, roughness: .85 }), jn = std({ color: 0x2b3550, roughness: .9 }), hair = std({ color: 0x1a120c, roughness: .7 }), shoe = std({ color: 0xeeeeee, roughness: .5 });
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .1, .95, 0); g.add(p); cap(.075, .72, jn, 0, -.46, 0, p);
    const f = new THREE.Mesh(new THREE.BoxGeometry(.11, .07, .27), shoe); f.position.set(0, -.9, -.05); f.castShadow = true; p.add(f); return p; });
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * .25, 1.46, 0); g.add(p); cap(.05, .5, jk, 0, -.3, 0, p);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), skin); h.position.y = -.62; p.add(h); return p; });
  cap(.17, .3, jk, 0, 1.22, 0).scale.z = .65; cap(.06, .06, skin, 0, 1.52, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), skin); head.position.y = 1.64; head.scale.set(.95, 1.1, 1); head.castShadow = true; g.add(head);
  const hr = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), hair); hr.position.y = 1.655; hr.scale.set(.97, 1.1, 1.03); g.add(hr);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(.2, .04, .03), std({ color: 0x050505, metalness: 1, roughness: .1 })); gl.position.set(0, 1.655, -.1); g.add(gl);
  g.userData = { legs, arms }; return g;
}
const walkAnim = (p, ph, a) => { const s = Math.sin(ph) * .75 * a; p.userData.legs[0].rotation.x = s; p.userData.legs[1].rotation.x = -s; p.userData.arms[0].rotation.x = -s * .8; p.userData.arms[1].rotation.x = s * .8; };
const spin = (car, d) => car.userData.wh.forEach(w => { w.rotation.x -= d / .35; });

// ---- cuaca, kualitas, render
function updateEnv() { if (envRT) envRT.dispose(); envRT = pm.fromScene(envScene, .04); S.environment = envRT.texture; }
function wx(i) {
  const w = WX[i], u = skyMat.uniforms;
  u.cT.value.set(w.top); u.cM.value.set(w.mid); u.cH.value.set(w.hor); u.cC.value.set(w.cc); u.cS.value.set(w.sc); u.uCl.value = w.cl;
  S.fog.color.set(w.hor); S.fog.near = w.fn; S.fog.far = w.ff;
  base = { hi: w.hi, si: w.si }; hemi.color.set(w.hs); hemi.groundColor.set(w.hg); sun.color.set(w.sun);
  M.bld.emissiveIntensity = w.win; M.lamp.color.setRGB(w.lamp, w.lamp * .85, w.lamp * .5);
  M.road.roughness = w.wet ? .22 : .85; M.road.metalness = w.wet ? .4 : 0; M.road.envMapIntensity = w.wet ? 1.2 : .5; M.sea.roughness = w.rain ? .4 : .15;
  rain.visible = !!w.rain; updateEnv(); return w.n;
}
function resize() {
  R.setSize(innerWidth, innerHeight); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix();
  if (rt) { const p = R.getPixelRatio(); rt.setSize(Math.floor(innerWidth * p), Math.floor(innerHeight * p)); postMat.uniforms.uPx.value.set(1 / (innerWidth * p), 1 / (innerHeight * p)); }
}
function setQ(i) {
  const q = QL[i]; R.setPixelRatio(Math.min(devicePixelRatio, q.pr));
  R.shadowMap.enabled = q.sh > 0; sun.castShadow = q.sh > 0;
  if (q.sh) { sun.shadow.mapSize.set(q.sh, q.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  usePost = !!q.post; R.toneMapping = usePost ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  if (rt) rt.dispose(); rt = usePost ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: q.ms }) : null;
  resize(); S.traverse(o => { if (o.material) o.material.needsUpdate = true; }); return q.n;
}
function follow(x, z) {
  sun.position.set(x - 50, 30, z - 80); sun.target.position.set(x, 0, z);
  tf += ((isTun(Math.round((SEG - z) / SEG)) ? 1 : 0) - tf) * .08;
  hemi.intensity = base.hi * (1 - .65 * tf); sun.intensity = base.si * (1 - .9 * tf);
}
function rainStep(dt) {
  if (!rain.visible) return; const a = rain.geometry.attributes.position.array;
  for (let i = 0; i < RN; i++) { let y = a[i * 6 + 1] - 45 * dt; if (y < -5) y += 20; a[i * 6 + 1] = y; a[i * 6 + 4] = y - .8; }
  rain.geometry.attributes.position.needsUpdate = true;
}
function render(speed, t) {
  sky.position.copy(C.position); skyMat.uniforms.uT.value = t;
  if (usePost) {
    postMat.uniforms.uSpd.value = Math.min(.09, speed * .07); postMat.uniforms.uT.value = t; postMat.uniforms.tD.value = rt.texture;
    R.setRenderTarget(rt); R.render(S, C); R.setRenderTarget(null); R.render(postScene, postCam);
  } else R.render(S, C);
}
function init(canvas, q) {
  R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  S = new THREE.Scene(); C = new THREE.PerspectiveCamera(60, 1, .1, 700); S.add(C);
  S.fog = new THREE.Fog(0xffa26b, 60, 380);
  hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); S.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -25; sc.right = sc.top = 25; sc.near = 1; sc.far = 200; sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
  S.add(sun, sun.target);
  const [fa, fe] = facade();
  M = { road: roadMat(), conc: std({ color: 0x9a9a98, roughness: .9 }), sand: std({ color: 0xf2d49b, roughness: 1 }),
    sea: std({ color: 0x1aa7c0, metalness: .1, roughness: .15 }), land: std({ color: 0x34383a, roughness: 1 }), trunk: std({ color: 0x7a4a22 }), leaf: std({ color: 0x2e9e44 }),
    bld: std({ map: fa, emissiveMap: fe, emissive: 0xffffff, emissiveIntensity: .3, roughness: .6, metalness: .2 }),
    wall: std({ color: 0x1f8f8a, roughness: .7, emissive: 0x052a28 }), ceil: std({ color: 0x1a1a1a }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffffff }), tl: new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(5, 3.6, 1) }) };
  skyMat = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false,
    uniforms: { cT: { value: new THREE.Color() }, cM: { value: new THREE.Color() }, cH: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, cS: { value: new THREE.Color() }, uT: { value: 0 }, uCl: { value: .5 } } });
  const sg = new THREE.SphereGeometry(1, 24, 16);
  sky = new THREE.Mesh(sg, skyMat); sky.scale.setScalar(450); sky.frustumCulled = false; sky.renderOrder = -1; S.add(sky);
  envScene = new THREE.Scene(); const es = new THREE.Mesh(sg, skyMat); es.scale.setScalar(50); envScene.add(es);
  pm = new THREE.PMREMGenerator(R);
  postMat = new THREE.ShaderMaterial({ vertexShader: POST_V, fragmentShader: POST_F, depthTest: false, depthWrite: false,
    uniforms: { tD: { value: null }, uSpd: { value: 0 }, uT: { value: 0 }, uPx: { value: new THREE.Vector2(.001, .001) } } });
  postScene = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat); quad.frustumCulled = false; postScene.add(quad); postCam = new THREE.Camera();
  const rp = new Float32Array(RN * 6);
  for (let i = 0; i < RN; i++) { const x = (Math.random() - .5) * 40, y = Math.random() * 20 - 5, z = -Math.random() * 30 - 1; rp.set([x, y, z, x, y - .8, z], i * 6); }
  rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rp, 3)), new THREE.LineBasicMaterial({ color: 0xaaccff, transparent: true, opacity: .5 }));
  rain.frustumCulled = false; rain.visible = false; C.add(rain);
  for (let i = 0; i < N; i++) segs.push(makeSeg());
  resetSegs(); addEventListener('resize', resize);
  return { R, S, C, qn: setQ(q) };
}
return { init, makeCar, makePerson, walkAnim, inTun: z => isTun(Math.round((SEG - z) / SEG)), spin, wx, WX, QL, setQ, resetSegs, segs: updateSegs, follow, render, rain: rainStep };
})();
