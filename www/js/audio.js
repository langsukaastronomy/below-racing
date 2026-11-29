// Audio: suara mesin per tipe mobil, musik latar, tabrakan. Dimulai setelah sentuhan pertama.
const Sfx = (() => {
  let ac, mg, eg, esrc, msrc, on = localStorage.getItem('belowSnd') !== '0', ready = false, eType = -1, mIdx = 0, mode = 'menu';
  const buf = {};
  const load = async n => buf[n] || (buf[n] = fetch('assets/audio/' + n + '.wav').then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a)));
  async function engine(i) {
    if (i === eType) return; eType = i;
    const b = await load('engine_' + i); if (i !== eType) return;
    if (esrc) { try { esrc.stop(); } catch (e) {} }
    esrc = ac.createBufferSource(); esrc.buffer = b; esrc.loop = true; esrc.connect(eg); esrc.start();
  }
  async function music(i) {
    mIdx = i % 3; const b = await load('music_' + mIdx);
    if (msrc) { try { msrc.stop(); } catch (e) {} }
    msrc = ac.createBufferSource(); msrc.buffer = b; msrc.loop = true; msrc.connect(mg); msrc.start();
  }
  function init() {
    if (ready) return; ready = true;
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      mg = ac.createGain(); eg = ac.createGain(); eg.gain.value = 0; mg.connect(ac.destination); eg.connect(ac.destination);
      mg.gain.value = on ? .35 : 0; music(Math.random() * 3 | 0); if (eType >= 0) { const t = eType; eType = -1; engine(t); }
    } catch (e) { ready = false; }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { init(); if (ac && ac.state === 'suspended') ac.resume(); }, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  return {
    car(i) { eType = ready ? eType : i; if (ready) engine(i); },
    tick(m, v, gas, nit) {
      mode = m; if (!ready) return;
      const race = m === 'race', now = ac.currentTime;
      const g = race ? (on ? (.25 + (gas ? .35 : 0) + (nit ? .15 : 0)) : 0) : 0;
      eg.gain.setTargetAtTime(g, now, .08);
      if (esrc) { const gear = Math.floor(v / 22), r = (v - gear * 22) / 22; esrc.playbackRate.setTargetAtTime(.8 + r * .9 + gear * .05 + (gas ? .08 : 0), now, .05); }
      mg.gain.setTargetAtTime(on ? (race ? .16 : .35) : 0, now, .3);
    },
    async crash() { if (!ready || !on) return; const s = ac.createBufferSource(); s.buffer = await load('crash'); s.connect(ac.destination); s.start(); },
    toggle() { on = !on; localStorage.setItem('belowSnd', on ? '1' : '0'); if (ready) mg.gain.value = on ? .35 : 0; return on; },
    isOn: () => on
  };
})();
