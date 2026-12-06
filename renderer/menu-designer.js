// Thiết kế Menu (ý tưởng chung với FancyMenu + CustomMainMenu, tự viết): dựng màn hình chính bằng chính texture trong game
// (nút, chữ Minecraft, logo, nền lấy từ gói texture đang dùng), kéo thả nút / chữ / ảnh / ảnh động, dời - đổi cỡ - đổi chữ - ẩn nút gốc,
// nhiều bộ cục, mẫu dựng sẵn, hoàn tác, lớp, căn chỉnh hít, xuất - nhập file. Mod Glory đọc layout.json và vẽ đúng như ở đây.
(() => {
  'use strict';
  const page = $('#page-menu'); if (!page) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const m = /mn_[a-z_]+/.exec(String((e && e.message) || e)); const t = tr('mn.e.' + (m ? m[0].slice(3) : 'fail')); return t.startsWith('mn.e.') ? tr('mn.e.fail') : t; };
  const loadImg = (uri) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = uri; });
  const rid = () => 'e' + Math.random().toString(36).slice(2, 8);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- hằng số ----------
  const SIZES = [[320, 180], [427, 240], [480, 270], [640, 360]];
  const VKEYS = ['menu.singleplayer', 'menu.multiplayer', 'menu.online', 'menu.options', 'menu.quit', 'narrator.button.language', 'narrator.button.accessibility'];
  const VLAB = { 'menu.singleplayer': 'Singleplayer', 'menu.multiplayer': 'Multiplayer', 'menu.online': 'Minecraft Realms', 'menu.options': 'Options...', 'menu.quit': 'Quit Game', 'narrator.button.language': 'Language', 'narrator.button.accessibility': 'Accessibility' };
  const AXS = ['left', 'center', 'right'], AYS = ['top', 'middle', 'bottom'], ACTS = ['none', 'singleplayer', 'multiplayer', 'options', 'quit', 'url', 'server'], ALIGNS = ['left', 'center', 'right'];
  const TEX = ['textures/gui/sprites/widget/button.png', 'textures/gui/sprites/widget/button_highlighted.png', 'textures/gui/sprites/widget/button_disabled.png', 'textures/gui/widgets.png',
    'textures/gui/title/minecraft.png', 'textures/gui/title/edition.png', 'textures/gui/title/background/panorama_0.png', 'textures/font/ascii.png', 'textures/gui/sprites/icon/language.png', 'textures/gui/sprites/icon/accessibility.png'];
  let GW = 480, GH = 270, SC = 2;

  // ---------- trạng thái ----------
  let L = { version: 2, title: { vanilla: {}, elements: [] } }, images = [], presets = [], active = '', on = false, sel = null, ready = false;
  let undo = [], redo = [], lastKey = '', lastT = 0, clip = null, hover = null, snap = true, saveT = 0, msgT = 0, resetArm = 0, delArm = 0, tex = {}, texOk = false, loadingTex = false, animT = 0, nameMode = '';
  const imgEls = new Map(), imgUris = new Map();
  const say = (t, bad) => { msg.textContent = t || ''; msg.className = 'mn-msg' + (bad ? ' bad' : ''); clearTimeout(msgT); if (t) msgT = setTimeout(() => (msg.textContent = ''), 6000); };

  // ---------- khung trang ----------
  const head = el('div'), title = el('h2'), hint = el('p', 'hint'); head.append(title, hint);
  const bar1 = el('div', 'mn-bar'), presetSel = el('select', 'mn-preset'), bNew = btn('', 'ghost'), bRen = btn('', 'ghost'), bDup = btn('', 'ghost'), bDel = btn('', 'ghost'), tplSel = el('select'), bExp = btn('', 'ghost'), bImp = btn('', 'ghost');
  const useL = el('label', 'mn-use'), useC = el('input'); useC.type = 'checkbox'; const useT = el('bdi'); useL.append(useC, useT);
  bar1.append(presetSel, bNew, bRen, bDup, bDel, tplSel, bExp, bImp, useL);
  const nameRow = el('div', 'mn-namerow'), nameIn = el('input'); nameIn.type = 'text'; nameIn.maxLength = 40; const nameOk = btn('', 'solid'), nameNo = btn('', 'ghost'); nameRow.append(nameIn, nameOk, nameNo); nameRow.hidden = true;
  const bar2 = el('div', 'mn-bar'), bBtn = btn('', 'ghost'), bTxt = btn('', 'ghost'), bImg = btn('', 'ghost'), bAni = btn('', 'ghost'), bUndo = btn('', 'ghost'), bRedo = btn('', 'ghost'), sizeSel = el('select');
  const snapL = el('label', 'mn-chk mn-snap'), snapC = el('input'); snapC.type = 'checkbox'; snapC.checked = true; const snapT = el('span'); snapL.append(snapC, snapT);
  const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true; let fileAnim = false;
  bar2.append(bBtn, bTxt, bImg, bAni, bUndo, bRedo, sizeSel, snapL, file);
  const msg = el('p', 'mn-msg');
  const layers = el('div', 'mn-layers'), stageWrap = el('div', 'mn-wrap'), stage = el('div', 'mn-stage'), cv = el('canvas', 'mn-cv'), boxes = el('div', 'mn-boxes'), guideX = el('i', 'mn-guide v'), guideY = el('i', 'mn-guide h');
  guideX.hidden = guideY.hidden = true; stage.append(cv, boxes, guideX, guideY); stageWrap.append(stage);
  const noteTex = el('p', 'mn-tip'), tip = el('p', 'mn-tip');
  const mid = el('div'); mid.append(stageWrap, noteTex, tip);
  const side = el('div', 'mn-side'), main = el('div', 'mn-main'); main.append(layers, mid, side);
  const ctx = el('div', 'mn-ctx'); ctx.hidden = true;
  page.replaceChildren(head, bar1, nameRow, bar2, msg, main, ctx);

  // ---------- dữ liệu / lưu ----------
  const snapshot = () => JSON.stringify(L);
  function pushHist() { undo.push(snapshot()); if (undo.length > 60) undo.shift(); redo = []; syncUndoBtns(); }
  function queueSave() { say(tr('mn.saving')); clearTimeout(saveT); saveT = setTimeout(async () => { try { await glory.menuSave(L); say(tr('mn.saved')); } catch (e) { say(errTxt(e), true); } }, 600); }
  function edit(fn, key, redraw = 'paint') {
    const now = Date.now(); if (!(key && key === lastKey && now - lastT < 900)) pushHist(); lastKey = key || ''; lastT = now;
    fn(); if (redraw === 'all') { paintAll(); } else { draw(); paintBoxes(); } queueSave();
  }
  function doUndo(back) {
    const from = back ? undo : redo, to = back ? redo : undo; if (!from.length) return;
    to.push(snapshot()); try { L = JSON.parse(from.pop()); } catch { return; } lastKey = ''; if (sel && !find(sel)) sel = null; paintAll(); queueSave(); syncUndoBtns();
  }
  const syncUndoBtns = () => { bUndo.disabled = !undo.length; bRedo.disabled = !redo.length; };
  const els = () => L.title.elements;
  const vget = (k) => L.title.vanilla[k] || {};

  // ---------- hình học (đơn vị GUI, như screen.width / screen.height của game) ----------
  const bx = (a) => (a === 'left' ? 0 : a === 'center' ? Math.floor(GW / 2) : GW), by = (a) => (a === 'top' ? 0 : a === 'middle' ? Math.floor(GH / 2) : GH);
  function vbase(k) {
    const l0 = Math.floor(GH / 4) + 48, cx = Math.floor(GW / 2);
    const m = { 'menu.singleplayer': [cx - 100, l0, 200, 20], 'menu.multiplayer': [cx - 100, l0 + 24, 200, 20], 'menu.online': [cx - 100, l0 + 48, 200, 20], 'menu.options': [cx - 100, l0 + 84, 98, 20], 'menu.quit': [cx + 2, l0 + 84, 98, 20], 'narrator.button.language': [cx - 124, l0 + 84, 20, 20], 'narrator.button.accessibility': [cx + 104, l0 + 84, 20, 20] }[k];
    return { l: m[0], t: m[1], w: m[2], h: m[3] };
  }
  function rectOf(id) {
    if (VKEYS.includes(id)) { const b = vbase(id), v = vget(id); return { l: b.l + (v.dx || 0), t: b.t + (v.dy || 0), w: v.w || b.w, h: v.h || b.h }; }
    const e = els().find((q) => q.id === id); return e ? { l: bx(e.ax) + e.x, t: by(e.ay) + e.y, w: e.w, h: e.h } : null;
  }
  const find = (id) => (VKEYS.includes(id) ? { van: id } : els().find((e) => e.id === id) ? { e: els().find((e) => e.id === id) } : null);

  // ---------- texture thật của game ----------
  async function loadTex() {
    if (loadingTex) return; loadingTex = true;
    try {
      const ts = await glory.texState(), got = await glory.texGet(ts.active || '', ts.ver, TEX), out = {};
      for (const r of TEX) if (got[r]) { try { out[r] = await loadImg('data:image/png;base64,' + got[r].png); } catch {} }
      tex = out; texOk = !!(out[TEX[0]] || out[TEX[3]]); if (tex[TEX[7]]) fontInit(tex[TEX[7]]); else FONT.ok = false;
    } catch { texOk = false; tex = {}; FONT.ok = false; }
    loadingTex = false; noteTex.textContent = texOk ? tr('mn.texOk') : tr('mn.texNo'); if (ready) draw();
  }

  // ---------- chữ Minecraft (ascii.png) ----------
  const FONT = { ok: false, img: null, cell: 8, adv: [], tint: new Map() };
  function fontInit(im) {
    const c = Math.max(1, Math.round(im.width / 16)), cv0 = document.createElement('canvas'); cv0.width = im.width; cv0.height = im.height;
    const x = cv0.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data;
    FONT.img = im; FONT.cell = c; FONT.adv = []; FONT.tint = new Map();
    for (let ch = 0; ch < 256; ch++) {
      const cx = (ch & 15) * c, cy = (ch >> 4) * c; let w = 0;
      for (let xx = c - 1; xx >= 0 && !w; xx--) for (let yy = 0; yy < c; yy++) if (d[((cy + yy) * im.width + cx + xx) * 4 + 3] > 0) { w = xx + 1; break; }
      FONT.adv[ch] = ch === 32 ? 4 : w ? (w * 8) / c + 1 : 0;
    }
    FONT.ok = true;
  }
  const fbAdv = (ch) => { fm.font = '8px sans-serif'; return fm.measureText(ch).width + 1; };
  const fm = document.createElement('canvas').getContext('2d');
  const useBmp = (ch) => FONT.ok && ch.charCodeAt(0) < 256 && FONT.adv[ch.charCodeAt(0)] > 0;
  const tw = (s) => { let w = 0; for (const ch of s) w += useBmp(ch) ? FONT.adv[ch.charCodeAt(0)] : fbAdv(ch); return w; };
  function glyph(ch, color) {
    const key = ch + color; let t = FONT.tint.get(key); if (t) return t; const c = FONT.cell; t = document.createElement('canvas'); t.width = t.height = c; const g = t.getContext('2d');
    g.drawImage(FONT.img, (ch.charCodeAt(0) & 15) * c, (ch.charCodeAt(0) >> 4) * c, c, c, 0, 0, c, c); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c, c);
    if (FONT.tint.size > 600) FONT.tint.clear(); FONT.tint.set(key, t); return t;
  }
  const shade = (hex) => { const n = parseInt(hex.slice(1), 16); return '#' + ((((n >> 16) & 255) >> 2) << 16 | (((n >> 8) & 255) >> 2) << 8 | ((n & 255) >> 2)).toString(16).padStart(6, '0'); };
  function mcText(g, s, x, y, color, shadow, size = 1) {
    const one = (ox, oy, col) => { let cx = x + ox; for (const ch of s) { if (useBmp(ch)) { g.drawImage(glyph(ch, col), cx, y + oy, 8 * size, 8 * size); cx += FONT.adv[ch.charCodeAt(0)] * size; } else { g.fillStyle = col; g.font = `${7 * size}px sans-serif`; g.textBaseline = 'top'; g.fillText(ch, cx, y + oy); cx += fbAdv(ch) * size; } } };
    if (shadow) one(size, size, shade(color)); one(0, 0, color);
  }

  // ---------- vẽ nút giống game (nine-slice) ----------
  function drawButton(g, rel, x, y, w, h, hot, off) {
    const key = off ? TEX[2] : hot ? TEX[1] : TEX[0], im = tex[key] || tex[TEX[0]];
    if (im) {
      const iw = im.width, ih = im.height, b = 3 * (iw / 200), bd = 3;
      if (w <= 6 || h <= 6) { g.drawImage(im, 0, 0, iw, ih, x, y, w, h); return; }
      const sx = [0, b, iw - b], sw = [b, iw - 2 * b, b], dx = [x, x + bd, x + w - bd], dw = [bd, w - 2 * bd, bd], sy = [0, b, ih - b], sh = [b, ih - 2 * b, b], dy = [y, y + bd, y + h - bd], dh = [bd, h - 2 * bd, bd];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.drawImage(im, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
      return;
    }
    const lg = tex[TEX[3]];   // bản cũ: widgets.png
    if (lg) { const f = lg.width / 256, row = off ? 46 : hot ? 86 : 66; g.drawImage(lg, 0, row * f, 100 * f, 20 * f, x, y, Math.ceil(w / 2), h); g.drawImage(lg, 100 * f, row * f, 100 * f, 20 * f, x + Math.floor(w / 2), y, Math.ceil(w / 2), h); return; }
    g.fillStyle = hot ? '#7a7a8f' : '#6b6b6b'; g.fillRect(x, y, w, h); g.strokeStyle = '#000'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function drawImgEl(g, e, r, alpha, hot) {
    const im = imgEls.get(e.file); if (!im) return; const fh = e.ih / (e.frames || 1), fr = e.frames > 1 ? Math.floor((Date.now() * e.fps) / 1000) % e.frames : 0;
    const k = hot ? e.hover / 100 : 1, w = r.w * k, h = r.h * k; g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.drawImage(im, 0, fr * fh, e.iw, fh, r.l - (w - r.w) / 2, r.t - (h - r.h) / 2, w, h); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
  }

  // ---------- vẽ cả màn hình ----------
  function draw() {
    const dpr = window.devicePixelRatio || 1, PW = Math.round(GW * SC * dpr), PH = Math.round(GH * SC * dpr);
    if (cv.width !== PW || cv.height !== PH) { cv.width = PW; cv.height = PH; }
    cv.style.width = GW * SC + 'px'; cv.style.height = GH * SC + 'px';
    const g = cv.getContext('2d'); g.setTransform(PW / GW, 0, 0, PH / GH, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    const pano = tex[TEX[6]];
    if (window.MenuWall && window.MenuWall.paint(g, GW, GH)) { /* hình nền của bạn đè lên panorama, giống trong game */ }
    else if (pano) { const s = Math.max(GW / pano.width, GH / pano.height); g.drawImage(pano, (GW - pano.width * s) / 2, (GH - pano.height * s) / 2, pano.width * s, pano.height * s); }
    else { const gr = g.createLinearGradient(0, 0, 0, GH); gr.addColorStop(0, '#6aa5ff'); gr.addColorStop(0.6, '#bcd8ff'); gr.addColorStop(0.6, '#5d8f3a'); gr.addColorStop(1, '#3b5f26'); g.fillStyle = gr; g.fillRect(0, 0, GW, GH); }
    const logo = tex[TEX[4]], ed = tex[TEX[5]], cx = Math.floor(GW / 2);
    if (logo) { const f = logo.width / 256; g.drawImage(logo, 0, 0, 256 * f, 44 * f, cx - 128, 30, 256, 44); if (ed) g.drawImage(ed, 0, 0, ed.width, ed.height, cx - 128 + 88, 30 + 37, 128, 14); }
    else mcText(g, 'MINECRAFT', cx - tw('MINECRAFT') * 2, 40, '#c8c8c8', true, 4);
    for (const k of VKEYS) {
      const v = vget(k); if (v.hide) continue; const r = rectOf(k), hot = hover === k, lab = v.label || VLAB[k];
      drawButton(g, null, r.l, r.t, r.w, r.h, hot, false);
      if (k.startsWith('narrator')) { const ic = tex[k === VKEYS[5] ? TEX[8] : TEX[9]]; if (ic) g.drawImage(ic, 0, 0, ic.width, ic.height, r.l + (r.w - 15) / 2, r.t + (r.h - 15) / 2, 15, 15); }
      else if (r.w > 30) mcText(g, lab, r.l + (r.w - tw(lab)) / 2, r.t + (r.h - 8) / 2, '#ffffff', true);
    }
    for (const e of els()) {
      const r = rectOf(e.id), a = (e.visible === false ? 0.25 : 1) * (e.opacity / 100), hot = hover === e.id;
      if (e.type === 'image') drawImgEl(g, e, r, a, hot);
      else if (e.type === 'text') { g.globalAlpha = a; const sz = e.size || 1, w = tw(e.text) * sz, ox = e.align === 'center' ? (r.w - w) / 2 : e.align === 'right' ? r.w - w : 0; mcText(g, e.text, r.l + ox, r.t + Math.max(0, (r.h - 8 * sz) / 2), e.color, e.shadow, sz); g.globalAlpha = 1; }
      else if (e.type === 'button') { g.globalAlpha = a; drawButton(g, null, r.l, r.t, r.w, r.h, hot, false); const w = tw(e.label); mcText(g, e.label, r.l + (r.w - w) / 2, r.t + (r.h - 8) / 2, '#ffffff', true); g.globalAlpha = 1; }
    }
    mcText(g, 'Minecraft 1.21.5', 2, GH - 10, '#ffffff', true); const cp = 'Copyright Mojang AB. Do not distribute!'; mcText(g, cp, GW - tw(cp) - 2, GH - 10, '#ffffff', true);
  }
  function fit() { const w = stageWrap.clientWidth - 26; SC = w > 0 ? clamp(w / GW, 0.8, 3) : 2; stage.style.width = GW * SC + 'px'; stage.style.height = GH * SC + 'px'; }

  // ---------- lớp phủ chọn / kéo ----------
  const idOf = (it) => it.van || it.e.id;
  const items = () => [...VKEYS.map((k) => ({ van: k })), ...els().map((e) => ({ e }))];
  function paintBoxes() {
    boxes.replaceChildren();
    for (const it of items()) {
      const id = idOf(it), r = rectOf(id), d = el('div', 'mn-box'); d.dataset.id = id;
      if (it.van && vget(id).hide) d.classList.add('hid'); if (it.e && it.e.locked) d.classList.add('lock');
      d.style.left = r.l * SC + 'px'; d.style.top = r.t * SC + 'px'; d.style.width = r.w * SC + 'px'; d.style.height = r.h * SC + 'px';
      if (id === sel) { d.classList.add('sel'); if (!(it.e && it.e.locked)) { const gr = el('i', 'mn-grip'); gr.dataset.grip = '1'; d.append(gr); } }
      d.onpointerdown = (ev) => down(ev, id); d.onpointermove = () => { if (hover !== id) { hover = id; draw(); } }; d.onpointerleave = () => { if (hover === id) { hover = null; draw(); } };
      d.oncontextmenu = (ev) => { ev.preventDefault(); sel = id; paintAll(); showCtx(ev, id); };
      boxes.append(d);
    }
  }
  function cands(skip) {
    const xs = [0, Math.floor(GW / 2), GW], ys = [0, Math.floor(GH / 2), GH];
    for (const it of items()) { const id = idOf(it); if (id === skip) continue; if (it.van && vget(id).hide) continue; const r = rectOf(id); xs.push(r.l, r.l + r.w, r.l + r.w / 2); ys.push(r.t, r.t + r.h, r.t + r.h / 2); }
    return { xs, ys };
  }
  function snapAxis(pos, size, list) {
    let best = null; for (const off of [0, size / 2, size]) for (const c of list) { const d = c - (pos + off); if (Math.abs(d) <= 3 && (best === null || Math.abs(d) < Math.abs(best.d))) best = { d, line: c }; }
    return best;
  }
  function down(ev, id) {
    if (ev.button === 2) return; ev.preventDefault(); ctx.hidden = true; const was = sel; sel = id;
    const it = find(id), locked = it.e && it.e.locked; if (was !== sel) { paintLayers(); paintSide(); paintBoxes(); }
    const node = boxes.querySelector(`[data-id="${id}"]`), resize = !!(ev.target.dataset && ev.target.dataset.grip);
    if (locked) return; try { node.setPointerCapture(ev.pointerId); } catch {}
    const r0 = rectOf(id), sx = ev.clientX, sy = ev.clientY, cd = cands(id); let moved = false, pushed = false;
    const mv = (m) => {
      const dx = (m.clientX - sx) / SC, dy = (m.clientY - sy) / SC; if (!moved && Math.abs(dx) < 1 && Math.abs(dy) < 1) return; moved = true;
      if (!pushed) { pushHist(); lastKey = ''; pushed = true; }
      let l = r0.l, t = r0.t, w = r0.w, h = r0.h; guideX.hidden = guideY.hidden = true;
      if (resize) { w = Math.max(4, Math.round(r0.w + dx)); h = Math.max(4, Math.round(r0.h + dy)); }
      else {
        l = r0.l + dx; t = r0.t + dy;
        if (snap && !m.altKey) { const sxx = snapAxis(l, w, cd.xs), syy = snapAxis(t, h, cd.ys); if (sxx) { l += sxx.d; guideX.hidden = false; guideX.style.left = sxx.line * SC + 'px'; } if (syy) { t += syy.d; guideY.hidden = false; guideY.style.top = syy.line * SC + 'px'; } }
        l = Math.round(l); t = Math.round(t);
      }
      if (it.van) { const b = vbase(id), v = (L.title.vanilla[id] = L.title.vanilla[id] || {}); if (resize) { v.w = w; v.h = h; } else { v.dx = l - b.l; v.dy = t - b.t; } }
      else { const e = it.e; if (resize) { e.w = w; e.h = h; } else { e.x = l - bx(e.ax); e.y = t - by(e.ay); } }
      draw(); const rr = rectOf(id); node.style.left = rr.l * SC + 'px'; node.style.top = rr.t * SC + 'px'; node.style.width = rr.w * SC + 'px'; node.style.height = rr.h * SC + 'px';
    };
    const up = () => { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); guideX.hidden = guideY.hidden = true; if (moved) { paintSide(); queueSave(); syncUndoBtns(); } };
    node.addEventListener('pointermove', mv); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
  }
  boxes.onpointerdown = null; stage.onpointerdown = (ev) => { if (ev.target === stage || ev.target === cv || ev.target === boxes) { sel = null; ctx.hidden = true; paintAll(); } };
  stage.oncontextmenu = (ev) => { if (ev.target === stage || ev.target === cv || ev.target === boxes) { ev.preventDefault(); showCtx(ev, null); } };

  // ---------- danh sách lớp ----------
  const nameOf = (e) => e.name || (e.type === 'button' ? e.label : e.type === 'text' ? e.text : tr('mn.imgName')) || e.type;
  function paintLayers() {
    layers.replaceChildren(); layers.append(el('b', 'mn-h', tr('mn.layers')));
    const list = el('div', 'mn-ll'); const rows = [...els()].reverse();
    rows.forEach((e, ri) => {
      const row = el('div', 'mn-lr' + (e.id === sel ? ' sel' : '')); row.dataset.id = e.id;
      const eye = btn(e.visible === false ? '○' : '●', 'mn-ib', () => { edit(() => { e.visible = e.visible === false; }, '', 'all'); }); eye.title = tr('mn.visible');
      const lk = btn(e.locked ? '🔒' : '🔓', 'mn-ib', () => { edit(() => { e.locked = !e.locked; }, '', 'all'); }); lk.title = tr('mn.lock');
      const nm = el('span', 'mn-ln', (e.type === 'button' ? '▭ ' : e.type === 'text' ? 'T ' : '▣ ') + nameOf(e)); nm.onclick = () => { sel = e.id; paintAll(); };
      const up = btn('▲', 'mn-ib', () => moveZ(e.id, 1)), dn = btn('▼', 'mn-ib', () => moveZ(e.id, -1)); up.disabled = ri === 0; dn.disabled = ri === rows.length - 1; up.title = tr('mn.front'); dn.title = tr('mn.back');
      row.append(eye, lk, nm, up, dn); list.append(row);
    });
    if (!rows.length) list.append(el('p', 'hint', tr('mn.noLayers')));
    layers.append(list, el('b', 'mn-h', tr('mn.vanilla')));
    const vl = el('div', 'mn-ll');
    for (const k of VKEYS) {
      const v = vget(k), row = el('div', 'mn-lr' + (k === sel ? ' sel' : '')); const eye = btn(v.hide ? '○' : '●', 'mn-ib', () => { edit(() => { (L.title.vanilla[k] = L.title.vanilla[k] || {}).hide = !v.hide; }, '', 'all'); }); eye.title = tr('mn.visible');
      const nm = el('span', 'mn-ln', '▭ ' + (k.startsWith('narrator') ? VLAB[k] : tr('mn.v.' + k))); nm.onclick = () => { sel = k; paintAll(); }; row.append(eye, nm); vl.append(row);
    }
    layers.append(vl);
  }
  function moveZ(id, dir) { edit(() => { const a = els(), i = a.findIndex((e) => e.id === id), j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; }, '', 'all'); }

  // ---------- bảng thuộc tính ----------
  const lab = (t, inp) => { const l = el('label'); l.append(el('span', '', t), inp); return l; };
  const sInp = (type, val, fn, extra) => { const i = el('input'); i.type = type; i.value = val; if (extra) Object.assign(i, extra); i.oninput = () => fn(i.value); return i; };
  const sSel = (opts, val, fn, text) => { const s = el('select'); opts.forEach((o) => { const op = el('option', '', text(o)); op.value = o; s.append(op); }); s.value = val; s.onchange = () => fn(s.value); return s; };
  const chk = (t, val, fn) => { const c = el('input'); c.type = 'checkbox'; c.checked = !!val; c.onchange = () => fn(c.checked); const l = el('label', 'mn-chk'); l.append(c, el('span', '', t)); return l; };
  const row2 = (a, b) => { const r = el('div', 'mn-row'); r.append(a, b); return r; };
  const sect = (t) => el('b', 'mn-h', t);
  function paintSide() {
    side.replaceChildren(); const it = sel && find(sel);
    if (!it) {
      side.append(el('p', 'hint', tr('mn.none')));
      if (images.length) {
        side.append(sect(tr('mn.pictures'))); const box = el('div', 'mn-pics');
        for (const im of images) { const b = btn('', ''); b.title = tr('mn.delPic'); uriOf(im.file).then((u) => { b.style.backgroundImage = `url(${u})`; }).catch(() => {}); b.onclick = async () => { try { const s = await glory.menuDelImage(im.file); images = s.images; const lay = s.layout; if (lay) L = lay; imgEls.delete(im.file); imgUris.delete(im.file); sel = null; paintAll(); } catch (e) { say(errTxt(e), true); } }; box.append(b); }
        side.append(box);
      }
      return;
    }
    if (it.van) {
      const k = it.van, v = () => (L.title.vanilla[k] = L.title.vanilla[k] || {}), b = vbase(k), r = rectOf(k);
      side.append(sect((k.startsWith('narrator') ? VLAB[k] : tr('mn.v.' + k)) + ' — ' + tr('mn.vanillaOne')));
      side.append(chk(tr('mn.hide'), vget(k).hide, (c) => edit(() => { v().hide = c; }, '', 'all')));
      if (!k.startsWith('narrator')) side.append(lab(tr('mn.label') + ' (' + tr('mn.optional') + ')', sInp('text', vget(k).label || '', (x) => edit(() => { v().label = x.slice(0, 60); }, 'vl' + k), { maxLength: 60, placeholder: VLAB[k] })));
      const num = (key, t, val, fn) => lab(t, sInp('number', val, (x) => { const n = Math.round(Number(x)); if (Number.isFinite(n)) edit(() => fn(n), 'vn' + key + k); }));
      side.append(row2(num('x', tr('mn.x'), r.l, (n) => { v().dx = n - b.l; }), num('y', tr('mn.y'), r.t, (n) => { v().dy = n - b.t; })), row2(num('w', tr('mn.w'), r.w, (n) => { v().w = clamp(n, 1, 2000); }), num('h', tr('mn.h'), r.h, (n) => { v().h = clamp(n, 1, 2000); })));
      side.append(btn(tr('mn.resetOne'), 'ghost', () => edit(() => { delete L.title.vanilla[k]; }, '', 'all')), el('p', 'mn-tip', tr('mn.vTip')));
      return;
    }
    const e = it.e, set = (patch, key, redraw) => edit(() => Object.assign(e, patch), key || '', redraw);
    side.append(sect(tr('mn.t.' + e.type)));
    side.append(lab(tr('mn.name'), sInp('text', e.name || '', (x) => set({ name: x.slice(0, 24) }, 'nm' + e.id, 'all'), { maxLength: 24, placeholder: nameOf(e) })));
    if (e.type === 'button') side.append(lab(tr('mn.label'), sInp('text', e.label, (x) => set({ label: x.slice(0, 60) }, 'lb' + e.id), { maxLength: 60 })));
    if (e.type === 'text') {
      side.append(lab(tr('mn.text'), sInp('text', e.text, (x) => set({ text: x.slice(0, 200) }, 'tx' + e.id), { maxLength: 200 })));
      side.append(row2(lab(tr('mn.color'), sInp('color', e.color, (x) => set({ color: x }, 'co' + e.id))), lab(tr('mn.size'), sInp('number', e.size || 1, (x) => set({ size: clamp(Math.round(Number(x)) || 1, 1, 8) }, 'sz' + e.id), { min: 1, max: 8 }))));
      side.append(lab(tr('mn.align'), sSel(ALIGNS, e.align || 'left', (x) => set({ align: x }), (o) => tr('mn.ax.' + o))), chk(tr('mn.shadow'), e.shadow, (c) => set({ shadow: c })));
    }
    if (e.type === 'image') {
      if (e.frames > 1) side.append(row2(lab(tr('mn.frames'), el('b', '', String(e.frames))), lab(tr('mn.fps'), sInp('number', e.fps, (x) => set({ fps: clamp(Math.round(Number(x)) || 10, 1, 60) }, 'fp' + e.id), { min: 1, max: 60 }))));
      side.append(lab(tr('mn.hoverZoom') + ' (%)', sInp('number', e.hover || 100, (x) => set({ hover: clamp(Math.round(Number(x)) || 100, 100, 140) }, 'hz' + e.id), { min: 100, max: 140 })));
    }
    if (e.type === 'button' || e.type === 'image') {
      side.append(sect(tr('mn.action')));
      side.append(lab(tr('mn.action'), sSel(ACTS, e.action || 'none', (x) => { set({ action: x, value: '' }, '', 'all'); }, (o) => tr('mn.a.' + o))));
      if (e.action === 'url') side.append(lab(tr('mn.url'), sInp('text', e.value || '', (x) => set({ value: x }, 'va' + e.id), { maxLength: 300, placeholder: 'https://' })));
      if (e.action === 'server') side.append(lab(tr('mn.server'), sInp('text', e.value || '', (x) => set({ value: x }, 'va' + e.id), { maxLength: 100, placeholder: 'mc.example.net:25565' })));
      side.append(lab(tr('mn.tooltip'), sInp('text', e.tooltip || '', (x) => set({ tooltip: x.slice(0, 120) }, 'tt' + e.id), { maxLength: 120 })));
    }
    side.append(sect(tr('mn.pos')));
    const reAnchor = (ax, ay) => { const r = rectOf(e.id); set({ ax, ay, x: Math.round(r.l - bx(ax)), y: Math.round(r.t - by(ay)) }, '', 'all'); };
    side.append(row2(lab(tr('mn.anchorX'), sSel(AXS, e.ax, (x) => reAnchor(x, e.ay), (o) => tr('mn.ax.' + o))), lab(tr('mn.anchorY'), sSel(AYS, e.ay, (x) => reAnchor(e.ax, x), (o) => tr('mn.ay.' + o)))));
    const num = (k, t, lo, hi) => lab(t, sInp('number', e[k], (x) => { const n = Math.round(Number(x)); if (Number.isFinite(n)) set({ [k]: clamp(n, lo, hi) }, 'nm' + k + e.id); }, { min: lo }));
    side.append(row2(num('x', tr('mn.x'), -4000, 4000), num('y', tr('mn.y'), -4000, 4000)), row2(num('w', tr('mn.w'), 1, 2000), num('h', tr('mn.h'), 1, 2000)));
    side.append(sect(tr('mn.look')));
    side.append(lab(tr('mn.opacity') + ' (%)', sInp('number', e.opacity, (x) => set({ opacity: clamp(Math.round(Number(x)), 0, 100) }, 'op' + e.id), { min: 0, max: 100 })));
    side.append(row2(lab(tr('mn.fade') + ' (ms)', sInp('number', e.fade || 0, (x) => set({ fade: clamp(Math.round(Number(x)) || 0, 0, 5000) }, 'fa' + e.id), { min: 0, max: 5000 })), lab(tr('mn.delay') + ' (ms)', sInp('number', e.delay || 0, (x) => set({ delay: clamp(Math.round(Number(x)) || 0, 0, 10000) }, 'de' + e.id), { min: 0, max: 10000 }))));
    const r2 = el('div', 'mn-row'); r2.append(btn(tr('mn.dup'), 'ghost', () => dupEl(e.id)), btn(tr('mn.delete'), 'ghost', () => delEl(e.id))); side.append(r2);
  }

  // ---------- thêm / sửa thành phần ----------
  const room = () => { if (els().length >= 60) { say(tr('mn.maxEl'), true); return false; } return true; };
  function addEl(e, at) {
    if (!room()) return; e.id = rid(); const c = { name: '', visible: true, locked: false, opacity: 100, fade: 0, delay: 0 }; Object.assign(e, c, e);
    if (at) { e.ax = 'left'; e.ay = 'top'; e.x = Math.round(at.x - 0); e.y = Math.round(at.y); }
    edit(() => { els().push(e); sel = e.id; }, '', 'all');
  }
  const baseBtn = () => ({ type: 'button', label: tr('mn.defBtn'), action: 'none', value: '', tooltip: '', ax: 'center', ay: 'top', x: -100, y: 40, w: 200, h: 20 });
  const baseTxt = () => ({ type: 'text', text: tr('mn.defText'), color: '#ffffff', shadow: true, size: 1, align: 'left', ax: 'center', ay: 'top', x: -50, y: 20, w: 100, h: 10 });
  function dupEl(id) { const e = els().find((q) => q.id === id); if (!e || !room()) return; const c = JSON.parse(JSON.stringify(e)); c.id = rid(); c.x += 6; c.y += 6; c.locked = false; edit(() => { els().push(c); sel = c.id; }, '', 'all'); }
  function delEl(id) { edit(() => { L.title.elements = els().filter((e) => e.id !== id); if (sel === id) sel = null; }, '', 'all'); }
  bBtn.onclick = () => addEl(baseBtn());
  bTxt.onclick = () => addEl(baseTxt());
  bImg.onclick = () => { if (room()) { fileAnim = false; file.click(); } };
  bAni.onclick = () => { if (room()) { fileAnim = true; file.click(); } };

  async function stripFromAnim(f) {   // GIF / WebP động -> 1 ảnh PNG xếp dọc các khung
    if (typeof ImageDecoder === 'undefined') throw new Error('mn_anim');
    const dec = new ImageDecoder({ data: await f.arrayBuffer(), type: f.type || 'image/gif' }); await dec.tracks.ready;
    const total = dec.tracks.selectedTrack.frameCount, n = Math.min(total, 120), idx = (i) => Math.floor((i * total) / n);
    const first = await dec.decode({ frameIndex: 0 }), fw0 = first.image.displayWidth, fh0 = first.image.displayHeight; first.image.close();
    const k = Math.min(1, 512 / fw0, 8192 / (n * fh0)), fw = Math.max(1, Math.round(fw0 * k)), fh = Math.max(1, Math.round(fh0 * k)), c = document.createElement('canvas'); c.width = fw; c.height = fh * n; const g = c.getContext('2d'); let dur = 0;
    for (let i = 0; i < n; i++) { const r = await dec.decode({ frameIndex: idx(i) }); g.drawImage(r.image, 0, i * fh, fw, fh); dur += (r.image.duration || 100000) / 1000; r.image.close(); }
    const fps = clamp(Math.round(1000 / ((dur / n) * (total / n))), 1, 60); return { cv: c, frames: n, fps, w: fw, h: fh };
  }
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    try {
      let c, frames = 1, fps = 10, fw, fh;
      if (fileAnim && /gif|webp|png/i.test(f.type)) { try { const s = await stripFromAnim(f); c = s.cv; frames = s.frames; fps = s.fps; fw = s.w; fh = s.h; } catch (e) { if (/mn_anim/.test(e.message)) { say(tr('mn.e.anim'), true); return; } frames = 1; } }
      if (!c) { const bm = await createImageBitmap(f), k = Math.min(1, 2048 / Math.max(bm.width, bm.height)); c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k)); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); fw = c.width; fh = c.height; }
      const r = await glory.menuAddImage(c.toDataURL('image/png').split(',')[1]); images.push(r); await uriOf(r.file);
      const s = Math.min(1, 160 / Math.max(fw, fh)), w = Math.max(1, Math.round(fw * s)), h = Math.max(1, Math.round(fh * s));
      addEl({ type: 'image', file: r.file, iw: r.w, ih: r.h, frames, fps, hover: 100, action: 'none', value: '', tooltip: '', ax: 'center', ay: 'top', x: -Math.round(w / 2), y: 20, w, h });
    } catch (e) { say(errTxt(e), true); }
  };
  async function uriOf(f) {
    if (imgUris.has(f)) return imgUris.get(f); const u = 'data:image/png;base64,' + (await glory.menuImage(f)); imgUris.set(f, u);
    try { imgEls.set(f, await loadImg(u)); draw(); } catch {} return u;
  }

  // ---------- chuột phải ----------
  function showCtx(ev, id) {
    ctx.replaceChildren(); const it = id && find(id), pr = page.getBoundingClientRect(), sr = stage.getBoundingClientRect(), at = { x: Math.round((ev.clientX - sr.left) / SC), y: Math.round((ev.clientY - sr.top) / SC) };
    const add = (t, fn) => { const b = btn(t, '', () => { ctx.hidden = true; fn(); }); ctx.append(b); };
    if (it && it.e) { add(tr('mn.dup'), () => dupEl(id)); add(tr('mn.copy'), () => { clip = JSON.parse(JSON.stringify(it.e)); }); add(tr('mn.front'), () => moveZ(id, 1)); add(tr('mn.back'), () => moveZ(id, -1)); add(it.e.visible === false ? tr('mn.show') : tr('mn.hideIt'), () => edit(() => { it.e.visible = it.e.visible === false; }, '', 'all')); add(tr('mn.delete'), () => delEl(id)); }
    else if (it && it.van) { add(vget(id).hide ? tr('mn.show') : tr('mn.hide'), () => edit(() => { (L.title.vanilla[id] = L.title.vanilla[id] || {}).hide = !vget(id).hide; }, '', 'all')); add(tr('mn.resetOne'), () => edit(() => { delete L.title.vanilla[id]; }, '', 'all')); }
    else { add(tr('mn.addBtn'), () => addEl(baseBtn(), at)); add(tr('mn.addText'), () => addEl(baseTxt(), at)); add(tr('mn.addImg'), () => { fileAnim = false; file.click(); }); add(tr('mn.addAni'), () => { fileAnim = true; file.click(); }); if (clip) add(tr('mn.paste'), () => { const c = JSON.parse(JSON.stringify(clip)); c.ax = 'left'; c.ay = 'top'; c.x = at.x; c.y = at.y; addEl(c); }); }
    ctx.hidden = false; ctx.style.left = clamp(ev.clientX - pr.left, 0, Math.max(0, pr.width - 190)) + 'px'; ctx.style.top = (ev.clientY - pr.top) + 'px';
  }
  document.addEventListener('pointerdown', (ev) => { if (!ctx.hidden && !ctx.contains(ev.target)) ctx.hidden = true; }, true);

  // ---------- bộ cục (preset) / mẫu ----------
  function paintPresets() {
    presetSel.replaceChildren(); presets.forEach((p) => { const o = el('option', '', p.name); o.value = p.id; presetSel.append(o); }); presetSel.value = active;
    bDel.disabled = presets.length <= 1; bNew.disabled = presets.length >= 20;
  }
  async function apply(s) { presets = s.presets; active = s.active; L = s.layout; images = s.images || images; undo = []; redo = []; lastKey = ''; sel = null; hover = null; syncUndoBtns(); for (const im of images) uriOf(im.file).catch(() => {}); paintPresets(); paintAll(); }
  presetSel.onchange = async () => { try { clearTimeout(saveT); await glory.menuSave(L); await apply(await glory.menuSelect(presetSel.value)); } catch (e) { say(errTxt(e), true); } };
  const askName = (mode, val) => { nameMode = mode; nameRow.hidden = false; nameIn.value = val; nameIn.focus(); nameIn.select(); };
  bNew.onclick = () => askName('new', tr('mn.defPreset', { n: presets.length + 1 }));
  bRen.onclick = () => askName('ren', (presets.find((p) => p.id === active) || {}).name || '');
  bDup.onclick = async () => { try { await glory.menuSave(L); await apply(await glory.menuCreate((presets.find((p) => p.id === active) || {}).name + ' 2', L)); } catch (e) { say(errTxt(e), true); } };
  nameNo.onclick = () => { nameRow.hidden = true; nameMode = ''; };
  nameOk.onclick = async () => {
    const n = nameIn.value.trim().slice(0, 40); if (!n) return; nameRow.hidden = true;
    try { if (nameMode === 'new') await apply(await glory.menuCreate(n)); else if (nameMode === 'ren') await apply({ ...(await glory.menuRename(active, n)), images }); } catch (e) { say(errTxt(e), true); } nameMode = '';
  };
  nameIn.onkeydown = (ev) => { if (ev.key === 'Enter') nameOk.onclick(); if (ev.key === 'Escape') nameNo.onclick(); };
  bDel.onclick = async () => {
    if (!delArm) { delArm = setTimeout(() => { delArm = 0; labels(); }, 3000); bDel.textContent = tr('mn.delSure'); bDel.classList.add('arm'); return; }
    clearTimeout(delArm); delArm = 0; bDel.classList.remove('arm'); try { await apply(await glory.menuRemove(active)); } catch (e) { say(errTxt(e), true); } labels();
  };
  const TPL = {
    classic: () => ({ vanilla: {}, elements: [] }),
    left: () => { const v = {}; for (const k of VKEYS) v[k] = { dx: -150 }; v['narrator.button.language'].dx = -150; v['narrator.button.accessibility'].dx = -150; v['narrator.button.language'].dy = 0; return { vanilla: v, elements: [] }; },
    minimal: () => ({ vanilla: { 'menu.online': { hide: true }, 'menu.options': { dy: -24 }, 'menu.quit': { dy: -24 } }, elements: [] }),
    social: () => ({ vanilla: {}, elements: [['Discord', 'https://discord.gg/cvyqQnkPuJ'], ['YouTube', 'https://youtube.com'], ['Website', 'https://example.com']].map((a, i) => ({ type: 'button', label: a[0], action: 'url', value: a[1], tooltip: a[1], ax: 'right', ay: 'bottom', x: -104, y: -24 - i * 24, w: 100, h: 20 })) }),
    server: () => ({ vanilla: {}, elements: [{ type: 'button', label: 'Play on server', action: 'server', value: 'mc.example.net', tooltip: 'mc.example.net', ax: 'center', ay: 'top', x: -100, y: 84, w: 200, h: 20 }, { type: 'text', text: 'My PvP Server', color: '#ffff55', shadow: true, size: 1, align: 'center', ax: 'center', ay: 'top', x: -100, y: 78, w: 200, h: 8 }] }),
  };
  tplSel.onchange = () => {
    const k = tplSel.value; tplSel.value = ''; if (!k || !TPL[k]) return; const t = TPL[k]();
    edit(() => { L.title.vanilla = t.vanilla; L.title.elements = t.elements.map((e) => Object.assign({ id: rid(), name: '', visible: true, locked: false, opacity: 100, fade: 0, delay: 0, value: '', tooltip: '' }, e)); sel = null; }, '', 'all');
  };
  bExp.onclick = async () => { try { clearTimeout(saveT); await glory.menuSave(L); const r = await glory.menuExport(); if (r) say(tr('mn.exported', { n: r.count })); } catch (e) { say(errTxt(e), true); } };
  bImp.onclick = async () => { try { const r = await glory.menuImport(); if (!r) return; await apply({ ...r.state }); say(tr('mn.imported', { n: r.elements, i: r.images })); } catch (e) { say(errTxt(e), true); } };
  useC.onchange = async () => { try { on = await glory.menuEnable(useC.checked); } catch (e) { say(errTxt(e), true); useC.checked = on; } };
  bUndo.onclick = () => doUndo(true); bRedo.onclick = () => doUndo(false);
  snapC.onchange = () => { snap = snapC.checked; };
  sizeSel.onchange = () => { const [w, h] = SIZES[+sizeSel.value]; GW = w; GH = h; paintAll(); };

  // ---------- phím tắt ----------
  document.addEventListener('keydown', (ev) => {
    if (page.hidden || /INPUT|SELECT|TEXTAREA/.test((ev.target && ev.target.tagName) || '')) return;
    const k = ev.key.toLowerCase(), c = ev.ctrlKey || ev.metaKey;
    if (c && k === 'z') { ev.preventDefault(); doUndo(!ev.shiftKey); return; } if (c && k === 'y') { ev.preventDefault(); doUndo(false); return; }
    if (!sel) return; const it = find(sel); if (!it) return;
    if (c && k === 'd' && it.e) { ev.preventDefault(); dupEl(sel); return; } if (c && k === 'c' && it.e) { clip = JSON.parse(JSON.stringify(it.e)); return; }
    if (c && k === 'v' && clip) { ev.preventDefault(); const cp = JSON.parse(JSON.stringify(clip)); cp.x += 8; cp.y += 8; addEl(cp); return; }
    if ((k === 'delete' || k === 'backspace') && it.e) { ev.preventDefault(); delEl(sel); return; }
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (!d || (it.e && it.e.locked)) return; ev.preventDefault();
    const m = ev.shiftKey ? 10 : 1; edit(() => { if (it.van) { const v = (L.title.vanilla[sel] = L.title.vanilla[sel] || {}); v.dx = (v.dx || 0) + d[0] * m; v.dy = (v.dy || 0) + d[1] * m; } else { it.e.x += d[0] * m; it.e.y += d[1] * m; } }, 'arrow' + sel); paintSide();
  });

  // ---------- vẽ lại tất cả / nhãn / mở trang ----------
  function paintAll() { fit(); draw(); paintBoxes(); paintLayers(); paintSide(); clearInterval(animT); if (els().some((e) => e.type === 'image' && e.frames > 1)) animT = setInterval(() => { if (page.hidden) clearInterval(animT); else draw(); }, 80); }
  function labels() {
    title.textContent = tr('mn.title'); hint.textContent = tr('mn.hint'); bBtn.textContent = tr('mn.addBtn'); bTxt.textContent = tr('mn.addText'); bImg.textContent = tr('mn.addImg'); bAni.textContent = tr('mn.addAni');
    bExp.textContent = tr('mn.export'); bImp.textContent = tr('mn.import'); bNew.textContent = tr('mn.newP'); bRen.textContent = tr('mn.renP'); bDup.textContent = tr('mn.dupP'); if (!delArm) bDel.textContent = tr('mn.delP');
    bUndo.textContent = '↶ ' + tr('mn.undo'); bRedo.textContent = '↷ ' + tr('mn.redo'); useT.textContent = tr('mn.use'); snapT.textContent = tr('mn.snap'); tip.textContent = tr('mn.tip'); nameOk.textContent = tr('mn.ok'); nameNo.textContent = tr('mn.cancel');
    noteTex.textContent = texOk ? tr('mn.texOk') : tr('mn.texNo');
    tplSel.replaceChildren(); const o0 = el('option', '', tr('mn.tpl')); o0.value = ''; tplSel.append(o0); for (const k of Object.keys(TPL)) { const o = el('option', '', tr('mn.tpl.' + k)); o.value = k; tplSel.append(o); } tplSel.value = '';
    const cur = sizeSel.value; sizeSel.replaceChildren(); SIZES.forEach((s, i) => { const o = el('option', '', tr('mn.gui', { w: s[0], h: s[1] })); o.value = String(i); sizeSel.append(o); }); sizeSel.value = cur || '2';
    if (ready) { paintPresets(); paintAll(); }
  }
  window.mnRedraw = () => { if (ready && !page.hidden) draw(); };
  langHooks.push(labels); window.addEventListener('resize', () => { if (ready && !page.hidden) paintAll(); });
  window.mnOpen = async () => {
    try { const s = await glory.menuState(); on = s.on; useC.checked = on; ready = true; labels(); await apply(s); loadTex(); } catch (e) { say(errTxt(e), true); }
  };
  window.__mn = { get L() { return L; }, get GW() { return GW; }, get GH() { return GH; }, rectOf, tex: () => tex, FONT, tw };
  labels();
})();
