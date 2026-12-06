// Trang Cosmetic: chợ mô hình 3D do người chơi đăng + trình chỉnh vị trí (dời / xoay / phóng) trên chính skin của bạn.
// Mô hình đọc từ file Blockbench (.bbmodel); máy chủ kiểm tra lại mọi thứ và nhân viên duyệt trước khi lên chợ.
(() => {
  'use strict';
  const page = $('#page-cosm'); if (!page || !window.Cosm3D || !window.CosModel) return;
  const SLOTS = CosModel.SLOTS, MIN = 5, CUT = 0.7, FEE = 10, NS = 'http://www.w3.org/2000/svg';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const raw = typeof e === 'string' ? e : String((e && (e.code || e.message)) || e); const m = /(?:co_)?(cm_[a-z_]{2,16}|forbidden)/.exec(raw); const t = m ? tr('cm.e.' + m[1]) : ''; return !t || t.startsWith('cm.e.') ? tr('cm.e.fail') : t; };
  let SO = null, tab = 'market', slot = '', sort = 'new', q = '', kind = '', market = null, mine = null, draft = null, sel = null, view = null, stageEl = null, close = false, busy = false, msgT = 0, note = null, skinFor = '';
  const cache = new Map(), coin = () => (SO && SO.me && SO.me.coin ? (SO.me.shard || { bal: 0, topped: 0, earned: 0, spent: 0, log: [] }) : null);   // số dư hiển thị là Glory Shard
  const paintNote = () => { const m = $('#cm-msg'); if (!m) return; m.textContent = note ? note.t : ''; m.className = 'cm-msg' + (note && note.bad ? ' bad' : ''); m.hidden = !note; };
  const say = (t, bad) => { note = t ? { t, bad } : null; paintNote(); clearTimeout(msgT); if (t) msgT = setTimeout(() => { note = null; paintNote(); }, 7000); };

  async function full(id) { if (cache.has(id)) return cache.get(id); const it = await glory.cosmItem(id); cache.set(id, it); return it; }
  async function loadSkin() {   // skin của tài khoản đang chọn (hoặc Steve mặc định) cho hình nộm
    try {
      const acc = ((typeof S !== 'undefined' && S.accounts) || []).find((a) => a.id === S.selected), key = acc ? acc.id : '-';
      if (key === skinFor) return; skinFor = key;
      const r = acc && glory.skinGet ? await glory.skinGet(acc.id) : null; let png = r && r.png; const slim = !!(r && r.model === 'slim');
      if (!png && glory.skinDefault) png = await glory.skinDefault(false);
      const src = png ? 'data:image/png;base64,' + png : null; Cosm3D.setSkin(src, slim); if (view) await view.setSkin(src, slim);
    } catch {}
  }
  const draftItem = () => ({ slot: draft.slot, model: { ...draft.model, tf: draft.tf }, tex: draft.tex });
  // Sân khấu: người chơi + món đang đeo; món đang xem thử / đang chỉnh thay thế món cùng vị trí
  let stageBusy = false, stageAgain = false;
  async function stage() {
    if (!view) return; if (stageBusy) { stageAgain = true; return; } stageBusy = true;
    try {
      do {
        stageAgain = false; const eq = (mine && mine.equip) || {}, show = {};
        if (!(tab === 'make' && draft)) for (const s of SLOTS) if (eq[s]) { try { show[s] = await full(eq[s]); } catch {} }
        if (tab !== 'make' && sel) show[sel.slot] = sel; if (tab === 'make' && draft) show[draft.slot] = draftItem();
        await view.set(Object.values(show).filter(Boolean).map((i) => ({ slot: i.slot, model: i.model, tex: i.tex })));
      } while (stageAgain);
    } finally { stageBusy = false; }
  }
  const focusSlot = () => (!close ? '' : tab === 'make' && draft ? draft.slot : sel ? sel.slot : '');
  function aim() { if (view) view.setFocus(focusSlot()); }
  async function loadMine() { try { mine = await glory.cosmMine(); } catch { mine = mine || { owned: [], uploads: [], equip: {} }; } }
  async function loadMarket() { try { market = await glory.cosmList({ slot, sort, q, kind }); } catch (e) { market = { items: [], err: errTxt(e) }; } }

  function thumb(it, box) {
    const img = el('img', 'cm-img'); img.alt = ''; box.append(img);
    full(it.id).then((f) => Cosm3D.snapshot(it.id, f.slot, f.model, f.tex)).then((u) => { if (u) img.src = u; }).catch(() => {});
  }
  const price = (n) => { const s = el('span', 'cm-price' + (n ? '' : ' free')); if (n) s.append(el('b', '', String(n)), el('i', '', '◆')); else s.append(el('b', '', tr('cm.free'))); return s; };

  // ---------- Sân khấu (dựng một lần, gắn lại mỗi lần vẽ trang) ----------
  function buildStage() {
    stageEl = el('aside', 'cm-stage'); const cv = el('canvas', 'cm-cv'), tools = el('div', 'cm-vt');
    const bFull = btn(tr('cm.v.full'), 'on', () => { close = false; aim(); paintTools(); }), bClose = btn(tr('cm.v.close'), '', () => { close = true; aim(); paintTools(); }), bSpin = btn(tr('cm.v.spin'), 'on', () => { const on = !bSpin.classList.contains('on'); bSpin.classList.toggle('on', on); if (view) view.spin(on); });
    const paintTools = () => { bFull.classList.toggle('on', !close); bClose.classList.toggle('on', close); };
    tools.append(bFull, bClose, bSpin);
    const tl = el('div', 'cm-vt cm-tls'); tl.id = 'cm-tls'; tl.hidden = true;
    for (const [k, key] of [['', 'cm.tool.cam'], ['m', 'cm.tool.m'], ['r', 'cm.tool.r'], ['s', 'cm.tool.s']]) { const b = btn(tr(key), 'cm-tl' + (k === tool ? ' on' : ''), () => setTool(k)); b.dataset.tool = k; tl.append(b); }
    const vh = el('div', 'cm-vh'); vh.id = 'cm-vh'; vh.hidden = true;
    stageEl.append(cv, tools, tl, vh, Object.assign(el('div', 'cm-detail'), { id: 'cm-detail' }));
    stageEl._cv = cv; stageEl._paint = paintTools;
  }
  function ensureView() {
    if (!stageEl) buildStage(); if (view || !stageEl.isConnected) return;
    try { view = Cosm3D.View(stageEl._cv, { spin: true, bg: [0, 0, 0, 0] }); aim(); view.start(); loadSkin(); stage(); view.setTool(tool ? grab : null); } catch { view = null; stageEl.prepend(el('p', 'cm-nogl', tr('cm.nogl'))); }
  }

  function renderDetail() {
    const d = $('#cm-detail'); if (!d) return; d.replaceChildren();
    if (tab === 'make') { d.hidden = true; return; } d.hidden = false;
    const it = sel; if (!it) { d.append(el('p', 'cm-hint', tr('cm.pick'))); return; }
    const owned = (mine && mine.owned.some((o) => o.id === it.id)) || it.mine, worn = mine && mine.equip[it.slot] === it.id, c = coin();
    const top = el('div', 'cm-dt'); top.append(el('h3', '', it.name), owned ? el('span', 'cm-own', tr('cm.owned')) : price(it.price));
    d.append(top, el('p', 'cm-by', tr('cm.by', { n: it.by }) + ' · ' + tr('cm.s.' + it.slot) + ' · ' + tr('cm.sales', { n: it.sales })));
    if (it.desc) d.append(el('p', 'cm-desc', it.desc));
    const row = el('div', 'cm-act');
    if (owned) row.append(btn(worn ? tr('cm.takeOff') : tr('cm.wear'), worn ? 'ghost' : 'solid', async () => { try { const r = await glory.cosmEquip(it.slot, worn ? '' : it.id); mine.equip = r.equip; } catch (e) { say(errTxt(e), true); } await stage(); renderDetail(); paintCards(); }));
    else { const b = btn(tr(it.price ? 'cm.buy' : 'cm.get', { n: it.price }), 'solid', async () => { if (busy) return; busy = true; try { const r = await glory.cosmBuy(it.id); mine = r.mine; say(tr('cm.bought')); } catch (e) { say(errTxt(e), true); } busy = false; await refresh(); }); b.disabled = !c || c.bal < it.price; row.append(b); if (c && c.bal < it.price) row.append(el('span', 'cm-hint', tr('cm.short', { n: it.price - c.bal }))); }
    d.append(row);
  }

  // ---------- Thẻ món ----------
  function card(it) {
    const c = el('article', 'cm-card' + (sel && sel.id === it.id ? ' on' : '')), box = el('div', 'cm-thumb'); thumb(it, box); c.tabIndex = 0;
    if (mine && mine.equip[it.slot] === it.id) box.append(el('span', 'cm-worn', tr('cm.worn')));
    c.append(box, el('h4', '', it.name), el('p', 'cm-by', tr('cm.by', { n: it.by })));
    const foot = el('div', 'cm-foot'); foot.append(it.owned ? el('span', 'cm-own', tr('cm.owned')) : price(it.price), el('span', 'cm-slot', tr('cm.s.' + it.slot))); c.append(foot);
    const open = async () => { try { sel = await full(it.id); } catch { return; } aim(); await stage(); renderDetail(); page.querySelectorAll('.cm-card').forEach((n) => n.classList.toggle('on', n === c)); };
    c.onclick = open; c.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
    return c;
  }
  function paintCards() { const g = $('#cm-grid'); if (g && market) fillGrid(g); }
  function addTile() { const t = btn('', 'cm-tile', async () => { tab = 'make'; await enterTab(); }); t.append(el('b', '', '+'), el('span', '', tr('cm.tile')), el('small', '', tr('cm.tileSub', { n: MIN }))); return t; }
  function fillGrid(g) {
    g.replaceChildren(); const list = (market && market.items) || [];
    if (market && market.err) g.append(el('p', 'cm-empty', market.err)); else if (!list.length && (q || slot)) g.append(el('p', 'cm-empty', tr('cm.noMatch')));
    for (const it of list) g.append(card(it)); g.append(addTile());
  }

  // ---------- Chợ ----------
  function bodyMarket(main) {
    const bar = el('div', 'cm-bar'), seg = el('div', 'cm-seg');
    for (const s of ['', ...SLOTS]) seg.append(btn(s ? tr('cm.s.' + s) : tr('cm.all'), s === slot ? 'on' : '', async () => { slot = s; await loadMarket(); render(); }));
    const se = el('input', 'cm-q'); se.type = 'search'; se.placeholder = tr('cm.search'); se.value = q; se.maxLength = 24;
    let qT = 0; se.oninput = () => { clearTimeout(qT); qT = setTimeout(async () => { q = se.value.trim(); await loadMarket(); fillGrid($('#cm-grid')); }, 280); };
    const so = el('select', 'cm-sort'); for (const k of ['new', 'top', 'cheap']) { const o = el('option', '', tr('cm.sort.' + k)); o.value = k; o.selected = k === sort; so.append(o); }
    so.onchange = async () => { sort = so.value; await loadMarket(); fillGrid($('#cm-grid')); };
    const kd = el('select', 'cm-sort cm-kind'); for (const k of ['', 'free', 'paid']) { const o = el('option', '', tr('cm.k.' + (k || 'all'))); o.value = k; o.selected = k === kind; kd.append(o); }
    kd.onchange = async () => { kind = kd.value; await loadMarket(); fillGrid($('#cm-grid')); };
    bar.append(seg, se, kd, so); const g = el('div', 'cm-grid'); g.id = 'cm-grid'; fillGrid(g);
    const how = el('div', 'cm-how'); for (const k of [1, 2, 3]) { const c = el('div'); c.append(el('b', '', tr('cm.how' + k + 't')), el('p', '', tr('cm.how' + k, { n: MIN }))); how.append(c); }
    main.classList.add('col'); main.append(bar, g, how);
  }
  // ---------- Của tôi: sáu ô đang đeo, món sở hữu, món đã đăng ----------
  function bodyMine(main) {
    const m = mine || { owned: [], uploads: [], equip: {} }, eq = el('div', 'cm-eq');
    for (const s of SLOTS) {
      const it = m.owned.find((o) => o.id === m.equip[s]), t = el('button', 'cm-eqs' + (it ? ' has' : '')), box = el('div', 'cm-thumb s'); t.type = 'button';
      if (it) { thumb(it, box); t.onclick = async () => { sel = await full(it.id); aim(); await stage(); renderDetail(); }; } else t.disabled = true;
      t.append(box, el('b', '', tr('cm.s.' + s)), el('small', '', it ? it.name : tr('cm.none'))); eq.append(t);
    }
    main.append(el('h3', 'cm-h', tr('cm.wearing')), eq, el('h3', 'cm-h', tr('cm.wardrobe')));
    const g = el('div', 'cm-grid'); for (const it of m.owned) g.append(card(it)); g.append(addTile()); main.append(g);
    main.append(el('h3', 'cm-h', tr('cm.uploads')));
    const L = el('div', 'cm-ups'); if (!m.uploads.length) L.append(el('p', 'cm-empty', tr('cm.noUploads')));
    for (const it of m.uploads) {
      const r = el('div', 'cm-up'), box = el('div', 'cm-thumb s'); thumb(it, box); const info = el('div');
      info.append(el('b', '', it.name), el('span', 'cm-st ' + it.status, tr('cm.st.' + it.status)), el('small', '', `${tr('cm.s.' + it.slot)} · ${it.free ? tr('cm.free') : it.price + ' ◆'} · ${tr('cm.sales', { n: it.sales })}`));
      if (it.status === 'rejected' && it.why) info.append(el('small', 'cm-why', tr('cm.why', { t: it.why })));
      const act = el('div', 'cm-upact');
      if (['live', 'pending', 'rejected'].includes(it.status)) act.append(btn(it.sales ? tr('cm.delist') : tr('cm.remove'), 'ghost', async () => { if (!confirm(tr(it.sales ? 'cm.delistAsk' : 'cm.removeAsk', { n: it.name }))) return; try { await glory.cosmDelete(it.id); } catch (e) { say(errTxt(e), true); } await refresh(); }));
      r.append(box, info, act); L.append(r);
    }
    main.append(L);
  }

  // ---------- Trình chỉnh: file → vị trí đeo → dời / xoay / phóng → Lưu → tên và giá → gửi duyệt ----------
  const AX = [['x', '#ff5a52'], ['y', '#5fd35f'], ['z', '#4d9bff']];
  const newTf = () => ({ m: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1] });
  const guessSlot = (model) => { let lo = 1e9; for (const e of model.els) lo = Math.min(lo, e.f[1], e.t[1]); return lo >= 7 ? 'head' : 'back'; };
  let pvT = 0; const preview = () => { if (pvT) return; pvT = requestAnimationFrame(() => { pvT = 0; stage(); }); };

  function figure() {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 64 104'); svg.setAttribute('class', 'cm-fig'); svg.setAttribute('role', 'group');
    const R = { head: [21, 2, 22, 22, 4], back: [19, 26, 26, 34, 2], armR: [6, 26, 12, 34, 2], armL: [46, 26, 12, 34, 2], legR: [19, 62, 12.5, 38, 2], legL: [32.5, 62, 12.5, 38, 2] };
    for (const s of SLOTS) {
      const r = document.createElementNS(NS, 'rect'), v = R[s]; ['x', 'y', 'width', 'height', 'rx'].forEach((k, i) => r.setAttribute(k, v[i])); r.setAttribute('class', 'cm-part' + (draft && draft.slot === s ? ' on' : '')); r.setAttribute('tabindex', '0'); r.setAttribute('role', 'button'); r.setAttribute('aria-label', tr('cm.s.' + s));
      const t = document.createElementNS(NS, 'title'); t.textContent = tr('cm.s.' + s); r.append(t);
      const pick = () => { draft.slot = s; aim(); preview(); renderEditor(); }; r.onclick = pick; r.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } };
      svg.append(r);
    }
    return svg;
  }

  // ---------- Chỉnh trực tiếp trên nhân vật: chọn Dời / Xoay / Phóng rồi kéo chuột trên hình ----------
  const SYNC = {}; let tool = '';
  const D2R = Math.PI / 180, I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const mm = (a, b) => a.map((r, i) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
  const rotM = (r) => {   // đúng thứ tự của CosModel.rot: X rồi Y rồi Z => M = Rz·Ry·Rx
    const [a, b, c] = r.map((v) => v * D2R), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return mm(mm([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]], [[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]), [[1, 0, 0], [0, ca, -sa], [0, sa, ca]]);
  };
  const axisM = (u, t) => { const l = Math.hypot(u[0], u[1], u[2]) || 1, x = u[0] / l, y = u[1] / l, z = u[2] / l, c = Math.cos(t), s = Math.sin(t), k = 1 - c;
    return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
  const toEuler = (M) => { const sb = Math.max(-1, Math.min(1, -M[2][0])), b = Math.asin(sb); let a, c;
    if (Math.abs(sb) < 0.99999) { a = Math.atan2(M[2][1], M[2][2]); c = Math.atan2(M[1][0], M[0][0]); } else { a = Math.atan2(-M[1][2], M[1][1]); c = 0; }
    return [a, b, c].map((v) => +(v / D2R).toFixed(2) + 0); };
  const toL = (w) => [-w[0], w[1], -w[2]];   // trục thế giới -> trục mô hình (x và z bị lật, xem cosm3d.js)
  const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function grab(dx, dy, e, cam) {
    const d = draft; if (!d || !tool) return; const tf = d.tf, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), right = [cy, 0, -sy];
    if (tool === 'r') {
      const k = 0.5 * D2R;
      const Q = e.shiftKey ? axisM(toL([sy, 0, cy]), -dx * k) : mm(axisM([0, 1, 0], dx * k), axisM(toL(right), dy * k));   // kéo ngang: quay quanh trục đứng; kéo dọc: quanh trục ngang của màn hình; Shift: lăn quanh hướng nhìn
      tf.r = toEuler(mm(Q, rotM(tf.r))).map((v) => clampN(v, -180, 180));
    } else if (tool === 'm') {
      const k = cam.ppx, w = e.shiftKey ? [-sy * -dy * k, 0, -cy * -dy * k] : [right[0] * dx * k, -dy * k, right[2] * dx * k];   // Shift: đẩy xa / gần
      const l = toL(w); tf.m = tf.m.map((v, i) => +clampN(v + l[i], -32, 32).toFixed(2));
    } else {
      const f = Math.exp(-dy * 0.006); tf.s = tf.s.map((v) => +clampN(v * f, 0.1, 4).toFixed(3)); if (d.uni) tf.s = [tf.s[0], tf.s[0], tf.s[0]];
    }
    if (SYNC[tool]) SYNC[tool](); preview();
  }
  function setTool(k) {
    k = k || ''; tool = k; if (view) view.setTool(k ? grab : null);
    document.querySelectorAll('.cm-ax').forEach((b) => b.classList.toggle('on', b.dataset.tool === k));
    document.querySelectorAll('.cm-vt .cm-tl').forEach((b) => b.classList.toggle('on', b.dataset.tool === k));
    const h = $('#cm-vh'); if (h) { h.textContent = k ? tr('cm.hint.' + k) : ''; h.hidden = !k; }
  }
  // Một nhóm ba thanh trượt X Y Z (kiểu bảng Display của Blockbench)
  function axes(title, key, min, max, step, dflt, uni) {
    const box = el('section', 'cm-ax' + (tool === key ? ' on' : '')), head = el('div', 'cm-axh'), inputs = [];
    const sync = () => inputs.forEach(([rg, nm], i) => { rg.value = nm.value = String(+draft.tf[key][i].toFixed(2)); });
    SYNC[key] = sync; box.dataset.tool = key; box.addEventListener('pointerdown', () => setTool(key), true);
    const set = (i, v) => { v = Math.max(min, Math.min(max, Math.round(v / step) * step)); if (!Number.isFinite(v)) v = dflt; if (uni && draft.uni) draft.tf[key] = [v, v, v]; else draft.tf[key][i] = v; sync(); preview(); };
    head.append(el('h4', '', title));
    if (uni) { const lk = el('label', 'cm-uni'), cb = el('input'); cb.type = 'checkbox'; cb.checked = draft.uni; cb.onchange = () => { draft.uni = cb.checked; if (cb.checked) set(0, draft.tf[key][0]); }; lk.append(cb, el('span', '', tr('cm.ed.uni'))); head.append(lk); }
    const rs = btn('↺', 'cm-rs', () => { draft.tf[key] = [dflt, dflt, dflt]; sync(); preview(); }); rs.title = tr('cm.ed.reset'); rs.setAttribute('aria-label', tr('cm.ed.reset')); head.append(rs); box.append(head);
    AX.forEach(([n, col], i) => {
      const row = el('div', 'cm-axr'), chip = el('i', '', n), rg = el('input'), nm = el('input'); chip.style.background = col;
      rg.type = 'range'; rg.min = String(min); rg.max = String(max); rg.step = String(step); rg.setAttribute('aria-label', title + ' ' + n.toUpperCase()); rg.style.setProperty('--c', col);
      nm.type = 'number'; nm.min = String(min); nm.max = String(max); nm.step = String(step); nm.setAttribute('aria-label', title + ' ' + n.toUpperCase());
      rg.oninput = () => set(i, +rg.value); nm.onchange = () => set(i, +nm.value); rg.ondblclick = () => set(i, dflt);
      row.append(chip, rg, nm); box.append(row); inputs.push([rg, nm]);
    });
    sync(); return box;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tool) setTool(''); });
  // Model dùng nhiều texture: ghép chúng thành một ảnh lớn rồi đổi UV, để phần còn lại chỉ cần một texture
  async function atlasBB(bb) {
    const texs = Array.isArray(bb && bb.textures) ? bb.textures : [], used = new Set();
    for (const e of (bb && bb.elements) || []) if (e && e.type === 'cube' && e.export !== false && e.faces) for (const f of Object.values(e.faces)) if (f && Number.isInteger(f.texture) && texs[f.texture]) used.add(f.texture);
    if (used.size < 2) return bb;
    const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
    const ids = [...used], ims = {}; for (const i of ids) ims[i] = await load(texs[i].source);
    const res = bb.resolution || {}, order = ids.slice().sort((a, b) => ims[b].height - ims[a].height), pos = {}, MAXW = 256; let x = 0, y = 0, rowH = 0, W = 0;
    for (const i of order) { const im = ims[i]; if (x + im.width > MAXW) { x = 0; y += rowH; rowH = 0; } pos[i] = [x, y]; x += im.width; rowH = Math.max(rowH, im.height); W = Math.max(W, x); }
    const H = y + rowH; if (W > MAXW || H > MAXW) throw new Error('cm_tex_dim');
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); for (const i of ids) cx.drawImage(ims[i], pos[i][0], pos[i][1]);
    const out = { ...bb, resolution: { width: W, height: H }, textures: [{ source: cv.toDataURL('image/png'), uv_width: W, uv_height: H }] };
    out.elements = bb.elements.map((e) => { if (!e || !e.faces) return e; const faces = {}; for (const [n, f] of Object.entries(e.faces)) {
      if (!f || !Array.isArray(f.uv) || !used.has(f.texture)) continue; const im = ims[f.texture], t = texs[f.texture], kx = im.width / (+res.width || +t.uv_width || im.width), ky = im.height / (+res.height || +t.uv_height || im.height), [ox, oy] = pos[f.texture];
      faces[n] = { ...f, texture: 0, uv: [f.uv[0] * kx + ox, f.uv[1] * ky + oy, f.uv[2] * kx + ox, f.uv[3] * ky + oy] }; } return { ...e, faces }; });
    return out;
  }
  function cancelDraft() { if (busy) return; draft = null; close = false; setTool(''); say(''); aim(); stage(); renderEditor(); }
  function syncTools() { const on = tab === 'make' && draft && draft.step !== 2; if (!on && tool) setTool(''); const t = $('#cm-tls'); if (t) t.hidden = !on; }
  function renderEditor() {
    syncTools(); const ed = $('#cm-ed'); if (!ed) return; ed.replaceChildren(); const d = draft;
    const fi = el('input'); fi.type = 'file'; fi.accept = '.bbmodel,.json'; fi.hidden = true;
    const take = async (file) => {
      if (!file) return; if (file.size > 400_000) return say(tr('cm.e.cm_tex_big'), true);
      try {
        const r = CosModel.fromBB(await atlasBB(JSON.parse(await file.text()))); if (r.error) return say(errTxt(r.error), true);
        draft = { file: file.name, model: r.model, tex: r.tex, slot: (draft && draft.slot) || guessSlot(r.model), tf: newTf(), uni: true, step: 1, name: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s*-?\s*converted$/i, '').slice(0, 30), desc: '', price: 80 };
        say(''); close = true; stageEl._paint(); aim(); await stage(); renderEditor();
      } catch { say(tr('cm.e.cm_bb'), true); }
    };
    fi.onchange = () => take(fi.files[0]);
    const drop = el('label', 'cm-drop' + (d ? ' has' : '')); drop.append(fi);
    if (d) drop.append(el('b', '', d.file), el('span', '', tr('cm.dropHave', { n: d.model.els.length, w: d.model.w, h: d.model.h })));
    else drop.append(el('b', '', tr('cm.drop')), el('span', '', tr('cm.dropHint')), el('small', '', tr('cm.howto')));
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); };
    ed.append(drop); if (!d) return;
    if (d.step === 2) return editorStep2(ed);
    const sl = el('div', 'cm-sl'), side = el('div'); side.append(el('h4', '', tr('cm.slot')), el('b', 'cm-sn', tr('cm.s.' + d.slot)), el('p', 'cm-hint', tr('cm.a.' + d.slot)));
    sl.append(figure(), side); ed.append(sl);
    ed.append(axes(tr('cm.ed.move'), 'm', -32, 32, 0.25, 0), axes(tr('cm.ed.rotate'), 'r', -180, 180, 1, 0), axes(tr('cm.ed.scale'), 's', 0.1, 4, 0.05, 1, true));
    const act = el('div', 'cm-act2'); act.append(btn(tr('cm.cancel'), 'ghost', cancelDraft), btn(tr('cm.save'), 'solid', () => { d.step = 2; renderEditor(); })); ed.append(act);
  }
  function editorStep2(ed) {
    const d = draft, f = el('div', 'cm-f2'), th = el('div', 'cm-thumb big'), img = el('img', 'cm-img'); img.alt = ''; th.append(img);
    Cosm3D.snapshot('draft-' + Date.now(), d.slot, draftItem().model, d.tex).then((u) => { if (u) img.src = u; });
    const fld = (label, node) => { const w = el('label', 'cm-fl'); w.append(el('span', '', label), node); return w; };
    const name = el('input'); name.maxLength = 30; name.value = d.name; name.oninput = () => (d.name = name.value); name.placeholder = tr('cm.namePh');
    const desc = el('input'); desc.maxLength = 120; desc.value = d.desc; desc.oninput = () => (d.desc = desc.value);
    if (d.paid == null) d.paid = false;
    const pr = el('input'); pr.type = 'number'; pr.min = String(MIN); pr.max = '5000'; pr.value = String(Math.max(MIN, Math.floor(+d.price) || MIN));
    const earn = el('small', 'cm-earn'), prF = fld(tr('cm.price'), pr), modes = el('div', 'cm-modes'), have = () => (coin() ? coin().bal : 0);
    const go2 = btn(tr('cm.submit'), 'solid', async () => {
      if (busy) return; busy = true; go2.disabled = true;
      try { await glory.cosmUpload({ name: d.name, desc: d.desc, slot: d.slot, paid: !!d.paid, price: d.paid ? Math.floor(+pr.value) : 0, model: { ...d.model, tf: d.tf }, tex: d.tex }); draft = null; tab = 'mine'; busy = false; await enterTab(); say(tr('cm.submitted')); return; }
      catch (e) { say(errTxt(e), true); } busy = false; go2.disabled = false;
    });
    const paint = () => {
      modes.replaceChildren();
      for (const [paid, k] of [[false, 'free'], [true, 'paid']]) { const b = el('button', 'cm-mode' + (!!d.paid === paid ? ' on' : '')); b.type = 'button'; b.append(el('b', '', tr('cm.mode.' + k)), el('small', '', tr('cm.mode.' + k + 'Sub', { fee: FEE }))); b.onclick = () => { d.paid = paid; paint(); }; modes.append(b); }
      prF.hidden = !d.paid; const n = Math.floor(+pr.value || 0);
      if (!d.paid) { earn.textContent = tr('cm.freeNote'); earn.className = 'cm-earn'; go2.disabled = false; }
      else if (n < MIN) { earn.textContent = tr('cm.minPrice', { n: MIN }); earn.className = 'cm-earn bad'; go2.disabled = true; }
      else if (have() < FEE) { earn.textContent = tr('cm.feeLow', { fee: FEE, n: have() }); earn.className = 'cm-earn cm-warn'; go2.disabled = true; }
      else { earn.textContent = tr('cm.earn', { n: Math.floor(n * CUT) }) + ' ' + tr('cm.feeOk', { fee: FEE }); earn.className = 'cm-earn'; go2.disabled = false; }
    };
    pr.oninput = () => { d.price = pr.value; paint(); };
    const row = el('div', 'cm-act2 three'); row.append(btn(tr('cm.cancel'), 'ghost', cancelDraft), btn(tr('cm.back'), 'ghost', () => { d.step = 1; renderEditor(); }), go2); paint();
    f.append(th, el('p', 'cm-by', tr('cm.s.' + d.slot) + ' · ' + d.model.els.length + ' ' + tr('cm.cubes')), fld(tr('cm.name'), name), fld(tr('cm.desc'), desc), el('p', 'cm-hint', tr('cm.mode')), modes, prF, earn, row, el('p', 'cm-hint', tr('cm.review')));
    ed.append(f);
  }

  // ---------- Ví Shard: số dư, nạp bằng mã, lịch sử ----------
  function bodyWallet(main) {
    const c = coin() || { bal: 0, topped: 0, earned: 0, spent: 0, log: [] }, root = el('div', 'cm-wallet');
    const w1 = el('div', 'wl-card'), bal = el('div', 'wl-bal', String(c.bal)); bal.append(el('i', '', '◆'));
    w1.append(el('h3', '', tr('w.title')), bal, el('div', 'wl-sub', tr('w.topped') + ': ' + c.topped + ' · ' + tr('w.earned') + ': ' + c.earned + ' · ' + tr('w.spent') + ': ' + c.spent), el('p', 'wl-sub', tr('w.what')));
    const w2 = el('div', 'wl-card'), inp = el('input'), out = el('p', 'wl-msg'); inp.maxLength = 20; inp.placeholder = tr('w.code'); inp.autocomplete = 'off'; inp.spellcheck = false;
    const go = btn(tr('w.redeem'), 'solid', async () => {
      const code = inp.value.trim(); if (!code || busy) return; busy = true; go.disabled = true; out.className = 'wl-msg'; out.textContent = '';
      try { const r = await glory.shardRedeem(code); try { SO = await glory.socialState(); } catch {} busy = false; render(); say(tr('w.ok', { n: r.amount })); return; }
      catch (e) { const m = /co_([a-z_]{3,20})/.exec(String((e && (e.code || e.message)) || e)), t = m ? tr('w.e.' + m[1]) : ''; out.textContent = !t || t.startsWith('w.e.') ? tr('w.e.fail') : t; out.className = 'wl-msg bad'; }
      busy = false; go.disabled = false;
    });
    inp.onkeydown = (e) => { if (e.key === 'Enter') go.onclick(); };
    const row = el('div', 'wl-row'); row.append(inp, go); w2.append(el('h3', '', tr('w.topup')), el('p', 'wl-sub', tr('w.topupHint')), row, out);
    const w3 = el('div', 'wl-card wl-log'); w3.append(el('h3', '', tr('w.history')));
    for (const x of c.log) { const r = el('div'); r.append(el('span', '', tr('w.l.' + x.k) + (x.n && x.k !== 'topup' && x.k !== 'grant' ? ': ' + x.n : '') + ' · ' + new Date(x.t).toLocaleDateString()), el('b', x.a > 0 ? 'pos' : 'neg', (x.a > 0 ? '+' : '') + x.a)); w3.append(r); }
    if (!c.log.length) w3.append(el('span', 'wl-sub', tr('w.noLog')));
    root.append(w1, w2, w3); main.append(root);
  }

  // ---------- Khung trang ----------
  async function enterTab() { if (tab === 'mine') await loadMine(); if (tab === 'market') await Promise.all([loadMarket(), loadMine()]); if (tab === 'make') { sel = null; close = !!draft; } else if (!sel) close = false; render(); }
  function render() {
    page.replaceChildren(); if (!stageEl) buildStage();
    const head = el('header', 'cm-top'); head.append(Object.assign(el('h2', '', tr('cm.title')), { title: tr('cm.hint', { n: MIN }) }));
    if (!SO || !SO.configured) { page.append(head, el('p', 'cm-hint pad', tr('sh.nosrv'))); return; }
    if (!coin()) { page.append(head, Object.assign(window.gloryNeed ? window.gloryNeed(SO, window.cosmOpen) : el('p', 'cm-hint pad', tr('sh.need')), { className: 'cm-need' })); return; }
    const tabs = el('nav', 'cm-tabs'); for (const [k, l] of [['market', 'cm.t.market'], ['mine', 'cm.t.mine'], ['make', 'cm.t.make'], ['wallet', 'cm.t.wallet']]) tabs.append(btn(tr(l), k === tab ? 'on' : '', async () => { tab = k; await enterTab(); }));
    const bal = el('div', 'cm-bal'); bal.append(el('b', '', String(coin().bal)), el('i', '', '◆')); bal.title = tr('cm.t.wallet'); bal.onclick = async () => { tab = 'wallet'; await enterTab(); };
    head.append(tabs, Object.assign(el('p', 'cm-msg'), { id: 'cm-msg', hidden: true }), bal);
    const wrap = el('div', 'cm-wrap ' + tab), main = el('div', 'cm-main');
    if (tab === 'make') { main.id = 'cm-ed'; main.classList.add('cm-ed'); } else (tab === 'market' ? bodyMarket : tab === 'wallet' ? bodyWallet : bodyMine)(main);
    wrap.append(stageEl, main); page.append(head, wrap);
    stageEl._paint(); ensureView(); aim(); stage(); renderDetail(); paintNote(); if (tab === 'make') renderEditor(); else syncTools();
  }
  async function refresh() { try { SO = await glory.socialState(); } catch {} await Promise.all([loadMine(), loadMarket()]); if (sel && !mine.owned.some((o) => o.id === sel.id) && !market.items.some((i) => i.id === sel.id)) sel = null; render(); }
  window.cosmOpen = async () => { if (window.__cmWallet) { tab = 'wallet'; window.__cmWallet = false; } try { SO = await glory.socialState(); } catch {} if (coin()) { await Promise.all([loadMine(), loadMarket()]); } render(); if (view) view.start(); loadSkin(); };
  setInterval(() => { if (view && page.hidden) view.stop(); }, 1500);
  if (glory.onSocial) glory.onSocial((v) => { SO = v; });
  if (langHooks) langHooks.push(() => { if (view) view.destroy(); view = null; stageEl = null; if (!page.hidden) render(); });
})();
