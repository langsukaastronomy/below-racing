(() => {
const $ = id => document.getElementById(id);
const { R, S, C } = Gfx.init($('c'), save.q == null ? 1 : save.q);
const makeCar = Gfx.makeCar;

// ---- state
const LANES = [-4, 0, 4], inp = { l: 0, r: 0, g: 0, b: 0, n: 0 };
const save = JSON.parse(localStorage.getItem('below') || '{}');
let sel = save.car || 0, col = save.col || 0, mode = 'menu', car, shake = 0, t0 = 0;
const P = { x: 0, z: 0, v: 0, nit: 100 };
const T = [];
for (let i = 0; i < 8; i++) { const t = makeCar(COLORS[(i * 3) % 10]); t.userData.v = 14 + Math.random() * 10; t.visible = false; S.add(t); T.push(t); }
const place = t => t.position.set(LANES[Math.random() * 3 | 0], 0, P.z - 80 - Math.random() * 320);
let wi = save.wx == null ? 1 : save.wx, qi = save.q == null ? 1 : save.q;
const applyWx = () => { $('bWx').textContent = Gfx.wx(wi); };
const persist = () => localStorage.setItem('below', JSON.stringify({ car: sel, col, wx: wi, q: qi }));
let dash;
function makeDash() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: .6 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, .22, .5), m); b.position.set(0, .95, -.6); g.add(b);
  const w = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 8, 20), m); w.position.set(-.3, 1.02, -.4); w.rotation.x = -.5; g.add(w);
  g.userData.w = w; return g;
}
function setCar() { if (car) S.remove(car); car = makeCar(COLORS[col], true); car.position.set(P.x, 0, P.z); dash = makeDash(); dash.visible = false; car.add(dash); S.add(car); persist(); Sfx.car(sel % 8); }
setCar(); applyWx();

// ---- UI
const screen = id => ['menu', 'garage', 'hud', 'ctrl', 'missions', 'multi'].forEach(s => $(s).classList.toggle('on', id.includes(s)));
$('coin').textContent = Wallet.coinLabel(); $('dia').textContent = Wallet.diaLabel();
const stat = (l, v) => `<div class="st"><label>${l}</label><i><b style="width:${v}%"></b></i></div>`;
function garageUI() {
  const c = CARS[sel], e = effStats(c); $('gname').textContent = `${sel + 1}/${CARS.length} · ${c.name}`;
  $('stats').innerHTML = stat('Top Speed', e.speed) + stat('Akselerasi', e.accel) + stat('Handling', e.handling) + stat('Drift', e.drift);
  $('upg').innerHTML = Object.entries(UPGRADES).map(([k, v]) => `<span class="chip">${k.toUpperCase()} ${v}/10</span>`).join('');
}
$('sw').innerHTML = COLORS.map((c, i) => `<button class="sw" data-c="${i}" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
$('sw').onclick = e => { const i = e.target.dataset.c; if (i !== undefined) { col = +i; setCar(); } };
$('gPrev').onclick = () => { sel = (sel + CARS.length - 1) % CARS.length; setCar(); garageUI(); };
$('gNext').onclick = () => { sel = (sel + 1) % CARS.length; setCar(); garageUI(); };
$('gBuy').onclick = () => { if (Wallet.buy(CARS[sel])) setCar(); };
$('bGarage').onclick = () => { mode = 'garage'; screen('garage'); garageUI(); };
$('gBack').onclick = () => { mode = 'menu'; screen('menu'); };
const start = () => { mode = 'race'; P.x = 0; P.z = 0; P.v = 0; P.nit = 100; Gfx.resetSegs(); if (person) person.visible = false; labels(false); T.forEach(t => { place(t); t.visible = true; }); setCar(); screen('hud ctrl'); };
$('bPlay').onclick = start; $('gPlay').onclick = start;
$('hMenu').onclick = () => { saveM(); P.x = 0; P.z = 0; P.v = 0; car.position.set(0, 0, 0); Gfx.resetSegs(); if (person) person.visible = false; labels(false); mpReset(); mode = 'menu'; T.forEach(t => t.visible = false); screen('menu'); };

// misi & level
const MS = Object.assign({ d: 0, v: 0, n: 0, t: 0 }, JSON.parse(localStorage.getItem('belowM') || '{}'));
const MIS = [['Tempuh 1.000 m dalam satu balapan', () => MS.d, 1000], ['Capai 200 KM/J', () => MS.v, 200], ['Tempuh 5.000 m dalam satu balapan', () => MS.d, 5000], ['Capai 300 KM/J', () => MS.v, 300], ['Pakai nitro total 30 detik', () => MS.n, 30]];
const saveM = () => localStorage.setItem('belowM', JSON.stringify(MS));
addEventListener('pagehide', saveM);
function missionsUI() {
  const done = MIS.filter(m => m[1]() >= m[2]).length, exp = Math.floor(MS.t / 10) + done * 200;
  $('lvl').textContent = `LV ${1 + Math.floor(exp / 300)} · EXP ${exp}`;
  $('mlist').innerHTML = MIS.map(m => { const p = Math.floor(Math.min(m[1](), m[2]) / m[2] * 100); return `<div class="st"><label>${m[0]}${p >= 100 ? ' ✔' : ''}</label><i><b style="width:${p}%"></b></i></div>`; }).join('');
}
$('bMis').onclick = () => { missionsUI(); screen('missions'); };
$('mBack').onclick = () => screen('menu');
$('bWx').onclick = () => { wi = (wi + 1) % Gfx.WX.length; applyWx(); persist(); };
let cam = 0;
$('hCam').onclick = () => { cam = (cam + 1) % 4; };
addEventListener('keydown', e => { if (e.key === 'c') cam = (cam + 1) % 4; });
$('bSnd').textContent = Sfx.isOn() ? '🔊' : '🔇'; $('bSnd').onclick = () => { $('bSnd').textContent = Sfx.toggle() ? '🔊' : '🔇'; };
$('bQ').textContent = Gfx.QL[qi].n;
$('bQ').onclick = () => { qi = (qi + 1) % Gfx.QL.length; $('bQ').textContent = Gfx.setQ(qi); persist(); };

// multiplayer
const mp = { on: false, host: false, acc: 0, list: 0 }, remotes = {};
const myName = () => ($('mName').value.trim() || 'Racer').slice(0, 12);
$('mName').value = localStorage.getItem('belowName') || 'Racer' + (10 + Math.random() * 89 | 0);
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 8, 256, 48); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(text, 128, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false })); s.scale.set(3, .75, 1); s.position.y = 2.4; s.renderOrder = 5; return s;
}
function onRemote(list) {
  const seen = {};
  list.forEach(s => {
    const id = String(s.id); seen[id] = 1; let r = remotes[id];
    if (!r) { const nm = String(s.n || 'Racer').slice(0, 12), c = makeCar(COLORS[(+s.c || 0) % COLORS.length]); c.add(label(nm)); c.position.set(+s.x || 0, 0, +s.z || 0); S.add(c); r = remotes[id] = { c, n: nm }; }
    r.tx = +s.x || 0; r.tz = +s.z || 0; r.tr = +s.r || 0; r.v = +s.v || 0;
  });
  Object.keys(remotes).forEach(id => { if (!seen[id]) { S.remove(remotes[id].c); delete remotes[id]; } });
}
function updateRemotes(dt) {
  const vis = mp.on && (mode === 'race' || mode === 'walk'), k = Math.min(1, dt * 8);
  Object.values(remotes).forEach(r => {
    r.c.visible = vis; if (r.tx === undefined) return;
    r.c.position.x += (r.tx - r.c.position.x) * k; r.c.position.z += (r.tz - r.c.position.z) * k; r.c.rotation.y += (r.tr - r.c.rotation.y) * k;
    Gfx.spin(r.c, r.v * dt);
  });
}
function mpTick(dt) {
  if (!mp.on || (mode !== 'race' && mode !== 'walk')) return;
  mp.acc += dt; mp.list += dt;
  if (mp.acc > .1) { mp.acc = 0; Multi.setMine({ n: myName(), c: col, x: P.x, z: P.z, r: car.rotation.y, v: P.v }); }
  if (mp.list > .5) {
    mp.list = 0;
    const rows = [[myName(), -P.z]].concat(Object.values(remotes).map(r => [r.n, -(r.tz || 0)])).sort((a, b) => b[1] - a[1]);
    $('mp').textContent = rows.map((r, i) => `${i + 1}. ${r[0]} · ${Math.max(0, Math.floor(r[1]))} m`).join('\n');
  }
}
function mpReset() {
  Multi.leave(); mp.on = false;
  Object.keys(remotes).forEach(id => { S.remove(remotes[id].c); delete remotes[id]; }); $('mp').textContent = '';
}
const mstat = t => { $('mStat').textContent = t; };
$('bMulti').onclick = () => { mode = 'menu'; screen('multi'); mstat('Belum terhubung'); };
$('mBack2').onclick = () => { mpReset(); screen('menu'); };
$('mHost').onclick = () => { localStorage.setItem('belowName', myName()); mpReset(); mp.on = true; mp.host = true; $('mGo').style.display = ''; Multi.host(mstat, onRemote, n => { $('mGo').textContent = `MULAI BALAP (${n})`; }); };
$('mJoin').onclick = () => { localStorage.setItem('belowName', myName()); mpReset(); mp.on = true; mp.host = false; $('mGo').style.display = 'none'; Multi.join($('mCode').value.trim(), mstat, onRemote, () => start()); };
$('mGo').onclick = () => { if (mp.on && mp.host) { Multi.start(); start(); } };

// jalan kaki
const Wk = { x: 0, z: 0, yaw: 0, ph: 0 }; let person = null, hintT = 0;
const hint = m => { $('hint').textContent = m; $('hint').style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { $('hint').style.opacity = 0; }, 2000); };
const labels = w => { [['g', w ? 'JALAN' : 'GAS'], ['n', w ? 'LARI' : 'NITRO'], ['b', w ? 'MUNDUR' : 'REM']].forEach(([k, t]) => { document.querySelector(`[data-k=${k}]`).textContent = t; }); $('hCar').textContent = w ? 'MASUK MOBIL' : 'KELUAR MOBIL'; };
function exitCar() {
  if (!person) { person = Gfx.makePerson(); S.add(person); }
  P.v = 0; Wk.z = P.z; Wk.x = Math.max(Gfx.inTun(P.z) ? -5.5 : -26, Math.min(5.5, P.x - 2.4)); Wk.yaw = 0; Wk.ph = 0;
  person.visible = true; T.forEach(t => { t.visible = false; }); mode = 'walk'; labels(true);
}
function enterCar() {
  if (Math.hypot(Wk.x - P.x, Wk.z - P.z) > 4) return hint('Dekati mobil dulu');
  person.visible = false; T.forEach(t => { place(t); t.visible = true; }); mode = 'race'; labels(false);
}
$('hCar').onclick = () => { if (mode === 'race') exitCar(); else if (mode === 'walk') enterCar(); };
addEventListener('keydown', e => { if (e.key === 'f') $('hCar').onclick(); });
function walk(dt) {
  const sp = inp.g ? (inp.n ? 5.5 : 2) : inp.b ? -1.2 : 0;
  Wk.yaw += (inp.l - inp.r) * 2.2 * dt;
  Wk.x += -Math.sin(Wk.yaw) * sp * dt; Wk.z += -Math.cos(Wk.yaw) * sp * dt;
  Wk.x = Math.max(Gfx.inTun(Wk.z) ? -5.5 : -26, Math.min(5.5, Wk.x));
  Wk.z = Math.max(P.z - 80, Math.min(P.z + 80, Wk.z));
  Wk.ph += Math.abs(sp) * dt * 2.6;
  person.position.set(Wk.x, sp ? Math.abs(Math.sin(Wk.ph)) * .03 : 0, Wk.z); person.rotation.y = Wk.yaw;
  Gfx.walkAnim(person, Wk.ph, Math.min(1, Math.abs(sp) / 2));
  Gfx.segs(Wk.z);
  const fx = -Math.sin(Wk.yaw), fz = -Math.cos(Wk.yaw);
  C.position.set(Wk.x - fx * 3.2, 1.9, Wk.z - fz * 3.2); C.lookAt(Wk.x + fx * 2, 1.4, Wk.z + fz * 2);
  C.fov = 55; C.updateProjectionMatrix(); dash.visible = false;
  $('kmh').textContent = Math.round(Math.abs(sp) * 3.6); $('nbar').style.width = '100%'; $('dist').textContent = '';
}

// ---- input
const kmap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'g', w: 'g', arrowdown: 'b', s: 'b', shift: 'n' };
addEventListener('keydown', e => { const k = kmap[e.key.toLowerCase()]; if (k) inp[k] = 1; });
addEventListener('keyup', e => { const k = kmap[e.key.toLowerCase()]; if (k) inp[k] = 0; });
document.querySelectorAll('[data-k]').forEach(el => {
  const k = el.dataset.k;
  el.addEventListener('pointerdown', e => { e.preventDefault(); inp[k] = 1; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, () => inp[k] = 0));
});

// ---- loop
function race(dt) {
  const c = effStats(CARS[sel]), top = 30 + c.speed * .5, ac = 8 + c.accel * .12, nit = inp.n && inp.g && P.nit > 0, max = top * (nit ? 1.4 : 1);
  if (inp.g) P.v += ac * (nit ? 2 : 1) * dt; else P.v -= 6 * dt;
  if (inp.b) P.v -= 40 * dt;
  if (P.v > max) P.v = Math.max(max, P.v - 20 * dt);
  P.v = Math.max(0, P.v);
  P.nit = nit ? Math.max(0, P.nit - (40 - UPGRADES.nos * 2.5) * dt) : Math.min(100, P.nit + 8 * dt);
  const s = inp.r - inp.l;
  P.x = Math.max(-5.3, Math.min(5.3, P.x + s * Math.min(P.v, 25) * (.15 + c.handling * .003) * dt));
  P.z -= P.v * dt;
  MS.d = Math.max(MS.d, -P.z); MS.v = Math.max(MS.v, P.v * 3.6); MS.t += P.v * dt; if (nit) MS.n += dt;
  car.position.set(P.x, 0, P.z); car.rotation.y += (-s * .25 - car.rotation.y) * 5 * dt;
  Gfx.segs(P.z); Gfx.spin(car, P.v * dt); T.forEach(t => Gfx.spin(t, t.userData.v * dt));
  T.forEach(t => {
    t.position.z -= t.userData.v * dt;
    if (t.position.z > P.z + 30) place(t);
    if (Math.abs(t.position.z - P.z) < 4 && Math.abs(t.position.x - P.x) < 1.9) { P.v *= .5; shake = .4; Sfx.crash(); place(t); }
  });
  shake = Math.max(0, shake - dt);
  const sk = (Math.random() - .5) * shake, tt = performance.now() / 1000; let fov = 60;
  if (cam === 0) { C.position.set(P.x * .7 + sk, 3.2 + sk, P.z + 9); C.lookAt(P.x * .9, 1, P.z - 10); fov = 60 + P.v * .35; }
  else if (cam === 1) { C.position.set(P.x, 1.3 + sk * .3, P.z - .5); C.lookAt(P.x, 1.1, P.z - 20); fov = 70 + P.v * .3; }
  else if (cam === 2) { C.position.set(P.x - .3, 1.2 + sk * .3, P.z + .1); C.lookAt(P.x - .3, 1.1, P.z - 20); fov = 78 + P.v * .3; }
  else { C.position.set(P.x + Math.sin(tt * .5) * 7, 1.4, P.z - 5 + Math.cos(tt * .5) * 3); C.lookAt(P.x, .9, P.z); fov = 50; }
  C.fov = fov + (nit ? 12 : 0); C.updateProjectionMatrix();
  dash.visible = cam === 2; dash.userData.w.rotation.z = -s;
  $('kmh').textContent = Math.round(P.v * 3.6); $('nbar').style.width = P.nit + '%'; $('dist').textContent = Math.floor(-P.z) + ' m';
}
function orbit(t) {
  dash.visible = false;
  car.rotation.y = t * .6; C.fov = 60; C.updateProjectionMatrix();
  C.position.set(Math.sin(t * .3) * 3, 2.2, 8); C.lookAt(0, .8, 0);
}
function loop(t) {
  requestAnimationFrame(loop); Sfx.tick(mode, P.v, inp.g, inp.n);
  const dt = Math.min((t - t0) / 1000, .05); t0 = t;
  mode === 'race' ? race(dt) : mode === 'walk' ? walk(dt) : orbit(t / 1000);
  Gfx.rain(dt); mpTick(dt); updateRemotes(dt);
  const f = mode === 'walk' ? Wk : car.position; Gfx.follow(f.x, f.z); Gfx.render(mode === 'race' ? P.v / 80 : 0, t / 1000);
}
requestAnimationFrame(loop);
})();
