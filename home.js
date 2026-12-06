// Trang Chơi: mẹo, danh sách server, toàn màn hình, hiệu ứng (hạt lửa, ánh sáng theo con trỏ)
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const onPlay = () => !$('#page-play').hidden && !document.hidden;

  // ---- Toàn màn hình (nút góc phải, F11 do main.js xử lý, Esc để thoát) ----
  const fb = $('#btn-full');
  let full = false;
  const setFull = (v) => { full = !!v; fb.classList.toggle('on', full); fb.title = tr(full ? 'full.off' : 'full.on'); fb.setAttribute('aria-label', fb.title); };
  fb.onclick = () => glory.fullscreen();
  glory.onFull(setFull);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && full) glory.fullscreen(); });
  setFull(false);

  // ---- Mẹo xoay vòng ----
  const TIPS = 8;
  let tip = Math.floor(Math.random() * TIPS), tipTimer = 0, hoverTips = false;
  const dots = $('#tip-dots');
  for (let i = 0; i < TIPS; i++) dots.append(el('i'));
  function showTip(i, instant) {
    tip = (i + TIPS) % TIPS;
    const t = $('#tip-text');
    const apply = () => { t.textContent = tr('tip.' + (tip + 1)); t.classList.remove('out'); };
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === tip));
    if (instant) return apply();
    t.classList.add('out'); setTimeout(apply, 220);
  }
  const armTips = () => { clearInterval(tipTimer); tipTimer = setInterval(() => { if (!hoverTips && onPlay()) showTip(tip + 1); }, 8000); };
  $('#tip-next').onclick = () => { showTip(tip + 1); armTips(); };
  $('.tips').addEventListener('pointerenter', () => (hoverTips = true));
  $('.tips').addEventListener('pointerleave', () => (hoverTips = false));
  showTip(tip, true); armTips();


  // ---- Câu chữ xoay vòng: Text Scramble + Flipboard jump, 30 giây đổi một lần, bấm để đổi ngay ----
  // Sửa mảng này để thêm / đổi câu.
  const PHRASES = [
    "Let's make our Warrior story...",
    'Fight for the new generation of Minecraft PvP.',
    "It doesn't matter to us whether you play the cracked or premium version; all that matters is that you get to play Minecraft <3",
    'THIS IS NOT A CHEAT CLIENT, ARGHHH!',
    'This client was made by Devan De Glory, with Kamora supporting behind the scenes. Yes, it really is that small a team.',
    'BETA v.1.7.0',
    'Who ate my burger???',
    'Thank you for trying my Client <3',
    "Let's scream: RAHHHHHHH!",
    '3rd June is my birthday',
  ];
  const GLYPHS = '!<>-_\\/[]{}=+*^?#%&$ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  const ph = $('#phrase'), reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bag = [], cur = '', token = 0, phTimer = 0;
  const nextPhrase = () => {                                 // xáo trộn cả túi, mỗi câu xuất hiện hết rồi mới lặp lại
    if (!bag.length) { bag = PHRASES.map((_, i) => i).sort(() => Math.random() - 0.5); if (PHRASES[bag[bag.length - 1]] === cur) bag.reverse(); }
    return PHRASES[bag.pop()];
  };
  const toks = new WeakMap();
  function setPhrase(text, node) {
    node = node || ph; const my = (toks.get(node) || 0) + 1; toks.set(node, my); const old = [...node.textContent.replace(/\s/g, '')];
    if (node === ph) cur = text;
    if (reduceMotion) { node.textContent = text; return; }
    node.replaceChildren();
    const cs = []; let n = 0;
    text.split(' ').forEach((w, wi) => {
      if (wi) node.append(' ');
      const word = el('span', 'w');
      for (const c of w) { const s = el('span', 'pch', c); s.style.setProperty('--i', n); cs.push({ s, n }); word.append(s); n++; }
      node.append(word);
    });
    const t0 = performance.now(), step = Math.min(26, 1500 / Math.max(1, cs.length));
    for (const o of cs) {
      o.start = o.n * step + Math.random() * 140; o.end = o.start + 280 + Math.random() * 260; o.t = 0;
      o.s.dataset.g = old[o.n] || ''; o.s.classList.add('scr');   // chữ cũ hiện tới lượt, rồi xáo ký tự, rồi lật ra chữ mới
    }
    const tick = (now) => {
      if (my !== toks.get(node)) return;
      const dt = now - t0; let left = 0;
      for (const o of cs) {
        if (o.done) continue;
        if (dt >= o.end) { o.done = true; o.s.classList.remove('scr'); o.s.classList.add('jump'); continue; }
        left++;
        if (dt >= o.start && now - o.t > 50) { o.t = now; o.s.dataset.g = GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      }
      if (left) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const armPhrase = () => { clearInterval(phTimer); phTimer = setInterval(() => { if (onPlay()) setPhrase(nextPhrase()); }, 30000); };
  ph.onclick = () => { setPhrase(nextPhrase()); armPhrase(); };
  ph.title = tr('phrase.hint');
  langHooks.push(() => (ph.title = tr('phrase.hint')));
  window.gloryPhrase = { next: nextPhrase, set: setPhrase };
  setPhrase(nextPhrase()); armPhrase();

  // ---- Danh sách server ----
  // Sửa mảng này để đổi server có sẵn. Server do người chơi thêm được lưu trong localStorage.
  const BASE = [
    { name: 'Hypixel', addr: 'mc.hypixel.net' },
    { name: 'Minemen Club', addr: 'minemen.club' },
    { name: 'CubeCraft', addr: 'play.cubecraft.net' },
    { name: 'Wynncraft', addr: 'play.wynncraft.com' },
  ];
  const KEY = 'glory.servers';
  const ADDR_RE = /^[A-Za-z0-9.\-]{1,100}(:\d{1,5})?$/;
  const getCustom = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter((x) => x && ADDR_RE.test(x.addr)) : []; } catch { return []; } };
  const setCustom = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
  const status = new Map();   // địa chỉ -> { v: kết quả ping | null, at }

  function paint(addr, node) {
    const st = status.get(addr), v = st && st.v;
    node.dot.className = 'sdot ' + (!st ? '' : v ? (v.online ? 'up' : 'down') : '');
    node.txt.textContent = !st ? tr('sv.unknown') : !v ? '' : v.online ? tr('sv.players', { n: v.players }) + (v.ms ? ` · ${v.ms} ms` : '') : tr('sv.offline');
  }
  const nodes = new Map();
  function renderServers() {
    const ul = $('#sv-list'); ul.replaceChildren(); nodes.clear();
    const custom = getCustom();
    [...BASE.map((s) => ({ ...s, own: false })), ...custom.map((s) => ({ ...s, own: true }))].forEach((s, i) => {
      const li = el('li'); li.style.setProperty('--i', i);
      const ic = el('span', 'sv-ic', s.name.slice(0, 1).toUpperCase());
      const nm = el('div', 'sv-nm'); nm.append(el('b', '', s.name), el('span', '', s.addr));
      const stt = el('span', 'sv-st'), dot = el('i', 'sdot'), txt = el('bdi');
      stt.append(dot, txt);
      const join = el('button', 'sv-join', tr('sv.join')); join.onclick = () => startPlay(s.addr);
      li.append(ic, nm, stt, join);
      if (s.own) {
        const x = el('button', 'sv-x', '×'); x.title = tr('sv.del'); x.setAttribute('aria-label', tr('sv.del'));
        x.onclick = () => { setCustom(getCustom().filter((c) => c.addr !== s.addr)); renderServers(); };
        li.append(x);
      }
      ul.append(li);
      nodes.set(s.addr, { dot, txt }); paint(s.addr, nodes.get(s.addr));
    });
    window.dispatchEvent(new Event('glory-servers'));
  }
  window.gloryServerList = () => [...BASE, ...getCustom()];
  async function refresh() {
    if (!onPlay()) return;
    await Promise.all([...nodes.keys()].map(async (addr) => {
      const v = await glory.serversPing(addr).catch(() => null);
      status.set(addr, { v, at: Date.now() });
      const n = nodes.get(addr); if (n) paint(addr, n);
    }));
  }
  function addServer() {
    const inp = $('#sv-input'), addr = inp.value.trim();
    if (!ADDR_RE.test(addr)) { inp.classList.add('bad'); setTimeout(() => inp.classList.remove('bad'), 700); return; }
    const all = getCustom();
    if (!BASE.some((b) => b.addr === addr) && !all.some((c) => c.addr === addr) && all.length < 8) { all.push({ name: addr.split(':')[0].replace(/^(play|mc|play2|www)\./, ''), addr }); setCustom(all); }
    inp.value = ''; renderServers(); refresh();
  }
  window.gloryAddServer = (addr) => {                       // dùng cho popover server của Modern layout
    addr = String(addr || '').trim(); if (!ADDR_RE.test(addr)) return false;
    const all = getCustom();
    if (!BASE.some((b) => b.addr === addr) && !all.some((c) => c.addr === addr) && all.length < 8) { all.push({ name: addr.split(':')[0].replace(/^(play|mc|play2|www)\./, ''), addr }); setCustom(all); renderServers(); refresh(); }
    return true;
  };
  window.gloryAddrOk = (a) => ADDR_RE.test(String(a || '').trim());
  $('#sv-add').onclick = addServer;
  $('#sv-input').addEventListener('keydown', (e) => e.key === 'Enter' && addServer());
  renderServers(); refresh();
  setInterval(refresh, 60000);
  langHooks.push(() => { renderServers(); showTip(tip, true); setFull(full); });

  // ---- Ánh sáng theo con trỏ trên các thẻ ----
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px');
  });

  // ---- Hạt lửa bay lên (pixel vàng) phía sau trang Chơi ----
  const cvs = $('#fx'), ctx = cvs.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, ps = [], running = false;
  const col = { hi: '#ffd36b', lo: '#ffbe2e' };               // màu hạt theo màu chủ đạo trong Cài đặt
  const rnd = (a, b) => a + Math.random() * (b - a);
  const spawn = (init) => ({ x: rnd(0, W), y: init ? rnd(0, H) : H + 8, s: rnd(1.2, 3.4), v: rnd(0.18, 0.7), a: rnd(0.3, 0.85), ph: rnd(0, 6.28) });
  function size() {
    const r = cvs.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cvs.width = Math.max(1, W * d); cvs.height = Math.max(1, H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    ps = Array.from({ length: Math.round(Math.min(70, Math.max(28, W / 18))) }, () => spawn(true));
  }
  function frame(t) {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = col.hi; ctx.shadowBlur = 0;
    for (const p of ps) {
      p.y -= p.v; p.x += Math.sin(t / 1300 + p.ph) * 0.3;
      if (p.y < -8) Object.assign(p, spawn(false));
      ctx.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(t / 480 + p.ph)) * Math.min(1, p.y / 80 + 0.2);
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    requestAnimationFrame(frame);
  }
  function sync() {
    const cs = getComputedStyle(document.documentElement);
    col.hi = cs.getPropertyValue('--gold-hi').trim() || col.hi; col.lo = cs.getPropertyValue('--gold').trim() || col.lo;
    const want = onPlay() && !document.body.classList.contains('stg-on') && !reduce && S.settings.fx !== false && !document.body.classList.contains('reduce-motion');
    if (want && !running) { size(); running = true; requestAnimationFrame(frame); }
    else if (!want && running) { running = false; ctx.clearRect(0, 0, W, H); }
  }
  window.addEventListener('glory-layout', sync);
  new MutationObserver(() => { sync(); if (onPlay()) refresh(); }).observe($('#page-play'), { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', sync);
  addEventListener('resize', () => { if (running) size(); });
  window.fxSync = sync;
  sync();
})();
