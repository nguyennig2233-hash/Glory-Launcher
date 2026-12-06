// Glory launcher: custom mouse cursor. Pick a preset, upload your own file (png / gif / webp / svg / .cur / .ani, or several
// pictures as animation frames), or draw one yourself with frames. Per state (normal / link / text), with motion effects,
// trail and click ripple. The cursor is a small overlay that follows the mouse, so it can be any size and can move.
// Safety: Ctrl+Alt+C switches it off; if the picture fails to load the normal system cursor stays.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lang = () => String((window.S && S.settings && S.settings.language) || document.documentElement.lang || 'en').toLowerCase().startsWith('vi') ? 1 : 0;
  const D = {
    title: ['Custom cursor', 'Con trỏ chuột tùy chỉnh'], desc: ['Replace the mouse pointer with a preset, your own file, or one you draw. It can move, leave a trail and ripple when you click.', 'Đổi con trỏ chuột sang mẫu có sẵn, file của bạn, hoặc tự vẽ. Có thể chuyển động, để lại vệt và gợn sóng khi bấm.'],
    on: ['Use a custom cursor', 'Dùng con trỏ tùy chỉnh'], open: ['Customize cursor…', 'Tùy chỉnh con trỏ…'], off: ['Ctrl+Alt+C turns it off at any time.', 'Ctrl+Alt+C tắt nhanh bất cứ lúc nào.'],
    sOn: ['Cursor on', 'Đã bật con trỏ'], sOff: ['Cursor off', 'Đã tắt con trỏ'],
    st_normal: ['Normal', 'Mặc định'], st_link: ['Link / button', 'Nút / liên kết'], st_text: ['Text', 'Ô nhập chữ'], st_busy: ['Loading', 'Đang tải'], st_no: ['Not allowed', 'Không dùng được'], win: ['Windows style', 'Kiểu Windows'], themed: ['Follows launcher colour', 'Theo màu launcher'],
    imp: ['Add several cursors', 'Thêm nhiều con trỏ'], impd: ['Each file is matched to a state by its name (arrow, hand, text, busy…). Change any of them, or leave a file out.', 'Mỗi file được xếp vào một trạng thái theo tên (arrow, hand, text, busy…). Bạn đổi lại được, hoặc để file đó ngoài.'], r_none: ['Only add to my cursors', 'Chỉ thêm vào thư viện'], r_frame: ['Animation frame', 'Khung hình của 1 con trỏ động'], allfr: ['Make all of them ONE animated cursor', 'Gộp tất cả thành 1 con trỏ động'], doimp: ['Add', 'Thêm vào'], skip: ['Skipped (unreadable): ', 'Bỏ qua (không đọc được): '], imported: ['Added {n} cursors.', 'Đã thêm {n} con trỏ.'],
    same: ['Same as Normal', 'Giống Mặc định'], mine: ['My cursors', 'Con trỏ của tôi'], presets: ['Ready-made', 'Có sẵn'],
    up: ['Upload file…', 'Tải file lên…'], draw: ['Draw new', 'Vẽ mới'], del: ['Delete', 'Xóa'], edit: ['Edit', 'Sửa'], delq: ['Delete this cursor?', 'Xóa con trỏ này?'],
    size: ['Size of this state', 'Cỡ của trạng thái này'], hx: ['Hotspot X (the click point)', 'Điểm bấm X'], hy: ['Hotspot Y', 'Điểm bấm Y'], fx: ['Movement', 'Chuyển động'],
    fx_none: ['None', 'Không'], fx_spin: ['Spin', 'Xoay tròn'], fx_pulse: ['Pulse', 'Đập nhịp'], fx_bob: ['Float up and down', 'Nhấp nhô'], fx_wiggle: ['Wiggle', 'Lắc lư'],
    prev: ['Preview (the dot is the click point)', 'Xem trước (chấm đỏ là điểm bấm)'],
    glob: ['All states', 'Chung cho mọi trạng thái'], gsize: ['Cursor size', 'Cỡ con trỏ'], gop: ['Opacity', 'Độ đậm'], gsm: ['Smooth follow (0 = exact)', 'Độ mượt khi đuổi theo (0 = sát chuột)'],
    lean: ['Lean when the mouse moves fast', 'Nghiêng khi chuột di nhanh'], grow: ['Grow over buttons, shrink when pressed', 'Phình khi qua nút, co khi bấm'], rip: ['Ripple when clicking', 'Gợn sóng khi bấm'],
    col: ['Colour of ready-made cursors', 'Màu của mẫu có sẵn'], colAuto: ['Follow launcher colour', 'Theo màu launcher'], colCustom: ['Custom colour', 'Màu riêng'],
    tr: ['Trail', 'Vệt đuôi'], tr_none: ['None', 'Không'], tr_dots: ['Dots', 'Chấm'], tr_line: ['Line', 'Đường'], tr_spark: ['Sparkles', 'Lấp lánh'], trc: ['Trail colour', 'Màu vệt'], trAuto: ['Follow launcher colour', 'Theo màu launcher'], trRain: ['Rainbow', 'Cầu vồng'],
    reset: ['Reset to default', 'Về mặc định'], rsure: ['Reset all cursor settings? Your uploaded cursors are kept.', 'Đặt lại mọi cài đặt con trỏ? Con trỏ đã tải lên vẫn giữ.'], done: ['Done', 'Xong'],
    bad: ['That file could not be read as a cursor.', 'Không đọc được file này làm con trỏ.'], badcur: ['This .cur/.ani uses a format that is not supported. Convert it to PNG first.', '.cur/.ani này dùng định dạng chưa hỗ trợ. Hãy đổi sang PNG trước.'], added: ['Cursor added.', 'Đã thêm con trỏ.'], failimg: ['The cursor picture failed to load, so the system cursor was kept.', 'Không tải được hình con trỏ nên giữ con trỏ hệ thống.'],
    // editor
    ed: ['Draw a cursor', 'Vẽ con trỏ'], name: ['Name', 'Tên'], res: ['Canvas', 'Khung vẽ'], pen: ['Pencil', 'Bút'], era: ['Eraser', 'Tẩy'], fill: ['Fill', 'Đổ màu'], pick: ['Pick colour', 'Lấy màu'], hot: ['Click point', 'Điểm bấm'],
    brush: ['Brush', 'Nét'], clear: ['Clear frame', 'Xóa khung'], undo: ['Undo', 'Hoàn tác'], frames: ['Frames', 'Khung hình'], addf: ['Add', 'Thêm'], dup: ['Copy', 'Nhân bản'], delf: ['Delete', 'Xóa'], left: ['Move left', 'Dịch trái'], right: ['Move right', 'Dịch phải'],
    fps: ['Speed (frames/second)', 'Tốc độ (khung/giây)'], onion: ['Show previous frame faintly', 'Hiện mờ khung trước'], save: ['Save cursor', 'Lưu con trỏ'], cancel: ['Cancel', 'Hủy'], nm: ['My cursor', 'Con trỏ của tôi'], anim: ['Animation preview', 'Xem chuyển động'],
    shift: ['Move the drawing', 'Dịch nét vẽ'], flip: ['Flip', 'Lật ngang'],
  };
  const t = (k) => (D[k] ? D[k][lang()] : k);
  const KEY = 'glory.cursor.v1';
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } };
  const DEF = () => ({ on: false, size: 32, opacity: 100, smooth: 0, lean: false, grow: true, ripple: false, color: 'auto', custom: '#ffbe2e', trail: 'none', trailColor: 'auto', trailCustom: '#ffffff',
    states: { normal: { src: 'p:arrow', size: 100, fx: 'none' }, link: { src: 'p:hand', size: 100, fx: 'none' }, text: { src: 'p:ibeam', size: 100, fx: 'none' }, busy: { src: 'same', size: 100, fx: 'none' }, no: { src: 'same', size: 100, fx: 'none' } } });
  let cfg = merge(DEF(), rd(KEY, {}));
  function merge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } return a; }
  const save = () => wr(KEY, cfg);
  const toast = (m) => { if (window.GloryQol && window.GloryQol.toast) return window.GloryQol.toast(m); try { if (typeof window.toast === 'function') window.toast(m); } catch (e) { /* none */ } };

  // ---------- storage for uploaded / drawn cursors (IndexedDB, memory fallback) ----------
  const assets = new Map();
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('glory-cursor', 1); r.onupgradeneeded = () => r.result.createObjectStore('a', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = async (mode, fn) => { try { const d = await db(); return await new Promise((res, rej) => { const q = fn(d.transaction('a', mode).objectStore('a')); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch (e) { return null; } };
  const putA = (a) => { assets.set(a.id, a); return tx('readwrite', (s) => s.put(a)); };
  const delA = (id) => { assets.delete(id); return tx('readwrite', (s) => s.delete(id)); };
  const loadAll = async () => { const all = await tx('readonly', (s) => s.getAll()); (all || []).forEach((a) => assets.set(a.id, a)); };
  const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- ready-made cursors ----------
  const PRE = {
    arrow: { n: ['Arrow', 'Mũi tên'], hx: 5 / 32, hy: 3 / 32, f: (c) => `<path d="M5 3 L5 25 L11 19.5 L15.5 29 L19.5 27 L15 18 L23 18 Z" fill="${c}" stroke="#111" stroke-width="2" stroke-linejoin="round"/>` },
    pointer: { n: ['Slim arrow', 'Mũi tên mảnh'], hx: 6 / 32, hy: 3 / 32, f: (c) => `<path d="M6 3 L6 26 L12 21 L16 29 L19 27.6 L15.2 20 L22.5 20 Z" fill="#fff" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>` },
    ring: { n: ['Ring', 'Vòng tròn'], hx: .5, hy: .5, f: (c) => `<circle cx="16" cy="16" r="9" fill="none" stroke="#111" stroke-width="6"/><circle cx="16" cy="16" r="9" fill="none" stroke="${c}" stroke-width="3"/><circle cx="16" cy="16" r="2.6" fill="${c}" stroke="#111" stroke-width="1"/>` },
    dot: { n: ['Dot', 'Chấm'], hx: .5, hy: .5, f: (c) => `<circle cx="16" cy="16" r="6.5" fill="${c}" stroke="#111" stroke-width="2"/>` },
    cross: { n: ['Crosshair', 'Tâm ngắm'], hx: .5, hy: .5, f: (c) => `<g stroke-linecap="round"><path d="M16 3v9M16 20v9M3 16h9M20 16h9" stroke="#111" stroke-width="5"/><path d="M16 3v9M16 20v9M3 16h9M20 16h9" stroke="${c}" stroke-width="2.2"/></g><circle cx="16" cy="16" r="1.6" fill="${c}"/>` },
    diamond: { n: ['Diamond', 'Kim cương'], hx: .5, hy: .5, f: (c) => `<path d="M16 3 L28 16 L16 29 L4 16 Z" fill="${c}" stroke="#111" stroke-width="2" stroke-linejoin="round"/><path d="M16 3 L16 29 M4 16 H28" stroke="#111" stroke-opacity=".35" stroke-width="1"/>` },
    star: { n: ['Star', 'Ngôi sao'], hx: .5, hy: .52, f: (c) => `<path d="M16 3 L19.6 11.8 L29 12.5 L21.8 18.6 L24.2 28 L16 22.9 L7.8 28 L10.2 18.6 L3 12.5 L12.4 11.8 Z" fill="${c}" stroke="#111" stroke-width="2" stroke-linejoin="round"/>` },
    orb: { n: ['Glow orb', 'Quả cầu sáng'], hx: .5, hy: .5, f: (c) => `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="14" fill="url(#g)"/>` },
    hand: { n: ['Pointing hand', 'Bàn tay chỉ'], hx: 12 / 32, hy: 3 / 32, f: (c) => `<path d="M10.5 4.5c0-1.7 3-1.7 3 0V15l1.2-.4c1.6-.5 2.6.3 2.6.3.9-.6 2.2-.3 2.9.4 1-.5 2.3 0 2.8 1l.6 7.4c.1 2.8-1.7 5.3-4.4 5.3h-5.4c-1.7 0-2.9-.8-3.8-2.1l-4.2-6.3c-.7-1.1.6-2.3 1.7-1.6l2.2 1.7z" fill="${c}" stroke="#111" stroke-width="1.8" stroke-linejoin="round"/>` },
    ibeam: { n: ['Text bar', 'Thanh chữ'], hx: .5, hy: .5, f: (c) => `<g stroke-linecap="round"><path d="M11 4h10M16 4v24M11 28h10" stroke="#111" stroke-width="5"/><path d="M11 4h10M16 4v24M11 28h10" stroke="${c}" stroke-width="2"/></g>` },
    w_arrow: { w: 1, n: ['Arrow', 'Mũi tên'], hx: 6 / 32, hy: 3 / 32, f: () => `<path d="M6 3 V25.5 L11.2 20.6 L14.8 28.5 L18 27.1 L14.5 19.4 L21.5 19.4 Z" fill="#fff" stroke="#000" stroke-width="1.7" stroke-linejoin="round"/>` },
    w_hand: { w: 1, n: ['Hand', 'Bàn tay'], hx: 12 / 32, hy: 3 / 32, f: () => `<path d="M10.5 4.5c0-1.7 3-1.7 3 0V15l1.2-.4c1.6-.5 2.6.3 2.6.3.9-.6 2.2-.3 2.9.4 1-.5 2.3 0 2.8 1l.6 7.4c.1 2.8-1.7 5.3-4.4 5.3h-5.4c-1.7 0-2.9-.8-3.8-2.1l-4.2-6.3c-.7-1.1.6-2.3 1.7-1.6l2.2 1.7z" fill="#fff" stroke="#000" stroke-width="1.7" stroke-linejoin="round"/>` },
    w_text: { w: 1, n: ['Text', 'Chữ'], hx: .5, hy: .5, f: () => `<g stroke-linecap="round"><path d="M11 4h10M16 4v24M11 28h10" stroke="#fff" stroke-width="4.6"/><path d="M11 4h10M16 4v24M11 28h10" stroke="#000" stroke-width="1.8"/></g>` },
    w_busy: { w: 1, n: ['Busy ring', 'Vòng chờ'], hx: .5, hy: .5, f: () => `<circle cx="16" cy="16" r="10" fill="none" stroke="#fff" stroke-width="6.5"/><circle cx="16" cy="16" r="10" fill="none" stroke="#d6dbe3" stroke-width="3.6"/><circle cx="16" cy="16" r="10" fill="none" stroke="#2b7fe0" stroke-width="3.6" stroke-dasharray="19 44" stroke-linecap="round"/>` },
    w_no: { w: 1, n: ['Not allowed', 'Cấm'], hx: .5, hy: .5, f: () => `<circle cx="16" cy="16" r="10.5" fill="none" stroke="#fff" stroke-width="6"/><circle cx="16" cy="16" r="10.5" fill="none" stroke="#d11a2a" stroke-width="3.2"/><path d="M8.6 23.4 L23.4 8.6" stroke="#d11a2a" stroke-width="3.2"/>` },
    w_help: { w: 1, n: ['Help', 'Trợ giúp'], hx: 6 / 32, hy: 3 / 32, f: () => `<path d="M6 3 V25.5 L11.2 20.6 L14.8 28.5 L18 27.1 L14.5 19.4 L21.5 19.4 Z" fill="#fff" stroke="#000" stroke-width="1.7" stroke-linejoin="round"/><text x="19" y="17" font-family="Segoe UI,Arial,sans-serif" font-size="15" font-weight="700" fill="#000" stroke="#fff" stroke-width="2.4" paint-order="stroke" stroke-linejoin="round">?</text>` },
    w_move: { w: 1, n: ['Move', 'Di chuyển'], hx: .5, hy: .5, f: () => `<path d="M16 3 L21 8.5 H18 V14 H23.5 V11 L29 16 L23.5 21 V18 H18 V23.5 H21 L16 29 L11 23.5 H14 V18 H8.5 V21 L3 16 L8.5 11 V14 H14 V8.5 H11 Z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>` },
    heart: { n: ['Heart', 'Trái tim'], hx: .5, hy: .5, f: (c) => `<path d="M16 28 C4 19 3 11 8 7.5 C12 5 15 7 16 10 C17 7 20 5 24 7.5 C29 11 28 19 16 28 Z" fill="${c}" stroke="#111" stroke-width="2" stroke-linejoin="round"/>` },
  };
  const themeCol = () => { try { return (getComputedStyle(document.documentElement).getPropertyValue('--gold') || '').trim() || '#ffbe2e'; } catch (e) { return '#ffbe2e'; } };
  const presetCol = () => (cfg.color === 'auto' ? themeCol() : cfg.custom);
  const presetUrl = (id, col) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64">${(PRE[id] || PRE.arrow).f(col || presetCol())}</svg>`);

  // ---------- file readers ----------
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const loadImg = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img')); i.src = url; });
  const readAs = (f, mode) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); mode === 'buf' ? r.readAsArrayBuffer(f) : r.readAsDataURL(f); });
  function dib(u8, off) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const bs = dv.getUint32(off, true), w = dv.getInt32(off + 4, true), h2 = dv.getInt32(off + 8, true), bpp = dv.getUint16(off + 14, true), comp = dv.getUint32(off + 16, true), clr = dv.getUint32(off + 32, true);
    if (comp !== 0 && !(comp === 3 && bpp === 32)) throw new Error('comp');
    const h = Math.abs(h2) >> 1 || Math.abs(h2), pal = bpp <= 8 ? (clr || (1 << bpp)) : 0, palOff = off + bs, pix = palOff + pal * 4, rb = ((w * bpp + 31) >> 5) << 2, mOff = pix + rb * h, mr = ((w + 31) >> 5) << 2;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), im = cx.createImageData(w, h); let anyA = false;
    for (let y = 0; y < h; y++) {
      const sy = h - 1 - y;
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4; let r, g, b, a = 255;
        if (bpp === 32) { const p = pix + sy * rb + x * 4; b = u8[p]; g = u8[p + 1]; r = u8[p + 2]; a = u8[p + 3]; if (a) anyA = true; }
        else if (bpp === 24) { const p = pix + sy * rb + x * 3; b = u8[p]; g = u8[p + 1]; r = u8[p + 2]; }
        else { let idx; const p = pix + sy * rb; if (bpp === 8) idx = u8[p + x]; else if (bpp === 4) idx = (u8[p + (x >> 1)] >> ((x & 1) ? 0 : 4)) & 15; else idx = (u8[p + (x >> 3)] >> (7 - (x & 7))) & 1; const q = palOff + idx * 4; b = u8[q]; g = u8[q + 1]; r = u8[q + 2]; }
        im.data[o] = r; im.data[o + 1] = g; im.data[o + 2] = b; im.data[o + 3] = a;
      }
    }
    if (!(bpp === 32 && anyA) && mOff + mr * h <= u8.length) for (let y = 0; y < h; y++) { const sy = h - 1 - y; for (let x = 0; x < w; x++) if ((u8[mOff + sy * mr + (x >> 3)] >> (7 - (x & 7))) & 1) im.data[(y * w + x) * 4 + 3] = 0; }
    cx.putImageData(im, 0, 0); return cv.toDataURL('image/png');
  }
  function iconFrame(u8) { // one .ico/.cur file -> { url, w, h, hx, hy }
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), type = dv.getUint16(2, true), n = dv.getUint16(4, true);
    if (dv.getUint16(0, true) !== 0 || (type !== 1 && type !== 2) || !n) throw new Error('hdr');
    let best = 0, bw = 0; for (let i = 0; i < n; i++) { const w = dv.getUint8(6 + i * 16) || 256; if (w > bw) { bw = w; best = i; } }
    const e = 6 + best * 16, w = dv.getUint8(e) || 256, h = dv.getUint8(e + 1) || 256, size = dv.getUint32(e + 8, true), off = dv.getUint32(e + 12, true);
    const hx = type === 2 ? dv.getUint16(e + 4, true) / w : 0, hy = type === 2 ? dv.getUint16(e + 6, true) / h : 0;
    const png = u8[off] === 0x89 && u8[off + 1] === 0x50;
    return { url: png ? 'data:image/png;base64,' + b64(u8.subarray(off, off + size)) : dib(u8, off), w, h, hx, hy };
  }
  function aniFrames(u8) {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), id = (o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
    if (id(0) !== 'RIFF' || id(8) !== 'ACON') throw new Error('ani');
    let jif = 6, rate = null, seq = null, nSteps = 0; const icons = [];
    const walk = (o, end) => { while (o + 8 <= end) { const k = id(o), sz = dv.getUint32(o + 4, true), d = o + 8;
      if (k === 'anih') { nSteps = dv.getUint32(d + 8, true); jif = dv.getUint32(d + 28, true) || 6; }
      else if (k === 'rate') { rate = []; for (let i = 0; i < sz / 4; i++) rate.push(dv.getUint32(d + i * 4, true)); }
      else if (k === 'seq ') { seq = []; for (let i = 0; i < sz / 4; i++) seq.push(dv.getUint32(d + i * 4, true)); }
      else if (k === 'icon') icons.push(u8.subarray(d, d + sz));
      else if (k === 'LIST') walk(d + 4, d + sz);
      o = d + sz + (sz & 1); } };
    walk(12, u8.length);
    if (!icons.length) throw new Error('none');
    const decoded = icons.map(iconFrame), steps = seq || Array.from({ length: nSteps || icons.length }, (_, i) => i);
    return { frames: steps.map((s) => decoded[s % decoded.length].url), delays: steps.map((_, i) => Math.max(20, Math.round(((rate ? rate[i] : jif) || jif) * 1000 / 60))), w: decoded[0].w, h: decoded[0].h, hx: decoded[0].hx, hy: decoded[0].hy };
  }
  async function fileToAsset(files) {
    const list = [...files]; const f = list[0], ext = (f.name.split('.').pop() || '').toLowerCase(), base = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
    if (list.length > 1) { // several pictures = animation frames
      list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      const urls = []; for (const x of list) urls.push(await readAs(x)); const im = await loadImg(urls[0]);
      return { id: uid(), name: base, kind: 'frames', frames: urls, delays: urls.map(() => 100), w: im.naturalWidth, h: im.naturalHeight, hx: 0, hy: 0 };
    }
    if (ext === 'cur' || ext === 'ico') { const u8 = new Uint8Array(await readAs(f, 'buf')); const r = iconFrame(u8); return { id: uid(), name: base, kind: 'cur', frames: [r.url], delays: [0], w: r.w, h: r.h, hx: r.hx, hy: r.hy }; }
    if (ext === 'ani') { const r = aniFrames(new Uint8Array(await readAs(f, 'buf'))); return { id: uid(), name: base, kind: 'ani', frames: r.frames, delays: r.delays, w: r.w, h: r.h, hx: r.hx, hy: r.hy }; }
    const url = await readAs(f), im = await loadImg(url);
    return { id: uid(), name: base, kind: 'file', frames: [url], delays: [0], w: im.naturalWidth || 32, h: im.naturalHeight || 32, hx: 0, hy: 0 };
  }

  // ---------- the cursor overlay ----------
  const root = document.documentElement;
  let box, img, cv, trailCv, tctx, cur = 'normal', pos = { x: -99, y: -99 }, tgt = { x: -99, y: -99 }, vel = 0, sc = 1, rot = 0, down = false, inside = false, ready = false, last = performance.now(), anim = null, shown = null;
  const ripples = [], pts = [], sparks = [];
  function build() {
    if (box) return;
    box = el('div', 'gc-cur'); img = el('img'); img.alt = ''; img.draggable = false; cv = el('canvas'); box.append(img, cv); trailCv = el('canvas', 'gc-trail');
    document.body.append(trailCv, box); tctx = trailCv.getContext('2d'); fit();
  }
  const fit = () => { if (trailCv) { trailCv.width = innerWidth; trailCv.height = innerHeight; } };
  addEventListener('resize', fit);
  function resolve(name) {
    let sp = cfg.states[name] || cfg.states.normal; const own = sp;
    if (sp.src === 'same' && name !== 'normal') sp = cfg.states.normal;
    let r;
    if (sp.src && sp.src.startsWith('a:') && assets.has(sp.src.slice(2))) { const a = assets.get(sp.src.slice(2)); r = { frames: a.frames, delays: a.delays, w: a.w, h: a.h, hx: a.hx, hy: a.hy, key: sp.src }; }
    else { const id = sp.src && sp.src.startsWith('p:') && PRE[sp.src.slice(2)] ? sp.src.slice(2) : 'arrow', p = PRE[id], col = presetCol(); r = { frames: [presetUrl(id, col)], delays: [0], w: 32, h: 32, hx: p.hx, hy: p.hy, key: 'p:' + id + col }; }
    if (sp.hx != null) r.hx = sp.hx; if (sp.hy != null) r.hy = sp.hy;
    r.k = (Math.max(r.w, r.h) > 64 ? 32 / Math.max(r.w, r.h) : 1) * (cfg.size / 32) * (own.size / 100) * (name === 'normal' ? 1 : 1);
    r.fx = own.fx || 'none'; return r;
  }
  const imgCache = new Map();
  const frameImg = (u) => { let i = imgCache.get(u); if (!i) { i = new Image(); i.src = u; imgCache.set(u, i); } return i; };
  function apply() {
    if (!box) return; const r = resolve(cur); shown = r;
    box.style.width = Math.round(r.w * r.k) + 'px'; box.style.height = Math.round(r.h * r.k) + 'px'; box.style.opacity = String(cfg.opacity / 100); box.style.transformOrigin = (r.hx * 100) + '% ' + (r.hy * 100) + '%';
    clearInterval(anim); anim = null;
    if (r.frames.length === 1) { cv.style.display = 'none'; img.style.display = 'block'; if (img.dataset.k !== r.key) { img.dataset.k = r.key; img.onload = () => { ready = true; }; img.onerror = () => { ready = false; root.classList.remove('gc-on'); toast(t('failimg')); }; img.src = r.frames[0]; } }
    else {
      img.style.display = 'none'; cv.style.display = 'block'; img.dataset.k = ''; cv.width = r.w; cv.height = r.h; const cx = cv.getContext('2d'); let i = 0;
      const draw = () => { const im = frameImg(r.frames[i]); cx.clearRect(0, 0, r.w, r.h); try { cx.drawImage(im, 0, 0, r.w, r.h); } catch (e) { /* not decoded yet */ } };
      const step = () => { draw(); const d = Math.max(30, r.delays[i] || 100); i = (i + 1) % r.frames.length; anim = setTimeout(step, d); };
      Promise.all(r.frames.map((u) => { const im = frameImg(u); return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); })).then(() => { ready = true; clearTimeout(anim); step(); });
      anim = null;
    }
  }
  const setState = (s) => { if (s !== cur) { cur = s; apply(); } };
  const LINK = 'a[href],button,summary,select,label,[role=button],[role=tab],[role=link],[role=menuitem],[role=option],[data-nav],[data-gc=link],.btn,.tab,.chip,input[type=checkbox],input[type=radio],input[type=range],input[type=button],input[type=submit],input[type=file],input[type=color]';
  const TEXT = 'textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file]):not([type=color]),[contenteditable=""],[contenteditable=true]';
  const classify = (e) => { const n = e && e.closest ? e : null; if (!n) return 'normal'; if (n.closest('[data-gc=normal]')) return 'normal'; if (n.closest('[aria-busy=true],.loading,.busy,[data-gc=busy]')) return 'busy'; if (n.closest(':disabled,[aria-disabled=true],[data-gc=no]')) return 'no'; if (n.closest(TEXT)) return 'text'; if (n.closest(LINK)) return 'link'; return 'normal'; };
  const themeKey = () => cfg.color === 'auto' ? themeCol() : cfg.custom;
  let lastTheme = '';
  function frame(now) {
    requestAnimationFrame(frame); if (!box) return; const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const on = cfg.on && inside && ready; box.style.visibility = on ? 'visible' : 'hidden';
    if (cfg.on && cfg.color === 'auto' && now % 1000 < 20) { const tk = themeKey(); if (tk !== lastTheme) { lastTheme = tk; apply(); } }
    if (!on) { tctx.clearRect(0, 0, trailCv.width, trailCv.height); return; }
    const tau = cfg.smooth > 0 ? Math.max(0.005, cfg.smooth * 0.004) : 0, k = tau ? 1 - Math.exp(-dt / tau) : 1;
    const ox = pos.x; pos.x += (tgt.x - pos.x) * k; pos.y += (tgt.y - pos.y) * k;
    const sp = dt ? (pos.x - ox) / dt : 0; vel += (sp - vel) * (1 - Math.exp(-dt * 12));
    const r = shown || resolve(cur), ts = (down ? 0.85 : 1) * (cfg.grow && cur === 'link' ? 1.15 : 1); sc += (ts - sc) * (1 - Math.exp(-dt * 18));
    const T = now / 1000; let s = sc, a = 0, ty = 0;
    if (r.fx === 'spin') a = (T * 120) % 360; else if (r.fx === 'pulse') s *= 1 + 0.12 * Math.sin(T * 7.5); else if (r.fx === 'bob') ty = 4 * Math.sin(T * 6.3); else if (r.fx === 'wiggle') a = 12 * Math.sin(T * 9.4);
    const ln = cfg.lean ? Math.max(-28, Math.min(28, vel * 0.03)) : 0; rot += (ln - rot) * (1 - Math.exp(-dt * 10));
    const w = parseFloat(box.style.width) || 0, h = parseFloat(box.style.height) || 0;
    box.style.transform = `translate(${(pos.x - r.hx * w).toFixed(1)}px,${(pos.y - r.hy * h + ty).toFixed(1)}px) rotate(${(a + rot).toFixed(1)}deg) scale(${s.toFixed(3)})`;
    // trail + ripples
    const C = tctx; C.clearRect(0, 0, trailCv.width, trailCv.height);
    const tc = cfg.trailColor === 'auto' ? themeCol() : cfg.trailCustom, hue = (now / 8) % 360, col = cfg.trailColor === 'rainbow' ? `hsl(${hue},95%,60%)` : tc;
    if (cfg.trail !== 'none') {
      const moved = Math.hypot(pos.x - (pts.length ? pts[pts.length - 1].x : -999), pos.y - (pts.length ? pts[pts.length - 1].y : -999)) > 1.5;
      if (moved) { pts.push({ x: pos.x, y: pos.y, t: now, c: cfg.trailColor === 'rainbow' ? `hsl(${hue},95%,60%)` : tc }); if (cfg.trail === 'sparkle') for (let i = 0; i < 2; i++) sparks.push({ x: pos.x, y: pos.y, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60 + 10, t: now, c: cfg.trailColor === 'rainbow' ? `hsl(${hue + Math.random() * 60},95%,65%)` : tc, r: 2 + Math.random() * 3 }); }
      while (pts.length && now - pts[0].t > 480) pts.shift();
      if (cfg.trail === 'dots') for (const p of pts) { const l = 1 - (now - p.t) / 480; C.globalAlpha = l * .8; C.fillStyle = p.c; C.beginPath(); C.arc(p.x, p.y, 1 + 6 * l, 0, 6.3); C.fill(); }
      else if (cfg.trail === 'line' && pts.length > 1) { C.lineCap = 'round'; for (let i = 1; i < pts.length; i++) { const l = 1 - (now - pts[i].t) / 480; C.globalAlpha = l * .9; C.strokeStyle = pts[i].c; C.lineWidth = 1 + 7 * l; C.beginPath(); C.moveTo(pts[i - 1].x, pts[i - 1].y); C.lineTo(pts[i].x, pts[i].y); C.stroke(); } }
      else if (cfg.trail === 'sparkle') for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i], age = (now - p.t) / 700; if (age >= 1) { sparks.splice(i, 1); continue; } const px = p.x + p.vx * age, py = p.y + p.vy * age, z = p.r * (1 - age); C.globalAlpha = 1 - age; C.fillStyle = p.c; C.beginPath(); C.moveTo(px, py - z * 1.6); C.lineTo(px + z * .4, py - z * .4); C.lineTo(px + z * 1.6, py); C.lineTo(px + z * .4, py + z * .4); C.lineTo(px, py + z * 1.6); C.lineTo(px - z * .4, py + z * .4); C.lineTo(px - z * 1.6, py); C.lineTo(px - z * .4, py - z * .4); C.closePath(); C.fill(); }
      if (cfg.trail !== 'sparkle') sparks.length = 0;
    } else { pts.length = 0; sparks.length = 0; }
    for (let i = ripples.length - 1; i >= 0; i--) { const p = ripples[i], age = (now - p.t) / 520; if (age >= 1) { ripples.splice(i, 1); continue; } C.globalAlpha = (1 - age) * .9; C.strokeStyle = p.c; C.lineWidth = 3 * (1 - age) + 1; C.beginPath(); C.arc(p.x, p.y, 6 + 30 * age, 0, 6.3); C.stroke(); }
    C.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  const mv = (e) => { tgt.x = e.clientX; tgt.y = e.clientY; if (!inside) { pos.x = tgt.x; pos.y = tgt.y; } inside = true; if (cfg.on && ready) root.classList.add('gc-on'); };
  document.addEventListener('mousemove', mv, true);
  document.addEventListener('mouseover', (e) => { if (cfg.on) setState(classify(e.target)); }, true);
  document.addEventListener('mousedown', (e) => { down = true; if (cfg.on && cfg.ripple) ripples.push({ x: e.clientX, y: e.clientY, t: performance.now(), c: cfg.trailColor === 'rainbow' ? `hsl(${(performance.now() / 8) % 360},95%,60%)` : (cfg.trailColor === 'auto' ? themeCol() : cfg.trailCustom) }); }, true);
  addEventListener('mouseup', () => { down = false; }, true);
  document.addEventListener('mouseleave', () => { inside = false; }, true); document.documentElement.addEventListener('mouseleave', () => { inside = false; });
  addEventListener('blur', () => { down = false; });
  document.addEventListener('mouseenter', () => { inside = true; }, true);
  document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'c') { e.preventDefault(); setOn(!cfg.on); toast(cfg.on ? t('sOn') : t('sOff')); } });
  window.addEventListener('glory-bg-color', () => { if (cfg.on) apply(); });
  function setOn(v) { cfg.on = !!v; save(); if (cfg.on) { build(); apply(); } else { root.classList.remove('gc-on'); if (box) box.style.visibility = 'hidden'; } const cb = $('.gc-card .gc-on-chk'); if (cb) cb.checked = cfg.on; }
  const refresh = () => { if (cfg.on) { build(); apply(); } };

  // ---------- customize window ----------
  let win = null, tab = 'normal';
  const tile = (src, name, url, sel, extra) => {
    const b = el('button', 'gc-tile' + (sel ? ' on' : '')); b.type = 'button'; if (url) { const i = el('img'); i.src = url; i.alt = ''; i.draggable = false; b.append(i); } b.append(el('span', '', name)); if (extra) b.append(...extra); return b;
  };
  function openWin() {
    if (win) return; build();
    const stateKeys = ['normal', 'link', 'text', 'busy', 'no'];
    win = el('div', 'gc-win'); const bx = el('div', 'gc-box'); win.append(bx); win.addEventListener('mousedown', (e) => { if (e.target === win) closeWin(); });
    const draw = () => {
      const keep = bx.scrollTop; bx.replaceChildren();
      const hd = el('div', 'gc-hd'); hd.append(el('h2', '', t('title'))); const x = el('button', 'gc-x', '×'); x.type = 'button'; x.onclick = closeWin; hd.append(x); bx.append(hd);
      const tgl = (label, get, set) => { const l = el('label', 'tgl'), tt = el('span', 'tt'), tg = el('span', 'tg'), i = el('input'); i.type = 'checkbox'; i.checked = !!get(); i.onchange = () => { set(i.checked); save(); refresh(); }; tg.append(i, el('i')); tt.append(el('b', '', label)); l.append(tt, tg); return l; };
      const rng = (label, min, max, get, set, unit) => { const f = el('label', 'gc-rng'), v = el('b', '', get() + (unit || '')), i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.value = get(); i.oninput = () => { set(+i.value); v.textContent = i.value + (unit || ''); save(); refresh(); }; f.append(el('span', '', label), i, v); return f; };
      const sel = (label, opts, get, set) => { const f = el('label', 'gc-sel'), s = el('select'); for (const [v, n] of opts) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = get(); s.onchange = () => { set(s.value); save(); refresh(); draw(); }; f.append(el('span', '', label), s); return f; };
      bx.append(tgl(t('on'), () => cfg.on, (v) => { setOn(v); }), el('p', 'sc-d', t('off')));
      // state tabs
      const tabs = el('div', 'gc-tabs'); for (const k of stateKeys) { const b = el('button', 'gc-tab' + (tab === k ? ' on' : ''), t('st_' + k)); b.type = 'button'; b.onclick = () => { tab = k; draw(); }; tabs.append(b); } bx.append(tabs);
      const sp = cfg.states[tab]; const fixed = () => { cur = tab; apply(); };
      const lib = el('div', 'gc-lib');
      lib.append(el('div', 'gc-lh', t('win'))); const g1 = el('div', 'gc-grid');
      if (tab !== 'normal') { const b = tile('same', t('same'), '', sp.src === 'same'); b.onclick = () => { sp.src = 'same'; delete sp.hx; delete sp.hy; save(); fixed(); draw(); }; g1.append(b); }
      const mkP = (id) => { const b = tile('p:' + id, PRE[id].n[lang()], presetUrl(id), sp.src === 'p:' + id); b.onclick = () => { sp.src = 'p:' + id; delete sp.hx; delete sp.hy; if (id === 'w_busy' && (!sp.fx || sp.fx === 'none')) sp.fx = 'spin'; save(); fixed(); draw(); }; return b; };
      for (const id in PRE) if (PRE[id].w) g1.append(mkP(id));
      lib.append(g1); lib.append(el('div', 'gc-lh', t('themed'))); const g1b = el('div', 'gc-grid'); for (const id in PRE) if (!PRE[id].w) g1b.append(mkP(id)); lib.append(g1b);
      lib.append(el('div', 'gc-lh', t('mine'))); const g2 = el('div', 'gc-grid');
      for (const a of assets.values()) {
        const acts = []; if (a.kind === 'draw') { const e = el('i', 'gc-ti', '✎'); e.title = t('edit'); e.onclick = (ev) => { ev.stopPropagation(); openEditor(a); }; acts.push(e); } const d = el('i', 'gc-ti gc-td', '×'); d.title = t('del'); d.onclick = async (ev) => { ev.stopPropagation(); if (!confirm(t('delq'))) return; await delA(a.id); for (const k in cfg.states) if (cfg.states[k].src === 'a:' + a.id) cfg.states[k].src = k === 'normal' ? 'p:arrow' : 'same'; save(); refresh(); draw(); }; acts.push(d);
        const b = tile('a:' + a.id, a.name, a.frames[0], sp.src === 'a:' + a.id, acts); b.onclick = () => { sp.src = 'a:' + a.id; delete sp.hx; delete sp.hy; save(); fixed(); draw(); }; g2.append(b);
      }
      const upb = el('button', 'gc-add', '⬆ ' + t('up')); upb.type = 'button'; upb.onclick = () => { const i = el('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/*,.cur,.ico,.ani'; i.onchange = async () => { if (!i.files.length) return; if (i.files.length > 1) { openImport([...i.files], sp); return; } try { const a = await fileToAsset(i.files); await putA(a); sp.src = 'a:' + a.id; delete sp.hx; delete sp.hy; save(); refresh(); toast(t('added')); draw(); } catch (e) { toast(/comp|bmp|ani|none|hdr/.test(String(e && e.message)) ? t('badcur') : t('bad')); } }; i.click(); };
      const drb = el('button', 'gc-add', '✎ ' + t('draw')); drb.type = 'button'; drb.onclick = () => openEditor(null);
      g2.append(upb, drb); lib.append(g2); bx.append(lib);
      // selected state details
      const det = el('div', 'gc-det'); const r = resolve(tab);
      const pv = el('div', 'gc-pv'); const pw = Math.round(r.w * r.k * 2), ph = Math.round(r.h * r.k * 2); const pb = el('div', 'gc-pvi'); pb.style.width = pw + 'px'; pb.style.height = ph + 'px'; const pi = el('img'); pi.src = r.frames[0]; pi.draggable = false; pb.append(pi); const dot = el('i', 'gc-hot'); dot.style.left = (r.hx * 100) + '%'; dot.style.top = (r.hy * 100) + '%'; pb.append(dot); pv.append(pb, el('small', '', t('prev'))); det.append(pv);
      const ctl = el('div', 'gc-ctl');
      ctl.append(rng(t('size'), 25, 300, () => sp.size, (v) => { sp.size = v; }, '%'));
      ctl.append(rng(t('hx'), 0, 100, () => Math.round(r.hx * 100), (v) => { sp.hx = v / 100; if (sp.hy == null) sp.hy = r.hy; dot.style.left = v + '%'; }, '%'), rng(t('hy'), 0, 100, () => Math.round(r.hy * 100), (v) => { sp.hy = v / 100; if (sp.hx == null) sp.hx = r.hx; dot.style.top = v + '%'; }, '%'));
      ctl.append(sel(t('fx'), [['none', t('fx_none')], ['spin', t('fx_spin')], ['pulse', t('fx_pulse')], ['bob', t('fx_bob')], ['wiggle', t('fx_wiggle')]], () => sp.fx || 'none', (v) => { sp.fx = v; }));
      det.append(ctl); bx.append(det);
      // global
      const gl = el('div', 'gc-glob'); gl.append(el('div', 'gc-lh', t('glob')));
      gl.append(rng(t('gsize'), 16, 96, () => cfg.size, (v) => { cfg.size = v; }, ' px'), rng(t('gop'), 20, 100, () => cfg.opacity, (v) => { cfg.opacity = v; }, '%'), rng(t('gsm'), 0, 90, () => cfg.smooth, (v) => { cfg.smooth = v; }));
      gl.append(tgl(t('lean'), () => cfg.lean, (v) => { cfg.lean = v; }), tgl(t('grow'), () => cfg.grow, (v) => { cfg.grow = v; }), tgl(t('rip'), () => cfg.ripple, (v) => { cfg.ripple = v; }));
      const cr = el('div', 'gc-row'); cr.append(sel(t('col'), [['auto', t('colAuto')], ['custom', t('colCustom')]], () => cfg.color, (v) => { cfg.color = v; })); if (cfg.color === 'custom') { const c = el('input'); c.type = 'color'; c.value = cfg.custom; c.oninput = () => { cfg.custom = c.value; save(); refresh(); }; cr.append(c); } gl.append(cr);
      gl.append(sel(t('tr'), [['none', t('tr_none')], ['dots', t('tr_dots')], ['line', t('tr_line')], ['sparkle', t('tr_spark')]], () => cfg.trail, (v) => { cfg.trail = v; }));
      if (cfg.trail !== 'none' || cfg.ripple) { const tr = el('div', 'gc-row'); tr.append(sel(t('trc'), [['auto', t('trAuto')], ['rainbow', t('trRain')], ['custom', t('colCustom')]], () => cfg.trailColor, (v) => { cfg.trailColor = v; })); if (cfg.trailColor === 'custom') { const c = el('input'); c.type = 'color'; c.value = cfg.trailCustom; c.oninput = () => { cfg.trailCustom = c.value; save(); }; tr.append(c); } gl.append(tr); }
      const rs = el('button', 'qol-btn', t('reset')); rs.type = 'button'; rs.onclick = () => { if (confirm(t('rsure'))) { const on = cfg.on; cfg = DEF(); cfg.on = on; save(); refresh(); draw(); } }; const dn = el('button', 'qol-btn gc-primary', t('done')); dn.type = 'button'; dn.onclick = closeWin; const fr = el('div', 'gc-foot'); fr.append(rs, dn); gl.append(fr);
      bx.append(gl); bx.scrollTop = keep;
    };
    document.body.append(win); win._draw = draw; draw();
  }
  function closeWin() { if (win) { win.remove(); win = null; } card(); }

  // ---------- add several cursors at once (matched to states by file name) ----------
  const ROLES = ['normal', 'link', 'text', 'busy', 'no', 'none', 'frame'];
  const guessRole = (name) => {
    const n = name.toLowerCase().replace(/\.[^.]+$/, '');
    if (/(busy|wait|working|loading|progress|spinner)/.test(n)) return 'busy';
    if (/(unavail|forbid|not.?allow|denied|block|\bno\b|disabled)/.test(n)) return 'no';
    if (/(text|i.?beam|beam|caret)/.test(n)) return 'text';
    if (/(hand|link|finger|click|pointing|point)/.test(n)) return 'link';
    if (/(arrow|normal|default|select|main|pointer|cursor)/.test(n)) return 'normal';
    if (/(frame|^\d+$|^[a-z]*[-_ ]?\d+$)/.test(n)) return 'frame';
    return 'none';
  };
  function openImport(files, sp0) {
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const ov = el('div', 'gc-win gc-ed'), bx = el('div', 'gc-box'); ov.append(bx); document.body.append(ov);
    const roles = files.map((f) => guessRole(f.name)); const prev = files.map(() => '');
    const hd = el('div', 'gc-hd'); hd.append(el('h2', '', t('imp'))); const x = el('button', 'gc-x', '×'); x.type = 'button'; x.onclick = () => ov.remove(); hd.append(x);
    const list = el('div', 'gc-implist'), allL = el('label', 'tgl'), tt = el('span', 'tt'), tg = el('span', 'tg'), ac = el('input'); ac.type = 'checkbox'; tg.append(ac, el('i')); tt.append(el('b', '', t('allfr'))); allL.append(tt, tg);
    const draw = () => { list.replaceChildren(); files.forEach((f, i) => { const r = el('div', 'gc-improw'), th = el('img'); th.alt = ''; th.draggable = false; if (prev[i]) th.src = prev[i]; r.append(th, el('span', 'gc-impn', f.name)); const s = el('select'); for (const k of ROLES) { const o = el('option', '', k === 'none' ? t('r_none') : k === 'frame' ? t('r_frame') : t('st_' + k)); o.value = k; s.append(o); } s.value = roles[i]; s.disabled = ac.checked; s.onchange = () => { roles[i] = s.value; }; r.append(s); list.append(r); }); };
    ac.onchange = () => { if (ac.checked) files.forEach((_, i) => { roles[i] = 'frame'; }); draw(); };
    files.forEach(async (f, i) => { try { if (/\.(png|gif|webp|jpe?g|svg|bmp)$/i.test(f.name)) prev[i] = await readAs(f); else { const a = await fileToAsset([f]); prev[i] = a.frames[0]; } draw(); } catch (e) { /* no preview */ } });
    const foot = el('div', 'gc-foot'), cb = el('button', 'qol-btn', t('cancel')); cb.type = 'button'; cb.onclick = () => ov.remove();
    const ok = el('button', 'qol-btn gc-primary', t('doimp')); ok.type = 'button'; ok.onclick = async () => {
      let n = 0; const bad = []; const frameFiles = [];
      for (let i = 0; i < files.length; i++) { const r = roles[i]; if (r === 'frame') { frameFiles.push(files[i]); continue; }
        try { const a = await fileToAsset([files[i]]); await putA(a); n++; if (r !== 'none') { const st = cfg.states[r]; st.src = 'a:' + a.id; delete st.hx; delete st.hy; } } catch (e) { bad.push(files[i].name); } }
      if (frameFiles.length) { try { const a = await fileToAsset(frameFiles.length > 1 ? frameFiles : [frameFiles[0]]); if (frameFiles.length === 1) a.kind = 'file'; await putA(a); n++; const st = cfg.states[(win && tab) || 'normal']; st.src = 'a:' + a.id; delete st.hx; delete st.hy; } catch (e) { bad.push('frames'); } }
      imgCache.clear(); save(); ov.remove(); refresh(); if (win && win._draw) win._draw(); toast(t('imported').replace('{n}', n) + (bad.length ? ' ' + t('skip') + bad.join(', ') : ''));
    };
    foot.append(cb, ok); bx.append(hd, el('p', 'sc-d', t('impd')), allL, list, foot); draw();
  }

  // ---------- drawing editor ----------
  function openEditor(asset) {
    const ov = el('div', 'gc-win gc-ed'); const bx = el('div', 'gc-box gc-edbox'); ov.append(bx); document.body.append(ov);
    let W = asset ? asset.w : 32, H = asset ? asset.h : 32, fps = asset && asset.delays && asset.delays[0] ? Math.round(1000 / asset.delays[0]) : 8, hx = asset ? asset.hx : 0, hy = asset ? asset.hy : 0, name = asset ? asset.name : t('nm');
    let tool = 'pen', color = '#ffbe2e', brush = 1, onion = true, fi = 0, hist = [], frames = [], pl = null, playing = false, preI = 0, painting = false, lastP = null;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const ctxOf = (c) => c.getContext('2d', { willReadFrequently: true });
    const fromUrls = async (urls) => { frames = []; for (const u of urls) { const c = mk(), i = await loadImg(u); ctxOf(c).imageSmoothingEnabled = false; ctxOf(c).drawImage(i, 0, 0, W, H); frames.push(c); } };
    const Z = () => Math.max(6, Math.floor(400 / Math.max(W, H)));
    const view = el('canvas', 'gc-view'), pre = el('canvas', 'gc-pre');
    const snap = () => { hist.push({ fi, d: ctxOf(frames[fi]).getImageData(0, 0, W, H) }); if (hist.length > 40) hist.shift(); };
    const undo = () => { const h = hist.pop(); if (h && frames[h.fi]) { ctxOf(frames[h.fi]).putImageData(h.d, 0, 0); fi = h.fi; render(); strip(); } };
    const render = () => {
      const z = Z(); view.width = W * z; view.height = H * z; const c = view.getContext('2d'); c.imageSmoothingEnabled = false;
      if (onion && fi > 0) { c.globalAlpha = .28; c.drawImage(frames[fi - 1], 0, 0, W * z, H * z); c.globalAlpha = 1; }
      c.drawImage(frames[fi], 0, 0, W * z, H * z);
      c.strokeStyle = 'rgba(128,128,128,.22)'; c.lineWidth = 1; if (z >= 8) { c.beginPath(); for (let x = 1; x < W; x++) { c.moveTo(x * z + .5, 0); c.lineTo(x * z + .5, H * z); } for (let y = 1; y < H; y++) { c.moveTo(0, y * z + .5); c.lineTo(W * z, y * z + .5); } c.stroke(); }
      const px = hx * W * z, py = hy * H * z; c.strokeStyle = '#ff3b3b'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 6, 0, 6.3); c.moveTo(px - 10, py); c.lineTo(px + 10, py); c.moveTo(px, py - 10); c.lineTo(px, py + 10); c.stroke();
    };
    const px = (e) => { const r = view.getBoundingClientRect(), z = Z() * (r.width / view.width); return [Math.max(0, Math.min(W - 1, Math.floor((e.clientX - r.left) / z))), Math.max(0, Math.min(H - 1, Math.floor((e.clientY - r.top) / z)))]; };
    const dot = (x, y) => { const c = ctxOf(frames[fi]); if (tool === 'pen') { c.fillStyle = color; c.fillRect(x, y, brush, brush); } else c.clearRect(x, y, brush, brush); };
    const line = (a, b) => { let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy; for (;;) { dot(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } } };
    const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
    const flood = (x, y) => {
      const c = ctxOf(frames[fi]), im = c.getImageData(0, 0, W, H), d = im.data, i0 = (y * W + x) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
      const n = parseInt(color.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (tr === r && tg === g && tb === b && ta === 255) return;
      const st = [[x, y]], same = (i) => d[i] === tr && d[i + 1] === tg && d[i + 2] === tb && d[i + 3] === ta;
      while (st.length) { const [cx, cy] = st.pop(); if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue; const i = (cy * W + cx) * 4; if (!same(i)) continue; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
      c.putImageData(im, 0, 0);
    };
    view.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const [x, y] = px(e);
      if (tool === 'hot') { hx = (x + .5) / W; hy = (y + .5) / H; render(); return; }
      if (tool === 'pick') { const p = ctxOf(frames[fi]).getImageData(x, y, 1, 1).data; if (p[3]) { color = hex(p[0], p[1], p[2]); ci.value = color; } tool = 'pen'; tools(); return; }
      snap(); if (tool === 'fill') { flood(x, y); render(); strip(); return; }
      painting = true; lastP = [x, y]; view.setPointerCapture(e.pointerId); dot(x, y); render();
    });
    view.addEventListener('pointermove', (e) => { if (!painting) return; const p = px(e); line(lastP, p); lastP = p; render(); });
    const end = () => { if (painting) { painting = false; strip(); } }; view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
    const strip = () => { fr.replaceChildren(); frames.forEach((c, i) => { const b = el('button', 'gc-fr' + (i === fi ? ' on' : '')); b.type = 'button'; const th = document.createElement('canvas'); th.width = 48; th.height = 48; const tc = th.getContext('2d'); tc.imageSmoothingEnabled = false; const s = Math.min(48 / W, 48 / H); tc.drawImage(c, 0, 0, W * s, H * s); b.append(th, el('small', '', String(i + 1))); b.onclick = () => { fi = i; render(); strip(); }; fr.append(b); }); };
    const btn = (label, fn, cls) => { const b = el('button', 'qol-btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.onclick = fn; return b; };
    const toolBar = el('div', 'gc-tools'), tools = () => { toolBar.replaceChildren(); for (const [k, n] of [['pen', t('pen')], ['era', t('era')], ['fill', t('fill')], ['pick', t('pick')], ['hot', t('hot')]]) { const b = btn(n, () => { tool = k; tools(); }, tool === k ? 'on' : ''); toolBar.append(b); } };
    const ci = el('input'); ci.type = 'color'; ci.value = color; ci.oninput = () => { color = ci.value; if (tool !== 'pen' && tool !== 'fill') { tool = 'pen'; tools(); } };
    const sw = el('div', 'gc-sw'); for (const c of ['#ffffff', '#000000', '#ffbe2e', '#ff5a36', '#e83e8c', '#8e5cff', '#2d7dff', '#19c6d9', '#2ecc71', '#a3e635', '#8b5a2b', '#9aa0a6']) { const b = el('button', 'gc-s'); b.type = 'button'; b.style.background = c; b.onclick = () => { color = c; ci.value = c; if (tool !== 'fill') { tool = 'pen'; tools(); } }; sw.append(b); }
    const bs = el('div', 'gc-row'); const bsel = el('select'); for (const n of [1, 2, 3, 4]) { const o = el('option', '', n + ' px'); o.value = n; bsel.append(o); } bsel.onchange = () => { brush = +bsel.value; }; const bl = el('label', 'gc-sel'); bl.append(el('span', '', t('brush')), bsel); bs.append(bl);
    const rsel = el('select'); for (const n of [16, 24, 32, 48, 64]) { const o = el('option', '', n + '×' + n); o.value = n; rsel.append(o); } rsel.value = W; rsel.onchange = async () => { if (!confirm(t('clear') + '?')) { rsel.value = W; return; } W = H = +rsel.value; hist = []; await fromUrls([]); frames = [mk()]; fi = 0; hx = hy = 0; render(); strip(); }; const rl = el('label', 'gc-sel'); rl.append(el('span', '', t('res')), rsel); bs.append(rl);
    const nm = el('input'); nm.value = name; nm.maxLength = 40; nm.oninput = () => { name = nm.value; }; const nl = el('label', 'gc-sel gc-name'); nl.append(el('span', '', t('name')), nm);
    const acts = el('div', 'gc-row'); acts.append(btn(t('undo'), undo), btn(t('clear'), () => { snap(); ctxOf(frames[fi]).clearRect(0, 0, W, H); render(); strip(); }), btn(t('flip'), () => { snap(); const c = ctxOf(frames[fi]), im = c.getImageData(0, 0, W, H), tmp = mk(); ctxOf(tmp).putImageData(im, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(tmp, 0, 0); c.restore(); render(); strip(); }));
    const mvr = el('div', 'gc-row'); mvr.append(el('span', 'gc-mut', t('shift'))); for (const [l, dx, dy] of [['←', -1, 0], ['↑', 0, -1], ['↓', 0, 1], ['→', 1, 0]]) mvr.append(btn(l, () => { snap(); const c = ctxOf(frames[fi]), tmp = mk(); ctxOf(tmp).drawImage(frames[fi], 0, 0); c.clearRect(0, 0, W, H); c.drawImage(tmp, dx, dy); render(); strip(); }));
    const fr = el('div', 'gc-frs'); const fb = el('div', 'gc-row');
    const addF = (copy) => { const c = mk(); if (copy) ctxOf(c).drawImage(frames[fi], 0, 0); frames.splice(fi + 1, 0, c); fi++; render(); strip(); };
    fb.append(btn('+ ' + t('addf'), () => addF(false)), btn(t('dup'), () => addF(true)), btn('◀', () => { if (fi > 0) { [frames[fi - 1], frames[fi]] = [frames[fi], frames[fi - 1]]; fi--; render(); strip(); } }), btn('▶', () => { if (fi < frames.length - 1) { [frames[fi + 1], frames[fi]] = [frames[fi], frames[fi + 1]]; fi++; render(); strip(); } }), btn(t('delf'), () => { if (frames.length > 1) { frames.splice(fi, 1); fi = Math.max(0, fi - 1); render(); strip(); } }));
    const fl = el('label', 'gc-rng'), fv = el('b', '', fps), fi2 = el('input'); fi2.type = 'range'; fi2.min = 1; fi2.max = 30; fi2.value = fps; fi2.oninput = () => { fps = +fi2.value; fv.textContent = fps; restart(); }; fl.append(el('span', '', t('fps')), fi2, fv);
    const on = el('label', 'tgl'), tt = el('span', 'tt'), tg = el('span', 'tg'), oc = el('input'); oc.type = 'checkbox'; oc.checked = onion; oc.onchange = () => { onion = oc.checked; render(); }; tg.append(oc, el('i')); tt.append(el('b', '', t('onion'))); on.append(tt, tg);
    const restart = () => { clearInterval(pl); pl = setInterval(() => { preI = (preI + 1) % frames.length; const c = pre.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, pre.width, pre.height); c.drawImage(frames[preI], 0, 0, pre.width, pre.height); }, 1000 / fps); };
    pre.width = pre.height = 96;
    const close = () => { clearInterval(pl); ov.remove(); };
    const hd = el('div', 'gc-hd'); hd.append(el('h2', '', t('ed'))); const x = el('button', 'gc-x', '×'); x.type = 'button'; x.onclick = close; hd.append(x);
    const body = el('div', 'gc-edbody'), left = el('div', 'gc-edl'), right = el('div', 'gc-edr'); const stage = el('div', 'gc-stage'); stage.append(view); left.append(stage); right.append(nl, toolBar, el('div', 'gc-row', ''), sw, (() => { const r = el('div', 'gc-row'); r.append(ci); return r; })(), bs, acts, mvr, el('div', 'gc-lh', t('frames')), fr, fb, fl, on, el('div', 'gc-lh', t('anim')), pre);
    body.append(left, right);
    const foot = el('div', 'gc-foot'); foot.append(btn(t('cancel'), close), btn(t('save'), async () => {
      const a = { id: asset ? asset.id : uid(), name: (name || t('nm')).trim().slice(0, 40), kind: 'draw', frames: frames.map((c) => c.toDataURL('image/png')), delays: frames.map(() => Math.round(1000 / fps)), w: W, h: H, hx, hy };
      await putA(a); for (const k in cfg.states) { /* keep existing assignment */ } if (!asset) { cfg.states[tab].src = 'a:' + a.id; delete cfg.states[tab].hx; delete cfg.states[tab].hy; } imgCache.clear(); save(); close(); if (cfg.on) { const k = img && img.dataset; if (k) k.k = ''; apply(); } if (win && win._draw) win._draw(); toast(t('added'));
    }, 'gc-primary'));
    bx.append(hd, body, foot);
    (async () => { if (asset) await fromUrls(asset.frames); else { frames = [mk()]; } tools(); render(); strip(); restart(); })();
    ov.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } }); ov.tabIndex = -1; ov.focus();
  }

  // ---------- Settings card ----------
  function card() {
    const host = $('#set-normal .set-main') || $('#page-settings .set-main'); if (!host) return;
    let c = $('.gc-card', host); if (!c) { c = el('div', 'sc gc-card'); const a = $('.qol-card', host) || $('.st-setcard', host), look = $('h3[data-i18n="s.n.look"]', host), lc = look && look.closest('.sc'); if (a) a.after(c); else if (lc) lc.after(c); else host.append(c); }
    c.replaceChildren();
    const h = el('div', 'sc-h'); h.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3l14 8-6 2-2 6z"/></svg>'; h.append(el('h3', '', t('title'))); c.append(h, el('p', 'sc-d', t('desc')));
    const l = el('label', 'tgl'), tt = el('span', 'tt'), tg = el('span', 'tg'), i = el('input'); i.type = 'checkbox'; i.className = 'gc-on-chk'; i.checked = cfg.on; i.onchange = () => { setOn(i.checked); }; tg.append(i, el('i')); tt.append(el('b', '', t('on'))); l.append(tt, tg);
    const b = el('button', 'qol-btn', t('open')); b.type = 'button'; b.onclick = openWin; c.append(l, b, el('p', 'sc-d', t('off')));
  }
  new MutationObserver(() => { const pg = $('#page-settings'); if (pg && !pg.hidden && !$('.gc-card')) card(); }).observe($('main') || document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  loadAll().then(() => { refresh(); setTimeout(card, 1100); });
  window.GloryCursor = { open: openWin, toggle: setOn, state: () => cfg, assets };
})();
