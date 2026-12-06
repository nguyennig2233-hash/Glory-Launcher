// Tab "Ảnh" trong Xưởng Texture: MỖI giao diện của game (hotbar, túi đồ, bàn chế tạo, rương, shulker, phễu, bệ phóng, đe, bàn phù phép, bàn pha chế, các loại lò,
// texture đang mở và nền menu) có ảnh RIÊNG và cách chỉnh RIÊNG (lấp ảnh, thu phóng, vị trí, độ tối, khung ô đồ). Mỗi thẻ có nút chọn ảnh, xem trước và nút Áp dụng.
// Muốn dùng một ảnh cho nhiều giao diện thì bấm "Dùng ảnh này cho tất cả". Ảnh 4K vẫn được, độ nét chọn x1 - x8.
(() => {
  'use strict';
  const API = window.TexStudioAPI; if (!API) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const P = 'textures/gui/sprites/hud/hotbar.png', C = 'textures/gui/container/';
  const row = (n, x, y, dx = 18) => Array.from({ length: n }, (_, i) => [x + i * dx, y]);
  const gridS = (c, r, x, y) => Array.from({ length: c * r }, (_, i) => [x + (i % c) * 18, y + ((i / c) | 0) * 18]);
  const INV = (y0) => [...gridS(9, 3, 8, y0), ...row(9, 8, y0 + 58)];
  const BG = '#3b3b3b', GUI = (k, file, h, slots) => ({ k, rel: C + file, region: [0, 0, 176, h], slots, fill: BG, dim: 25 });
  const FURN = [[56, 17], [56, 53], [116, 35], ...INV(84)];
  // Đích: rel = ảnh riêng của game; old/oldRegion = ảnh ghép cũ (trước 1.20.2); region = vùng dùng trong ảnh ghép (đơn vị của ảnh 256 gốc); slots = vị trí ô đồ
  const TARGETS = [
    { k: 'hotbar', rel: P, old: 'textures/gui/widgets.png', oldRegion: [0, 0, 182, 22], slots: row(9, 3, 3, 20), fill: 'rgba(0,0,0,0.55)', dim: 0 },
    GUI('inv', 'inventory.png', 166, [...Array.from({ length: 4 }, (_, i) => [8, 8 + i * 18]), [77, 62], ...gridS(2, 2, 98, 18), [154, 28], ...INV(84)]),
    GUI('craft', 'crafting_table.png', 166, [...gridS(3, 3, 30, 17), [124, 35], ...INV(84)]),
    GUI('chest', 'generic_54.png', 222, [...gridS(9, 6, 8, 18), ...INV(140)]),
    GUI('shulk', 'shulker_box.png', 166, [...gridS(9, 3, 8, 18), ...INV(84)]),
    GUI('hopper', 'hopper.png', 133, [...row(5, 44, 20), ...INV(51)]),
    GUI('disp', 'dispenser.png', 166, [...gridS(3, 3, 62, 17), ...INV(84)]),
    GUI('furn', 'furnace.png', 166, FURN),
    GUI('blast', 'blast_furnace.png', 166, FURN),
    GUI('smoke', 'smoker.png', 166, FURN),
    GUI('anvil', 'anvil.png', 166, [[27, 47], [76, 47], [134, 47], ...INV(84)]),
    GUI('ench', 'enchanting_table.png', 166, [[15, 47], [35, 47], ...INV(84)]),
    GUI('brew', 'brewing_stand.png', 166, [[56, 51], [79, 58], [102, 51], [79, 17], [17, 17], ...INV(84)]),
    { k: 'cinv', rel: C + 'creative_inventory/tab_inventory.png', region: [0, 0, 195, 136], slots: [...gridS(9, 3, 9, 54), ...row(9, 9, 112)], fill: BG, dim: 25 },   // túi đồ ở chế độ Sáng tạo
    { k: 'citem', rel: C + 'creative_inventory/tab_items.png', region: [0, 0, 195, 136], slots: [...gridS(9, 5, 9, 18), ...row(9, 9, 112)], fill: BG, dim: 25 },   // các tab vật phẩm ở chế độ Sáng tạo
    { k: 'pano', special: true, rels: [0, 1, 2, 3, 4, 5].map((i) => `textures/gui/title/background/panorama_${i}.png`) },
    { k: 'cur', rel: null, region: null, slots: [], fill: 'rgba(0,0,0,0)', dim: 0 },
  ];
  const newP = () => ({ img: null, name: '', fit: 'cover', zoom: 100, ox: 50, oy: 50, dim: null, frames: true, ptype: 'flat', prot: 0, pflip: false });
  const st = { P: {}, sel: 'hotbar', base: new Map(), cur: new Map(), cat: new Set(), f: 4 };
  const pOf = (k) => st.P[k] || (st.P[k] = newP());
  const tOf = (k) => TARGETS.find((t) => t.k === k);

  const prescale = (src, tw, th) => {                                 // thu nhỏ từng bước (ảnh 4K -> vài trăm px) để không bị răng cưa
    let c = src, w = src.width, h = src.height;
    while (w > tw * 2 && h > th * 2) { const n = document.createElement('canvas'); w = Math.max(tw, Math.floor(w / 2)); h = Math.max(th, Math.floor(h / 2)); n.width = w; n.height = h; const g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); c = n; }
    return c;
  };
  function compose(spec, p, factor) {
    const b = st.base.get(spec.rel) || st.base.get('cur-base'), baseW = b.width, baseH = b.height;
    const outW = baseW * factor, outH = baseH * factor, c = document.createElement('canvas'); c.width = outW; c.height = outH; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const bg = st.cur.get(spec.rel); if (bg) g.drawImage(bg, 0, 0, outW, outH);
    const u = outW / baseW, reg = spec.regionUse || [0, 0, baseW, baseH];
    const dx = reg[0] * u, dy = reg[1] * u, dw = reg[2] * u, dh = reg[3] * u;
    g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip(); g.clearRect(dx, dy, dw, dh); g.fillStyle = spec.fill; g.fillRect(dx, dy, dw, dh);
    const im = p.img, iw = im.width, ih = im.height, z = p.zoom / 100; let sw, sh;
    if (p.fit === 'stretch') { sw = dw * z; sh = dh * z; } else { const s = (p.fit === 'cover' ? Math.max(dw / iw, dh / ih) : Math.min(dw / iw, dh / ih)) * z; sw = iw * s; sh = ih * s; }
    const px = dx + (dw - sw) * (p.ox / 100), py = dy + (dh - sh) * (p.oy / 100), src = prescale(im, Math.ceil(sw), Math.ceil(sh));
    g.drawImage(src, px, py, sw, sh);
    const dim = p.dim == null ? spec.dim : p.dim; if (dim) { g.fillStyle = `rgba(0,0,0,${dim / 100})`; g.fillRect(dx, dy, dw, dh); }
    if (p.frames && spec.slots.length) {
      const ox = reg[0] * u, oy = reg[1] * u;
      for (const [sx, sy] of spec.slots) {
        const x = ox + (sx - 1) * u, y = oy + (sy - 1) * u, w = 18 * u, l = Math.max(1, u);
        g.fillStyle = 'rgba(0,0,0,0.30)'; g.fillRect(x, y, w, w);
        g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(x, y, w, l); g.fillRect(x, y, l, w);
        g.fillStyle = 'rgba(255,255,255,0.30)'; g.fillRect(x, y + w - l, w, l); g.fillRect(x + w - l, y, l, w);
      }
    }
    g.restore(); return c;
  }

  // ---- nền menu: một ảnh -> 6 mặt panorama (khối lập phương) ----
  // Quy ước đúng như cách game chụp panorama: mặt 0..3 nhìn về yaw 0, 90, 180, 270 (quay sang phải), mặt 4 nhìn lên, mặt 5 nhìn xuống.
  // Trục: x = đông, y = lên, z = nam. yaw 0 nhìn về phía +z, yaw tăng thì quay sang phải (hướng -x).
  const FACES = (() => {
    const fw = (yaw) => [-Math.sin(yaw), 0, Math.cos(yaw)], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const mk = (f, u) => ({ f, u, r: cr(f, u) });
    return [0, 1, 2, 3].map((i) => mk(fw((i * Math.PI) / 2), [0, 1, 0])).concat([mk([0, 1, 0], [0, 0, -1]), mk([0, -1, 0], [0, 0, 1])]);
  })();
  function stripOf(img, type, maxW) {                                 // ảnh dải ngang quay đủ 360° (ảnh thường được lật gương và nối đuôi để liền mạch)
    const w = img.width, h = img.height, full = type === '360', sw = full ? w : w * 2, sh = h, k = Math.min(1, maxW / sw), tw = Math.max(2, Math.round(sw * k)), th = Math.max(2, Math.round(sh * k));
    const base = prescale(img, full ? tw : Math.ceil(tw / 2), th), c = document.createElement('canvas'); c.width = tw; c.height = th; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (full) g.drawImage(base, 0, 0, tw, th); else { const hw = tw / 2; g.drawImage(base, 0, 0, hw, th); g.save(); g.translate(tw, 0); g.scale(-1, 1); g.drawImage(base, 0, 0, hw, th); g.restore(); }
    return c;
  }
  function panoFaces(img, N, type, rot, flip, dim) {
    const strip = stripOf(img, type, Math.max(N * 5, 1024)), SW = strip.width, SH = strip.height, sd = strip.getContext('2d').getImageData(0, 0, SW, SH).data, full = type === '360';
    const F = SW / (2 * Math.PI), top = [0, 0, 0], bot = [0, 0, 0]; let tn = 0;
    for (let x = 0; x < SW; x += 7) { for (let c = 0; c < 3; c++) { top[c] += sd[x * 4 + c]; bot[c] += sd[((SH - 1) * SW + x) * 4 + c]; } tn++; } for (let c = 0; c < 3; c++) { top[c] /= tn; bot[c] /= tn; }
    const sample = (u, v, out) => {                                    // lấy mẫu bilinear, u quấn vòng, v kẹp mép
      let x = u * SW - 0.5, y = v; const x0 = Math.floor(x), fx = x - x0; y = Math.max(0, Math.min(SH - 1, y)); const y0 = Math.floor(y), fy = y - y0, y1 = Math.min(SH - 1, y0 + 1);
      const xa = ((x0 % SW) + SW) % SW, xb = (xa + 1) % SW;
      for (let c = 0; c < 3; c++) { const a = sd[(y0 * SW + xa) * 4 + c], b = sd[(y0 * SW + xb) * 4 + c], d = sd[(y1 * SW + xa) * 4 + c], e = sd[(y1 * SW + xb) * 4 + c]; out[c] = (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy; }
    };
    const outs = [], px = [0, 0, 0], shade = 1 - (dim || 0) / 100;
    for (const fc of FACES) {
      const cv = document.createElement('canvas'); cv.width = N; cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = ((i + 0.5) / N) * 2 - 1, b = ((j + 0.5) / N) * 2 - 1;
        const dx = fc.f[0] + a * fc.r[0] - b * fc.u[0], dy = fc.f[1] + a * fc.r[1] - b * fc.u[1], dz = fc.f[2] + a * fc.r[2] - b * fc.u[2];
        let yaw = Math.atan2(-dx, dz); if (flip) yaw = -yaw; const hz = Math.hypot(dx, dz), pit = Math.atan2(dy, hz);
        let u = yaw / (2 * Math.PI) + 0.5 + rot / 100; u -= Math.floor(u);
        let v, mix = 0;
        if (full) v = (0.5 - pit / Math.PI) * SH;
        else { v = SH / 2 - F * Math.tan(pit); if (v < 0) mix = Math.min(1, -v / (SH * 0.35)); else if (v > SH - 1) mix = Math.min(1, (v - (SH - 1)) / (SH * 0.35)); }
        sample(u, v, px); if (mix) { const t = v < 0 ? top : bot; for (let c = 0; c < 3; c++) px[c] += (t[c] - px[c]) * mix; }
        const o = (j * N + i) * 4; d[o] = px[0] * shade; d[o + 1] = px[1] * shade; d[o + 2] = px[2] * shade; d[o + 3] = 255;
      }
      g.putImageData(im, 0, 0); outs.push(cv);
    }
    return outs;
  }
  const crossOf = (faces, N) => {                                      // hình chữ thập xem trước: 3 0 1 2 ở giữa, 4 trên, 5 dưới
    const c = document.createElement('canvas'); c.width = N * 4; c.height = N * 3; const g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
    [[3, 0, 1], [0, 1, 1], [1, 2, 1], [2, 3, 1], [4, 1, 0], [5, 1, 2]].forEach(([f, x, y]) => g.drawImage(faces[f], x * N, y * N)); return c;
  };
  // ---- giao diện: bảng chỉnh cho thẻ đang chọn + lưới thẻ (mỗi thẻ một ảnh) ----
  const host = el('div', 'tx-pic pc');
  const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
  const intro = el('p', 'hint'), note = el('p', 'hint small');
  const panel = el('div', 'pc-panel'), pTitle = el('b', 'pc-ptitle'), pName = el('span', 'tx-picname'), ctr = el('div', 'tx-picctr');
  const pHead = el('div', 'pc-phead'); pHead.append(pTitle, pName);
  const sel = (opts, cb) => { const s = el('select'); opts.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s.append(o); }); s.onchange = () => cb(s.value); return s; };
  const slider = (min, max, cb) => { const r = el('input'); r.type = 'range'; r.min = min; r.max = max; const v = el('em'); r.oninput = () => { v.textContent = r.value; cb(+r.value); }; return { r, v, set(x) { r.value = x; v.textContent = x; } }; };
  const lab = (txt, ...n) => { const l = el('label', 'pk-rg'); const s = el('span'); l.append(s, ...n); l._s = s; l._k = txt; return l; };
  const cur = () => pOf(st.sel);
  const fitS = sel([['cover', ''], ['contain', ''], ['stretch', '']], (v) => { cur().fit = v; drawOne(st.sel); });
  const zoomS = slider(100, 400, (v) => { cur().zoom = v; drawOne(st.sel); }), oxS = slider(0, 100, (v) => { cur().ox = v; drawOne(st.sel); }), oyS = slider(0, 100, (v) => { cur().oy = v; drawOne(st.sel); });
  const dimS = slider(0, 80, (v) => { cur().dim = v; drawOne(st.sel); });
  const resS = sel([[1, '×1'], [2, '×2'], [4, '×4'], [8, '×8']], (v) => { st.f = +v; }); resS.value = '4';
  const frC = el('input'); frC.type = 'checkbox'; frC.onchange = () => { cur().frames = frC.checked; drawOne(st.sel); };
  const frL = el('label', 'cg-chk'), frT = el('bdi'); frL.append(frC, frT);
  const lFit = lab('tx.pic.fit', fitS), lZ = lab('tx.pic.zoom', zoomS.r, zoomS.v), lX = lab('tx.pic.x', oxS.r, oxS.v), lY = lab('tx.pic.y', oyS.r, oyS.v), lD = lab('tx.pic.dim', dimS.r, dimS.v), lR = lab('tx.pic.res', resS);
  const pTypeS = sel([['flat', ''], ['360', '']], (v) => { cur().ptype = v; drawOne('pano'); }), pRotS = slider(0, 100, (v) => { cur().prot = v; drawOne('pano'); });
  const pFlC = el('input'); pFlC.type = 'checkbox'; pFlC.onchange = () => { cur().pflip = pFlC.checked; drawOne('pano'); }; const pFlL = el('label', 'cg-chk'), pFlT = el('bdi'); pFlL.append(pFlC, pFlT);
  const lPT = lab('tx.pic.ptype', pTypeS), lPR = lab('tx.pic.prot', pRotS.r, pRotS.v), pano = el('div', 'tx-picpano'); pano.append(lPT, lPR, pFlL); pano.hidden = true;
  ctr.append(lFit, lZ, lX, lY, lD, frL, pano, lR);
  const bAll = el('button', 'ghost'); bAll.type = 'button'; const bApplyAll = el('button', 'solid'); bApplyAll.type = 'button';
  const pAct = el('div', 'pc-pact'); pAct.append(bAll, bApplyAll);
  panel.append(pHead, ctr, pAct);
  const grid = el('div', 'pc-grid');
  host.append(intro, panel, grid, note, file);

  // ---- thẻ ----
  const cards = {};
  function specOf(t) {
    if (t.special) return t.rels.every((r) => st.cat.has(r)) ? { special: true, k: t.k, rels: t.rels } : null;
    if (t.k === 'cur') { const c = API.cur(); return c ? { rel: c, regionUse: null, slots: [], fill: t.fill, dim: 0, k: 'cur' } : null; }
    if (st.cat.has(t.rel)) return { rel: t.rel, regionUse: t.region, slots: t.slots, fill: t.fill, dim: t.dim, k: t.k, atlas: !!t.region };
    if (t.old && st.cat.has(t.old)) return { rel: t.old, regionUse: t.oldRegion, slots: t.slots, fill: t.fill, dim: t.dim, k: t.k, atlas: true };
    return null;
  }
  let pending = '';
  const nameOf = (t, spec) => tr('tx.pic.t.' + t.k) + (t.k === 'cur' && spec ? ' · ' + spec.rel.split('/').pop().replace('.png', '') : '');
  function buildGrid() {
    grid.replaceChildren(); Object.keys(cards).forEach((k) => delete cards[k]);
    TARGETS.forEach((t) => {
      const spec = specOf(t), card = el('div', 'pc-card' + (spec ? '' : ' off') + (t.k === st.sel ? ' sel' : '')), p = pOf(t.k);
      const nm = el('b', '', nameOf(t, spec)), tag = el('span', 'pc-tag'), cv = el('canvas');
      const pick = el('button', 'solid'), clr = el('button', 'ghost'), go = el('button', 'ghost'); [pick, clr, go].forEach((b) => { b.type = 'button'; b.disabled = !spec; });
      pick.onclick = (e) => { e.stopPropagation(); pending = t.k; file.click(); };
      clr.onclick = (e) => { e.stopPropagation(); st.P[t.k] = newP(); refreshAll(); };
      go.onclick = (e) => { e.stopPropagation(); applyOne(t.k); };
      const top = el('div', 'pc-top'); top.append(nm, tag);
      const act = el('div', 'pc-act'); act.append(pick, clr, go);
      card.append(top, cv, act); card.onclick = () => { if (spec) select(t.k); };
      grid.append(card); cards[t.k] = { spec, cv, card, tag, pick, clr, go, nm };
    });
    labelCards();
  }
  function labelCards() {
    for (const t of TARGETS) {
      const x = cards[t.k]; if (!x) continue; const p = pOf(t.k);
      x.nm.textContent = nameOf(t, x.spec); x.pick.textContent = tr(p.img ? 'tx.pic.change' : 'tx.pic.choose'); x.clr.textContent = tr('tx.pic.clear'); x.clr.hidden = !p.img; x.go.textContent = tr('tx.pic.applyOne'); x.go.hidden = !p.img;
      x.tag.textContent = x.spec ? (p.img ? tr('tx.pic.has') : '') : tr('tx.pic.na'); x.tag.className = 'pc-tag' + (p.img ? ' on' : '');
    }
  }
  async function loadBases() {                                          // kích thước gốc của game + ảnh hiện có (của pack hoặc gốc) cho từng đích
    const rels = [...new Set(Object.values(cards).map((x) => x.spec && !x.spec.special && x.spec.rel).filter(Boolean))]; if (!rels.length) return;
    const [van, curI] = await Promise.all([API.vanilla(rels), API.images(rels)]);
    rels.forEach((r) => { if (van.get(r)) st.base.set(r, van.get(r)); if (curI.get(r)) st.cur.set(r, curI.get(r)); });
    const c0 = API.cur(); if (c0 && st.base.get(c0)) st.base.set('cur-base', st.base.get(c0));
  }
  const clear = (cv) => { cv.width = 2; cv.height = 2; cv.getContext('2d').clearRect(0, 0, 2, 2); };
  let dT = {};
  const drawOne = (k) => { clearTimeout(dT[k]); dT[k] = setTimeout(() => doDraw(k), 70); };
  function doDraw(k) {
    const t = tOf(k), x = cards[k]; if (!t || !x || !x.spec) return; const p = pOf(k);
    if (!p.img) {                                                       // chưa có ảnh: cho xem texture hiện tại để biết đang thay cái gì
      const im = x.spec.special ? null : st.cur.get(x.spec.rel); if (!im) { clear(x.cv); return; }
      const reg = x.spec.regionUse || [0, 0, im.width, im.height], b = st.base.get(x.spec.rel) || im, s = im.width / b.width; x.cv.width = Math.round(reg[2] * s); x.cv.height = Math.round(reg[3] * s);
      x.cv.getContext('2d').drawImage(im, reg[0] * s, reg[1] * s, reg[2] * s, reg[3] * s, 0, 0, x.cv.width, x.cv.height); return;
    }
    if (x.spec.special) { const N = 96, out = crossOf(panoFaces(p.img, N, p.ptype, p.prot, p.pflip, p.dim == null ? 0 : p.dim), N); x.cv.width = out.width; x.cv.height = out.height; x.cv.getContext('2d').drawImage(out, 0, 0); return; }
    const b = st.base.get(x.spec.rel) || st.base.get('cur-base'); if (!b) return;
    const out = compose(x.spec, p, Math.max(1, Math.min(2, Math.floor(600 / b.width) || 1)));
    x.cv.width = out.width; x.cv.height = out.height; x.cv.getContext('2d').drawImage(out, 0, 0);
  }
  const drawAll = () => TARGETS.forEach((t) => doDraw(t.k));
  function select(k) {
    st.sel = k; for (const t of TARGETS) if (cards[t.k]) cards[t.k].card.classList.toggle('sel', t.k === k);
    syncPanel();
  }
  function syncPanel() {
    const t = tOf(st.sel), x = cards[st.sel], p = pOf(st.sel), spec = x && x.spec, has = !!(spec && p.img);
    pTitle.textContent = t ? nameOf(t, spec) : ''; pName.textContent = has ? `${p.name} · ${p.img.width} × ${p.img.height}` : tr(spec ? 'tx.pic.none1' : 'tx.pic.na1');
    ctr.hidden = !has; const sp = !!(spec && spec.special);
    frL.hidden = sp || !(spec && spec.slots && spec.slots.length); pano.hidden = !sp; lFit.hidden = lZ.hidden = lX.hidden = lY.hidden = sp;
    if (has) { fitS.value = p.fit; zoomS.set(p.zoom); oxS.set(p.ox); oyS.set(p.oy); dimS.set(p.dim == null ? spec.dim || 0 : p.dim); frC.checked = p.frames; pTypeS.value = p.ptype; pRotS.set(p.prot); pFlC.checked = p.pflip; }
    const n = TARGETS.filter((q) => cards[q.k] && cards[q.k].spec && pOf(q.k).img).length;
    bApplyAll.disabled = !n; bApplyAll.textContent = tr('tx.pic.applyAll', { n }); bAll.hidden = !has; bAll.textContent = tr('tx.pic.copyAll');
  }
  function refreshAll() { labelCards(); drawAll(); syncPanel(); }

  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f || !pending) return; const k = pending; pending = '';
    try { const bmp = await createImageBitmap(f), p = pOf(k); p.img = bmp; p.name = f.name; st.sel = k; if (cards[k]) { for (const t of TARGETS) cards[t.k] && cards[t.k].card.classList.toggle('sel', t.k === k); } API.say('', false); refreshAll(); }
    catch { API.say(tr('tx.pic.bad'), true); }
  };
  bAll.onclick = () => {                                                // cùng một ảnh cho mọi giao diện còn trống ảnh; chỉnh sửa của từng cái vẫn riêng
    const src = cur(); if (!src.img) return;
    for (const t of TARGETS) { if (!cards[t.k] || !cards[t.k].spec || t.k === st.sel || pOf(t.k).img) continue; const p = pOf(t.k); p.img = src.img; p.name = src.name; }
    refreshAll();
  };

  // ---- áp dụng vào pack ----
  async function applyTarget(k) {
    const t = tOf(k), x = cards[k], p = pOf(k); if (!x || !x.spec || !p.img) return null;
    if (x.spec.special) {
      const N = Math.min(1024, 256 * st.f), faces = panoFaces(p.img, N, p.ptype, p.prot, p.pflip, p.dim == null ? 0 : p.dim);
      for (let i = 0; i < 6; i++) await API.put(x.spec.rels[i], faces[i]); return { name: `${tr('tx.pic.t.pano')} ${N}px`, lowered: false };
    }
    const b = st.base.get(x.spec.rel) || st.base.get('cur-base'); if (!b) return null;
    let f = st.f; while (f > 1 && (b.width * f > 4096 || b.height * f > 4096)) f /= 2;
    let out, blob; for (;;) { out = compose(x.spec, p, f); blob = await new Promise((r) => out.toBlob(r, 'image/png')); if (blob && blob.size <= 7.5 * 1048576) break; if (f <= 1) throw new Error('tx_png'); f /= 2; }
    await API.put(x.spec.rel, out); return { name: `${tr('tx.pic.t.' + t.k)} ×${f}`, lowered: f !== st.f };
  }
  async function run(keys) {
    bApplyAll.disabled = true; const done = []; let lowered = false;
    try { for (const k of keys) { const r = await applyTarget(k); if (r) { done.push(r.name); lowered = lowered || r.lowered; } } API.say(tr('tx.pic.done', { list: done.join(', ') }) + (lowered ? ' ' + tr('tx.pic.lowered') : '')); }
    catch (e) { API.say(API.err(e), true); }
    syncPanel();
  }
  const applyOne = (k) => run([k]);
  bApplyAll.onclick = () => run(TARGETS.map((t) => t.k).filter((k) => cards[k] && cards[k].spec && pOf(k).img));

  async function show() { st.cat = API.catalog(); buildGrid(); await loadBases(); if (!cards[st.sel] || !cards[st.sel].spec) st.sel = (TARGETS.find((t) => cards[t.k] && cards[t.k].spec) || TARGETS[0]).k; select(st.sel); drawAll(); }
  function labels() {
    intro.textContent = tr('tx.pic.intro2'); note.textContent = tr('tx.pic.note');
    [lFit, lZ, lX, lY, lD, lR, lPT, lPR].forEach((l) => (l._s.textContent = tr(l._k))); frT.textContent = tr('tx.pic.frames'); pFlT.textContent = tr('tx.pic.pflip'); [...pTypeS.options].forEach((o) => (o.textContent = tr('tx.pic.ptype.' + o.value)));
    [...fitS.options].forEach((o) => (o.textContent = tr('tx.pic.fit.' + o.value)));
    if (grid.children.length) { labelCards(); syncPanel(); }
  }
  API.addTab('pic', () => tr('tx.tab.pic'), host, show);
  langHooks.push(labels); labels();
})();
