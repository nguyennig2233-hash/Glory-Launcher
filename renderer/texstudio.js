// Texture Studio: vẽ lại từng pixel của mọi texture trong game (kiếm, item, khối, hotbar, menu, logo Minecraft, nền menu, bàn chế tạo, rương...),
// lưu thành pack, xuất / nhập file .zip (resource pack chuẩn), tự bật pack khi bấm Chơi. Công cụ vẽ dùng chung PaintKit với trình vẽ Skin / Cape.
(() => {
  'use strict';
  const page = $('#page-tex'); if (!page) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errKey = (e) => { const m = /tx_[a-z_]+/.exec(String((e && e.message) || e)); return m ? m[0] : 'tx_fail'; };
  const errTxt = (e) => { const k = errKey(e), t = tr('tx.e.' + k.slice(3)); return t.startsWith('tx.e.') ? tr('tx.e.fail') : t; };
  const b64 = (cv) => cv.toDataURL('image/png').split(',')[1];
  const loadImg = (uri) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri; });

  // Nhóm "nổi bật": khớp theo đường dẫn nên đúng với mọi phiên bản (bản cũ dùng widgets.png / icons.png, bản mới dùng sprites/)
  const FEATURED = [
    ['tx.f.logo', /^textures\/gui\/title\/(minecraft|edition)\.png$/],
    ['tx.f.pano', /^textures\/gui\/title\/background\/panorama_\d\.png$/],
    ['tx.f.bg', /^textures\/gui\/(menu_background|options_background|light_dirt_background|menu_list_background|header_separator|footer_separator|inworld_[a-z_]+)\.png$/],
    ['tx.f.hotbar', /^textures\/gui\/(sprites\/hud\/hotbar[a-z_]*|widgets)\.png$/],
    ['tx.f.btn', /^textures\/gui\/sprites\/widget\/(button|button_highlighted|button_disabled|slider[a-z_]*|text_field[a-z_]*)\.png$/],
    ['tx.f.inv', /^textures\/gui\/container\/(inventory|crafting_table|furnace|blast_furnace|smoker|generic_54|shulker_box|anvil|enchanting_table|brewing_stand|beacon|grindstone|smithing|stonecutter|loom|cartography_table|hopper|dispenser|villager2|horse)\.png$/],
    ['tx.f.hud', /^textures\/gui\/(icons|sprites\/hud\/(crosshair|heart\/[a-z_]+|food_[a-z_]+|armor_[a-z_]+|experience_bar_[a-z_]+|jumpbar_[a-z_]+))\.png$/],
    ['tx.f.tools', /^textures\/item\/(wooden|stone|iron|golden|diamond|netherite)_(sword|pickaxe|axe|shovel|hoe)\.png$|^textures\/item\/(bow|shield|trident|crossbow|fishing_rod|golden_apple|ender_pearl|totem_of_undying)\.png$/],
  ];
  const groupOf = (rel) => { const p = rel.split('/'); return p[1] === 'gui' && p[2] === 'sprites' && p.length > 4 ? p.slice(1, 4).join('/') : p.length > 3 ? p.slice(1, 3).join('/') : p[1]; };
  const short = (rel) => rel.replace(/^textures\//, '').replace(/\.png$/, '');

  const S0 = { ver: '', packs: [], active: '', limit: 3, vip: false, id: '', catalog: null, groups: null, own: new Set(), group: 'f', q: '', onlyOwn: false, shown: 0, list: [], cur: null };
  const thumbs = new Map();   // rel -> dataURL (cache theo pack + phiên bản)
  let msgT = 0, loading = false;
  const say = (t, bad) => { const m = $('#tx-msg'); if (!m) return; m.textContent = t || ''; m.className = 'tx-msg' + (bad ? ' bad' : ''); clearTimeout(msgT); if (t) msgT = setTimeout(() => (m.textContent = ''), 7000); };

  // ---------- Khung trang ----------
  const head = el('div', 'tx-head'), title = el('h2'), hint = el('p', 'hint');
  const hl = el('div'); hl.append(title, hint); head.append(hl);
  const bar = el('div', 'tx-bar');
  const packSel = el('select', 'tx-pack'), bNew = btn('', 'ghost'), bRen = btn('', 'ghost'), bDel = btn('', 'ghost'), bImp = btn('', 'ghost'), bExp = btn('', 'solid'), bDir = btn('', 'ghost');
  const nameRow = el('div', 'tx-namerow'), nameIn = el('input'); nameIn.type = 'text'; nameIn.maxLength = 40; nameIn.autocomplete = 'off';
  const nameOk = btn('', 'solid'), nameNo = btn('', 'ghost'); nameRow.append(nameIn, nameOk, nameNo); nameRow.hidden = true;
  const actLab = el('label', 'tx-act'), actC = el('input'); actC.type = 'checkbox'; const actT = el('bdi'); actLab.append(actC, actT);
  bar.append(packSel, bNew, bRen, bDel, bImp, bExp, bDir, actLab);
  const msg = el('p', 'tx-msg'); msg.id = 'tx-msg';
  const info = el('p', 'tx-info');
  const main = el('div', 'tx-main');

  // --- trái: duyệt texture ---
  const left = el('div', 'tx-left');
  const fbar = el('div', 'tx-fbar'), grpSel = el('select'), q = el('input'); q.type = 'search'; q.autocomplete = 'off';
  const ownLab = el('label', 'tx-chk'), ownC = el('input'); ownC.type = 'checkbox'; const ownT = el('bdi'); ownLab.append(ownC, ownT);
  fbar.append(grpSel, q, ownLab);
  const grid = el('div', 'tx-grid'), more = btn('', 'ghost tx-more'), gnote = el('p', 'hint tx-gnote');
  left.append(fbar, grid, more, gnote);

  // --- phải: trình vẽ ---
  const right = el('div', 'tx-right'), edEmpty = el('div', 'tx-empty'), ed = el('div', 'tx-ed'); ed.hidden = true;
  const tabsEl = el('div', 'tx-tabs'), tabDraw = btn('', 'on'), tabPv = btn('', ''), pvHost = el('div', 'tx-pv'); pvHost.hidden = true; tabsEl.append(tabDraw, tabPv);
  right.append(tabsEl, edEmpty, ed, pvHost);
  let tabNow = 'draw';
  function showTab(k) {
    tabNow = k; tabDraw.classList.toggle('on', k === 'draw'); tabPv.classList.toggle('on', k === 'pv'); pvHost.hidden = k !== 'pv';
    edEmpty.hidden = k !== 'draw' || !!S0.cur; ed.hidden = k !== 'draw' || !S0.cur;
    if (k === 'pv') API.fire();
    Object.entries(extraTabs).forEach(([key, x]) => { x.host.hidden = key !== k; x.btn.classList.toggle('on', key === k); });
    if (extraTabs[k] && extraTabs[k].show) extraTabs[k].show();
  }
  const extraTabs = {};
  tabDraw.onclick = () => showTab('draw'); tabPv.onclick = () => (dirty ? save() : Promise.resolve()).then(() => showTab('pv'));
  main.append(left, right);
  page.replaceChildren(head, bar, nameRow, msg, info, main);

  // ---------- Trình vẽ ----------
  // Cache ảnh dùng cho xem trước: rel -> canvas / ảnh (false = không có trong phiên bản này)
  const imgCache = new Map();
  function clearCaches() { thumbs.clear(); imgCache.clear(); }
  const API = window.TexStudioAPI = {
    listeners: [], fire() { this.listeners.forEach((f) => f()); },
    onChange(f) { this.listeners.push(f); },
    isOpen: () => !page.hidden && tabNow === 'pv',
    addTab(key, label, hostEl, show) {
      const b = btn('', '', () => (dirty ? save() : Promise.resolve()).then(() => showTab(key))); hostEl.hidden = true; right.append(hostEl); tabsEl.append(b); extraTabs[key] = { btn: b, host: hostEl, label, show }; b.textContent = label();
    },
    err: (e) => errTxt(e), say: (t, bad) => say(t, bad), vanilla: async (rels) => { const got = await glory.texGet('', S0.ver, rels), out = new Map(); for (const r of rels) out.set(r, got[r] ? await loadImg('data:image/png;base64,' + got[r].png) : null); return out; },
    async put(rel, canvas) {                                              // ghi một texture vào pack (dùng cho công cụ Ảnh)
      if (dirty) await save(); if (!(await ensurePack())) throw new Error('tx_pack');
      await glory.texSave(S0.id, S0.ver, rel, b64(canvas)); S0.own.add(rel); thumbs.delete(rel);
      const cc = document.createElement('canvas'); cc.width = canvas.width; cc.height = canvas.height; cc.getContext('2d').drawImage(canvas, 0, 0); imgCache.set(rel, cc);
      if (S0.cur === rel) { W = canvas.width; H = canvas.height; undo = []; redo = []; sizeCanvas(); tg.clearRect(0, 0, W, H); tg.drawImage(canvas, 0, 0); zoom = fitZoom(); setZoom(zoom); resetBtn.disabled = false; }
      markOwn(rel, true); renderThumbOf(rel, true); paintInfo(); API.fire();
    },
    ver: () => S0.ver, id: () => S0.id, cur: () => S0.cur, catalog: () => new Set(S0.catalog || []),
    open: (rel) => { showTab('draw'); return openTex(rel); },
    async images(rels) {
      const need = rels.filter((r) => !imgCache.has(r) && r !== S0.cur);
      for (let i = 0; i < need.length; i += 40) {
        const part = need.slice(i, i + 40); let got = {}; try { got = await glory.texGet(S0.id, S0.ver, part); } catch {}
        await Promise.all(part.map(async (r) => { if (got[r]) { try { imgCache.set(r, await loadImg('data:image/png;base64,' + got[r].png)); } catch { imgCache.set(r, false); } } else imgCache.set(r, false); }));
      }
      const out = new Map(); rels.forEach((r) => out.set(r, r === S0.cur ? tex : imgCache.get(r) || null)); return out;
    },
  };
  const tex = el('canvas'), tg = tex.getContext('2d', { willReadFrequently: true });
  const view = el('canvas', 'tx-view'), vg = view.getContext('2d'), over = el('canvas', 'tx-over'), og = over.getContext('2d');
  const wrap = el('div', 'tx-wrap'), stage = el('div', 'tx-stage'); stage.append(view, over); wrap.append(stage);
  let W = 16, H = 16, zoom = 16, tool = 'pen', color = '#ffbe2e', brush = 1, sym = false, lockA = false, grid1 = true, showOrig = false, orig = null;
  let undo = [], redo = [], drawing = false, last = null, stroke = null, saveT = 0, dirty = false, raf = 0;
  const snap = () => tg.getImageData(0, 0, W, H);
  const push = () => { undo.push(snap()); if (undo.length > 60) undo.shift(); redo.length = 0; };
  const cell = () => zoom;
  function sizeCanvas() {
    tex.width = W; tex.height = H; view.width = W * zoom; view.height = H * zoom; over.width = view.width; over.height = view.height;
    stage.style.width = view.width + 'px'; stage.style.height = view.height + 'px';
  }
  function render() {
    vg.imageSmoothingEnabled = false; const c = cell(), ck = Math.max(4, Math.min(c, 8));
    for (let y = 0; y < view.height; y += ck) for (let x = 0; x < view.width; x += ck) { vg.fillStyle = ((x / ck + y / ck) & 1) ? '#26262c' : '#1d1d22'; vg.fillRect(x, y, ck, ck); }
    vg.drawImage(showOrig && orig ? orig : tex, 0, 0, view.width, view.height);
    og.clearRect(0, 0, over.width, over.height);
    if (grid1 && c >= 6) { og.fillStyle = 'rgba(255,255,255,.14)'; for (let x = 1; x < W; x++) og.fillRect(x * c, 0, 1, over.height); for (let y = 1; y < H; y++) og.fillRect(0, y * c, over.width, 1); }
    if (sym) { og.fillStyle = 'rgba(255,190,46,.55)'; og.fillRect(Math.floor((W * c) / 2), 0, 1, over.height); }
    paintPreview();
  }
  const redraw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
  const hex2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function put(x, y, erase) { if (x < 0 || y < 0 || x >= W || y >= H) return; if (erase) tg.clearRect(x, y, 1, 1); else { if (lockA && !tg.getImageData(x, y, 1, 1).data[3]) return; tg.fillStyle = color; tg.clearRect(x, y, 1, 1); tg.fillRect(x, y, 1, 1); } }
  function stamp(x, y, erase) { for (let dy = 0; dy < brush; dy++) for (let dx = 0; dx < brush; dx++) { put(x + dx, y + dy, erase); if (sym) put(W - 1 - (x + dx), y + dy, erase); } }
  function line(a, b, erase) {
    let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { stamp(x0, y0, erase); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  function fill(x, y) {
    const img = tg.getImageData(0, 0, W, H), d = img.data, i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], c = [...hex2(color), 255];
    if (t.every((v, i) => v === c[i])) return;
    const same = (i) => d[i] === t[0] && d[i + 1] === t[1] && d[i + 2] === t[2] && d[i + 3] === t[3], st = [[x, y]];
    while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px >= W || py >= H) continue; const i = (py * W + px) * 4; if (!same(i)) continue; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); }
    tg.putImageData(img, 0, 0);
  }
  let pkLab = null;
  function setColor(h) { color = h; colorIn.value = h; if (pkLab) pkLab.syncColor(); }
  function selectTool(id) { tool = id; Object.entries(toolBtns).forEach(([k2, x]) => x.classList.toggle('on', k2 === id)); if (pkLab) pkLab.sync(id); }
  const strokeMirror = (x, y) => [[W - 1 - x, y]];
  const mkStroke = () => new PK.Stroke({ tool, ctx: tg, W, H, color, color2: PK.color2, size: brush, stamp: PK.stamp, regions: [], keepAlpha: lockA, mirror: sym ? strokeMirror : null });
  const pos = (e) => { const r = view.getBoundingClientRect(); return [Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) / r.width * W))), Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) / r.height * H)))]; };
  view.addEventListener('pointerdown', (e) => {
    if (!S0.cur || showOrig) return; e.preventDefault(); const p = pos(e);
    if (tool === 'pick') { const d = tg.getImageData(p[0], p[1], 1, 1).data; if (d[3]) setColor('#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')); return; }
    push(); PK.addRecent(color);
    if (PK.isExt(tool)) { view.setPointerCapture(e.pointerId); drawing = true; stroke = mkStroke(); stroke.down(p[0], p[1]); redraw(); return; }
    if (tool === 'fill') { fill(p[0], p[1]); redraw(); changed(); return; }
    view.setPointerCapture(e.pointerId); drawing = true; last = p; stamp(p[0], p[1], tool === 'eraser'); redraw();
  });
  view.addEventListener('pointermove', (e) => { if (!drawing) return; const p = pos(e); if (stroke) { stroke.move(p[0], p[1], e.shiftKey); redraw(); return; } if (last && (p[0] !== last[0] || p[1] !== last[1])) { line(last, p, tool === 'eraser'); last = p; redraw(); } });
  const up = () => { if (!drawing) return; drawing = false; last = null; stroke = null; changed(); };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  wrap.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zoom + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });
  function setZoom(z) { zoom = Math.max(1, Math.min(48, Math.round(z))); zoomR.value = String(zoom); view.width = W * zoom; view.height = H * zoom; over.width = view.width; over.height = view.height; stage.style.width = view.width + 'px'; stage.style.height = view.height + 'px'; render(); }
  const fitZoom = () => Math.max(1, Math.min(32, Math.floor(Math.min(560 / W, 460 / H))));

  // ---------- Lưu tự động ----------
  const state = el('span', 'tx-state');
  function changed() { dirty = true; state.textContent = tr('tx.saving'); state.className = 'tx-state wait'; clearTimeout(saveT); saveT = setTimeout(save, 700); renderThumbOf(S0.cur); API.fire(); }
  async function save() {
    clearTimeout(saveT); if (!dirty || !S0.cur || !S0.id) return; const rel = S0.cur; dirty = false;
    try { await glory.texSave(S0.id, S0.ver, rel, b64(tex)); S0.own.add(rel); thumbs.set(rel, tex.toDataURL('image/png')); { const cc = document.createElement('canvas'); cc.width = tex.width; cc.height = tex.height; cc.getContext('2d').drawImage(tex, 0, 0); imgCache.set(rel, cc); } state.textContent = tr('tx.saved'); state.className = 'tx-state ok'; markOwn(rel, true); if (S0.cur === rel) resetBtn.disabled = false; paintInfo(); }
    catch (e) { dirty = true; state.textContent = ''; say(errTxt(e), true); }
  }

  async function ensurePack() {
    if (S0.id) return true;
    try { const id = await glory.texCreate(tr('tx.defName')); await refresh(id); await glory.texActivate(id); await refresh(id); return true; } catch (e) { say(errTxt(e), true); return false; }
  }
  async function openTex(rel) {
    if (dirty) await save();
    if (!(await ensurePack())) return;
    let got; try { got = await glory.texGet(S0.id, S0.ver, [rel]); } catch (e) { say(errTxt(e), true); return; }
    const t = got[rel]; if (!t) { say(tr('tx.e.fail'), true); return; }
    const im = await loadImg('data:image/png;base64,' + t.png);
    S0.cur = rel; W = im.naturalWidth; H = im.naturalHeight; undo = []; redo = []; dirty = false; showOrig = false; origBtn.classList.remove('on');
    sizeCanvas(); tg.clearRect(0, 0, W, H); tg.drawImage(im, 0, 0); zoom = fitZoom(); zoomR.value = String(zoom);
    orig = null; if (t.own) { glory.texGet('', S0.ver, [rel]).then(async (o) => { if (o[rel] && S0.cur === rel) orig = await loadImg('data:image/png;base64,' + o[rel].png); }).catch(() => {}); } else orig = tex;
    showTab('draw'); curName.textContent = short(rel); animNote.hidden = !(H > W && H % W === 0 && H / W >= 2);
    state.textContent = t.own ? tr('tx.saved') : ''; state.className = 'tx-state ok'; setZoom(zoom);
    grid.querySelectorAll('.tx-th.sel').forEach((x) => x.classList.remove('sel')); const c = grid.querySelector(`[data-rel="${CSS.escape(rel)}"]`); if (c) c.classList.add('sel');
    resetBtn.disabled = !S0.own.has(rel);
  }

  // ---------- Điều khiển trình vẽ ----------
  const colorIn = el('input'); colorIn.type = 'color'; colorIn.value = color; colorIn.oninput = () => setColor(colorIn.value);
  const toolBtns = {}, tools = el('div', 'cg-tools');
  [['pen', '✏️'], ['eraser', '🧽'], ['fill', '🪣'], ['pick', '💧']].forEach(([id, ic]) => { const b = btn(ic, 'tool' + (id === tool ? ' on' : ''), () => selectTool(id)); toolBtns[id] = b; tools.append(b); });
  const brushSel = el('select'); [1, 2, 3, 4].forEach((n) => { const o = el('option', '', n + ' px'); o.value = n; brushSel.append(o); }); brushSel.onchange = () => (brush = +brushSel.value);
  const zoomR = el('input'); zoomR.type = 'range'; zoomR.min = 1; zoomR.max = 48; zoomR.value = zoom; zoomR.oninput = () => setZoom(+zoomR.value);
  const lab = (inp, key) => { const l = el('label', 'cg-chk'); const s = el('bdi'); s.dataset.k = key; l.append(inp, s); return l; };
  const symC = el('input'); symC.type = 'checkbox'; symC.onchange = () => { sym = symC.checked; render(); };
  const lockC = el('input'); lockC.type = 'checkbox'; lockC.onchange = () => (lockA = lockC.checked);
  const gridC = el('input'); gridC.type = 'checkbox'; gridC.checked = true; gridC.onchange = () => { grid1 = gridC.checked; render(); };
  const bUndo = btn('', 'ghost', () => { if (!undo.length) return; redo.push(snap()); tg.putImageData(undo.pop(), 0, 0); redraw(); changed(); });
  const bRedo = btn('', 'ghost', () => { if (!redo.length) return; undo.push(snap()); tg.putImageData(redo.pop(), 0, 0); redraw(); changed(); });
  const bClear = btn('', 'ghost', () => { push(); tg.clearRect(0, 0, W, H); redraw(); changed(); });
  const origBtn = btn('', 'ghost', () => { showOrig = !showOrig; origBtn.classList.toggle('on', showOrig); render(); });
  const resetBtn = btn('', 'ghost', async () => {
    if (!S0.cur || !S0.own.has(S0.cur)) return; if (!confirm(tr('tx.resetAsk', { n: short(S0.cur) }))) return;
    try { await glory.texReset(S0.id, S0.cur); S0.own.delete(S0.cur); thumbs.delete(S0.cur); imgCache.delete(S0.cur); markOwn(S0.cur, false); const rel = S0.cur; S0.cur = null; await openTex(rel); renderThumbOf(rel, true); paintInfo(); say(tr('tx.resetDone')); } catch (e) { say(errTxt(e), true); }
  });
  const file = el('input'); file.type = 'file'; file.accept = 'image/png,image/webp,image/jpeg,image/gif,image/bmp'; file.hidden = true;
  const bPng = btn('', 'ghost', () => file.click());
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f || !S0.cur) return;
    try {
      const bmp = await createImageBitmap(f); if (bmp.width > 2048 || bmp.height > 2048) { say(tr('tx.e.png'), true); return; }
      push(); const resized = bmp.width !== W || bmp.height !== H; W = bmp.width; H = bmp.height; sizeCanvas(); tg.clearRect(0, 0, W, H); tg.drawImage(bmp, 0, 0); zoom = fitZoom(); setZoom(zoom); changed();
      if (resized) say(tr('tx.sizeWarn'), true);
    } catch { say(tr('tx.e.png'), true); }
  };
  const bSavePng = btn('', 'ghost', () => { if (!S0.cur) return; const a = document.createElement('a'); a.download = S0.cur.split('/').pop(); a.href = tex.toDataURL('image/png'); a.click(); });
  const curName = el('b', 'tx-curname'), animNote = el('p', 'hint small'); animNote.hidden = true;
  const labHost = el('div', 'cg-lab');
  const preview = el('canvas', 'tx-prev'); preview.width = 64; preview.height = 64;
  function paintPreview() { const g = preview.getContext('2d'); g.clearRect(0, 0, 64, 64); g.imageSmoothingEnabled = false; const s = Math.min(64 / W, 64 / H), w = W * s, h = H * s; g.drawImage(tex, (64 - w) / 2, (64 - h) / 2, w, h); }
  const r1 = el('div', 'cg-row'); r1.append(tools, colorIn, brushSel);
  const r2 = el('div', 'cg-row'); r2.append(lab(symC, 'tx.sym'), lab(lockC, 'tx.lockA'), lab(gridC, 'tx.grid'));
  const r3 = el('div', 'cg-row'); r3.append(bUndo, bRedo, bClear, origBtn, resetBtn);
  const r4 = el('div', 'cg-row'); r4.append(bPng, bSavePng, file);
  const zrow = el('div', 'cg-row tx-zoom'); const zl = el('span', 'mute'); zrow.append(zl, zoomR, preview);
  const topRow = el('div', 'tx-edtop'); topRow.append(curName, state);
  ed.append(topRow, animNote, wrap, zrow, r1, labHost, r2, r3, r4);
  const tip = el('p', 'hint small'); ed.append(tip);
  pkLab = PK.mountLab(labHost, { ctx: () => tg, W: () => W, H: () => H, push, redraw: () => { redraw(); changed(); }, setTool: selectTool, getColor: () => color, setColor, parts: () => [] });
  pkLab.sync(tool);
  PK.bindKeys({
    active: () => !page.hidden && !ed.hidden, setTool: selectTool,
    size: (dv) => { brush = Math.max(1, Math.min(4, brush + dv)); brushSel.value = String(brush); },
    swap: () => { const a = color; setColor(PK.color2); PK.color2 = a; pkLab.syncColor(); },
    undo: () => bUndo.click(), redo: () => bRedo.click(),
  });

  // ---------- Duyệt texture ----------
  const PAGE = 90;
  function buildGroups() {
    const cat = S0.catalog || [], g = new Map();
    for (const r of cat) { const k = groupOf(r); g.set(k, (g.get(k) || 0) + 1); }
    S0.groups = [...g.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    S0.feat = FEATURED.map(([k, re]) => [k, cat.filter((r) => re.test(r))]).filter((x) => x[1].length);
    grpSel.replaceChildren();
    const add = (v, t) => { const o = el('option', '', t); o.value = v; grpSel.append(o); };
    add('f', tr('tx.featured')); add('*', `${tr('tx.all')} (${cat.length})`);
    S0.groups.forEach(([k, n]) => add('g:' + k, `${k} (${n})`));
    grpSel.value = S0.group = S0.feat.length ? 'f' : '*';
  }
  function filtered() {
    const cat = S0.catalog || [], ql = S0.q.trim().toLowerCase(); let list;
    if (S0.group === 'f' && !ql) list = S0.feat.flatMap((x) => x[1]);
    else if (S0.group === 'f' || S0.group === '*') list = cat; else { const g = S0.group.slice(2); list = cat.filter((r) => groupOf(r) === g); }
    if (ql) list = list.filter((r) => r.toLowerCase().includes(ql));
    if (S0.onlyOwn) list = list.filter((r) => S0.own.has(r));
    return list;
  }
  function drawGrid(reset = true) {
    if (reset) { grid.replaceChildren(); S0.list = filtered(); S0.shown = 0; }
    const feat = S0.group === 'f' && !S0.q.trim() && !S0.onlyOwn;
    const next = S0.list.slice(S0.shown, S0.shown + PAGE); S0.shown += next.length;
    let lastFeat = '';
    next.forEach((rel) => {
      if (feat) { const f = S0.feat.find((x) => x[1].includes(rel)); if (f && f[0] !== lastFeat && !grid.querySelector(`[data-f="${f[0]}"]`)) { const h = el('h4', 'tx-fh', tr(f[0])); h.dataset.f = f[0]; grid.append(h); } lastFeat = f ? f[0] : ''; }
      const c = el('button', 'tx-th'); c.type = 'button'; c.dataset.rel = rel; c.title = short(rel);
      const cv = el('canvas'); cv.width = 48; cv.height = 48; const dot = el('i'); dot.hidden = !S0.own.has(rel); const nm = el('span', '', rel.split('/').pop().replace(/\.png$/, ''));
      c.append(cv, dot, nm); c.onclick = () => openTex(rel); if (S0.cur === rel) c.classList.add('sel'); grid.append(c);
    });
    more.hidden = S0.shown >= S0.list.length; more.textContent = tr('tx.more', { n: S0.list.length - S0.shown });
    gnote.textContent = S0.list.length ? '' : tr('tx.none'); fillThumbs(next);
  }
  async function fillThumbs(rels) {
    const need = rels.filter((r) => !thumbs.has(r));
    for (let i = 0; i < need.length; i += 40) {
      const part = need.slice(i, i + 40); let got = {}; try { got = await glory.texGet(S0.id, S0.ver, part); } catch { break; }
      for (const r of part) if (got[r]) thumbs.set(r, 'data:image/png;base64,' + got[r].png);
      part.forEach((r) => renderThumbOf(r));
    }
    rels.forEach((r) => renderThumbOf(r));
  }
  function renderThumbOf(rel, force) {
    const c = grid.querySelector(`[data-rel="${CSS.escape(rel || '')}"] canvas`); if (!c) return;
    const uri = thumbs.get(rel); if (!uri && !(S0.cur === rel)) return;
    const g = c.getContext('2d'); g.clearRect(0, 0, 48, 48); g.imageSmoothingEnabled = false;
    const draw = (im, w, h) => { const s = Math.min(48 / w, 48 / h), dw = w * s, dh = h * s; g.drawImage(im, (48 - dw) / 2, (48 - dh) / 2, dw, dh); };
    if (S0.cur === rel && !force) draw(tex, W, H); else loadImg(uri).then((im) => { g.clearRect(0, 0, 48, 48); draw(im, im.naturalWidth, im.naturalHeight); }).catch(() => {});
  }
  function markOwn(rel, on) { const d = grid.querySelector(`[data-rel="${CSS.escape(rel)}"] i`); if (d) d.hidden = !on; }
  more.onclick = () => drawGrid(false);
  grpSel.onchange = () => { S0.group = grpSel.value; drawGrid(); };
  let qT = 0; q.oninput = () => { clearTimeout(qT); qT = setTimeout(() => { S0.q = q.value; drawGrid(); }, 200); };
  ownC.onchange = () => { S0.onlyOwn = ownC.checked; drawGrid(); };

  // ---------- Pack ----------
  const curPack = () => S0.packs.find((p) => p.id === S0.id);
  function paintPacks() {
    packSel.replaceChildren();
    S0.packs.forEach((p) => { const o = el('option', '', `${p.id === S0.active ? '● ' : ''}${p.name} · ${p.count}`); o.value = p.id; packSel.append(o); });
    if (!S0.packs.length) { const o = el('option', '', tr('tx.noPack')); o.value = ''; packSel.append(o); }
    packSel.value = S0.id || ''; bRen.disabled = bDel.disabled = bExp.disabled = !S0.id; actC.disabled = !S0.id; actC.checked = !!S0.id && S0.active === S0.id;
    bNew.disabled = S0.packs.length >= S0.limit; bNew.title = bNew.disabled ? tr(S0.vip ? 'tx.e.max' : 'tx.e.max_free') : '';
  }
  function paintInfo() { const p = curPack(); info.textContent = tr('tx.info', { v: S0.ver, n: S0.own.size, p: S0.packs.length, m: S0.limit }) + (p && S0.active === p.id ? ' · ' + tr('tx.activeOn') : ''); const pp = curPack(); if (pp) pp.count = S0.own.size; paintPacks(); }
  async function refresh(keepId) {
    const st = await glory.texState(); Object.assign(S0, { ver: st.ver, packs: st.packs, active: st.active, limit: st.limit, vip: st.vip });
    S0.id = st.packs.some((p) => p.id === (keepId || S0.id)) ? (keepId || S0.id) : (st.packs.find((p) => p.id === st.active) || st.packs[0] || {}).id || '';
    S0.own = new Set(S0.id ? await glory.texOverrides(S0.id) : []); paintPacks(); paintInfo();
  }
  async function loadCatalog() {
    if (loading) return; loading = true; edEmpty.textContent = tr('tx.loading'); gnote.textContent = tr('tx.loading');
    try { S0.catalog = await glory.texCatalog(S0.ver); buildGroups(); drawGrid(); edEmpty.textContent = tr('tx.pick'); }
    catch (e) { S0.catalog = null; gnote.textContent = errTxt(e); edEmpty.textContent = errTxt(e); }
    finally { loading = false; }
  }
  packSel.onchange = async () => { if (dirty) await save(); clearCaches(); S0.cur = null; showTab(tabNow); await refresh(packSel.value); drawGrid(); };
  actC.onchange = async () => { try { await glory.texActivate(actC.checked ? S0.id : ''); await refresh(S0.id); say(actC.checked ? tr('tx.activated') : tr('tx.deactivated')); } catch (e) { say(errTxt(e), true); actC.checked = !actC.checked; } };
  let nameMode = '';
  const askName = (mode) => { nameMode = mode; nameRow.hidden = false; nameIn.value = mode === 'ren' ? (curPack() || {}).name || '' : ''; nameIn.placeholder = tr('tx.name'); nameIn.focus(); nameIn.select(); };
  bNew.onclick = () => askName('new'); bRen.onclick = () => askName('ren'); nameNo.onclick = () => (nameRow.hidden = true);
  nameIn.onkeydown = (e) => { if (e.key === 'Enter') nameOk.click(); else if (e.key === 'Escape') nameNo.click(); };
  nameOk.onclick = async () => {
    const n = nameIn.value.trim() || tr('tx.defName'); nameRow.hidden = true;
    try {
      if (nameMode === 'new') { if (dirty) await save(); const id = await glory.texCreate(n); clearCaches(); S0.cur = null; showTab(tabNow); await refresh(id); drawGrid(); }
      else { await glory.texRename(S0.id, n); await refresh(S0.id); }
    } catch (e) { say(errTxt(e), true); }
  };
  let delT = 0;
  bDel.onclick = async () => {
    if (!S0.id) return;
    if (!bDel.classList.contains('arm')) { bDel.classList.add('arm'); bDel.textContent = tr('tx.delSure'); clearTimeout(delT); delT = setTimeout(() => { bDel.classList.remove('arm'); bDel.textContent = tr('tx.delete'); }, 3500); return; }
    bDel.classList.remove('arm'); bDel.textContent = tr('tx.delete');
    try { await glory.texRemove(S0.id); clearCaches(); S0.cur = null; showTab(tabNow); S0.id = ''; await refresh(''); drawGrid(); say(tr('tx.deleted')); } catch (e) { say(errTxt(e), true); }
  };
  bExp.onclick = async () => { if (dirty) await save(); try { const r = await glory.texExport(S0.id, S0.ver); if (r) say(tr('tx.exported', { n: r.count })); } catch (e) { say(errTxt(e), true); } };
  bImp.onclick = async () => {
    try { const r = await glory.texImport(); if (!r) return; clearCaches(); S0.cur = null; showTab(tabNow); await refresh(r.id); drawGrid(); say(tr('tx.imported', { n: r.count, name: r.name })); } catch (e) { say(errTxt(e), true); }
  };
  bDir.onclick = () => glory.texOpenFolder();

  function labels() {
    title.textContent = tr('tx.title'); hint.textContent = tr('tx.hint');
    bNew.textContent = tr('tx.new'); bRen.textContent = tr('tx.rename'); bDel.textContent = tr('tx.delete'); bImp.textContent = tr('tx.import'); bExp.textContent = tr('tx.export'); bDir.textContent = tr('tx.folder');
    tabDraw.textContent = tr('tx.tab.draw'); tabPv.textContent = tr('tx.tab.pv'); Object.values(extraTabs).forEach((x) => (x.btn.textContent = x.label()));
    nameOk.textContent = tr('tx.ok'); nameNo.textContent = tr('tx.cancel'); actT.textContent = tr('tx.use');
    ownT.textContent = tr('tx.onlyOwn'); q.placeholder = tr('tx.search');
    toolBtns.pen.title = tr('cg.tool.pen'); toolBtns.eraser.title = tr('cg.tool.eraser'); toolBtns.fill.title = tr('cg.tool.fill'); toolBtns.pick.title = tr('cg.tool.pick'); colorIn.title = tr('cg.color'); brushSel.title = tr('cg.brush');
    ed.querySelectorAll('bdi[data-k]').forEach((b) => (b.textContent = tr(b.dataset.k)));
    bUndo.textContent = tr('cg.undo'); bRedo.textContent = tr('cg.redo'); bClear.textContent = tr('cg.clear'); origBtn.textContent = tr('tx.orig'); resetBtn.textContent = tr('tx.reset');
    bPng.textContent = tr('tx.importPng'); bSavePng.textContent = tr('tx.exportPng'); zl.textContent = tr('tx.zoom'); animNote.textContent = tr('tx.anim'); tip.textContent = tr('tx.tip');
    if (!S0.cur) edEmpty.textContent = loading ? tr('tx.loading') : tr('tx.pick'); if (S0.catalog) { const g = grpSel.value; buildGroups(); grpSel.value = g; S0.group = g; drawGrid(); }
    paintPacks(); paintInfo(); pkLab && pkLab.relabel();
  }
  langHooks.push(labels);
  window.texOpen = async () => {
    const was = S0.ver;
    try { await refresh(); } catch (e) { say(errTxt(e), true); return; }
    if (was && was !== S0.ver) { S0.catalog = null; clearCaches(); S0.cur = null; showTab(tabNow); }
    labels(); if (!S0.catalog) await loadCatalog(); else { S0.own = new Set(S0.id ? await glory.texOverrides(S0.id) : []); paintInfo(); drawGrid(); }
  };
  labels();
})();
