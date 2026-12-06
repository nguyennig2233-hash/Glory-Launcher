// Gọi thoại 1-1 giữa bạn bè (WebRTC). Máy chủ chỉ chuyển tín hiệu (lời mời, SDP, ICE); tiếng nói đi thẳng giữa hai máy.
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const uid = () => { const a = new Uint8Array(10); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  const SO = () => { try { return (window.__soState && window.__soState()) || { friends: [], me: null, profile: {} }; } catch { return { friends: [], me: null, profile: {} }; } };
  const friendOf = (id) => (SO().friends || []).find((f) => f.id === id);
  const myId = () => (SO().me && SO().me.id) || '';
  const avatarOf = (u) => (u.profile && u.profile.avatar) || `https://minotar.net/helm/${encodeURIComponent(u.name)}/64`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;
  const RING_MS = 45000;
  const PHONE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>';
  const MIC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11z"/></svg>';
  const MIC_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 14a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.9V21h2v-3.1A7 7 0 0019 11z" opacity=".55"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

  let call = null, flashT = 0, ac = null;
  const audio = new Audio(); audio.autoplay = true;

  // ---- Giao diện ----
  const inCard = el('div', 'cl-in'); inCard.hidden = true;
  const inAv = el('div', 'cl-av'), inImg = el('img'); inImg.alt = ''; inAv.append(inImg);
  const inName = el('b'), inSub = el('span');
  const bDec = el('button', 'cl-btn red'), bAcc = el('button', 'cl-btn green');
  bDec.innerHTML = PHONE; bAcc.innerHTML = PHONE;
  const inBtns = el('div', 'cl-btns'); inBtns.append(bDec, bAcc);
  inCard.append(inAv, inName, inSub, inBtns);

  const bar = el('div', 'cl-bar'); bar.hidden = true;
  const bAv = el('div', 'cl-av sm'), bImg = el('img'); bImg.alt = ''; bAv.append(bImg);
  const bInfo = el('div', 'cl-binfo'), bName = el('b'), bSub = el('span'); bInfo.append(bName, bSub);
  const bMute = el('button', 'cl-btn mute'), bEnd = el('button', 'cl-btn red sm');
  bMute.innerHTML = MIC; bEnd.innerHTML = PHONE;
  bar.append(bAv, bInfo, bMute, bEnd);
  document.body.append(inCard, bar);

  const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  function ui() {
    const c = call;
    const ringingIn = !!c && c.dir === 'in' && c.state === 'ringing';
    inCard.hidden = !ringingIn;
    if (ringingIn) { const f = friendOf(c.peer) || { name: '?', profile: {} }; inImg.src = avatarOf(f); inName.textContent = dname(f); inSub.textContent = tr('cl.incoming'); }
    const showBar = !!c && !ringingIn;
    bar.hidden = !showBar && !flashT;
    bar.classList.toggle('active', !!c && c.state === 'active');
    bar.classList.toggle('flash', !c && !!flashT);
    if (showBar) {
      const f = friendOf(c.peer) || { name: '?', profile: {} };
      bImg.src = avatarOf(f); bName.textContent = dname(f);
      bSub.textContent = c.state === 'ringing' ? tr('cl.calling') : c.state === 'connecting' ? tr('cl.connecting') : fmt(Date.now() - c.t0);
      bMute.hidden = false; bMute.innerHTML = c.muted ? MIC_OFF : MIC; bMute.classList.toggle('on', !!c.muted);
      bMute.title = tr(c.muted ? 'cl.unmute' : 'cl.mute'); bEnd.title = tr(c.state === 'ringing' ? 'cl.cancel' : 'cl.hangup');
    }
    document.dispatchEvent(new Event('callstate'));
    pushState();
  }
  // Báo cho tiến trình chính để hiện bảng nổi trên game và bật phím tắt toàn cục khi launcher đang thu nhỏ
  function pushState() {
    const c = call;
    if (!c) { if (!(window.VoiceRoom && VoiceRoom.active())) glory.callState(null); return; }
    const f = friendOf(c.peer) || { name: '?', profile: {} }, ring = c.dir === 'in' && c.state === 'ringing';
    let av = avatarOf(f); if (av.startsWith('data:') && av.length > 28000) av = `https://minotar.net/helm/${encodeURIComponent(f.name)}/64`;
    glory.callState({ name: dname(f), avatar: av, ring, t0: c.state === 'active' ? c.t0 : 0, muted: !!c.muted,
      sub: ring ? tr('cl.incoming') : c.state === 'ringing' ? tr('cl.calling') : c.state === 'connecting' ? tr('cl.connecting') : '',
      hint: ring ? tr('cl.hintIn') : tr('cl.hintLive') });
  }
  setInterval(() => { if (call && call.state === 'active') { bSub.textContent = fmt(Date.now() - call.t0); } }, 1000);
  function flash(msg, peer) {
    clearTimeout(flashT);
    if (peer) { bImg.src = avatarOf(peer); bName.textContent = dname(peer); }
    bSub.textContent = msg; bMute.hidden = true; bar.hidden = false; bar.classList.remove('active'); bar.classList.add('flash');
    flashT = setTimeout(() => { flashT = 0; if (!call) bar.hidden = true; }, 3500);
  }
  const setSpeak = (who, on) => (who === 'peer' ? bAv : bMute).classList.toggle('speak', !!on);

  // ---- Âm thanh chuông ----
  // Hẹn giờ sẵn toàn bộ tiếng chuông bằng Web Audio (không dùng setInterval): trang bị thu nhỏ thì Chromium làm chậm bộ hẹn giờ, chuông sẽ lỡ nhịp
  const ctx = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
  function beep(freq, dur, vol, when = 0, dest) {
    try {
      const a = ctx(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
      o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g); g.connect(dest || a.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch {}
  }
  let toneBus = null;
  const stopTone = () => { if (toneBus) { try { toneBus.disconnect(); } catch {} toneBus = null; } };
  function tone(kind) {
    stopTone();
    try {
      const a = ctx(), bus = a.createGain(); bus.connect(a.destination); toneBus = bus;
      const cycle = kind === 'in' ? 2.2 : 3.2, n = Math.ceil(RING_MS / 1000 / cycle) + 1;
      for (let i = 0; i < n; i++) {
        const w = i * cycle;
        if (kind === 'in') { beep(523, 0.18, 0.07, w, bus); beep(659, 0.18, 0.07, w + 0.22, bus); beep(784, 0.3, 0.07, w + 0.44, bus); } else beep(440, 0.9, 0.035, w, bus);
      }
    } catch {}
  }

  // ---- Đo giọng nói (vòng sáng quanh người đang nói) ----
  function meter(c, who, stream) {
    try {
      const a = ctx(), an = a.createAnalyser(); an.fftSize = 256; a.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      c.meters.push(setInterval(() => { if (document.hidden) return; an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); setSpeak(who, m > 14 && !(who === 'me' && c.muted)); }, 120));
    } catch {}
  }

  // ---- Logic cuộc gọi ----
  const send = (c, type, data) => glory.callSignal(c.peer, c.id, type, data == null ? null : data);
  const getMic = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  const newCall = (o) => ({ muted: false, state: 'ringing', pending: [], meters: [], remoteSet: false, ...o });

  function end(msg, notify) {
    const c = call; if (!c) return;
    call = null; stopTone(); clearTimeout(c.ringT); clearTimeout(c.dropT); c.meters.forEach(clearInterval);
    if (notify) send(c, 'end').catch(() => {});
    try { c.pc && c.pc.close(); } catch {}
    if (c.local) c.local.getTracks().forEach((t) => t.stop());
    audio.srcObject = null; setSpeak('peer', false); setSpeak('me', false);
    if (c.state === 'active') { beep(440, 0.12, 0.06); beep(330, 0.2, 0.06, 0.14); }
    ui();
    if (msg) flash(c.t0 ? `${msg} · ${fmt(Date.now() - c.t0)}` : msg, friendOf(c.peer));
  }

  async function makePc(c) {
    let servers; try { servers = await glory.callIce(); } catch { servers = [{ urls: ['stun:stun.l.google.com:19302'] }]; }
    if (call !== c) return null;
    const pc = new RTCPeerConnection({ iceServers: servers }); c.pc = pc;
    c.local.getTracks().forEach((t) => pc.addTrack(t, c.local));
    pc.onicecandidate = (e) => { if (e.candidate) send(c, 'ice', e.candidate.toJSON()).catch(() => {}); };
    pc.ontrack = (e) => { if (c.remote) return; c.remote = e.streams[0] || new MediaStream([e.track]); audio.srcObject = c.remote; audio.play().catch(() => {}); meter(c, 'peer', c.remote); };
    pc.onconnectionstatechange = () => {
      if (call !== c) return;
      const s = pc.connectionState;
      if (s === 'connected') { clearTimeout(c.dropT); if (c.state !== 'active') { c.state = 'active'; c.t0 = Date.now(); beep(660, 0.1, 0.06); beep(880, 0.16, 0.06, 0.12); ui(); } }
      else if (s === 'failed') end(tr('cl.failed'), true);
      else if (s === 'disconnected') { clearTimeout(c.dropT); c.dropT = setTimeout(() => { if (call === c && pc.connectionState !== 'connected') end(tr('cl.lost'), true); }, 8000); }
    };
    meter(c, 'me', c.local);
    return pc;
  }
  async function flush(c) { c.remoteSet = true; for (const x of c.pending.splice(0)) { try { await c.pc.addIceCandidate(x); } catch {} } }

  async function start(id) {
    if (call || (window.VoiceRoom && VoiceRoom.active())) return false;
    const f = friendOf(id); if (!f || f.presence.status === 'offline') return false;
    let stream; try { stream = await getMic(); } catch { flash(tr('cl.nomic'), f); return false; }
    if (call) { stream.getTracks().forEach((t) => t.stop()); return false; }
    const c = call = newCall({ id: uid(), peer: id, dir: 'out', local: stream });
    tone('out'); ui();
    c.ringT = setTimeout(() => { if (call === c && c.state === 'ringing') end(tr('cl.noanswer'), true); }, RING_MS);
    try { await send(c, 'invite'); } catch (e) { if (call === c) end(clean(e)); }
    return true;
  }
  async function accept() {
    const c = call; if (!c || c.dir !== 'in' || c.state !== 'ringing') return;
    stopTone(); clearTimeout(c.ringT); c.state = 'connecting'; ui();
    try { c.local = await getMic(); } catch { send(c, 'decline').catch(() => {}); end(tr('cl.nomic')); return; }
    if (call !== c) { c.local.getTracks().forEach((t) => t.stop()); return; }
    c.ringT = setTimeout(() => { if (call === c && c.state === 'connecting') end(tr('cl.failed'), true); }, 30000);
    try { if (!(await makePc(c))) return; } catch { if (call === c) end(tr('cl.failed'), true); return; }
    try { await send(c, 'accept'); } catch (e) { if (call === c) end(clean(e)); }
  }
  function decline() { const c = call; if (!c || c.dir !== 'in' || c.state !== 'ringing') return; send(c, 'decline').catch(() => {}); end(''); }
  function hangup() { const c = call; if (!c) return; end(c.state === 'active' ? tr('cl.ended') : tr('cl.cancelled'), true); }
  function mute() { const c = call; if (!c || !c.local) return; c.muted = !c.muted; c.local.getAudioTracks().forEach((t) => (t.enabled = !c.muted)); ui(); }
  bAcc.onclick = accept; bDec.onclick = decline; bEnd.onclick = hangup; bMute.onclick = mute;
  bAcc.title = tr('cl.accept'); bDec.title = tr('cl.decline');

  async function onSignal(x) {
    let c = call;
    if (x.type === 'invite') {
      const f = friendOf(x.from); if (!f) return;
      let auto = false;
      if (c && c.peer === x.from && c.dir === 'out' && c.state === 'ringing') {      // hai bên gọi nhau cùng lúc: bên có ID lớn hơn nhận cuộc gọi của bên kia
        if (myId() < x.from) return;
        const mine = c; end(''); send(mine, 'end').catch(() => {}); c = null; auto = true;
      }
      if (c || (window.VoiceRoom && VoiceRoom.active()) || (SO().profile || {}).mode === 'dnd') { glory.callSignal(x.from, x.callId, 'busy', null).catch(() => {}); return; }
      c = call = newCall({ id: x.callId, peer: x.from, dir: 'in' });
      c.ringT = setTimeout(() => { if (call === c && c.state === 'ringing') { send(c, 'end').catch(() => {}); end(tr('cl.missed')); } }, RING_MS);
      if (auto) { accept(); return; }
      tone('in'); ui(); return;
    }
    if (!c || c.id !== x.callId || c.peer !== x.from) return;
    try {
      if (x.type === 'accept' && c.dir === 'out' && c.state === 'ringing') {
        stopTone(); clearTimeout(c.ringT); c.state = 'connecting'; ui();
        c.ringT = setTimeout(() => { if (call === c && c.state === 'connecting') end(tr('cl.failed'), true); }, 30000);
        const pc = await makePc(c); if (!pc) return;
        const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
        await send(c, 'offer', { type: 'offer', sdp: pc.localDescription.sdp });
      } else if (x.type === 'offer' && c.dir === 'in' && c.pc) {
        await c.pc.setRemoteDescription({ type: 'offer', sdp: x.data.sdp }); await flush(c);
        const ans = await c.pc.createAnswer(); await c.pc.setLocalDescription(ans);
        await send(c, 'answer', { type: 'answer', sdp: c.pc.localDescription.sdp });
      } else if (x.type === 'answer' && c.dir === 'out' && c.pc) {
        await c.pc.setRemoteDescription({ type: 'answer', sdp: x.data.sdp }); await flush(c);
      } else if (x.type === 'ice' && x.data) {
        if (c.pc && c.remoteSet) { try { await c.pc.addIceCandidate(x.data); } catch {} } else c.pending.push(x.data);
      } else if (x.type === 'decline') end(tr('cl.declined'));
      else if (x.type === 'busy') end(tr('cl.busy'));
      else if (x.type === 'end') end(c.dir === 'in' && c.state === 'ringing' ? tr('cl.missed') : tr('cl.ended'));
    } catch (e) { if (call === c) end(tr('cl.failed'), true); }
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && call && call.dir === 'in' && call.state === 'ringing') decline(); });
  langHooks.push(() => { bAcc.title = tr('cl.accept'); bDec.title = tr('cl.decline'); if (call || flashT) ui(); });
  glory.onCall((x) => { onSignal(x).catch(() => {}); });
  glory.onCallCmd((cmd) => { const c = call; if (!c) return; if (cmd === 'accept') accept(); else if (cmd === 'hang') (c.dir === 'in' && c.state === 'ringing' ? decline() : hangup()); else if (cmd === 'mute') mute(); });
  window.CallUI = { start, hangup, active: () => !!call || !!(window.VoiceRoom && VoiceRoom.active()), callActive: () => !!call };
  ui();
})();
