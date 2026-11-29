// Multiplayer online peer-to-peer (PeerJS). Host = pusat; maks ~4 pemain.
const Multi = (() => {
  let peer = null, conn = null, conns = [], isHost = false, myId = '', states = {}, timer = 0;
  const rnd = () => Math.random().toString(36).slice(2, 7).toUpperCase();
  const ok = st => { if (typeof Peer === 'undefined') { st('Library PeerJS tidak ditemukan (jalankan npm install)'); return false; } return true; };
  function reset() {
    clearInterval(timer);
    conns.forEach(c => { try { c.close(); } catch (e) {} });
    if (conn) { try { conn.close(); } catch (e) {} }
    if (peer) { try { peer.destroy(); } catch (e) {} }
    peer = conn = null; conns = []; states = {}; isHost = false; myId = '';
  }
  function tick(msg) {
    const now = Date.now(), list = Object.values(states).filter(s => now - s.ts < 3000);
    conns.forEach(c => { if (c.open) c.send({ t: 'all', l: list }); });
    msg(list.filter(s => s.id !== myId));
  }
  function host(st, msg, cnt, tries = 0) {
    if (!ok(st)) return;
    isHost = true; const code = rnd(); peer = new Peer('below-' + code); st('Membuat room...');
    peer.on('open', id => { myId = id; st('Kode room: ' + code + ' (bagikan ke teman)'); cnt(1); timer = setInterval(() => tick(msg), 100); });
    peer.on('error', e => { if (e.type === 'unavailable-id' && tries < 3) { reset(); host(st, msg, cnt, tries + 1); } else st('Error: ' + e.type); });
    peer.on('connection', c => {
      conns.push(c);
      c.on('open', () => cnt(conns.length + 1));
      c.on('data', d => { if (d && d.t === 's' && d.s) { d.s.id = c.peer; d.s.ts = Date.now(); states[c.peer] = d.s; } });
      c.on('close', () => { conns = conns.filter(x => x !== c); delete states[c.peer]; cnt(conns.length + 1); });
    });
  }
  function join(code, st, msg, go) {
    if (!ok(st)) return;
    if (!code) return st('Masukkan kode room');
    peer = new Peer(); st('Menghubungkan...');
    peer.on('error', e => st(e.type === 'peer-unavailable' ? 'Room tidak ditemukan' : 'Error: ' + e.type));
    peer.on('open', id => {
      myId = id; conn = peer.connect('below-' + code.toUpperCase());
      conn.on('open', () => st('Terhubung! Tunggu host memulai balapan'));
      conn.on('data', d => {
        if (!d) return;
        if (d.t === 'all' && Array.isArray(d.l)) msg(d.l.filter(s => s && s.id !== myId)); else if (d.t === 'go') go();
      });
      conn.on('close', () => st('Terputus dari host'));
    });
  }
  const start = () => conns.forEach(c => { if (c.open) c.send({ t: 'go' }); });
  function setMine(s) {
    s.id = myId; s.ts = Date.now();
    if (isHost) states[myId] = s; else if (conn && conn.open) conn.send({ t: 's', s });
  }
  return { host, join, start, setMine, leave: reset };
})();
