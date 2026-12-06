// Phòng voice nhóm (tối đa 5 người) giữa bạn bè, kiểu kênh thoại Discord.
// Mạng lưới WebRTC: mỗi người nối thẳng tới từng người còn lại (tiếng nói không qua máy chủ). Máy chủ chỉ giữ danh sách thành viên và chuyển tín hiệu.
// Người mới vào gửi "offer" cho mọi người đang có mặt. Bảng nổi trên game (overlay.js) nhận danh sách + ai đang nói qua glory.callState.
(() => {
  'use strict';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const SO = () => { try { return (window.__soState && window.__soState()) || { friends: [], me: null, profile: {} }; } catch { return { friends: [], me: null, profile: {} }; } };
  const friendOf = (id) => (SO().friends || []).find((f) => f.id === id);
  const myId = () => (SO().me && SO().me.id) || '';
  const avatarOf = (u) => (u.profile && u.profile.avatar) || `https://minotar.net/helm/${encodeURIComponent(u.name)}/64`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;
  const MAX = 5, ASK_MS = 60000, SPEAK_LVL = 14, HANG_MS = 350;
  const HEAD = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 3a9 9 0 00-9 9v6a3 3 0 003 3h1v-8H6v-1a6 6 0 0112 0v1h-2v8h1a3 3 0 003-3v-6a9 9 0 00-9-9z"/></svg>';
  const HEAD_PLUS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M11 3a8 8 0 00-8 8v5a3 3 0 003 3h1v-7H5v-1a6 6 0 0112 0v1h-2v7h1a3 3 0 003-3v-5a8 8 0 00-8-8z" transform="translate(-1 0)"/><path d="M19 3v2h2v2h-2v2h-2V7h-2V5h2V3z" transform="translate(1 -1)"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11z"/></svg>';
  const MIC_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11z" opacity=".55"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const LEAVE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" transform="rotate(135 12 12)"/></svg>';

  const HP_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 3a9 9 0 00-9 9v6a3 3 0 003 3h1v-8H6v-1a6 6 0 0112 0v1h-2v8h1a3 3 0 003-3v-6a9 9 0 00-9-9z" opacity=".55"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const GEAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19.4 13a7.5 7.5 0 000-2l2-1.6a.5.5 0 00.1-.6l-1.9-3.3a.5.5 0 00-.6-.2l-2.4 1a7 7 0 00-1.7-1l-.4-2.5a.5.5 0 00-.5-.4h-3.8a.5.5 0 00-.5.4l-.4 2.5a7 7 0 00-1.7 1l-2.4-1a.5.5 0 00-.6.2L2.5 8.8a.5.5 0 00.1.6l2 1.6a7.5 7.5 0 000 2l-2 1.6a.5.5 0 00-.1.6l1.9 3.3c.1.2.4.3.6.2l2.4-1c.5.4 1.1.7 1.7 1l.4 2.5c0 .2.3.4.5.4h3.8c.2 0 .5-.2.5-.4l.4-2.5c.6-.3 1.2-.6 1.7-1l2.4 1c.2.1.5 0 .6-.2l1.9-3.3a.5.5 0 00-.1-.6l-2-1.6zM12 15.5A3.5 3.5 0 1112 8.5a3.5 3.5 0 010 7z"/></svg>';

  // ---- Cài đặt voice (lưu trên máy này) ----
  const DEF = { mic: '', spk: '', inVol: 100, outVol: 100, echo: true, noise: true, agc: true, sounds: true, peers: {} };
  let VS = { ...DEF };
  try { const j = JSON.parse(localStorage.getItem('glory.voice') || '{}'); if (j && typeof j === 'object') VS = { ...DEF, ...j, peers: { ...(j.peers || {}) } }; } catch {}
  const saveVS = () => { try { localStorage.setItem('glory.voice', JSON.stringify(VS)); } catch {} };
  const clampN = (n, lo, hi, d) => (Number.isFinite(+n) ? Math.max(lo, Math.min(hi, +n)) : d);
  VS.inVol = clampN(VS.inVol, 0, 200, 100); VS.outVol = clampN(VS.outVol, 0, 100, 100);

  let room = null, ac = null, busy = false;
  const asks = new Map();           // roomId -> { from, timer }
  const sentInv = new Map();        // friendId -> thời điểm đã mời
  const api = (op, d) => glory.roomApi(op, d);
  const ctx = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); sinkCtx(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
  const sinkCtx = () => { try { if (ac && ac.setSinkId) ac.setSinkId(VS.spk || '').catch(() => {}); } catch {} };
  function beep(freq, dur, vol, when = 0) {
    try { const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when; o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05); } catch {}
  }
  const sndIn = () => { if (VS.sounds) { beep(660, 0.09, 0.05); beep(880, 0.12, 0.05, 0.1); } };
  const sndOut = () => { if (VS.sounds) { beep(500, 0.09, 0.05); beep(360, 0.14, 0.05, 0.1); } };
  // Micro đi qua một bộ khuếch đại (âm lượng mic 0-200%) rồi mới gửi đi: đổi mic / âm lượng ngay lúc đang gọi mà không phải kết nối lại
  async function rawMic() {
    const base = { echoCancellation: !!VS.echo, noiseSuppression: !!VS.noise, autoGainControl: !!VS.agc };
    try { return await navigator.mediaDevices.getUserMedia({ audio: VS.mic ? { ...base, deviceId: { exact: VS.mic } } : base, video: false }); }
    catch (e) { if (!VS.mic) throw e; return navigator.mediaDevices.getUserMedia({ audio: base, video: false }); }   // mic đã chọn bị rút ra: dùng mic mặc định
  }
  async function getMic() {
    const raw = await rawMic(), a = ctx(), src = a.createMediaStreamSource(raw), gain = a.createGain(), dest = a.createMediaStreamDestination();
    gain.gain.value = VS.inVol / 100; src.connect(gain); gain.connect(dest);
    const pipe = { stream: dest.stream, raw, src, gain, dest, stop() { try { this.src.disconnect(); this.gain.disconnect(); } catch {} this.raw.getTracks().forEach((t) => t.stop()); this.dead = true; } };
    pipe.getTracks = () => pipe.stream.getTracks(); pipe.getAudioTracks = () => pipe.stream.getAudioTracks();
    return pipe;
  }
  async function swapMic(pipe) {                      // mic / bộ lọc mới, giữ nguyên đường truyền
    const raw = await rawMic(), a = ctx(), old = pipe.raw, oldSrc = pipe.src;
    pipe.raw = raw; pipe.src = a.createMediaStreamSource(raw); pipe.src.connect(pipe.gain);
    try { oldSrc.disconnect(); } catch {} old.getTracks().forEach((t) => t.stop());
  }

  // ---- Giao diện ----
  const panel = el('div', 'vr'); panel.hidden = true;
  const hd = el('button', 'vr-hd'), hdIco = el('i', 'vr-ico'), hdT = el('b'), hdC = el('span', 'vr-cnt'), hdCh = el('i', 'vr-chev');
  hdIco.innerHTML = HEAD; hd.append(hdIco, hdT, hdC, hdCh);
  const body = el('div', 'vr-body');
  const ul = el('ul', 'vr-m');
  const invBox = el('div', 'vr-inv'), invT = el('h4'), invL = el('ul', 'vr-il'), invE = el('p', 'vr-empty');
  invBox.append(invT, invL, invE);
  const note = el('p', 'vr-note'); note.hidden = true;
  const ft = el('div', 'vr-ft'), bMute = el('button', 'vr-b mute'), bDeaf = el('button', 'vr-b deaf'), bSet = el('button', 'vr-b set'), bLeave = el('button', 'vr-b leave');
  bLeave.innerHTML = LEAVE; bSet.innerHTML = GEAR; ft.append(bMute, bDeaf, bSet, bLeave);
  body.append(ul, invBox, note, ft); panel.append(hd, body);

  const ask = el('div', 'vr-asks'); document.body.append(panel, ask);
  const flash = (t, bad) => { note.textContent = t || ''; note.hidden = !t; note.classList.toggle('bad', !!bad); clearTimeout(flash.t); if (t) flash.t = setTimeout(() => (note.hidden = true), 4500); };
  const errOf = (e) => String((e && e.message) || e).replace(/^Error invoking remote method '.*?': Error: /, '');
  const roomGone = (e) => errOf(e) === tr('soc.err.no_room');

  // ---- Danh sách thành viên ----
  const rows = new Map();        // id -> { li, img, name, st }
  function render() {
    const r = room; panel.hidden = !r; if (!r) { rows.clear(); ul.replaceChildren(); return; }
    panel.classList.toggle('closed', !r.open);
    hdT.textContent = tr('vr.title'); hdC.textContent = `${r.members.length}/${MAX}`; hd.title = tr(r.open ? 'vr.collapse' : 'vr.expand');
    bMute.innerHTML = r.muted ? MIC_OFF : MIC; bMute.classList.toggle('on', !!r.muted); bMute.title = tr(r.muted ? 'vr.unmute' : 'vr.mute');
    bDeaf.innerHTML = r.deaf ? HP_OFF : HEAD; bDeaf.classList.toggle('on', !!r.deaf); bDeaf.title = tr(r.deaf ? 'vr.undeaf' : 'vr.deaf');
    bSet.title = tr('vs.title'); bLeave.title = tr('vr.leave');
    const keep = new Set();
    for (const m of r.members) {
      keep.add(m.id);
      let row = rows.get(m.id);
      if (!row) { const li = el('li'), img = el('img'), nm = el('b'), st = el('span'), vol = el('input'); img.alt = ''; vol.type = 'range'; vol.min = 0; vol.max = 100; vol.className = 'vr-vol';
        vol.onclick = (ev) => ev.stopPropagation(); vol.oninput = () => { VS.peers[m.id] = +vol.value; saveVS(); const pe = room && room.peers.get(m.id); if (pe) applyOut(pe); vol.title = vol.value + '%'; };
        li.onclick = () => { if (m.id !== myId()) li.classList.toggle('ex'); };
        li.append(img, nm, st, vol); row = { li, img, nm, st, vol, av: '' }; rows.set(m.id, row); ul.append(li); }
      const me = m.id === myId(), peer = r.peers.get(m.id), f = friendOf(m.id);
      const av = avatarOf(f || m); if (row.av !== av) { row.av = av; row.img.src = av; }
      row.nm.textContent = dname(f || m) + (me ? ` (${tr('vr.you')})` : '');
      if (!me) { const pv = VS.peers[m.id] == null ? 100 : VS.peers[m.id]; if (+row.vol.value !== pv) row.vol.value = pv; row.vol.title = pv + '%'; }
      row.st.textContent = me ? (r.deaf ? tr('vr.deafened') : r.muted ? tr('vr.muted') : '') : peer && peer.state === 'connected' ? '' : tr('vr.connecting');
      row.li.dataset.id = m.id; row.li.classList.toggle('me', me); row.li.classList.toggle('mu', me && r.muted); row.li.classList.toggle('deaf', me && !!r.deaf);
    }
    for (const [id, row] of rows) if (!keep.has(id)) { row.li.remove(); rows.delete(id); }
    for (const m of r.members) { const row = rows.get(m.id); if (row) ul.append(row.li); }       // giữ đúng thứ tự
    paintSpeak(); renderInvites(); push();
  }
  function paintSpeak() { const r = room; if (!r) return; for (const [id, row] of rows) row.li.classList.toggle('sp', !!r.speak[id]); }
  function renderInvites() {
    const r = room; if (!r) return;
    const inRoom = new Set(r.members.map((m) => m.id)), now = Date.now();
    const list = (SO().friends || []).filter((f) => f.presence && f.presence.status !== 'offline' && !inRoom.has(f.id));
    invT.textContent = tr('vr.invite');
    invL.replaceChildren();
    const full = r.members.length >= MAX;
    for (const f of list) {
      const li = el('li'), img = el('img'), nm = el('b', '', dname(f)), b = el('button', 'vr-ib');
      img.alt = ''; img.src = avatarOf(f);
      const sent = sentInv.has(f.id) && now - sentInv.get(f.id) < 120000;
      b.textContent = sent ? tr('vr.invited') : tr('vr.inviteBtn'); b.disabled = sent || full;
      b.onclick = () => invite(f.id);
      li.append(img, nm, b); invL.append(li);
    }
    invE.textContent = full ? tr('vr.full') : list.length ? '' : tr('vr.noOnline'); invE.hidden = !invE.textContent;
  }

  // ---- Báo cho tiến trình chính (bảng nổi trên game + phím tắt) ----
  let lastSig = '';
  function push(force) {
    const r = room;
    if (!r) { lastSig = ''; if (!(window.CallUI && CallUI.callActive && CallUI.callActive())) glory.callState(null); return; }
    const list = r.members.map((m) => {
      const f = friendOf(m.id), u = f || m; let av = avatarOf(u); if (av.startsWith('data:') && av.length > 28000) av = `https://minotar.net/helm/${encodeURIComponent(u.name)}/64`;
      return { name: dname(u), avatar: av, speaking: !!r.speak[m.id], muted: m.id === myId() && r.muted };
    });
    const sig = JSON.stringify(list); if (!force && sig === lastSig) return; lastSig = sig;
    glory.callState({ name: tr('vr.title'), avatar: '', room: list, hint: tr('vr.hint'), t0: r.t0, muted: r.muted, ring: false });
  }

  // ---- Đo giọng nói: một bộ hẹn giờ chung, chỉ đẩy ra ngoài khi trạng thái "đang nói" thay đổi ----
  function meterOf(stream) {
    try { const a = ctx(), an = a.createAnalyser(); an.fftSize = 256; a.createMediaStreamSource(stream).connect(an); return { an, buf: new Uint8Array(an.frequencyBinCount) }; } catch { return null; }
  }
  const level = (m) => { if (!m) return 0; m.an.getByteTimeDomainData(m.buf); let x = 0; for (const v of m.buf) x = Math.max(x, Math.abs(v - 128)); return x; };
  function tick() {
    const r = room; if (!r) return;
    const now = performance.now(); let changed = false;
    const upd = (id, m, enabled) => {
      if (enabled && level(m) > SPEAK_LVL) r.hang[id] = now + HANG_MS;
      const sp = enabled && now < (r.hang[id] || 0);
      if (!!r.speak[id] !== sp) { r.speak[id] = sp; changed = true; }
    };
    upd(myId(), r.meter, !r.muted);
    for (const [id, p] of r.peers) upd(id, p.meter, true);
    if (changed) { paintSpeak(); push(); }
  }

  // ---- Kết nối từng cặp ----
  const sig = (to, type, data) => glory.callSignal(to, room ? room.id : '', type, data == null ? null : data).catch(() => {});
  function newPeer(id) {
    const r = room, old = r.peers.get(id); if (old) closePeer(old);
    const audio = new Audio(); audio.autoplay = true;
    const p = { id, pc: null, audio, stream: null, meter: null, pending: [], remoteSet: false, state: 'new', born: Date.now() };
    r.peers.set(id, p); applyOut(p); return p;
  }
  function applyOut(p) {
    const pv = VS.peers[p.id] == null ? 100 : VS.peers[p.id];
    p.audio.volume = Math.max(0, Math.min(1, (VS.outVol / 100) * (pv / 100))); p.audio.muted = !!(room && room.deaf);
    try { if (p.audio.setSinkId) p.audio.setSinkId(VS.spk || '').catch(() => {}); } catch {}
  }
  const applyAllOut = () => { if (room) for (const p of room.peers.values()) applyOut(p); sinkCtx(); };
  function closePeer(p) {
    try { p.pc && (p.pc.onconnectionstatechange = null, p.pc.close()); } catch {}
    try { p.audio.srcObject = null; } catch {}
    if (room && room.peers.get(p.id) === p) room.peers.delete(p.id);
    if (room) delete room.speak[p.id];
  }
  async function mkPc(r, p) {
    let servers; try { servers = await glory.callIce(); } catch { servers = [{ urls: ['stun:stun.l.google.com:19302'] }]; }
    if (room !== r || r.peers.get(p.id) !== p) return null;
    const pc = new RTCPeerConnection({ iceServers: servers }); p.pc = pc;
    r.local.getTracks().forEach((t) => pc.addTrack(t, r.local.stream));
    pc.onicecandidate = (e) => { if (e.candidate && room === r) sig(p.id, 'rice', e.candidate.toJSON()); };
    pc.ontrack = (e) => { if (p.stream) return; p.stream = e.streams[0] || new MediaStream([e.track]); p.audio.srcObject = p.stream; p.audio.play().catch(() => {}); p.meter = meterOf(p.stream); };
    pc.onconnectionstatechange = () => {
      if (room !== r || r.peers.get(p.id) !== p) return;
      p.state = pc.connectionState; render();
    };
    return pc;
  }
  async function flush(p) { p.remoteSet = true; for (const c of p.pending.splice(0)) { try { await p.pc.addIceCandidate(c); } catch {} } }
  async function offerTo(id) {
    const r = room; if (!r || id === myId()) return;
    const p = newPeer(id);
    try {
      const pc = await mkPc(r, p); if (!pc) return;
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      await sig(id, 'roffer', { type: 'offer', sdp: pc.localDescription.sdp });
    } catch { if (room === r && r.peers.get(id) === p) { p.state = 'failed'; render(); } }
  }
  async function onOffer(x) {
    const r = room; if (!r || x.callId !== r.id || !x.data || !x.data.sdp) return;
    const cur = r.peers.get(x.from);
    if (cur && cur.pc && cur.pc.signalingState === 'have-local-offer' && myId() > x.from) return;      // hai bên cùng gửi offer: ID lớn hơn thắng
    const p = newPeer(x.from);
    try {
      const pc = await mkPc(r, p); if (!pc) return;
      await pc.setRemoteDescription({ type: 'offer', sdp: x.data.sdp }); await flush(p);
      const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
      await sig(x.from, 'ranswer', { type: 'answer', sdp: pc.localDescription.sdp });
    } catch { if (room === r && r.peers.get(x.from) === p) { p.state = 'failed'; render(); } }
  }

  // ---- Danh sách phòng từ máy chủ ----
  function apply(v) {
    const r = room; if (!r || !v || !Array.isArray(v.members)) return;
    const now = Date.now(), had = new Set(r.members.map((m) => m.id));
    r.members = v.members; r.host = v.host;
    const ids = new Set(r.members.map((m) => m.id));
    for (const m of r.members) if (!had.has(m.id) && m.id !== myId()) { r.seen[m.id] = now; sndIn(); }
    for (const id of had) if (!ids.has(id) && id !== myId()) sndOut();
    for (const p of [...r.peers.values()]) if (!ids.has(p.id)) closePeer(p);
    for (const id of Object.keys(r.seen)) if (!ids.has(id)) delete r.seen[id];
    render();
  }
  async function refresh() {
    const r = room; if (!r) return;
    try { const v = await api('state', { room: r.id }); if (room === r) apply(v); }
    catch (e) { if (room === r && roomGone(e)) closeRoom(tr('vr.ended')); return; }
    // Chữa lành: thiếu kết nối tới ai đó sau vài giây thì bên có ID lớn hơn chủ động gửi lại
    const now = Date.now();
    for (const m of r.members) {
      if (m.id === myId()) continue;
      const p = r.peers.get(m.id), stuck = p && (p.state === 'failed' || p.state === 'closed' || (p.state !== 'connected' && now - p.born > 25000));
      if ((!p || stuck) && now - (r.seen[m.id] || 0) > 8000 && myId() > m.id) offerTo(m.id);
    }
  }

  // ---- Vào / rời phòng ----
  function openRoom(v, local) {
    room = { id: v.room, members: v.members || [], host: v.host, local, muted: false, open: true, peers: new Map(), speak: {}, hang: {}, seen: {}, t0: Date.now(), deaf: false, prevMuted: false, meter: meterOf(local.stream) };
    room.tick = setInterval(tick, 140); room.poll = setInterval(refresh, 10000);
    render(); push(true); sndIn();
  }
  function closeRoom(msg) {
    const r = room; if (!r) return;
    room = null; clearInterval(r.tick); clearInterval(r.poll);
    for (const p of [...r.peers.values()]) { try { p.pc && p.pc.close(); } catch {} try { p.audio.srcObject = null; } catch {} }
    (r.local.stop ? r.local.stop() : r.local.getTracks().forEach((t) => t.stop()));
    sndOut(); render(); push();
    document.dispatchEvent(new Event('callstate'));
    if (msg) showTop(msg);
  }
  async function create() {
    if (room || busy || (window.CallUI && CallUI.callActive && CallUI.callActive())) return false;
    busy = true;
    try {
      let local; try { local = await getMic(); } catch { showTop(tr('cl.nomic')); return false; }
      let v; try { v = await api('create'); } catch (e) { local.stop(); showTop(errOf(e)); return false; }
      openRoom(v, local); document.dispatchEvent(new Event('callstate')); return true;
    } finally { busy = false; }
  }
  async function join(id) {
    if (room || busy) return false;
    busy = true;
    try {
      let local; try { local = await getMic(); } catch { showTop(tr('cl.nomic')); return false; }
      let v; try { v = await api('join', { room: id }); } catch (e) { local.stop(); showTop(roomGone(e) ? tr('vr.ended') : errOf(e)); return false; }
      dropAsk(id); openRoom(v, local);
      for (const m of room.members) if (m.id !== myId()) { room.seen[m.id] = Date.now(); offerTo(m.id); }
      document.dispatchEvent(new Event('callstate')); return true;
    } finally { busy = false; }
  }
  async function leave() { const r = room; if (!r) return; api('leave', { room: r.id }).catch(() => {}); closeRoom(''); }
  async function invite(friendId) {
    if (!room) { if (!(await create())) return false; }
    const r = room; if (!r) return false;
    try { const v = await api('invite', { room: r.id, to: friendId }); sentInv.set(friendId, Date.now()); if (room === r) apply(v); r.open = true; render(); return true; }
    catch (e) { flash(errOf(e), true); r.open = true; render(); return false; }
  }
  const setMicOn = (r) => r.local.getAudioTracks().forEach((t) => (t.enabled = !r.muted));
  function mute() {
    const r = room; if (!r) return;
    if (r.deaf) { r.deaf = false; r.muted = false; room.peers.forEach(applyOut); }    // bật mic khi đang tắt loa: bật lại loa luôn (giống Discord)
    else r.muted = !r.muted;
    setMicOn(r); render(); push(true);
  }
  function deafen() {
    const r = room; if (!r) return;
    if (!r.deaf) { r.prevMuted = r.muted; r.deaf = true; r.muted = true; }
    else { r.deaf = false; r.muted = !!r.prevMuted; }
    setMicOn(r); r.peers.forEach(applyOut); render(); push(true);
  }
  function toggle() { if (!room) { create(); return; } room.open = !room.open; render(); }
  const toastEl = el('div', 'vr-toast'); toastEl.hidden = true; document.body.append(toastEl);
  const showTop = (t) => { if (!t) return; toastEl.textContent = t; toastEl.hidden = false; clearTimeout(showTop.t); showTop.t = setTimeout(() => (toastEl.hidden = true), 4500); };

  // ---- Lời mời vào phòng ----
  function dropAsk(id) { const a = asks.get(id); if (!a) return; clearTimeout(a.timer); a.card.remove(); asks.delete(id); }
  function addAsk(roomId, from) {
    const f = friendOf(from); if (!f) return;
    if (room || (window.CallUI && CallUI.callActive && CallUI.callActive()) || (SO().profile || {}).mode === 'dnd') return;
    dropAsk(roomId);
    const card = el('div', 'vr-ask'), av = el('img'), tx = el('div', 'vr-at'), t1 = el('b', '', dname(f)), t2 = el('span', '', tr('vr.invitesYou'));
    av.alt = ''; av.src = avatarOf(f); tx.append(t1, t2);
    const j = el('button', 'vr-j', tr('vr.join')), d = el('button', 'vr-d', tr('vr.decline'));
    j.onclick = () => join(roomId); d.onclick = () => dropAsk(roomId);
    card.append(av, tx, j, d); ask.append(card);
    asks.set(roomId, { card, timer: setTimeout(() => dropAsk(roomId), ASK_MS) });
    beep(523, 0.12, 0.06); beep(659, 0.12, 0.06, 0.14); beep(784, 0.2, 0.06, 0.28);
  }

  // ---- Tín hiệu từ máy chủ ----
  async function onSignal(x) {
    if (x.type === 'rinvite') { addAsk(x.callId, x.from); return; }
    const r = room; if (!r || x.callId !== r.id) return;
    if (x.type === 'rjoin' || x.type === 'rleave') { refresh(); return; }
    if (x.type === 'roffer') { await onOffer(x); return; }
    const p = r.peers.get(x.from); if (!p) return;
    if (x.type === 'ranswer' && p.pc && p.pc.signalingState === 'have-local-offer' && x.data && x.data.sdp) { await p.pc.setRemoteDescription({ type: 'answer', sdp: x.data.sdp }); await flush(p); }
    else if (x.type === 'rice' && x.data) { if (p.pc && p.remoteSet) { try { await p.pc.addIceCandidate(x.data); } catch {} } else p.pending.push(x.data); }
  }
  glory.onCall((x) => { onSignal(x).catch(() => {}); });
  glory.onCallCmd((cmd) => { if (!room) return; if (cmd === 'mute') mute(); else if (cmd === 'deafen') deafen(); else if (cmd === 'hang') leave(); });
  hd.onclick = () => { if (room) { room.open = !room.open; render(); } };
  bMute.onclick = mute; bDeaf.onclick = deafen; bSet.onclick = () => openSettings(); bLeave.onclick = leave;
  document.addEventListener('callstate', () => { if (room) renderInvites(); });
  if (glory.onSocial) glory.onSocial(() => { if (room) renderInvites(); });
  langHooks.push(() => { render(); });

  // ---- Nút mở phòng ở thanh bạn bè và ở khung chat ----
  function hook() {
    const head = document.querySelector('.dk-head'), chead = document.querySelector('.dk-chead .dk-call');
    if (head && !head.querySelector('.dk-voice')) {
      const b = el('button', 'dk-ib dk-voice'); b.innerHTML = HEAD; b.title = tr('vr.open'); b.onclick = toggle;
      head.insertBefore(b, head.querySelector('.dk-ib')); document.addEventListener('callstate', () => (b.classList.toggle('on', !!room)));
      langHooks.push(() => (b.title = tr('vr.open')));
    }
    if (head && !head.querySelector('.dk-vset')) {
      const g = el('button', 'dk-ib dk-vset'); g.innerHTML = GEAR; g.title = tr('vs.title'); g.onclick = () => openSettings();
      head.insertBefore(g, head.querySelector('.dk-ib')); langHooks.push(() => (g.title = tr('vs.title')));
    }
    if (chead && !chead.parentNode.querySelector('.dk-vinv')) {
      const b = el('button', 'dk-ib dk-vinv'); b.innerHTML = HEAD_PLUS; b.title = tr('vr.inviteChat');
      b.onclick = () => { const id = window.dkOpenId && window.dkOpenId(); if (id) invite(id); };
      chead.parentNode.insertBefore(b, chead); langHooks.push(() => (b.title = tr('vr.inviteChat')));
    }
    return !!(head && chead);
  }
  let tries = 0; const iv = setInterval(() => { if (hook() || ++tries > 40) clearInterval(iv); }, 500);

  // ---- Hộp cài đặt voice: mic, loa, âm lượng, bộ lọc, thử mic ----
  let vsEl = null, vsTest = null, vsTimer = 0;
  async function devices() { try { return await navigator.mediaDevices.enumerateDevices(); } catch { return []; } }
  async function openSettings() {
    if (vsEl) return;
    const back = el('div', 'vs-back'), dlg = el('div', 'vs-dlg'); vsEl = back; back.append(dlg);
    const hdr = el('div', 'vs-h'); const hi = el('i'); hi.innerHTML = GEAR; hdr.append(hi, el('h3', '', tr('vs.title'))); dlg.append(hdr);
    const sec = (t) => { const d = el('div', 'vs-sec'); d.append(el('h4', '', t)); dlg.append(d); return d; };
    const field = (box, label, ctl) => { const l = el('label', 'vs-f'); l.append(el('span', '', label), ctl); box.append(l); return ctl; };
    const slider = (min, max, val, on) => { const w = el('div', 'vs-sl'), r = el('input'), o = el('b', '', val + '%'); r.type = 'range'; r.min = min; r.max = max; r.value = val; r.oninput = () => { o.textContent = r.value + '%'; on(+r.value); }; w.append(r, o); return w; };

    const sIn = sec(tr('vs.input'));
    const selMic = field(sIn, tr('vs.mic'), el('select')), lvl = el('div', 'vs-meter'), bar = el('i'); lvl.append(bar);
    field(sIn, tr('vs.inVol'), slider(0, 200, VS.inVol, (v) => { VS.inVol = v; saveVS(); const pipe = room ? room.local : vsTest; if (pipe) pipe.gain.gain.value = v / 100; }));
    field(sIn, tr('vs.test'), lvl);
    const sOut = sec(tr('vs.output'));
    const selSpk = field(sOut, tr('vs.spk'), el('select'));
    field(sOut, tr('vs.outVol'), slider(0, 100, VS.outVol, (v) => { VS.outVol = v; saveVS(); applyAllOut(); }));
    const tb = el('button', 'vs-btn', tr('vs.testSpk')); tb.onclick = () => { sinkCtx(); beep(523, 0.15, 0.12); beep(659, 0.15, 0.12, 0.16); beep(784, 0.25, 0.12, 0.32); }; sOut.append(tb);
    const sPro = sec(tr('vs.proc'));
    const tog = (key, label, hint, after) => { const l = el('label', 'vs-t'), c = el('input'), tx = el('div'); c.type = 'checkbox'; c.checked = !!VS[key]; c.onchange = () => { VS[key] = c.checked; saveVS(); if (after) after(); }; tx.append(el('b', '', label), el('span', '', hint)); l.append(c, el('i', 'vs-sw'), tx); sPro.append(l); };
    const reMic = async () => { try { const pipe = room ? room.local : vsTest; if (pipe) await swapMic(pipe); } catch { showTop(tr('cl.nomic')); } };
    tog('echo', tr('vs.echo'), tr('vs.echoH'), reMic); tog('noise', tr('vs.noise'), tr('vs.noiseH'), reMic); tog('agc', tr('vs.agc'), tr('vs.agcH'), reMic); tog('sounds', tr('vs.sounds'), tr('vs.soundsH'));
    const keys = el('p', 'vs-keys', tr('vs.keys')); dlg.append(keys);
    const ft = el('div', 'vs-ft'), done = el('button', 'vs-done', tr('vs.done')), reset = el('button', 'vs-btn', tr('vs.reset'));
    ft.append(reset, done); dlg.append(ft); document.body.append(back);

    async function fill() {
      const list = await devices(), put = (sel, kind, cur) => {
        sel.replaceChildren(); const d = el('option', '', tr('vs.default')); d.value = ''; sel.append(d);
        list.filter((x) => x.kind === kind && x.deviceId && x.deviceId !== 'default' && x.deviceId !== 'communications').forEach((x, i) => { const o = el('option', '', x.label || `${tr(kind === 'audioinput' ? 'vs.mic' : 'vs.spk')} ${i + 1}`); o.value = x.deviceId; sel.append(o); });
        sel.value = [...sel.options].some((o) => o.value === cur) ? cur : '';
      };
      put(selMic, 'audioinput', VS.mic); put(selSpk, 'audiooutput', VS.spk);
      selSpk.disabled = !(window.HTMLMediaElement && HTMLMediaElement.prototype.setSinkId);
    }
    selMic.onchange = async () => { VS.mic = selMic.value; saveVS(); await reMic(); fill(); };
    selSpk.onchange = () => { VS.spk = selSpk.value; saveVS(); applyAllOut(); };
    const close = () => { clearInterval(vsTimer); navigator.mediaDevices.removeEventListener && navigator.mediaDevices.removeEventListener('devicechange', fill); if (vsTest) { vsTest.stop(); vsTest = null; } back.remove(); vsEl = null; document.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    done.onclick = close; back.onclick = (e) => { if (e.target === back) close(); };
    reset.onclick = () => { const peers = VS.peers; Object.assign(VS, DEF, { peers }); saveVS(); close(); applyAllOut(); reMic().then(() => openSettings()); };
    navigator.mediaDevices.addEventListener && navigator.mediaDevices.addEventListener('devicechange', fill);

    // thử mic: trong phòng dùng luôn mic đang gửi, ngoài phòng mở mic tạm (đóng khi tắt hộp)
    let pipe = room ? room.local : null, an = null, buf = null;
    if (!pipe) { try { vsTest = pipe = await getMic(); } catch { lvl.classList.add('bad'); lvl.title = tr('cl.nomic'); } }
    await fill();
    if (pipe && vsEl === back) { const a = ctx(); an = a.createAnalyser(); an.fftSize = 256; buf = new Uint8Array(an.frequencyBinCount); try { a.createMediaStreamSource(pipe.stream).connect(an); } catch {} }
    vsTimer = setInterval(() => { if (!an) return; an.getByteTimeDomainData(buf); let x = 0; for (const v of buf) x = Math.max(x, Math.abs(v - 128)); bar.style.width = Math.min(100, Math.round(x / 90 * 100)) + '%'; lvl.classList.toggle('hot', x > SPEAK_LVL); }, 70);
  }
  langHooks.push(() => { if (vsEl) { const open = true; vsEl.remove(); clearInterval(vsTimer); if (vsTest) { vsTest.stop(); vsTest = null; } vsEl = null; if (open) openSettings(); } });

  window.VoiceRoom = { active: () => !!room, create, join, leave, invite, mute, deafen, settings: openSettings };
  render();
})();
