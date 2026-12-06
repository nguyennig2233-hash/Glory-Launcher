(() => {
  const N = 64, SC = 6, PS = 6;
  const tex = document.createElement('canvas'); tex.width = tex.height = N;
  const t = tex.getContext('2d', { willReadFrequently: true });
  const cv = $('#skin-canvas'), cx = cv.getContext('2d');
  const bg = document.createElement('canvas'); bg.width = bg.height = N * SC;
  const bx = bg.getContext('2d');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { bx.fillStyle = (x + y) % 2 ? '#1d1d21' : '#26262b'; bx.fillRect(x * SC, y * SC, SC, SC); }

  const REG = [
    ['Đầu', 0, 0, 32, 16], ['Mũ', 32, 0, 32, 16],
    ['Chân P', 0, 16, 16, 16], ['Thân', 16, 16, 24, 16], ['Tay P', 40, 16, 16, 16],
    ['Quần P', 0, 32, 16, 16], ['Áo', 16, 32, 24, 16], ['Tay áo P', 40, 32, 16, 16],
    ['Chân T', 16, 48, 16, 16], ['Tay T', 32, 48, 16, 16], ['Quần T', 0, 48, 16, 16], ['Tay áo T', 48, 48, 16, 16],
  ];
  const PALETTE = ['#ffbe2e', '#ffd36b', '#b88614', '#17130a', '#ffffff', '#9a9aa3', '#3a3a40', '#0b0b0d', '#e0b07a', '#f1c27d', '#c68642', '#8d5524', '#5a3a1a', '#2b6cb0', '#3b82f6', '#22c55e', '#ef4444', '#a855f7'];

  let tool = 'pen', size = 1, color = '#ffbe2e', model = 'classic', loadedFor = null;
  let undo = [], redo = [], drawing = false, last = null, raf = 0;
  let sym = true, cur = null, lab = null, mirCache = { slim: null, fn: null };   // sym: đối xứng 3D; cur: nét vẽ nâng cao đang kéo; lab: bảng công cụ nâng cao
  const mirrorFn = () => { const slim = model === 'slim'; if (mirCache.slim !== slim) mirCache = { slim, fn: PK.skinMirror(slim) }; return mirCache.fn; };
  const newStroke = () => new PK.Stroke({ tool, ctx: t, W: N, H: N, color, color2: PK.color2, size, stamp: PK.stamp, regions: PK.skinRegions(model === 'slim'), mirror: sym ? mirrorFn() : null });
  const guide = $('#sk-guide'), grid = $('#sk-grid'), over = $('#sk-over');

  const status = (m, err) => { const s = $('#sk-status'); s.textContent = m; s.classList.toggle('err', !!err); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  // ---- Xem trước nhân vật (trước / sau) ----
  function figure(ctx, back) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const aw = model === 'slim' ? 3 : 4, x0 = (16 - (aw * 2 + 8)) / 2;
    const put = (sx, sy, w, h, dx, dy) => ctx.drawImage(tex, sx, sy, w, h, dx * PS, dy * PS, w * PS, h * PS);
    for (let L = 0; L < 2; L++) {
      if (L && !over.checked) break;
      const o = 16 * L, b = back ? 1 : 0;
      put((back ? 24 : 8) + 32 * L, 8, 8, 8, x0 + aw, 0);                       // đầu
      put(back ? 32 : 20, 20 + o, 8, 12, x0 + aw, 8);                           // thân
      put(44 + (back ? aw + 4 : 0), 20 + o, aw, 12, back ? x0 + aw + 8 : x0, 8); // tay phải
      put(36 + o + (back ? aw + 4 : 0), 52, aw, 12, back ? x0 : x0 + aw + 8, 8);  // tay trái
      put(4 + 8 * b, 20 + o, 4, 12, back ? x0 + aw + 4 : x0 + aw, 20);          // chân phải
      put((L ? 4 : 20) + 8 * b, 52, 4, 12, back ? x0 + aw : x0 + aw + 4, 20);   // chân trái
    }
  }
  // Texture 512x512 = skin phóng 8 lần + lưới ở biên mỗi texel, dùng cho mô hình 3D khi bật "Lưới"
  const gtex = document.createElement('canvas'); gtex.width = gtex.height = 512;
  function gridTex() {
    const g = gtex.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 512, 512); g.drawImage(tex, 0, 0, 512, 512);
    for (let i = 0; i < N; i++) {
      const major = i % 8 === 0, a = major ? 0.85 : 0.55;
      g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(i * 8, 0, 1, 512); g.fillRect(0, i * 8, 512, 1);
      g.fillStyle = `rgba(255,255,255,${major ? 0.6 : 0.34})`; g.fillRect(i * 8 + 1, 0, 1, 512); g.fillRect(0, i * 8 + 1, 512, 1);
    }
    return gtex;
  }
  function draw() {
    raf = 0;
    if (s3) { s3.setModel(model === 'slim'); s3.showOuter(over.checked || layer === 1); s3.setTexture(grid.checked ? gridTex() : tex, grid.checked); }
    cx.imageSmoothingEnabled = false;
    cx.clearRect(0, 0, N * SC, N * SC);
    cx.drawImage(bg, 0, 0);
    cx.drawImage(tex, 0, 0, N * SC, N * SC);
    if (grid.checked) {
      // Lưới 2 lớp (tối + sáng) để thấy rõ trên cả màu sáng lẫn tối; đường đậm hơn ở mỗi 8 ô (khớp kích thước mặt khối)
      for (const [off, dark] of [[0, true], [1, false]]) {
        for (let pass = 0; pass < 2; pass++) {
          cx.strokeStyle = dark ? (pass ? 'rgba(0,0,0,.8)' : 'rgba(0,0,0,.5)') : (pass ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.3)');
          cx.lineWidth = 1; cx.beginPath();
          for (let i = 0; i <= N; i++) {
            if ((i % 8 === 0) !== !!pass) continue;
            const v = i * SC + off + .5; cx.moveTo(v, 0); cx.lineTo(v, N * SC); cx.moveTo(0, v); cx.lineTo(N * SC, v);
          }
          cx.stroke();
        }
      }
    }
    if (guide.checked) {
      cx.font = '10px "Segoe UI", sans-serif';
      const cs = getComputedStyle(document.documentElement), glow = cs.getPropertyValue('--glow').trim() || '255,190,46', hi = cs.getPropertyValue('--gold-hi').trim() || '#ffd36b';   // theo màu chủ đạo
      for (const [i, [, x, y, w, h]] of REG.entries()) {
        const n = tr('reg.' + i);
        cx.strokeStyle = `rgba(${glow},.55)`; cx.lineWidth = 1; cx.strokeRect(x * SC + .5, y * SC + .5, w * SC - 1, h * SC - 1);
        cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)'; cx.strokeText(n, x * SC + 3, y * SC + 11);
        cx.fillStyle = hi; cx.fillText(n, x * SC + 3, y * SC + 11);
      }
    }
    figure($('#sk-front').getContext('2d'), false);
    figure($('#sk-back').getContext('2d'), true);
  }
  const queue = () => raf || (raf = requestAnimationFrame(draw));

  // ---- Mẫu skin trống (màu theo tone vàng đen) ----
  function template() {
    t.clearRect(0, 0, N, N);
    const R = (c, x, y, w, h) => { t.fillStyle = c; t.fillRect(x, y, w, h); };
    const skin = '#e0b07a', hair = '#4a2f14', shirt = '#ffbe2e', pants = '#2a2a30', boot = '#17171a';
    R(skin, 0, 0, 32, 16); R(hair, 8, 0, 8, 8); R(hair, 0, 8, 32, 2);         // đầu + tóc
    R('#ffffff', 9, 11, 2, 1); R('#ffffff', 13, 11, 2, 1); R('#3b3b8a', 10, 11, 1, 1); R('#3b3b8a', 14, 11, 1, 1); R('#b0705a', 11, 14, 2, 1);
    R(shirt, 16, 16, 24, 16);                                                  // thân
    for (const [ox, oy] of [[40, 16], [32, 48]]) { R(skin, ox, oy, 16, 16); R(shirt, ox, oy, 16, 8); } // tay
    for (const [ox, oy] of [[0, 16], [16, 48]]) { R(pants, ox, oy, 16, 16); R(boot, ox, oy + 13, 16, 3); } // chân
  }
  function loadImg(src) {
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  }

  // ---- Skin mặc định của Minecraft (Steve / Alex) ----
  // Skin cũ 64x32 thì chuyển sang 64x64: chép nửa trên, lật tay/chân phải sang trái
  function legacyTo64(im) {
    t.clearRect(0, 0, N, N); t.drawImage(im, 0, 0);
    if (im.height !== 32) return;
    const flip = (sx, sy, w, h, dx, dy) => {
      t.save(); t.translate(dx + w, dy); t.scale(-1, 1); t.drawImage(im, sx, sy, w, h, 0, 0, w, h); t.restore();
    };
    for (const [sx, sy, dx, dy] of [[4, 16, 20, 48], [8, 16, 24, 48], [0, 20, 16, 52], [4, 20, 20, 52], [8, 20, 24, 52], [12, 20, 28, 52], [44, 16, 36, 48], [48, 16, 40, 48], [40, 20, 32, 52], [44, 20, 36, 52], [48, 20, 40, 52], [52, 20, 44, 52]]) flip(sx, sy, 4, sy === 16 ? 4 : 12, dx, dy);
  }
  async function defaultSkin() {
    try {
      const b64 = await glory.skinDefault(model === 'slim');
      if (b64) { legacyTo64(await loadImg('data:image/png;base64,' + b64)); return; }
    } catch {}
    template();                                                                 // offline và chưa có cache: dùng mẫu vẽ tay
  }

  // ---- Công cụ vẽ ----
  const pushUndo = () => { undo.push(t.getImageData(0, 0, N, N)); if (undo.length > 60) undo.shift(); redo = []; };
  function stamp(x, y) {
    const px = (X, Y) => { if (X < 0 || Y < 0 || X >= N || Y >= N) return; if (tool === 'eraser') t.clearRect(X, Y, 1, 1); else { t.fillStyle = color; t.fillRect(X, Y, 1, 1); } };
    const m = sym ? mirrorFn() : null;                                                   // đối xứng: vẽ thêm điểm đối diện
    for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) { px(x + dx, y + dy); if (m) { const q = m(x + dx, y + dy); if (q) for (const [mx, my] of q) px(mx, my); } }
  }
  function line(a, b) {
    let [x0, y0] = a; const [x1, y1] = b;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      stamp(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function fill(x, y) {
    const img = t.getImageData(0, 0, N, N), d = img.data, i0 = (y * N + x) * 4;
    const tr = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]], nc = [...rgb(color), 255];
    if (tr.every((v, k) => v === nc[k])) return;
    const same = (i) => d[i] === tr[0] && d[i + 1] === tr[1] && d[i + 2] === tr[2] && d[i + 3] === tr[3];
    const st = [[x, y]];
    while (st.length) {
      const [px, py] = st.pop();
      if (px < 0 || py < 0 || px >= N || py >= N) continue;
      const i = (py * N + px) * 4;
      if (!same(i)) continue;
      d[i] = nc[0]; d[i + 1] = nc[1]; d[i + 2] = nc[2]; d[i + 3] = 255;
      st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
    }
    t.putImageData(img, 0, 0);
  }
  function setColor(h) { color = h; $('#sk-color').value = h; if (lab) lab.syncColor(); }
  function pick(x, y) {
    const [r, g, b, a] = t.getImageData(x, y, 1, 1).data;
    if (!a) return status(tr('sk.s.alpha'));
    setColor('#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join(''));
    selectTool('pen');
  }
  function selectTool(n) {
    tool = n; document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === n)); if (lab) lab.sync(n);
    if (PK.needs2D(n) && view === '3d') { setView('2d'); status(tr('pk.2d')); }          // hình khối / chuyển màu chỉ có nghĩa trên bản 2D
  }
  const cell = (e) => {
    const r = cv.getBoundingClientRect();
    return [Math.min(N - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * N))), Math.min(N - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * N)))];
  };

  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const c = cell(e);
    if (tool === 'pick') return pick(...c);
    pushUndo(); PK.addRecent(color);
    if (PK.isExt(tool)) { cur = newStroke(); cur.down(c[0], c[1]); queue(); return; }
    if (tool === 'fill') { fill(...c); queue(); return; }
    drawing = true; last = c; stamp(...c); queue();
  });
  cv.addEventListener('pointermove', (e) => {
    const c = cell(e); $('#sk-pos').textContent = `x ${c[0]}, y ${c[1]}`;
    if (cur) { cur.move(c[0], c[1], e.shiftKey); queue(); return; }
    if (!drawing) return;
    line(last, c); last = c; queue();
  });
  const stop = () => { drawing = false; last = null; cur = null; };
  cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);

  function doUndo() { if (!undo.length) return; redo.push(t.getImageData(0, 0, N, N)); t.putImageData(undo.pop(), 0, 0); queue(); }
  function doRedo() { if (!redo.length) return; undo.push(t.getImageData(0, 0, N, N)); t.putImageData(redo.pop(), 0, 0); queue(); }
  document.addEventListener('keydown', (e) => {
    if ($('#page-skins').hidden || !(e.ctrlKey || e.metaKey) || /input|select/i.test(document.activeElement.tagName)) return;
    if (e.key === 'z') { e.preventDefault(); doUndo(); } else if (e.key === 'y') { e.preventDefault(); doRedo(); }
  });

  // ---- Vẽ trực tiếp trên mô hình 3D ----
  const c3 = $('#skin-3d');
  const s3 = typeof Skin3D !== 'undefined' ? Skin3D.create(c3) : null;
  let layer = 0, orbit = null, last3 = null, view = '3d';
  function setView(v) {
    view = s3 ? v : '2d'; if (view === '3d' && PK.needs2D(tool)) selectTool('pen');
    c3.hidden = view !== '3d'; cv.hidden = view !== '2d'; $('#sk-tip').hidden = view !== '3d';
    document.querySelectorAll('#sk-view button').forEach((b) => b.classList.toggle('on', b.dataset.view === view));
    queue();
  }
  const dab = (h) => { const o = (size - 1) >> 1; stamp(h.x - o, h.y - o); };
  if (s3) {
    const hit = (x, y) => s3.pick(x, y, layer);
    c3.addEventListener('contextmenu', (e) => e.preventDefault());
    c3.addEventListener('pointerdown', (e) => {
      e.preventDefault(); c3.setPointerCapture(e.pointerId);
      const h = e.button === 0 ? hit(e.clientX, e.clientY) : null;
      if (!h) { orbit = { x: e.clientX, y: e.clientY }; return; }   // kéo ở vùng trống hoặc chuột phải: xoay
      if (tool === 'pick') return pick(h.x, h.y);
      pushUndo(); PK.addRecent(color);
      if (PK.isExt(tool)) { cur = newStroke(); cur.down(h.x, h.y); drawing = true; last3 = { x: e.clientX, y: e.clientY }; queue(); return; }
      if (tool === 'fill') { fill(h.x, h.y); queue(); return; }
      drawing = true; last3 = { x: e.clientX, y: e.clientY }; dab(h); queue();
    });
    c3.addEventListener('pointermove', (e) => {
      if (orbit) { s3.orbit(e.clientX - orbit.x, e.clientY - orbit.y); orbit = { x: e.clientX, y: e.clientY }; return; }
      if (drawing && last3) {
        const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - last3.x, e.clientY - last3.y) / 2));
        for (let i = 1; i <= n; i++) { const h = hit(last3.x + ((e.clientX - last3.x) * i) / n, last3.y + ((e.clientY - last3.y) * i) / n); if (h) { if (cur) cur.paint(h.x, h.y); else dab(h); } }
        last3 = { x: e.clientX, y: e.clientY }; queue(); return;
      }
      const h = hit(e.clientX, e.clientY);
      s3.setHover(h); $('#sk-pos').textContent = h ? `x ${h.x}, y ${h.y}` : '';
    });
    const end3 = () => { drawing = false; last3 = null; orbit = null; cur = null; };
    c3.addEventListener('pointerup', end3); c3.addEventListener('pointercancel', end3);
    c3.addEventListener('pointerleave', () => { if (!drawing) s3.setHover(null); });
    c3.addEventListener('wheel', (e) => { e.preventDefault(); s3.zoom(e.deltaY); }, { passive: false });
    c3.addEventListener('dblclick', () => s3.reset());
  }
  document.querySelectorAll('#sk-view button').forEach((b) => (b.onclick = () => setView(b.dataset.view)));
  document.querySelectorAll('#sk-layer button').forEach((b) => (b.onclick = () => {
    layer = +b.dataset.layer;
    document.querySelectorAll('#sk-layer button').forEach((x) => x.classList.toggle('on', x === b));
    queue();
  }));
  if (!s3) $('#sk-view').hidden = true;
  setView(s3 ? '3d' : '2d');

  // ---- Giao diện ----
  document.querySelectorAll('.tool').forEach((b) => (b.onclick = () => selectTool(b.dataset.tool)));
  $('#sk-color').oninput = (e) => { color = e.target.value; if (lab) lab.syncColor(); };
  $('#sk-size').onchange = (e) => (size = +e.target.value);
  for (const c of PALETTE) {
    const b = document.createElement('button'); b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', c);
    b.onclick = () => { setColor(c); if (tool === 'pick' || tool === 'eraser') selectTool('pen'); };
    $('#sk-palette').append(b);
  }
  document.querySelectorAll('input[name=sk-model]').forEach((r) => (r.onchange = () => { model = r.value; queue(); }));
  [guide, grid, over].forEach((c) => (c.onchange = queue));
  $('#sk-undo').onclick = doUndo; $('#sk-redo').onclick = doRedo;
  $('#sk-new').onclick = async () => { pushUndo(); await defaultSkin(); queue(); status(tr('sk.s.newDone')); };

  $('#sk-import').onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const u = URL.createObjectURL(f);
    loadImg(u).then((im) => {
      if (im.width !== 64 || im.height !== 64) return status(tr('sk.s.bad64'), true);
      pushUndo(); t.clearRect(0, 0, N, N); t.drawImage(im, 0, 0); queue(); status(tr('sk.s.imported'));
    }).catch(() => status(tr('sk.s.readfail'), true)).finally(() => { URL.revokeObjectURL(u); e.target.value = ''; });
  };
  $('#sk-export').onclick = () => {
    const acc = S.accounts.find((a) => a.id === S.selected);
    tex.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (acc ? acc.name : 'skin') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  };
  $('#sk-save').onclick = async () => {
    const acc = S.accounts.find((a) => a.id === S.selected); if (!acc) return;
    try {
      S = { ...S, ...(await glory.skinSave(acc.id, tex.toDataURL('image/png').split(',')[1], model)) };
      render(); status(tr('sk.s.saved'));
    } catch (e) { status(clean(e), true); }
  };
  $('#sk-clear').onclick = async () => {
    const acc = S.accounts.find((a) => a.id === S.selected); if (!acc) return;
    S = { ...S, ...(await glory.skinClear(acc.id)) }; render(); status(tr('sk.s.cleared'));
  };

  // ---- Công cụ nâng cao (hình khối, chuyển màu, làm sáng/tối, con dấu, đối xứng...) ----
  I18N.extend('en', { 'pk.sk.r2l': 'Copy right arm & leg → left', 'pk.sk.l2r': 'Copy left arm & leg → right', 'pk.sk.sym': 'Symmetrize head & body', 'pk.sk.done': 'Done. You can undo.' });
  I18N.extend('vi', { 'pk.sk.r2l': 'Chép tay & chân phải → trái', 'pk.sk.l2r': 'Chép tay & chân trái → phải', 'pk.sk.sym': 'Làm đầu & thân đối xứng', 'pk.sk.done': 'Xong. Có thể hoàn tác.' });
  function copyLimbs(fromRight) {                                                          // chép nguyên tay/chân (cả lớp áo ngoài) sang bên kia, đã lật đúng mặt
    const B = PK.skinBoxes(model === 'slim'), M = mirrorFn(), img = t.getImageData(0, 0, N, N), src = new Uint8ClampedArray(img.data);
    for (const nm of fromRight ? ['rarm', 'rsleeve', 'rleg', 'rpants'] : ['larm', 'lsleeve', 'lleg', 'lpants']) for (const [fx, fy, fw, fh] of Object.values(PK.skinFaces(...B[nm].slice(0, 5)))) for (let y = fy; y < fy + fh; y++) for (let x = fx; x < fx + fw; x++) {
      const m = M(x, y); if (!m) continue; const [mx, my] = m[0], a = (y * N + x) * 4, b = (my * N + mx) * 4; for (let k = 0; k < 4; k++) img.data[b + k] = src[a + k];
    }
    t.putImageData(img, 0, 0); status(tr('pk.sk.done'));
  }
  function symmetrize() {                                                                  // nửa trái của mặt trước/sau/trên/dưới chép sang nửa phải
    const B = PK.skinBoxes(model === 'slim'), img = t.getImageData(0, 0, N, N), d = img.data;
    for (const nm of ['head', 'hat', 'body', 'jacket']) { const f = PK.skinFaces(...B[nm].slice(0, 5)); for (const fn of ['front', 'back', 'top', 'bottom']) { const [fx, fy, fw, fh] = f[fn]; for (let y = fy; y < fy + fh; y++) for (let i = 0; i < fw >> 1; i++) { const a = (y * N + fx + i) * 4, b = (y * N + fx + fw - 1 - i) * 4; for (let k = 0; k < 4; k++) d[b + k] = d[a + k]; } } }
    t.putImageData(img, 0, 0); status(tr('pk.sk.done'));
  }
  lab = PK.mountLab($('#sk-lab'), {
    ctx: () => t, W: () => N, H: () => N, push: pushUndo, redraw: queue, setTool: selectTool, getColor: () => color, setColor,
    parts: () => REG.map(([, x, y, w, h], i) => ({ name: tr('reg.' + i), rect: [x, y, w, h] })),
    sym: { get: () => sym, set: (v) => (sym = v) },
    extras: [{ label: () => tr('pk.sk.r2l'), fn: () => copyLimbs(true) }, { label: () => tr('pk.sk.l2r'), fn: () => copyLimbs(false) }, { label: () => tr('pk.sk.sym'), fn: symmetrize }],
  });
  lab.sync(tool);
  PK.bindKeys({
    active: () => !$('#page-skins').hidden, setTool: selectTool,
    size: (dv) => { size = Math.max(1, Math.min(3, size + dv)); $('#sk-size').value = String(size); },
    swap: () => { const a = color; setColor(PK.color2); PK.color2 = a; lab.syncColor(); },
  });

  // ---- Mở trang: nạp skin của tài khoản đang chọn ----
  window.skinOpen = async () => {
    const acc = S.accounts.find((a) => a.id === S.selected);
    $('#sk-who').textContent = acc ? acc.name : tr('sk.nowho');
    $('#sk-save').disabled = $('#sk-clear').disabled = !acc;
    const id = acc ? acc.id : null;
    if (id === loadedFor && loadedFor !== null) return queue();
    loadedFor = id; undo = []; redo = [];
    let ok = false;
    if (acc) {
      const r = await glory.skinGet(acc.id);
      if (r) {
        try {
          const im = await loadImg('data:image/png;base64,' + r.png);
          t.clearRect(0, 0, N, N); t.drawImage(im, 0, 0);
          model = r.model; document.querySelector(`input[name=sk-model][value=${model}]`).checked = true; ok = true;
        } catch {}
      }
    }
    if (!ok) await defaultSkin();
    queue();
  };
  window.skinRedraw = queue;
})();
