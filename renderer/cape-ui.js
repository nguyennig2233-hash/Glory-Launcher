// Cape ở trang Skin: bật/tắt, chọn cape Glory hoặc cape tự chọn (cần Glory Premium), tải ảnh cape lên.
// Có: kéo-thả / dán (Ctrl+V) ảnh, tự co ảnh tỉ lệ 2:1 về cỡ cape chuẩn, xem thử mặt trước / mặt trong / elytra, tải PNG, và danh sách cape dùng gần đây.
(() => {
  'use strict';
  const box = $('#cpx'); if (!box) return;
  let st = null, busy = false, view = 'front', curImg = null, dim = null;
  const acc = () => (S.accounts || []).find((a) => a.id === S.selected);
  const msg = (t, bad) => { const m = $('#cpx-msg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); };
  const errText = (e) => { const s = String((e && e.message) || e); const k = ['vip', 'size', 'big', 'png', 'banned'].find((x) => s.includes('cape_' + x)); return tr('cp.e.' + (k || 'other')); };
  const STD = [[64, 32], [128, 64], [256, 128], [512, 256], [22, 17]];

  // ---------- Cape dùng gần đây (lưu ngay trên máy, tối đa 8) ----------
  const REC = 'glory.capes.recent', MAXREC = 8;
  const recGet = () => { try { const a = JSON.parse(localStorage.getItem(REC) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.d === 'string' && typeof x.n === 'string') : []; } catch { return []; } };
  const recSet = (a) => { try { localStorage.setItem(REC, JSON.stringify(a.slice(0, MAXREC))); } catch {} };
  function recAdd(n, d) {
    if (!d || d.length > 150000) return;                                            // bỏ qua ảnh HD quá nặng để không đầy bộ nhớ
    recSet([{ n: String(n || 'Cape').slice(0, 24), d }].concat(recGet().filter((x) => x.d !== d))); paintRec();
  }
  window.capeRecent = recAdd;                                                        // Cape Gallery gọi để thêm cape vừa dùng
  function paintRec() {
    const a = recGet(), wrap = $('#cpx-rec'), list = $('#cpx-recs'); wrap.hidden = !a.length; list.replaceChildren();
    a.forEach((x, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cpx-rc' + (st && st.preview === x.d ? ' on' : ''); b.title = x.n;
      const cv = document.createElement('canvas'); cv.width = 30; cv.height = 48; b.append(cv);
      const nm = document.createElement('span'); nm.textContent = x.n; b.append(nm);
      const rm = document.createElement('i'); rm.textContent = '×'; rm.title = tr('cp.recent.rm'); rm.setAttribute('role', 'button');
      rm.onclick = (e) => { e.stopPropagation(); recSet(recGet().filter((_, j) => j !== i)); paintRec(); }; b.append(rm);
      b.onclick = () => run((ac) => glory.capeApplyLocal(ac.id, x.d, x.n));
      const im = new Image(); im.onload = () => { const k = im.width >= 64 ? im.width / 64 : 1, g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, k, k, 10 * k, 16 * k, 0, 0, 30, 48); }; im.src = 'data:image/png;base64,' + x.d;
      list.append(b);
    });
  }

  // ---------- Xem thử: mặt ngoài (1,1) 10x16, mặt trong (12,1) 10x16, elytra (36,2) 10x20 trên ảnh 64x32 (HD thì nhân theo độ rộng; ảnh cũ 22x17 giữ nguyên tọa độ) ----------
  function render() {
    const cv = $('#cpx-cv'), g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    if (!curImg) return;
    const im = curImg, k = im.width >= 64 ? im.width / 64 : 1;
    if (view === 'back') g.drawImage(im, 12 * k, k, 10 * k, 16 * k, 0, 0, cv.width, cv.height);
    else if (view === 'wing') { const w = cv.height / 2; g.drawImage(im, 36 * k, 2 * k, 10 * k, 20 * k, (cv.width - w) / 2, 0, w, cv.height); }
    else g.drawImage(im, k, k, 10 * k, 16 * k, 0, 0, cv.width, cv.height);
  }
  function draw(b64) {
    $('#cpx-slot').classList.toggle('empty', !b64);
    if (!b64) { curImg = null; dim = null; render(); info(); return; }
    const im = new Image();
    im.onload = () => { curImg = im; dim = { w: im.width, h: im.height }; render(); info(); };
    im.src = 'data:image/png;base64,' + b64;
  }
  function info() {
    const p = $('#cpx-info'), cur = $('#cpx-cur'), has = !!(st && st.preview && dim);
    p.hidden = !has; if (has) p.textContent = tr('cp.info', { w: dim.w, h: dim.h }) + (dim.w >= 128 ? ' · HD' : '');
    const name = st && (st.name || (st.kind === 'default' ? tr('cp.src.default') : ''));
    cur.hidden = !(st && st.preview && name); if (!cur.hidden) cur.textContent = name;
  }
  function paint() {
    if (!st) return;
    $('#cpx-on').checked = st.on;
    $('#cpx-badge').hidden = !st.vip;
    box.querySelectorAll('#cpx-src button').forEach((b) => {
      b.classList.toggle('on', b.dataset.src === st.src);
      if (b.dataset.src === 'custom') { b.classList.toggle('lock', !st.vip); b.title = st.vip ? '' : tr('cp.lock'); }
    });
    const up = $('#cpx-up-l'); up.classList.toggle('off', !st.vip); $('#cpx-file').disabled = !st.vip; up.setAttribute('aria-disabled', String(!st.vip));
    $('#cpx-rm').hidden = !st.hasCustom; $('#cpx-dl').hidden = !st.preview;
    $('#cpx-note').textContent = tr(st.kind === 'off' && st.ms ? 'cp.n.offms' : 'cp.n.' + st.kind);
    draw(st.preview); paintRec();
  }
  async function refresh() {
    const a = acc(); box.hidden = !a; if (!a) return;
    try { st = await glory.capeState(a.id); paint(); } catch {}
  }
  async function run(fn, okMsg) {
    const a = acc(); if (!a || busy) return false;
    busy = true; let ok = false;
    try { st = await fn(a); paint(); msg(okMsg || tr('cp.saved'), false); ok = true; } catch (e) { msg(errText(e), true); await refresh(); } finally { busy = false; }
    return ok;
  }
  $('#cpx-on').onchange = (e) => run((a) => glory.capeSet(a.id, { on: e.target.checked }));
  box.querySelectorAll('#cpx-src button').forEach((b) => (b.onclick = () => {
    if (b.dataset.src === 'custom' && st && !st.vip) { msg(tr('cp.lock'), true); return; }       // khóa: chỉ báo, không đổi
    run((a) => glory.capeSet(a.id, { src: b.dataset.src }));
  }));
  box.querySelectorAll('#cpx-view button').forEach((b) => (b.onclick = () => {
    view = b.dataset.v; box.querySelectorAll('#cpx-view button').forEach((x) => x.classList.toggle('on', x === b)); render();
  }));

  // ---------- Nhận ảnh: PNG, WebP, JPG... ----------
  // Ảnh cỡ cape chuẩn: giữ nguyên (PNG gửi nguyên bản). Ảnh tỉ lệ 2:1 cỡ lạ: co về cỡ chuẩn gần nhất, giữ pixel sắc nét. Còn lại: báo lỗi kèm cỡ ảnh.
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  async function toPng(f) {
    const u8 = new Uint8Array(await f.arrayBuffer());
    const isPng = u8.length > 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47;
    let bmp; try { bmp = await createImageBitmap(new Blob([u8])); } catch { throw new Error('cape_png'); }
    const w = bmp.width, h = bmp.height, ok = STD.some(([a, c]) => a === w && c === h);
    if (ok && isPng) { if (bmp.close) bmp.close(); return { data: b64(u8), from: null }; }
    let tw = w, th = h;
    if (!ok) {
      if (w !== h * 2 || w < 16) { if (bmp.close) bmp.close(); const e = new Error('cape_size'); e.dims = [w, h]; throw e; }
      tw = [64, 128, 256, 512].reduce((p, c) => (Math.abs(Math.log2(c / w)) < Math.abs(Math.log2(p / w)) ? c : p)); th = tw / 2;
    }
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(bmp, 0, 0, tw, th); if (bmp.close) bmp.close();
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    if (!blob) throw new Error('cape_png');
    return { data: b64(new Uint8Array(await blob.arrayBuffer())), from: ok ? null : [w, h, tw, th] };
  }
  async function take(f) {
    if (!f || !acc()) return;
    if (st && !st.vip) { msg(tr('cp.lock'), true); return; }
    if (!/^image\//.test(f.type) && !/\.(png|webp|jpe?g|gif|bmp)$/i.test(f.name || '')) { msg(tr('cp.e.png'), true); return; }
    let r; try { r = await toPng(f); } catch (e) { msg(e && e.dims ? tr('cp.e.size2', { w: e.dims[0], h: e.dims[1] }) : tr('cp.e.png'), true); return; }
    const nm = String(f.name || 'Cape').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 24) || 'Cape';
    const ok = await run((a) => glory.capeUpload(a.id, r.data, nm), r.from ? tr('cp.resized', { a: r.from[0], b: r.from[1], c: r.from[2], d: r.from[3] }) : '');
    if (ok) recAdd(nm, r.data);
  }
  const drop = $('#cpx-up-l');
  drop.addEventListener('click', (e) => { if (st && !st.vip) { e.preventDefault(); msg(tr('cp.lock'), true); } });
  drop.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !(st && !st.vip)) { e.preventDefault(); $('#cpx-file').click(); } });
  $('#cpx-file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; take(f); };
  const hasFiles = (e) => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'));
  ['dragenter', 'dragover'].forEach((t) => box.addEventListener(t, (e) => { if (hasFiles(e)) { e.preventDefault(); drop.classList.add('drag'); } }));
  box.addEventListener('dragleave', (e) => { if (!box.contains(e.relatedTarget)) drop.classList.remove('drag'); });
  box.addEventListener('drop', (e) => { drop.classList.remove('drag'); if (!hasFiles(e)) return; e.preventDefault(); take(e.dataTransfer.files[0]); });
  document.addEventListener('paste', (e) => {                                          // Ctrl+V ảnh (vd. vừa copy cape từ web)
    if ($('#page-skins').hidden || /input|textarea|select/i.test((document.activeElement || {}).tagName || '')) return;
    const f = e.clipboardData && e.clipboardData.files && e.clipboardData.files[0]; if (f) { e.preventDefault(); take(f); }
  });
  $('#cpx-rm').onclick = () => run((a) => glory.capeRemove(a.id));
  $('#cpx-dl').onclick = () => {
    if (!st || !st.preview) return; const l = document.createElement('a');
    l.download = ((st.name || 'cape').replace(/[^\w.-]+/g, '_') || 'cape') + '.png'; l.href = 'data:image/png;base64,' + st.preview; l.click();
  };

  // Mở trang Skin / đổi ngôn ngữ / Premium thay đổi => cập nhật lại
  const open = window.skinOpen;
  window.skinOpen = async (...a) => { const r = open ? await open(...a) : undefined; msg(''); refresh(); return r; };
  langHooks.push(() => { paint(); info(); });
  if (window.glory && glory.onSocial) glory.onSocial(() => { if (!$('#page-skins').hidden) refresh(); });
  refresh();
})();
