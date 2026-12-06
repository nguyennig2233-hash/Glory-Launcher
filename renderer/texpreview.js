// Xem trước giao diện game ngay trong Xưởng Texture: HUD (hotbar, tim, thức ăn, giáp, kinh nghiệm, tâm ngắm), menu chính, túi đồ, bàn chế tạo, rương, lò nung,
// khối 3D xoay và item xoay. Bấm vào bất kỳ phần nào của hình xem trước để mở đúng texture đó và vẽ lại. Hình tự cập nhật khi bạn vẽ.
(() => {
  'use strict';
  const API = window.TexStudioAPI, host = document.querySelector('.tx-pv'); if (!API || !host) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const LW = 427, LH = 240, K = 2;                                    // màn hình logic 427x240, vẽ gấp đôi cho nét
  const P = 'textures/gui/sprites/';

  // Mỗi phần giao diện: ảnh riêng (bản 1.20.2+) hoặc cắt từ ảnh ghép cũ (widgets.png / icons.png). cut = [x, y, w, h] trên ảnh 256x256
  const PARTS = {
    hotbar: [P + 'hud/hotbar.png', 'textures/gui/widgets.png', [0, 0, 182, 22]],
    hotbarSel: [P + 'hud/hotbar_selection.png', 'textures/gui/widgets.png', [0, 22, 24, 24]],
    heartC: [P + 'hud/heart/container.png', 'textures/gui/icons.png', [16, 0, 9, 9]], heartF: [P + 'hud/heart/full.png', 'textures/gui/icons.png', [52, 0, 9, 9]], heartH: [P + 'hud/heart/half.png', 'textures/gui/icons.png', [61, 0, 9, 9]],
    foodC: [P + 'hud/food_empty.png', 'textures/gui/icons.png', [16, 27, 9, 9]], foodF: [P + 'hud/food_full.png', 'textures/gui/icons.png', [52, 27, 9, 9]], foodH: [P + 'hud/food_half.png', 'textures/gui/icons.png', [61, 27, 9, 9]],
    armE: [P + 'hud/armor_empty.png', 'textures/gui/icons.png', [16, 9, 9, 9]], armF: [P + 'hud/armor_full.png', 'textures/gui/icons.png', [34, 9, 9, 9]], armH: [P + 'hud/armor_half.png', 'textures/gui/icons.png', [25, 9, 9, 9]],
    xpBg: [P + 'hud/experience_bar_background.png', 'textures/gui/icons.png', [0, 64, 182, 5]], xpFg: [P + 'hud/experience_bar_progress.png', 'textures/gui/icons.png', [0, 69, 182, 5]],
    cross: [P + 'hud/crosshair.png', 'textures/gui/icons.png', [0, 0, 15, 15]],
    btn: [P + 'widget/button.png', 'textures/gui/widgets.png', [0, 66, 200, 20]], btnHi: [P + 'widget/button_highlighted.png', 'textures/gui/widgets.png', [0, 86, 200, 20]], btnOff: [P + 'widget/button_disabled.png', 'textures/gui/widgets.png', [0, 46, 200, 20]],
    logo: ['textures/gui/title/minecraft.png', null, [0, 0, 256, 44]], edition: ['textures/gui/title/edition.png', null, null],
    pano: ['textures/gui/title/background/panorama_0.png', null, null],
    inv: ['textures/gui/container/inventory.png', null, [0, 0, 176, 166]], craft: ['textures/gui/container/crafting_table.png', null, [0, 0, 176, 166]],
    chest: ['textures/gui/container/generic_54.png', null, [0, 0, 176, 222]], furn: ['textures/gui/container/furnace.png', null, [0, 0, 176, 166]],
  };
  const ITEMS = ['diamond_sword', 'bow', 'golden_apple', 'ender_pearl', 'iron_pickaxe', 'diamond_axe', 'cooked_beef', 'arrow', 'totem_of_undying'];
  const itemRel = (n) => `textures/item/${n}.png`;
  const SCENES = ['hud', 'menu', 'inv', 'craft', 'chest', 'furn', 'block', 'item'];

  let scene = 'hud', cat = new Set(), regions = [], busy = false, again = false, spin = 0, raf = 0, faceKey = '';
  const bar = el('div', 'tx-pvbar'), chips = {};
  SCENES.forEach((k) => { const b = el('button', 'tx-chip'); b.type = 'button'; b.onclick = () => { scene = k; paintChips(); render(); }; chips[k] = b; bar.append(b); });
  const note = el('p', 'hint small tx-pvnote'), cv = el('canvas', 'tx-pvcv'), g = cv.getContext('2d'); cv.width = LW * K; cv.height = LH * K;
  const stage3d = el('div', 'tx-3d'), cube = el('div', 'tx-cube'), slab = el('div', 'tx-slab'); stage3d.append(cube, slab);
  const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'], faceEl = {};
  const FT = { front: 'translateZ(60px)', back: 'rotateY(180deg) translateZ(60px)', right: 'rotateY(90deg) translateZ(60px)', left: 'rotateY(-90deg) translateZ(60px)', top: 'rotateX(90deg) translateZ(60px)', bottom: 'rotateX(-90deg) translateZ(60px)' };
  FACES.forEach((f) => { const d = el('div', 'tx-face'); d.style.transform = FT[f]; faceEl[f] = d; cube.append(d); });
  const SL = 10; const layers = []; for (let i = 0; i < SL; i++) { const d = el('div', 'tx-layer'); d.style.transform = `translateZ(${(i - (SL - 1) / 2) * 1.6}px)`; layers.push(d); slab.append(d); }
  host.append(bar, note, cv, stage3d);
  function paintChips() { SCENES.forEach((k) => { chips[k].textContent = tr('tx.pv.' + k); chips[k].classList.toggle('on', k === scene); }); }

  // ---- tìm phần giao diện trong danh mục của phiên bản này ----
  const pick = (key) => { const [n, old, cut] = PARTS[key]; if (cat.has(n)) return { rel: n, cut: null, fixed: PARTS[key][2] }; if (old && cat.has(old)) return { rel: old, cut }; return null; };
  const need = (keys) => { const out = new Set(); keys.forEach((k) => { const p = pick(k); if (p) out.add(p.rel); }); return out; };

  // ---- vẽ ----
  const hit = (x, y, w, h, rel) => regions.push([x, y, w, h, rel]);
  let imgs = new Map();
  const REGION = new Set(['inv', 'craft', 'chest', 'furn', 'logo']);   // phần cắt bên trong ảnh 256 rộng
  function sprite(key, dx, dy, dw, dh, opt = {}) {          // vẽ 1 phần, nhớ vùng bấm
    const p = pick(key); if (!p) return false; const im = imgs.get(p.rel); if (!im) return false;
    const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, f = iw / 256, c = p.cut || (REGION.has(key) ? PARTS[key][2] : null);
    let sx = 0, sy = 0, sw = iw, sh = ih; if (c) { sx = c[0] * f; sy = c[1] * f; sw = c[2] * f; sh = c[3] * f; }
    if (opt.half) { const q = (sw * 49) / 200; if (opt.half === 'r') sx += sw - q; sw = q; }
    g.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh); if (!opt.nohit) hit(dx, dy, dw, dh, p.rel); return true;
  }
  function item(n, x, y) { const r = itemRel(n), im = imgs.get(r); if (!im) return; g.drawImage(im, 0, 0, im.width || im.naturalWidth, im.width || im.naturalWidth, x, y, 16, 16); hit(x, y, 16, 16, r); }
  const text = (t, x, y, col = '#fff', align = 'center', size = 8) => { g.font = `bold ${size}px "Segoe UI", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = '#3f3f3f'; g.fillText(t, x + 1, y + 1); g.fillStyle = col; g.fillText(t, x, y); };
  function bg(dim) {
    const p = pick('pano'), im = p && imgs.get(p.rel);
    if (im) { const iw = im.width, ih = im.height, s = Math.max(LW / iw, LH / ih); g.drawImage(im, (LW - iw * s) / 2, (LH - ih * s) / 2, iw * s, ih * s); hit(0, 0, LW, LH, p.rel); }
    else { const gr = g.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#6aa5ff'); gr.addColorStop(0.6, '#bcd8ff'); gr.addColorStop(0.6, '#5d8f3a'); gr.addColorStop(1, '#3b5f26'); g.fillStyle = gr; g.fillRect(0, 0, LW, LH); }
    g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(0, 0, LW, LH);
  }
  function sceneHud() {
    bg(0.0); const cx = LW / 2 | 0, y = LH - 22;
    sprite('hotbar', cx - 91, y, 182, 22); sprite('hotbarSel', cx - 92 + 40, y - 1, 24, 23);
    ITEMS.forEach((n, i) => item(n, cx - 91 + 3 + i * 20, y + 3));
    for (let i = 0; i < 10; i++) { const x = cx - 91 + i * 8, yy = y - 17; sprite('heartC', x, yy, 9, 9, { nohit: i > 0 }); if (i < 9) sprite('heartF', x, yy, 9, 9, { nohit: i > 0 }); else sprite('heartH', x, yy, 9, 9, { nohit: true }); }
    for (let i = 0; i < 10; i++) { const x = cx + 91 - 9 - i * 8, yy = y - 17; sprite('foodC', x, yy, 9, 9, { nohit: i > 0 }); if (i < 8) sprite('foodF', x, yy, 9, 9, { nohit: i > 0 }); else if (i === 8) sprite('foodH', x, yy, 9, 9, { nohit: true }); }
    for (let i = 0; i < 10; i++) { const x = cx - 91 + i * 8, yy = y - 27; sprite('armE', x, yy, 9, 9, { nohit: i > 0 }); if (i < 8) sprite('armF', x, yy, 9, 9, { nohit: i > 0 }); else if (i === 8) sprite('armH', x, yy, 9, 9, { nohit: true }); }
    sprite('xpBg', cx - 91, y - 7, 182, 5); const p = pick('xpFg'), im = p && imgs.get(p.rel); if (im) { const f = (im.width || 182) / 182; g.drawImage(im, 0, 0, 100 * f, 5 * f, cx - 91, y - 7, 100, 5); hit(cx - 91, y - 7, 100, 5, p.rel); }
    text('12', cx, y - 11, '#80ff20');
    sprite('cross', cx - 7, LH / 2 - 7 - 20, 15, 15);
  }
  function sceneMenu() {
    bg(0.35); const cx = LW / 2 | 0, ly = 24;
    sprite('logo', cx - 128, ly, 256, 44); const e = pick('edition'), ei = e && imgs.get(e.rel); if (ei) { g.drawImage(ei, 0, 0, ei.width, ei.height, cx - 128 + 88, ly + 37, 128, 14); hit(cx - 128 + 88, ly + 37, 128, 14, e.rel); }
    const labels = ['Singleplayer', 'Multiplayer', 'Minecraft Realms'];
    labels.forEach((t, i) => { const y = 92 + i * 24, k = i === 1 ? 'btnHi' : 'btn'; sprite(k, cx - 100, y, 200, 20); text(t, cx, y + 10, i === 1 ? '#ffffa0' : '#fff'); });
    [[cx - 100, 0], [cx + 2, 0]].forEach(([x0]) => { const y0 = 92 + 3 * 24 + 12; sprite('btn', x0, y0, 49, 20, { half: 'l' }); sprite('btn', x0 + 49, y0, 49, 20, { half: 'r', nohit: true }); }); text('Options...', cx - 51, 92 + 3 * 24 + 22); text('Quit Game', cx + 51, 92 + 3 * 24 + 22);
    text('Minecraft', 4, LH - 7, '#fff', 'left', 7);
  }
  function slot(n, x, y) { if (n) item(n, x, y); }
  function container(key, w, h, fill) {
    bg(0.55); const x = (LW - w) / 2 | 0, y = (LH - h) / 2 | 0; sprite(key, x, y, w, h);
    fill(x, y); for (let i = 0; i < 9; i++) slot(ITEMS[i], x + 8 + i * 18 + 0, y + (key === 'chest' ? 198 : 142) + 0);
  }
  const grid3 = (x, y, ox, oy, names) => names.forEach((n, i) => slot(n, x + ox + (i % 3) * 18, y + oy + ((i / 3) | 0) * 18));
  const sceneInv = () => container('inv', 176, 166, (x, y) => { slot('diamond_sword', x + 8 + 2 * 18, y + 84 + 18); slot('golden_apple', x + 8 + 5 * 18, y + 84); slot('iron_pickaxe', x + 8, y + 84 + 36); slot('cooked_beef', x + 98, y + 18); });
  const sceneCraft = () => container('craft', 176, 166, (x, y) => { grid3(x, y, 30, 17, [null, 'diamond_sword', null, null, 'diamond_sword', null, null, 'arrow', null]); slot('diamond_axe', x + 124, y + 35); });
  const sceneChest = () => container('chest', 176, 222, (x, y) => { ITEMS.forEach((n, i) => slot(n, x + 8 + (i % 9) * 18, y + 18 + ((i / 9) | 0) * 18)); slot('arrow', x + 8 + 18, y + 18 + 36); slot('bow', x + 8 + 54, y + 18 + 54); });
  const sceneFurn = () => container('furn', 176, 166, (x, y) => { slot('cooked_beef', x + 56, y + 17); slot('arrow', x + 56, y + 53); slot('golden_apple', x + 116, y + 35); });
  const DRAW = { hud: sceneHud, menu: sceneMenu, inv: sceneInv, craft: sceneCraft, chest: sceneChest, furn: sceneFurn };
  const NEED = {
    hud: () => [...need(['hotbar', 'hotbarSel', 'heartC', 'heartF', 'heartH', 'foodC', 'foodF', 'foodH', 'armE', 'armF', 'armH', 'xpBg', 'xpFg', 'cross', 'pano']), ...ITEMS.map(itemRel).filter((r) => cat.has(r))],
    menu: () => [...need(['logo', 'edition', 'btn', 'btnHi', 'pano'])],
    inv: () => [...need(['inv', 'pano']), ...ITEMS.map(itemRel).filter((r) => cat.has(r))],
    craft: () => [...need(['craft', 'pano']), ...ITEMS.map(itemRel).filter((r) => cat.has(r))],
    chest: () => [...need(['chest', 'pano']), ...ITEMS.map(itemRel).filter((r) => cat.has(r))],
    furn: () => [...need(['furn', 'pano']), ...ITEMS.map(itemRel).filter((r) => cat.has(r))],
  };

  // ---- khối 3D / item xoay ----
  const firstFrame = (im) => { const w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, s = Math.min(w, h), c = document.createElement('canvas'); c.width = s; c.height = s; c.getContext('2d').drawImage(im, 0, 0, s, s, 0, 0, s, s); return c; };
  function blockFaces(rel) {
    const m = /^textures\/block\/(.+?)(_top|_side|_bottom|_front|_back|_end)?\.png$/.exec(rel || ''); if (!m) return null;
    const base = `textures/block/${m[1]}`, has = (suf) => cat.has(`${base}${suf}.png`) || (rel === `${base}${suf}.png`);
    const top = has('_top') ? '_top' : has('_end') ? '_end' : '', side = has('_side') ? '_side' : '', bottom = has('_bottom') ? '_bottom' : top, front = has('_front') ? '_front' : side;
    return { top: `${base}${top}.png`, bottom: `${base}${bottom}.png`, side: `${base}${side}.png`, front: `${base}${front}.png` };
  }
  async function render3d() {
    const cur = API.cur(), isItem = /^textures\/item\//.test(cur || ''), isBlock = /^textures\/block\//.test(cur || '');
    const wantItem = scene === 'item'; let faces = null, rel = null;
    if (!wantItem) { faces = blockFaces(isBlock ? cur : 'textures/block/stone.png') || blockFaces('textures/block/stone.png'); note.textContent = isBlock ? tr('tx.pv.blockNote', { n: cur.split('/').pop() }) : tr('tx.pv.blockDef'); }
    else { rel = isItem ? cur : itemRel('diamond_sword'); note.textContent = isItem ? tr('tx.pv.itemNote', { n: cur.split('/').pop() }) : tr('tx.pv.itemDef'); }
    const list = wantItem ? [rel] : [...new Set(Object.values(faces))]; const got = await API.images(list);
    const url = (r) => { const im = got.get(r); if (!im) return ''; return `url(${firstFrame(im).toDataURL('image/png')})`; };
    if (wantItem) { const u = url(rel); layers.forEach((d) => (d.style.backgroundImage = u)); }
    else { faceEl.top.style.backgroundImage = url(faces.top); faceEl.bottom.style.backgroundImage = url(faces.bottom); ['front', 'back', 'right', 'left'].forEach((f) => (faceEl[f].style.backgroundImage = url(f === 'front' ? faces.front : faces.side))); }
    cube.hidden = wantItem; slab.hidden = !wantItem;
  }
  function spinLoop() {
    cancelAnimationFrame(raf); if (!API.isOpen() || (scene !== 'block' && scene !== 'item')) return;
    spin = (spin + 0.8) % 360; const t = `rotateX(-24deg) rotateY(${spin}deg)`; cube.style.transform = t; slab.style.transform = t; raf = requestAnimationFrame(spinLoop);
  }

  async function render() {
    if (!API.isOpen()) return; if (busy) { again = true; return; } busy = true;
    try {
      const is3d = scene === 'block' || scene === 'item'; cv.hidden = is3d; stage3d.hidden = !is3d;
      if (!cat.size) cat = API.catalog();
      if (is3d) { await render3d(); spinLoop(); }
      else {
        note.textContent = tr('tx.pv.hint'); imgs = await API.images(NEED[scene]());
        g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false; g.clearRect(0, 0, LW, LH); regions = []; DRAW[scene](); g.setTransform(1, 0, 0, 1, 0, 0);
        if (!regions.length) note.textContent = tr('tx.pv.missing');
      }
    } catch { note.textContent = tr('tx.pv.missing'); }
    busy = false; if (again) { again = false; render(); }
  }
  let rT = 0; API.onChange(() => { clearTimeout(rT); rT = setTimeout(render, API.isOpen() ? 60 : 0); });
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LW, y = (e.clientY - r.top) / r.height * LH; let h = null;
    for (let i = regions.length - 1; i >= 0; i--) { const q = regions[i]; if (x >= q[0] && y >= q[1] && x < q[0] + q[2] && y < q[1] + q[3] && q[4]) { h = q; if (q[4] !== (regions[0] && regions[0][4]) || regions.length === 1) break; } }
    if (h) API.open(h[4]);
  });
  cv.addEventListener('mousemove', (e) => {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * LW, y = (e.clientY - r.top) / r.height * LH;
    let over = null; for (let i = regions.length - 1; i >= 0; i--) { const q = regions[i]; if (x >= q[0] && y >= q[1] && x < q[0] + q[2] && y < q[1] + q[3]) { over = q; break; } }
    cv.style.cursor = over ? 'pointer' : 'default'; cv.title = over ? over[4].replace(/^textures\//, '').replace(/\.png$/, '') : '';
  });
  langHooks.push(() => { paintChips(); if (API.isOpen()) render(); });
  paintChips();
})();
