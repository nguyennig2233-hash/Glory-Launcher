// Hình nền menu chính (ảnh thường hoặc ảnh động GIF / WebP / APNG): nằm sau nút và logo, đè lên panorama của game.
// Tách khung bằng ImageDecoder của Chromium, thu nhỏ cho vừa bộ nhớ card đồ họa, gửi từng khung cho tiến trình chính lưu,
// rồi launcher chép vào config/glory-menu/bg khi bấm Chơi. Mod Glory Menu phát lại (xem mod-src/glory-menu).
(() => {
  'use strict';
  const page = $('#page-menu'); if (!page) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const MAXF = 60, BUDGET = 96 * 1048576, STILL = [1920, 1080];   // tối đa 60 khung, ~96 MB bộ nhớ đồ họa trong game; ảnh tĩnh tối đa 1920x1080
  const ANIM = /^image\/(gif|webp|png|apng|avif)$/;
  const errTxt = (e) => { const m = /mn_[a-z_]+/.exec(String((e && e.message) || e)); const t = tr('mw.e.' + (m ? m[0].slice(3) : 'fail')); return t.startsWith('mw.e.') ? tr('mw.e.fail') : t; };

  // ---------- đọc ảnh -> các khung ----------
  const sizeFor = (sw, sh, n) => {
    const maxPx = n > 1 ? Math.min(STILL[0] * STILL[1], BUDGET / 4 / n) : STILL[0] * STILL[1];
    const k = Math.min(1, STILL[0] / sw, STILL[1] / sh, Math.sqrt(maxPx / (sw * sh)));
    return [Math.max(16, Math.round(sw * k)), Math.max(16, Math.round(sh * k))];
  };
  const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return [c, g]; };
  // Video (mp4 / mov / webm / m4v): lấy tối đa MAXV giây đầu, khoảng 10 khung/giây, không có tiếng (mod Glory Menu chỉ vẽ hình).
  const MAXV = 6, VID = /\.(mp4|m4v|mov|webm|mkv)$/i;
  const isVideo = (f) => /^video\//i.test(f.type || '') || VID.test(f.name || '');
  async function decodeVideo(file, onProg) {
    const url = URL.createObjectURL(file), v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = url;
    try {
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('mn_video')); setTimeout(() => no(new Error('mn_video')), 20000); });
      const dur = v.duration, sw = v.videoWidth, sh = v.videoHeight;
      if (!isFinite(dur) || dur <= 0 || !sw || !sh) throw new Error('mn_video');
      const secs = Math.min(dur, MAXV), keep = Math.min(MAXF, Math.max(2, Math.round(secs * 10))), step = secs / keep;
      const [w, h] = sizeFor(sw, sh, keep), frames = [], delays = [];
      for (let i = 0; i < keep; i++) {
        v.currentTime = Math.min(i * step, Math.max(0, dur - 0.05));
        await new Promise((ok) => { const t = setTimeout(ok, 4000); v.onseeked = () => { clearTimeout(t); ok(); }; });
        const [c, g] = newCanvas(w, h); g.drawImage(v, 0, 0, w, h); frames.push(c); delays.push(clamp(Math.round(step * 1000), 20, 10000));
        if (onProg) onProg(i / keep);
      }
      return { frames, delays, w, h, sw, sh, total: keep, still: false, clipped: dur > MAXV + 0.2, secs: Math.round(secs) };
    } finally { URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); }
  }
  async function decode(file, onProg) {
    const type = (file.type || '').toLowerCase(), data = await file.arrayBuffer();
    if (isVideo(file)) return decodeVideo(file, onProg);
    if (typeof ImageDecoder !== 'undefined' && ANIM.test(type)) {
      const dec = new ImageDecoder({ data, type }); await dec.tracks.ready;
      const total = Math.max(1, dec.tracks.selectedTrack.frameCount), keep = Math.min(total, MAXF);
      const idx = Array.from({ length: keep }, (_, j) => Math.floor((j * total) / keep));
      const r0 = await dec.decode({ frameIndex: 0 }), sw = r0.image.displayWidth, sh = r0.image.displayHeight; r0.image.close();
      const [w, h] = sizeFor(sw, sh, keep), frames = [], delays = []; let next = 0;
      for (let i = 0; i < total; i++) {
        const r = await dec.decode({ frameIndex: i }), d = Math.round((r.image.duration || 100000) / 1000);
        if (i === idx[next]) { const [c, g] = newCanvas(w, h); g.drawImage(r.image, 0, 0, w, h); frames.push(c); delays.push(0); next++; }
        delays[frames.length - 1] += d < 20 ? 100 : d;   // khung bị bỏ qua dồn thời gian vào khung giữ lại: tổng thời lượng không đổi
        r.image.close(); if (onProg && i % 8 === 0) onProg(i / total);
      }
      try { dec.close(); } catch {}
      return { frames, delays: delays.map((d) => clamp(d, 20, 10000)), w, h, sw, sh, total, still: total === 1 };
    }
    const bmp = await createImageBitmap(file), [w, h] = sizeFor(bmp.width, bmp.height, 1), [c, g] = newCanvas(w, h); g.drawImage(bmp, 0, 0, w, h);
    const lost = ANIM.test(type) && typeof ImageDecoder === 'undefined'; bmp.close();
    return { frames: [c], delays: [100], w, h, sw: bmp.width, sh: bmp.height, total: 1, still: true, lost };
  }
  const toB64 = (c) => new Promise((ok, no) => c.toBlob((b) => { if (!b) return no(new Error('mn_png')); const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); }, 'image/png'));

  // ---------- trạng thái + hiển thị trong trình thiết kế ----------
  const S = { info: { has: false }, frames: [], t0: performance.now(), busy: false, tm: 0 };
  const total = () => S.info.has ? S.info.ms : 0;
  function curFrame() {
    const n = S.frames.length; if (!n) return null; if (n === 1 || !S.delays) return S.frames[0];
    const t = (((performance.now() - S.t0) * (S.info.speed || 100)) / 100) % Math.max(1, S.delays.reduce((a, b) => a + b, 0));
    let a = 0; for (let i = 0; i < n; i++) { a += S.delays[i]; if (t < a) return S.frames[i]; } return S.frames[n - 1];
  }
  const showing = () => !!(S.info.has && S.info.on && S.frames.length);
  // Vẽ vào canvas của trình thiết kế (cùng cách mod vẽ trong game): cover / contain / stretch rồi phủ tối. Trả về true nếu đã vẽ.
  function paint(g, GW, GH) {
    const f = showing() && curFrame(); if (!f) return false;
    g.fillStyle = '#000'; g.fillRect(0, 0, GW, GH); g.imageSmoothingEnabled = true;
    const fit = S.info.fit, k = fit === 'stretch' ? 0 : fit === 'contain' ? Math.min(GW / f.width, GH / f.height) : Math.max(GW / f.width, GH / f.height);
    if (fit === 'stretch') g.drawImage(f, 0, 0, GW, GH); else g.drawImage(f, (GW - f.width * k) / 2, (GH - f.height * k) / 2, f.width * k, f.height * k);
    if (S.info.dim > 0) { g.fillStyle = `rgba(0,0,0,${S.info.dim / 100})`; g.fillRect(0, 0, GW, GH); }
    g.imageSmoothingEnabled = false; return true;
  }
  function tick() {
    clearInterval(S.tm); S.tm = 0;
    if (showing() && S.frames.length > 1) S.tm = setInterval(() => { if (!page.hidden && window.mnRedraw) window.mnRedraw(); drawPrev(); }, 90);
  }
  window.MenuWall = { paint, on: showing, _decode: decode, _size: sizeFor };

  // ---------- giao diện ----------
  const box = el('section', 'mw-box');
  const title = el('h3'), hint = el('p', 'hint mw-hint');
  const row = el('div', 'mw-row');
  const file = el('input'); file.type = 'file'; file.accept = 'image/gif,image/webp,image/png,image/apng,image/avif,image/jpeg,image/*,video/mp4,video/quicktime,video/webm,.mp4,.m4v,.mov,.webm,.mkv'; file.hidden = true;
  const bUp = btn('', 'solid', () => { if (!S.busy) file.click(); }), bDel = btn('', 'ghost');
  const prev = el('canvas', 'mw-prev'); prev.width = 160; prev.height = 90;
  const info = el('span', 'mw-info');
  const onL = el('label', 'mn-chk'), onC = el('input'); onC.type = 'checkbox'; const onT = el('bdi'); onL.append(onC, onT);
  const fitSel = el('select'); for (const k of ['cover', 'contain', 'stretch']) { const o = el('option'); o.value = k; fitSel.append(o); }
  const mk = (min, max, step) => { const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; const v = el('em'); return { r, v }; };
  const dim = mk(0, 80, 5), spd = mk(25, 300, 5);
  const lab = (k, ...n) => { const l = el('label', 'mw-f'); const s = el('span'); s.dataset.k = k; l.append(s, ...n); return l; };
  const lFit = lab('mw.fit', fitSel), lDim = lab('mw.dim', dim.r, dim.v), lSpd = lab('mw.speed', spd.r, spd.v);
  const bar = el('div', 'mw-bar'), prog = el('p', 'mw-prog'), msg = el('p', 'mn-msg mw-msg');
  row.append(prev, el('div', 'mw-main'));
  const mainBox = row.lastChild; mainBox.append(el('div', 'mw-top'), info, bar, prog, msg);
  mainBox.firstChild.append(bUp, bDel, onL, file);
  bar.append(lFit, lDim, lSpd);
  box.append(title, hint, row);
  const anchor = page.querySelector('.mn-main'); page.insertBefore(box, anchor || null);

  // ---------- ảnh chồng lên hình nền: nhiều lớp, độ mờ, vị trí, thứ tự ----------
  // Gộp (flatten) vào từng khung của hình nền trước khi gửi đi, nên mod trong game không cần thay đổi. Lớp được nhớ trong IndexedDB để sửa lại sau.
  I18N.extend('en', { 'mw.ly.title': 'Pictures on top of the wallpaper', 'mw.ly.add': '+ Add picture', 'mw.ly.size': 'Size', 'mw.ly.op': 'Opacity', 'mw.ly.reset': 'Center', 'mw.ly.fit': 'Fit screen', 'mw.ly.del': 'Remove', 'mw.ly.vis': 'Show / hide', 'mw.ly.front': 'Bring forward', 'mw.ly.back': 'Send backward', 'mw.ly.apply': 'Apply to game', 'mw.ly.dirty': 'Not applied yet', 'mw.ly.done': 'Applied', 'mw.ly.max': 'Up to 10 pictures.', 'mw.ly.tip': 'Drag a picture on the preview to move it, scroll to resize. Any size up to 4K. Animated wallpapers keep moving under your pictures.' });
  I18N.extend('vi', { 'mw.ly.title': 'Ảnh đặt lên trên hình nền', 'mw.ly.add': '+ Thêm ảnh', 'mw.ly.size': 'Cỡ', 'mw.ly.op': 'Độ mờ', 'mw.ly.reset': 'Về giữa', 'mw.ly.fit': 'Vừa màn hình', 'mw.ly.del': 'Xóa', 'mw.ly.vis': 'Hiện / ẩn', 'mw.ly.front': 'Đưa lên trước', 'mw.ly.back': 'Đưa ra sau', 'mw.ly.apply': 'Áp dụng vào game', 'mw.ly.dirty': 'Chưa áp dụng', 'mw.ly.done': 'Đã áp dụng', 'mw.ly.max': 'Tối đa 10 ảnh.', 'mw.ly.tip': 'Kéo ảnh trên khung xem để di chuyển, lăn chuột để phóng to / thu nhỏ. Ảnh cỡ nào cũng được, kể cả 4K. Hình nền động vẫn chuyển động phía dưới ảnh của bạn.' });
  const idb = (() => {
    let db = null;
    const open = () => db ? Promise.resolve(db) : new Promise((ok, no) => { const r = indexedDB.open('glory-menuwall', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok((db = r.result)); r.onerror = () => no(r.error); });
    const tx = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
    return { get: (k) => tx('readonly', (o) => o.get(k)).catch(() => null), set: (k, v) => tx('readwrite', (o) => o.put(v, k)).catch(() => {}), del: (k) => tx('readwrite', (o) => o.delete(k)).catch(() => {}) };
  })();
  const toBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
  const fromBlob = async (b) => { const bm = await createImageBitmap(b), [c, g] = newCanvas(bm.width, bm.height); g.drawImage(bm, 0, 0); if (bm.close) bm.close(); return c; };
  const OV = { base: null, list: [], sel: null, id: 1, dirty: false, baseDirty: false, t: 0 };
  const shrink = (src, dw, dh) => { let c = src, w = src.width, h = src.height; while (w / 2 >= dw && h / 2 >= dh) { w = Math.floor(w / 2); h = Math.floor(h / 2); const [n, g] = newCanvas(w, h); g.drawImage(c, 0, 0, w, h); c = n; } return c; };
  const ovRect = (l, W, H) => { const w = W * l.s / 100, h = w * l.c.height / l.c.width; return [l.cx * W - w / 2, l.cy * H - h / 2, w, h]; };
  function composeOv(frame, W, H) {
    const [c, g] = newCanvas(W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (frame) g.drawImage(frame, 0, 0, W, H);
    for (const l of OV.list) { if (!l.vis) continue; const [x, y, w, h] = ovRect(l, W, H); g.globalAlpha = l.op / 100; g.drawImage(shrink(l.c, Math.ceil(w), Math.ceil(h)), x, y, w, h); }
    g.globalAlpha = 1; return c;
  }
  const dimsOv = () => OV.base ? [OV.base.w, OV.base.h] : sizeFor(1920, 1080, 1);
  async function saveFrames(frames, delays, w, h) {
    await glory.menuBgBegin({ w, h, delays, fit: S.info.fit || 'cover', dim: S.info.dim || 0, speed: S.info.speed || 100 });
    for (let i = 0; i < frames.length; i++) { prog.textContent = tr('mw.saving', { i: i + 1, n: frames.length }); await glory.menuBgFrame(i, await toB64(frames[i])); }
    S.info = await glory.menuBgEnd(); S.frames = frames; S.delays = delays; S.t0 = performance.now(); prog.textContent = '';
  }
  async function applyOv() {
    if (S.busy) return; S.busy = true; bUp.disabled = true; clearTimeout(OV.t);
    try {
      const [w, h] = dimsOv(), bf = OV.base ? OV.base.frames : [null];
      await saveFrames(bf.map((f) => composeOv(f, w, h)), OV.base ? OV.base.delays : [100], w, h);
      OV.dirty = false; refresh(); say(tr('mw.ly.done'));
    } catch (e) { say(errTxt(e), true); }
    prog.textContent = ''; S.busy = false; bUp.disabled = false; paintOvUi();
  }
  const persist = async () => {
    if (OV.baseDirty) { OV.baseDirty = false; if (OV.base) await idb.set('base', { w: OV.base.w, h: OV.base.h, delays: OV.base.delays, frames: await Promise.all(OV.base.frames.map(toBlob)) }); else await idb.del('base'); }
    await idb.set('ov', await Promise.all(OV.list.map(async (l) => ({ id: l.id, name: l.name, cx: l.cx, cy: l.cy, s: l.s, op: l.op, vis: l.vis, blob: await toBlob(l.c) }))));
  };
  function touch() {
    OV.dirty = true; paintOvUi(); drawEd(); persist();
    clearTimeout(OV.t); if (!OV.base || OV.base.frames.length <= 1) OV.t = setTimeout(applyOv, 1200);   // ảnh tĩnh: tự áp dụng; hình nền động: bấm nút cho đỡ nặng
  }
  const ovBox = el('div', 'mw-ov'), ovHd = el('div', 'mw-ovhd'), ovH = el('b'), ovFile = el('input'); ovFile.type = 'file'; ovFile.accept = 'image/*'; ovFile.hidden = true;
  const bAdd = btn('', 'solid', () => ovFile.click()), bApply = btn('', 'ghost', applyOv), ovState = el('span', 'mw-ovs');
  const ed = el('canvas', 'mw-ed'); ed.width = 480; ed.height = 270;
  const ovList = el('div', 'mw-ovl'), ovCtl = el('div', 'mw-ovc'), ovTip = el('p', 'hint mw-hint');
  const mkR = (min, max, fn) => { const r = el('input'); r.type = 'range'; r.min = min; r.max = max; r.oninput = () => fn(+r.value); return { r, v: el('em') }; };
  const rS = mkR(3, 300, (v) => { const l = curOv(); if (l) { l.s = v; touch(); } }), rO = mkR(0, 100, (v) => { const l = curOv(); if (l) { l.op = v; touch(); } });
  const curOv = () => OV.list.find((x) => x.id === OV.sel);
  const fS = el('label', 'mw-f'), fO = el('label', 'mw-f'), sS = el('span'), sO = el('span'); fS.append(sS, rS.r, rS.v); fO.append(sO, rO.r, rO.v);
  const bCen = btn('', 'ghost', () => { const l = curOv(); if (l) { l.cx = l.cy = 0.5; touch(); } });
  const bFitS = btn('', 'ghost', () => { const l = curOv(); if (l) { const [W, H] = dimsOv(); l.s = Math.round(100 * Math.min(1, (H * l.c.width) / (W * l.c.height))); l.cx = l.cy = 0.5; touch(); } });
  const bDelO = btn('', 'ghost', () => { const i = OV.list.findIndex((x) => x.id === OV.sel); if (i < 0) return; OV.list.splice(i, 1); OV.sel = OV.list.length ? OV.list[Math.min(i, OV.list.length - 1)].id : null; touch(); });
  const ovBtns = el('div', 'mw-top'); ovBtns.append(bCen, bFitS, bDelO); ovCtl.append(fS, fO, ovBtns);
  ovHd.append(ovH, bAdd, bApply, ovState, ovFile); ovBox.append(ovHd, ed, ovList, ovCtl, ovTip);
  box.append(ovBox);
  function drawEd() {
    const g = ed.getContext('2d'), [W, H] = dimsOv(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    const c = composeOv(OV.base ? OV.base.frames[0] : null, W, H); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, ed.width, ed.height); g.drawImage(c, 0, 0, ed.width, ed.height);
    const l = curOv(); if (l) { const [x, y, w, h] = ovRect(l, W, H), k = ed.width / W; g.save(); g.setLineDash([6, 4]); g.lineWidth = 2; g.strokeStyle = '#ffbe2e'; g.strokeRect(x * k, y * k, w * k, h * k); g.restore(); }
  }
  function paintOvUi() {
    ovH.textContent = tr('mw.ly.title'); bAdd.textContent = tr('mw.ly.add'); bApply.textContent = tr('mw.ly.apply'); bApply.hidden = !(OV.dirty && OV.base && OV.base.frames.length > 1); ovTip.textContent = tr('mw.ly.tip');
    ovState.textContent = OV.dirty ? tr('mw.ly.dirty') : ''; sS.textContent = tr('mw.ly.size'); sO.textContent = tr('mw.ly.op'); bCen.textContent = tr('mw.ly.reset'); bFitS.textContent = tr('mw.ly.fit'); bDelO.textContent = tr('mw.ly.del');
    ovList.replaceChildren(); [...OV.list].reverse().forEach((l, ri) => {
      const row = el('div', 'mw-lr' + (l.id === OV.sel ? ' sel' : '')), th = el('canvas'); th.width = th.height = 30; const tg = th.getContext('2d'), k = Math.min(30 / l.c.width, 30 / l.c.height); tg.drawImage(l.c, (30 - l.c.width * k) / 2, (30 - l.c.height * k) / 2, l.c.width * k, l.c.height * k);
      const eye = btn(l.vis ? '●' : '○', 'mw-ib', () => { l.vis = !l.vis; touch(); }), up = btn('▲', 'mw-ib', () => mvOv(l.id, 1)), dn = btn('▼', 'mw-ib', () => mvOv(l.id, -1));
      eye.title = tr('mw.ly.vis'); up.title = tr('mw.ly.front'); dn.title = tr('mw.ly.back'); up.disabled = ri === 0; dn.disabled = ri === OV.list.length - 1;
      row.append(th, el('span', 'mw-ln', l.name), eye, up, dn); row.onclick = (e) => { if (e.target.closest('button')) return; OV.sel = l.id; paintOvUi(); drawEd(); ed.focus(); }; ovList.append(row);
    });
    const l = curOv(); ovCtl.hidden = !l; if (l) { rS.r.value = l.s; rS.v.textContent = l.s + '%'; rO.r.value = l.op; rO.v.textContent = l.op + '%'; }
  }
  function mvOv(id, d) { const i = OV.list.findIndex((x) => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= OV.list.length) return; [OV.list[i], OV.list[j]] = [OV.list[j], OV.list[i]]; touch(); }
  async function addOv(f) {
    if (OV.list.length >= 10) { say(tr('mw.ly.max'), true); return; }
    let bm; try { bm = await createImageBitmap(f); } catch { say(tr('mw.e.fail'), true); return; }
    const k = Math.min(1, 2048 / Math.max(bm.width, bm.height)), [c, g] = newCanvas(Math.max(1, Math.round(bm.width * k)), Math.max(1, Math.round(bm.height * k))); g.drawImage(bm, 0, 0, c.width, c.height); if (bm.close) bm.close();
    const [W, H] = dimsOv(), s0 = Math.round(Math.min(60, 100 * Math.min(1, (H * c.width) / (W * c.height)) * 0.9));
    const l = { id: OV.id++, name: String(f.name || 'Image').replace(/\.[^.]+$/, '').slice(0, 18) || 'Image', c, cx: 0.5, cy: 0.5, s: Math.max(5, s0), op: 100, vis: true };
    OV.list.push(l); OV.sel = l.id; touch();
  }
  ovFile.onchange = () => { const f = ovFile.files[0]; ovFile.value = ''; if (f) addOv(f); };
  let dr = null;
  ed.addEventListener('pointerdown', (e) => { const l = curOv(); if (!l) return; ed.setPointerCapture(e.pointerId); dr = { x: e.clientX, y: e.clientY, cx: l.cx, cy: l.cy, l }; });
  ed.addEventListener('pointermove', (e) => { if (!dr) return; const r = ed.getBoundingClientRect(); dr.l.cx = dr.cx + (e.clientX - dr.x) / r.width; dr.l.cy = dr.cy + (e.clientY - dr.y) / r.height; drawEd(); });
  const endDr = () => { if (dr) { dr = null; touch(); } }; ed.addEventListener('pointerup', endDr); ed.addEventListener('pointercancel', endDr);
  ed.addEventListener('wheel', (e) => { const l = curOv(); if (!l) return; e.preventDefault(); l.s = Math.max(3, Math.min(300, Math.round(l.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06)))); paintOvUi(); drawEd(); clearTimeout(OV.wt); OV.wt = setTimeout(touch, 250); }, { passive: false });
  async function loadOv() {                                          // nạp lại lớp đã lưu; chưa có thì lấy hình nền đang lưu làm nền gốc
    if (OV.dirty) return;
    const b = await idb.get('base'), o = await idb.get('ov');
    try {
      if (b && Array.isArray(b.frames) && b.frames.length) OV.base = { w: b.w, h: b.h, delays: b.delays, frames: await Promise.all(b.frames.map(fromBlob)) };
      else if (S.info.has && S.frames.length) OV.base = { w: S.frames[0].width, h: S.frames[0].height, delays: (S.delays || []).slice(), frames: S.frames.slice() }, OV.baseDirty = true;
      else OV.base = null;
      OV.list = Array.isArray(o) ? await Promise.all(o.map(async (l) => ({ ...l, c: await fromBlob(l.blob) }))) : [];
    } catch { OV.list = []; }
    OV.id = OV.list.reduce((m, l) => Math.max(m, l.id), 0) + 1; if (!OV.list.some((l) => l.id === OV.sel)) OV.sel = OV.list.length ? OV.list[OV.list.length - 1].id : null;
    paintOvUi(); drawEd(); if (OV.baseDirty && OV.base) persist();
  }

  const say = (t, bad) => { msg.textContent = t || ''; msg.className = 'mn-msg mw-msg' + (bad ? ' bad' : ''); };
  const mb = () => S.info.has ? Math.round((S.info.w * S.info.h * 4 * S.info.n) / 1048576) : 0;
  function drawPrev() {
    const g = prev.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0d12'; g.fillRect(0, 0, prev.width, prev.height);
    const saved = S.info.on; if (S.info.has && S.frames.length) { S.info.on = true; paint(g, prev.width, prev.height); S.info.on = saved; }
    else { g.fillStyle = '#3a4152'; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText(tr('mw.none'), prev.width / 2, prev.height / 2 + 4); }
  }
  function labels() {
    title.textContent = tr('mw.title'); hint.textContent = tr('mw.hint'); bUp.textContent = tr(S.info.has ? 'mw.change' : 'mw.upload'); bDel.textContent = tr('mw.remove'); bDel.hidden = !S.info.has;
    onT.textContent = tr('mw.on'); onL.hidden = !S.info.has; bar.hidden = !S.info.has;
    for (const o of fitSel.options) o.textContent = tr('mw.fit.' + o.value);
    for (const s of box.querySelectorAll('.mw-f > span')) s.textContent = tr(s.dataset.k);
    const i = S.info; info.textContent = i.has ? tr('mw.info', { w: i.w, h: i.h, n: i.n, s: (i.ms / 1000).toFixed(1), mb: mb() }) : '';
    onC.checked = !!i.on; fitSel.value = i.fit || 'cover'; dim.r.value = i.dim || 0; dim.v.textContent = (i.dim || 0) + '%'; spd.r.value = i.speed || 100; spd.v.textContent = (i.speed || 100) + '%';
    lSpd.hidden = !(i.has && i.n > 1); drawPrev();
  }
  const refresh = () => { labels(); tick(); if (window.mnRedraw) window.mnRedraw(); };

  async function loadFrames() {   // đọc lại các khung đã lưu (lần mở app sau) để xem trước và vẽ trong trình thiết kế
    const info0 = S.info; if (!info0.has) { S.frames = []; return; }
    const frames = [], delays = []; const meta = info0;
    try {
      for (let i = 0; i < meta.n; i++) {
        const b = await glory.menuBgFrameData(i), im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = 'data:image/png;base64,' + b; });
        const [c, g] = newCanvas(im.naturalWidth, im.naturalHeight); g.drawImage(im, 0, 0); frames.push(c);
      }
      for (let i = 0; i < meta.n; i++) delays.push(meta.delays && meta.delays[i] ? meta.delays[i] : Math.round(meta.ms / meta.n));
      if (S.info === info0) { S.frames = frames; S.delays = delays; S.t0 = performance.now(); }
    } catch { S.frames = []; }
  }
  async function reload() { try { S.info = await glory.menuBgState(); } catch { S.info = { has: false }; } await loadFrames(); await loadOv(); refresh(); }

  const cfg = (c) => { S.info = { ...S.info, ...c }; refresh(); clearTimeout(S.saveT); S.saveT = setTimeout(async () => { try { S.info = { ...S.info, ...(await glory.menuBgCfg(c)) }; refresh(); } catch (e) { say(errTxt(e), true); } }, 350); };
  onC.onchange = () => cfg({ on: onC.checked });
  fitSel.onchange = () => cfg({ fit: fitSel.value });
  dim.r.oninput = () => cfg({ dim: +dim.r.value }); spd.r.oninput = () => cfg({ speed: +spd.r.value });
  bDel.onclick = async () => { try { await glory.menuBgClear(); S.frames = []; S.delays = null; OV.base = null; OV.list = []; OV.sel = null; OV.dirty = false; OV.baseDirty = false; await idb.del('base'); await idb.del('ov'); await reload(); say(tr('mw.removed')); } catch (e) { say(errTxt(e), true); } };

  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f || S.busy) return;
    S.busy = true; bUp.disabled = true; say(''); prog.textContent = tr('mw.reading');
    try {
      const d = await decode(f, (p) => { prog.textContent = tr('mw.reading') + ' ' + Math.round(p * 100) + '%'; });
      OV.base = { w: d.w, h: d.h, delays: d.delays, frames: d.frames }; OV.baseDirty = true; await persist(); S.busy = false; await applyOv(); S.busy = true;
      say(d.clipped ? tr('mw.videoClip', { s: d.secs }) : d.lost ? tr('mw.noAnim') : d.total > d.frames.length ? tr('mw.trimmed', { a: d.total, b: d.frames.length }) : tr('mw.saved'));
    } catch (e) { say(errTxt(e), true); try { await reload(); } catch {} }
    prog.textContent = ''; S.busy = false; bUp.disabled = false;
  };

  langHooks.push(() => { labels(); paintOvUi(); }); labels(); paintOvUi(); drawEd(); reload();
  window.addEventListener('focus', () => { if (!S.busy && !page.hidden && !OV.dirty) reload(); });
})();
