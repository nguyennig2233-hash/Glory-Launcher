// Footprint Pro: hộp particle kiểu Geometry Dash (Motion / Visual / Extra / Texture / 3D), kéo + WASD trong cảnh 3D,
// Ctrl+C / Ctrl+V / Ctrl+D / Ctrl+Z, nhập mô hình Blockbench, chụp ảnh bìa 1080p, và cửa hàng mới (like / save / share).
// Dùng chung công thức hạt với mod (FPFX.p2 == FpMath.p2). Máy chủ vẫn làm sạch mọi thông số.
(() => {
  'use strict';
  const LMAX = () => (window.rankCap ? window.rankCap('fp', 12) : 12);   // số lớp tối đa theo rank (server vẫn ép lại khi đăng)
  const U = window.FPUI; if (!U) return;
  const { el, btn, say, fmt, clamp } = U, tr = U.tr, DEG = Math.PI / 180;
  const rd = (v, n = 2) => { const k = 10 ** n; return Math.round(v * k) / k; };
  const isBox = (L) => !!L && L.type === 'emit' && !!L.em && L.em.v === 2;
  const isPos = (L) => !!L && (isBox(L) || L.type === 'model');
  const EM_TOTAL = 240;
  const total = (d) => d.layers.reduce((n, l) => n + (isBox(l) ? +l.em.max || 0 : 0), 0);

  // ---------- mẫu hộp particle ----------
  // ---- texture hạt "3D": vẽ sẵn ánh sáng/đổ bóng (xám trắng) nên khi nhân màu tint vẫn ra khối ----
  const T3 = {
    sphere: (x) => { const g = x.createRadialGradient(11, 10, 1, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#d8d8d8'); g.addColorStop(0.8, '#6a6a6a'); g.addColorStop(1, '#2a2a2a'); x.fillStyle = g; x.beginPath(); x.arc(16, 16, 14, 0, 6.2832); x.fill(); },
    orb: (x) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#fff'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); },
    cube: (x) => { const f = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); }; f('#f2f2f2', [[16, 3], [28, 10], [16, 17], [4, 10]]); f('#9a9a9a', [[4, 10], [16, 17], [16, 30], [4, 23]]); f('#555', [[28, 10], [16, 17], [16, 30], [28, 23]]); },
    gem: (x) => { const f = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); }; f('#fff', [[9, 4], [23, 4], [16, 12]]); f('#cfcfcf', [[23, 4], [29, 12], [16, 12]]); f('#e8e8e8', [[9, 4], [3, 12], [16, 12]]); f('#8d8d8d', [[3, 12], [16, 12], [16, 29]]); f('#6a6a6a', [[29, 12], [16, 12], [16, 29]]); },
    ring: (x) => { const g = x.createLinearGradient(4, 4, 28, 28); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#9a9a9a'); g.addColorStop(1, '#fff'); x.strokeStyle = g; x.lineWidth = 5; x.beginPath(); x.arc(16, 16, 11, 0, 6.2832); x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 1.5; x.beginPath(); x.arc(16, 16, 12.5, 3.4, 4.7); x.stroke(); },
    star: (x) => { const P = (r, i) => [16 + Math.sin(i * Math.PI / 4) * r, 16 - Math.cos(i * Math.PI / 4) * r]; for (let i = 0; i < 8; i++) { const a = P(i % 2 ? 5 : 15, i), b = P(i % 2 ? 15 : 5, i + 1); x.fillStyle = i % 2 ? '#bdbdbd' : '#fff'; x.beginPath(); x.moveTo(16, 16); x.lineTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fill(); } },
    drop: (x) => { const g = x.createRadialGradient(12, 20, 1, 16, 20, 11); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#b5b5b5'); g.addColorStop(1, '#4a4a4a'); x.fillStyle = g; x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(28, 18, 25, 22); x.arc(16, 21, 9, 0, 3.1416); x.quadraticCurveTo(4, 18, 16, 2); x.fill(); },
    hex: (x) => { const f = (c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); }; f('#fff', [[16, 2], [26, 8], [16, 14], [6, 8]]); f('#b0b0b0', [[6, 8], [16, 14], [16, 30], [6, 24]]); f('#6e6e6e', [[26, 8], [16, 14], [16, 30], [26, 24]]); },
  };
  const t3Canvas = (k) => { const c = document.createElement('canvas'); c.width = c.height = 32; T3[k](c.getContext('2d')); return c; };

  // ---- hạt vuông kiểu Minecraft (pixel nét, 16x16) với 3 chế độ ----
  const mcSolid = () => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const n = ((i * 7 + j * 13 + i * j * 3) % 5) / 5, v = Math.round(255 * (0.82 + 0.18 * n)); x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(i, j, 1, 1); } return c; };
  const mcSlime = () => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    R(0, 0, 16, 16, 'rgba(255,255,255,0.42)'); R(0, 0, 16, 1, 'rgba(230,230,230,0.6)'); R(0, 15, 16, 1, 'rgba(150,150,150,0.7)'); R(0, 0, 1, 16, 'rgba(200,200,200,0.55)'); R(15, 0, 1, 16, 'rgba(150,150,150,0.7)');   // vỏ ngoài mờ
    R(4, 4, 8, 8, 'rgba(255,255,255,0.95)'); R(4, 11, 8, 1, 'rgba(170,170,170,0.98)'); R(11, 4, 1, 8, 'rgba(190,190,190,0.98)'); R(5, 5, 2, 1, '#fff');   // lõi đặc
    R(5, 7, 2, 2, '#2a2a2a'); R(9, 7, 2, 2, '#2a2a2a'); R(7, 10, 2, 1, '#555'); return c; };
  const MC3 = { solid: [mcSolid, { blend: 'normal', gl: 0 }], glow: [mcSolid, { blend: 'add', gl: 0.8, gs: 1.8, gn: 4 }], slime: [mcSlime, { blend: 'normal', gl: 0, mode: 'cross' }] };
  const CUBE = { solid: { blend: 'normal', gl: 0 }, glow: { blend: 'add', gl: 0.8, gs: 1.8, gn: 4 }, slime: { blend: 'normal', gl: 0 } };
  function applyCube(d, L, k) { push(d); L.preset = 'cube_' + k; L.up = false; L.im = mcSolid(); L.frames = 1; L.seq = null; L.fsel = 0; L.px = true; Object.assign(L, { gl: 0 }, CUBE[k]); L.cube = k; L.ver = (L.ver || 0) + 1; L.key = U.uidKey(); (d.syncs || []).forEach((f) => f()); U.draw(); d.redraw && d.redraw(); }
  const cubeIcon = (k) => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), f = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); };
    if (k === 'glow') { const g = x.createRadialGradient(16, 16, 4, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
    const sc = k === 'slime' ? 1 : 0.8, o = k === 'slime' ? 0 : 3, T = (a, b) => [o + a * sc, o + b * sc];
    if (k === 'slime') { x.globalAlpha = 0.45; }
    f('#f2f2f2', [T(16, 3), T(28, 10), T(16, 17), T(4, 10)].map((q) => q)); f('#9a9a9a', [T(4, 10), T(16, 17), T(16, 30), T(4, 23)]); f('#555', [T(28, 10), T(16, 17), T(16, 30), T(28, 23)]);
    if (k === 'slime') { x.globalAlpha = 0.95; f('#f2f2f2', [[16, 9], [22, 12.5], [16, 16], [10, 12.5]]); f('#9a9a9a', [[10, 12.5], [16, 16], [16, 23], [10, 19.5]]); f('#555', [[22, 12.5], [16, 16], [16, 23], [22, 19.5]]); }
    return c; };
  function applyMc(d, L, k) { L.cube = ''; push(d); const [mk, o] = MC3[k]; L.preset = 'mc_' + k; L.up = false; L.im = mk(); L.frames = 1; L.seq = null; L.fsel = 0; L.px = true; Object.assign(L, { gl: 0 }, o); L.ver = (L.ver || 0) + 1; L.key = U.uidKey(); (d.syncs || []).forEach((f) => f()); U.draw(); d.redraw && d.redraw(); }

  const BOXP = {
    sparkles: { im: 'spark', em: { max: 24, rate: 24, life: 1, lifev: 0.3, speed: 0.5, speedv: 0.2, pitch: 60, pitchv: 30, dirv: 180, gy: -0.4, pvx: 0.25, pvz: 0.25, s0: 0.25, s0v: 0.05, s1: 0.03, sp1: 160, s: [1, 0.96, 0.69, 1], e: [1, 0.62, 0.18, 0] } },
    embers: { im: 'glow', em: { max: 22, rate: 18, life: 1.4, lifev: 0.4, speed: 0.15, speedv: 0.1, pitch: 70, pitchv: 20, dirv: 180, gy: -0.6, pvx: 0.3, pvz: 0.3, s0: 0.22, s1: 0.03, s: [1, 0.82, 0.29, 1], e: [1, 0.24, 0, 0] } },
    fountain: { im: 'dot', em: { max: 30, rate: 30, life: 1.1, lifev: 0.2, speed: 2.2, speedv: 0.4, pitch: 78, pitchv: 8, dirv: 180, gy: 6, pvx: 0.08, pvz: 0.08, s0: 0.2, s1: 0.1, s: [0.5, 0.9, 1, 1], e: [0.17, 0.43, 1, 0.1] } },
    snow: { im: 'dot', by: 1.6, em: { max: 24, rate: 8, life: 2.4, lifev: 0.4, speed: 0.1, speedv: 0.05, pitch: 0, dirv: 180, gy: 0.5, pvx: 0.5, pvz: 0.5, s0: 0.12, s1: 0.1, s: [1, 1, 1, 1], e: [1, 1, 1, 0] } },
    hearts: { im: 'heart', em: { max: 10, rate: 5, life: 1.8, lifev: 0.3, speed: 0.15, pitch: 70, pitchv: 10, dirv: 180, gy: -0.15, pvx: 0.3, pvz: 0.3, s0: 0.35, s1: 0.2, s: [1, 0.36, 0.54, 1], e: [1, 0.7, 0.79, 0] } },
    burst: { im: 'star', em: { max: 24, dur: 0.2, rate: 120, life: 0.8, lifev: 0.2, speed: 1.6, speedv: 0.5, pitch: 25, pitchv: 25, dirv: 180, gy: 1.2, pvx: 0.02, pvz: 0.02, s0: 0.35, s1: 0.05, sp1: 240, s: [1, 1, 1, 1], e: [1, 0.82, 0.29, 0] } },
    smoke: { im: 'glow', blend: 'normal', em: { max: 14, rate: 7, life: 1.8, lifev: 0.3, speed: 0.1, pitch: 70, pitchv: 10, dirv: 180, gy: -0.1, pvx: 0.2, pvz: 0.2, s0: 0.2, s1: 0.8, s: [0.6, 0.63, 0.71, 0.55], e: [0.31, 0.33, 0.41, 0] } },
    orbit: { im: 'glow', em: { max: 18, rate: 12, life: 1.5, lifev: 0, rm: 1, r0: 0.5, r1: 0.5, rps: 0.7, pvx: 0, pvz: 0, pvy: 0, speed: 0.2, pitch: 90, s0: 0.25, s1: 0.1, s: [0.42, 0.84, 1, 1], e: [0.7, 0.95, 1, 0] } },
    fire: { im: 'flame', by: 0, em: { max: 22, rate: 22, life: 0.9, lifev: 0.25, speed: 0.3, speedv: 0.15, pitch: 80, pitchv: 10, dirv: 180, gy: -1.2, pvx: 0.2, pvz: 0.2, s0: 0.4, s1: 0.08, s: [1, 0.82, 0.29, 1], e: [1, 0.24, 0, 0] } },
    shock: { im: 'ring', em: { max: 3, dur: 0.1, rate: 20, life: 0.7, lifev: 0, speed: 0, pitch: 0, pvx: 0, pvz: 0, s0: 0.2, s1: 2.4, s: [0.6, 0.9, 1, 1], e: [0.6, 0.9, 1, 0] } },
  };
  const newBox = (k, o) => { const P = BOXP[k] || BOXP.sparkles, L = { ...U.LD, type: 'emit', mode: 'billboard', blend: P.blend || 'add', by: P.by || 0, name: '', ...(o || {}), em: FPFX.norm2(P.em), preset: P.im, up: false, frames: 1, im: U.presetCanvasOne(P.im), key: U.uidKey() }; return L; };
  // máy phát hạt cũ (v1) -> hộp v2 (gần đúng)
  const toBox = (L) => { const e = L.em || {}, m = {}, hx = FPFX.hx, c0 = hx(e.c0 || L.tint) || [255, 255, 255], c1 = hx(e.c1 || e.c0 || L.tint) || c0;
    Object.assign(m, FPFX.norm2({ max: e.max, rate: e.rate, life: e.life, lifev: 0.2, dir: e.dir || 0, dirv: (e.spread != null ? e.spread : 360) / 2, speed: e.speed, pitch: clamp(Math.atan2(e.up || 0, Math.max(0.05, e.speed || 0.3)) / DEG, -90, 90), gy: e.grav, pvx: e.rad, pvz: e.rad, s0: e.s0, s1: e.s1, sp1: (e.spin || 0) * (e.life || 1),
      s: [c0[0] / 255, c0[1] / 255, c0[2] / 255, e.o0 != null ? e.o0 : 1], e: [c1[0] / 255, c1[1] / 255, c1[2] / 255, e.o1 != null ? e.o1 : 0] })); L.em = m; L.by = L.h0 || 0; L.h0 = 0; L.ver = (L.ver || 0) + 1; };

  // ---------- lịch sử hoàn tác ----------
  const lite = (d) => d.layers.map((l) => ({ ...l, em: l.em ? JSON.parse(JSON.stringify(l.em)) : null, keys: l.keys ? l.keys.map((k) => ({ ...k })) : null, seq: l.seq ? l.seq.slice() : null }));
  const hist = (d) => d.h || (d.h = { u: [], r: [], last: '' });
  const sig = (d) => JSON.stringify(d.layers.map((l) => [l.key, l.type, l.em, l.bx, l.by, l.bz, l.rotY, l.bsc, l.gl, l.gs, l.gn, l.px, l.cube, l.cm, l.name, l.blend, l.mode, l.mute, l.tint, l.tint2, l.size0, l.size1, l.op0, l.op1, l.delay, l.frames, l.ver])) + d.sel;
  function push(d) { const h = hist(d), s = sig(d); if (s === h.last) return; h.u.push({ L: lite(d), sel: d.sel }); if (h.u.length > 60) h.u.shift(); h.r.length = 0; h.last = s; }
  function restore(d, st) { d.layers = st.L.map((l) => ({ ...l })); d.sel = clamp(st.sel, 0, d.layers.length - 1); hist(d).last = sig(d); U.draw(); }
  const undo = (d) => { const h = hist(d); if (!h.u.length) return; h.r.push({ L: lite(d), sel: d.sel }); restore(d, h.u.pop()); };
  const redo = (d) => { const h = hist(d); if (!h.r.length) return; h.u.push({ L: lite(d), sel: d.sel }); restore(d, h.r.pop()); };
  const mark = (d) => { hist(d).last = sig(d); };

  // ---------- hộp thoại số liệu kiểu GD: nhãn | ô số + thanh | ± | ô số + thanh ----------
  function num(obj, key, lo, hi, st, after, d) {
    const w = el('span', 'gd-n'), n = el('input', 'gd-num'), r = el('input', 'gd-rng'); n.type = 'number'; r.type = 'range'; n.min = r.min = lo; n.max = r.max = hi; n.step = r.step = st;
    const get = () => (Array.isArray(obj) ? obj[key] : obj[key]), set = (v) => { v = clamp(+v || 0, lo, hi); v = rd(v, 3); if (Array.isArray(obj)) obj[key] = v; else obj[key] = v; sync(); if (after) after(); };
    const sync = () => { const v = get(); if (document.activeElement !== n) n.value = rd(v, 3); r.value = v; };
    r.oninput = () => set(r.value); n.oninput = () => { if (n.value !== '' && n.value !== '-') set(n.value); }; n.onchange = () => { set(n.value); n.value = rd(get(), 3); };
    n.onwheel = (e) => { if (document.activeElement === n) { e.preventDefault(); set(get() + (e.deltaY < 0 ? st : -st)); } };
    w.append(n, r); w._sync = sync; sync(); if (d) (d.syncs ||= []).push(sync); return w;
  }
  function prow(d, E, lab, key, lo, hi, st, vkey, vhi, after) {
    const r = el('div', 'gd-r'); r.append(el('label', '', tr(lab)), num(E, key, lo, hi, st, after, d));
    if (vkey) r.append(el('i', 'gd-pm', '±'), num(E, vkey, 0, vhi != null ? vhi : hi - lo, st, after, d)); else r.classList.add('solo');
    return r;
  }
  const chk = (lab, o, key, after) => { const l = el('label', 'gd-chk'), i = el('input'); i.type = 'checkbox'; i.checked = !!o[key]; i.onchange = () => { o[key] = i.checked; if (after) after(); }; l.append(i, el('span', '', tr(lab))); return l; };
  const segB = (o, key, opts, after) => { const s = el('div', 'fp-seg'); const sync = () => s.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(o[key]))); opts.forEach(([v, k]) => { const b = btn(tr(k), '', () => { o[key] = v; sync(); if (after) after(); }); b.dataset.v = String(v); s.append(b); }); sync(); return s; };
  const colorRow = (d, E, lab, ck, vk, after) => { const r = el('div', 'gd-r'), c = E[ck], v = E[vk], ci = el('input'); ci.type = 'color';
    const toH = () => FPFX.toHex(c[0] * 255, c[1] * 255, c[2] * 255); ci.value = toH(); ci.oninput = () => { const h = FPFX.hx(ci.value); c[0] = h[0] / 255; c[1] = h[1] / 255; c[2] = h[2] / 255; after(); };
    const a = el('div', 'gd-cg'); const pa = el('span', 'gd-sub', 'A'); a.append(ci, pa, num(c, 3, 0, 1, 0.01, after, d));
    const vv = { rgb: Math.max(v[0], v[1], v[2]), a: v[3] }; const sv = () => { v[0] = v[1] = v[2] = vv.rgb; v[3] = vv.a; after(); };
    r.append(el('label', '', tr(lab)), a, el('i', 'gd-pm', '±'), el('span', 'gd-cg', '')); const g = r.lastChild; g.append(el('span', 'gd-sub', 'RGB'), num(vv, 'rgb', 0, 1, 0.01, sv, d), el('span', 'gd-sub', 'A'), num(vv, 'a', 0, 1, 0.01, sv, d)); return r; };

  // ---------- khung chọn trong cảnh 3D ----------
  const wp = (L, lx, ly, lz) => { const ry = (L.rotY || 0) * DEG, cr = Math.cos(ry), sr = Math.sin(ry), s = L.bsc || 1; return [(+L.bz || 0) + (-sr * lx + cr * lz) * s, (+L.by || 0) + ly * s, (+L.bx || 0) + (cr * lx + sr * lz) * s]; };
  function unproj(cm, sx, sy, h) { const C = cm.C, b = (v) => cm.cam([C.x + v[0], C.y + v[1], C.z + v[2]]), ex = b([1, 0, 0]), ey = b([0, 1, 0]), ez = b([0, 0, 1]);
    const qx = (sx - cm.W / 2) / cm.F, qy = -(sy - cm.H / 2) / cm.F, dx = qx * ex[0] + qy * ex[1] + ex[2], dy = qx * ey[0] + qy * ey[1] + ey[2], dz = qx * ez[0] + qy * ez[1] + ez[2];
    if (dy > -1e-4) return null; const t = (h - C.y) / dy; return t > 0 ? { x: C.x + dx * t, z: C.z + dz * t } : null; }
  function mkHook(d) {
    let grab = null; const cvXY = (e, cv) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    const cmOf = (cv) => FPFX.camera(d.lastSc.view, cv.width, cv.height), syncAll = () => (d.syncs || []).forEach((f) => f());
    const hook = {
      down(e, cv) { if (!d.lastSc || d.etab !== 'bx_pos' && !isPos(d.layers[d.sel])) return false; const [sx, sy] = cvXY(e, cv), cm = cmOf(cv); let best = -1, bd = 1e9;
        d.layers.forEach((l, i) => { if (!isPos(l) || l.mute) return; const p = cm.proj(wp(l, 0, 0, 0)); if (p.z < 0.15) return; const dd = Math.hypot(p.sx - sx, p.sy - sy), tol = 26 * cv.width / 640; if (dd < tol && dd < bd) { bd = dd; best = i; } });
        if (best < 0) return false; push(d); if (best !== d.sel) { d.sel = best; d.pickSel = true; } const L = d.layers[best], h = unproj(cm, sx, sy, +L.by || 0); if (!h) return false; grab = { i: best, dx: (+L.bz || 0) - h.x, dz: (+L.bx || 0) - h.z, moved: false }; d.pv.mode = 'stamp'; return true; },
      move(e, cv) { if (!grab) return; const L = d.layers[grab.i], [sx, sy] = cvXY(e, cv), h = unproj(cmOf(cv), sx, sy, +L.by || 0); if (!h) return; const sn = e.altKey ? 0.001 : 0.05; L.bz = clamp(Math.round((h.x + grab.dx) / sn) * sn, -3, 3); L.bx = clamp(Math.round((h.z + grab.dz) / sn) * sn, -3, 3); L.bz = rd(L.bz, 3); L.bx = rd(L.bx, 3); grab.moved = true; syncAll(); },
      up() { if (grab && d.pickSel) { d.pickSel = false; if (!grab.moved) { grab = null; U.draw(); return; } U.draw(); } grab = null; },
      overlay(g, cm, W, H) {
        const k = Math.max(1, W / 640); g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.font = Math.round(11 * k) + 'px sans-serif'; g.textAlign = 'center';
        const seg = (a, b) => { const A = cm.proj(a), B = cm.proj(b); if (A.z < 0.15 || B.z < 0.15) return; g.beginPath(); g.moveTo(A.sx, A.sy); g.lineTo(B.sx, B.sy); g.stroke(); };
        d.layers.forEach((l, i) => { if (!isPos(l) || l.mute) return; const sel = i === d.sel, col = sel ? '#5cf2ff' : 'rgba(255,255,255,.35)'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = (sel ? 2 : 1) * k;
          const c = wp(l, 0, 0, 0), P = cm.proj(c); if (P.z < 0.15) return;
          if (isBox(l)) { const m = l.em, ex = Math.max(0.03, +m.pvx || 0), ez = Math.max(0.03, +m.pvz || 0), ey = +m.pvy || 0, ring = m.shape === 'sphere' || m.shape === 'ring';
            if (ring) { let pr = null; for (let j = 0; j <= 28; j++) { const a = j / 28 * Math.PI * 2, q = wp(l, Math.cos(a) * ex, 0, Math.sin(a) * ez); if (pr) seg(pr, q); pr = q; } }
            else { const q = [[-ex, -ez], [ex, -ez], [ex, ez], [-ex, ez]].map(([x, z]) => wp(l, x, 0, z)); for (let j = 0; j < 4; j++) seg(q[j], q[(j + 1) % 4]); if (ey > 0.01) { const t = [[-ex, -ez], [ex, -ez], [ex, ez], [-ex, ez]].map(([x, z]) => wp(l, x, ey, z)); for (let j = 0; j < 4; j++) { seg(t[j], t[(j + 1) % 4]); seg(q[j], t[j]); } } }
            if (!m.rm) { const yaw = (+m.dir || 0) * DEG, pit = (+m.pitch || 0) * DEG, dx = Math.sin(yaw) * Math.cos(pit), dy = Math.sin(pit), dz = Math.cos(yaw) * Math.cos(pit), len = 0.55; const tip = wp(l, dx * len, dy * len, dz * len); seg(c, tip); const T = cm.proj(tip); if (T.z > 0.15) { g.beginPath(); g.arc(T.sx, T.sy, 3 * k, 0, 7); g.fill(); } } }
          else { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; ((l.model && l.model.els) || []).forEach((m) => { [m.f, m.t].forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }); }); if (x0 > x1) { x0 = 0; x1 = 16; y0 = 0; y1 = 16; z0 = 0; z1 = 16; }
            const k = +l.size0 || 1, X0 = (x0 - 8) / 16 * k, X1 = (x1 - 8) / 16 * k, Y0 = y0 / 16 * k, Y1 = y1 / 16 * k, Z0 = -(z1 - 8) / 16 * k, Z1 = -(z0 - 8) / 16 * k, q = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]]; const lo = q.map(([x, z]) => wp(l, x, Y0, z)), hi = q.map(([x, z]) => wp(l, x, Y1, z)); for (let j = 0; j < 4; j++) { seg(lo[j], lo[(j + 1) % 4]); seg(hi[j], hi[(j + 1) % 4]); seg(lo[j], hi[j]); } }
          if ((+l.by || 0) > 0.01) { g.setLineDash([4 * k, 4 * k]); seg(c, [c[0], 0, c[2]]); g.setLineDash([]); }
          g.beginPath(); g.arc(P.sx, P.sy, (sel ? 5 : 3.5) * k, 0, 7); g.fill(); g.fillStyle = sel ? '#fff' : 'rgba(255,255,255,.6)'; g.fillText((i + 1) + (l.name ? ' · ' + l.name : ''), P.sx, P.sy - 9 * k); });
        g.restore(); },
    };
    return hook;
  }

  // ---------- bàn phím: WASD di chuyển hộp, Tab chọn, Ctrl+C/V/D/Z ----------
  let clip = null, kbOn = false;
  const typing = (t) => t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !['range', 'checkbox', 'color', 'button'].includes(t.type)));
  const live = () => { const d = U.draft(), p = U.S.panel; return d && p && document.contains(p) && U.S.sub === 'make' ? d : null; };
  const cloneL = (l) => ({ ...l, key: U.uidKey(), em: l.em ? JSON.parse(JSON.stringify(l.em)) : null, keys: l.keys ? l.keys.map((k) => ({ ...k })) : null, seq: l.seq ? l.seq.slice() : null, undo: [],
    im: (() => { const c = document.createElement('canvas'); c.width = l.im.width; c.height = l.im.height; c.getContext('2d').drawImage(l.im, 0, 0); return c; })() });
  function addCopy(d, src, off) { if (d.layers.length >= LMAX()) { say(tr('rk.fpMax', { n: LMAX() }), true); return false; } push(d); const n = cloneL(src); if (off && isPos(n)) { n.bx = clamp(rd((+n.bx || 0) + 0.15, 2), -3, 3); n.bz = clamp(rd((+n.bz || 0) + 0.15, 2), -3, 3); } if (n.name) n.name = (n.name + ' 2').slice(0, 20); d.layers.splice(d.sel + 1, 0, n); d.sel++; U.draw(); return true; }
  function move(d, dx, dz, dy) { const L = d.layers[d.sel]; if (!isPos(L)) return; const a = d.pv.yaw, f = [-Math.sin(a), -Math.cos(a)], r = [Math.cos(a), -Math.sin(a)];   // [X, Z] của "tiến" và "phải" theo camera
    const X = f[0] * dz + r[0] * dx, Z = f[1] * dz + r[1] * dx; if (dx || dz) { L.bz = clamp(rd((+L.bz || 0) + X, 3), -3, 3); L.bx = clamp(rd((+L.bx || 0) + Z, 3), -3, 3); } if (dy) L.by = clamp(rd((+L.by || 0) + dy, 3), -1, 4); (d.syncs || []).forEach((f2) => f2()); d.pv.mode = 'stamp'; }
  function onKey(e) {
    const d = live(); if (!d || typing(e.target) || e.isComposing) return; const k = e.key.toLowerCase(), ctl = e.ctrlKey || e.metaKey, st = e.shiftKey ? 0.02 : e.altKey ? 0.5 : 0.1;
    if (ctl) { if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(d); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(d); } else if (k === 'd') { e.preventDefault(); addCopy(d, d.layers[d.sel], true); } return; }
    const mv = { w: [0, 1, 0], s: [0, -1, 0], a: [-1, 0, 0], d: [1, 0, 0], arrowup: [0, 1, 0], arrowdown: [0, -1, 0], arrowleft: [-1, 0, 0], arrowright: [1, 0, 0] }[k];
    if (mv && isPos(d.layers[d.sel])) { e.preventDefault(); if (!e.repeat) push(d); move(d, mv[0] * st, mv[1] * st, 0); return; }
    if ((k === 'q' || k === 'e') && isPos(d.layers[d.sel])) { e.preventDefault(); if (!e.repeat) push(d); move(d, 0, 0, (k === 'e' ? 1 : -1) * st); return; }
    if (k === 'tab') { e.preventDefault(); d.sel = (d.sel + (e.shiftKey ? -1 : 1) + d.layers.length) % d.layers.length; U.draw(); return; }
    if (/^[1-9]$/.test(k) && +k <= d.layers.length) { d.sel = +k - 1; U.draw(); return; }
    if (k === '[' || k === ']') { const i = d.sel, j = i + (k === '[' ? -1 : 1); if (j < 0 || j >= d.layers.length) return; push(d); [d.layers[i], d.layers[j]] = [d.layers[j], d.layers[i]]; d.sel = j; U.draw(); return; }
    if (k === 'delete' || k === 'backspace') { if (d.layers.length < 2) return say(tr('fp.min1'), true); push(d); d.layers.splice(d.sel, 1); d.sel = Math.max(0, d.sel - 1); U.draw(); return; }
    if (k === 'h') { push(d); d.layers[d.sel].mute = !d.layers[d.sel].mute; U.draw(); }
  }
  // Ctrl+C / Ctrl+V dùng sự kiện copy/paste: copy ra cả clipboard hệ thống (dạng GLORYFP:...) để dán sang bản khác
  function ser(l) { const o = U.cleanLayer(l); o.id = undefined; return 'GLORYFP:' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }
  async function fromSer(txt) { const o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(8).trim())))); const im = await U.loadImg(o.img), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
    const L = { ...U.LD, ...o, em: o.em || null, keys: o.keys || null, seq: o.seq || null, im: c, preset: '', up: true, key: U.uidKey(), ver: 0, fsel: 0 }; delete L.img; return L; }
  function onCopy(e) { const d = live(); if (!d || typing(e.target) || (window.getSelection && String(getSelection()))) return; const L = d.layers[d.sel]; if (!L) return; clip = cloneL(L); try { e.clipboardData.setData('text/plain', ser(L)); e.preventDefault(); } catch {} say(tr('fpb.copied', { n: L.name || tr('fp.layer', { n: d.sel + 1 }) })); }
  function onPaste(e) { const d = live(); if (!d || typing(e.target)) return; const t = e.clipboardData && e.clipboardData.getData('text/plain'); e.preventDefault();
    if (t && t.startsWith('GLORYFP:')) { fromSer(t).then((L) => { if (d.layers.length >= LMAX()) return say(tr('rk.fpMax', { n: LMAX() }), true); push(d); L.bx = clamp(rd((+L.bx || 0) + 0.15, 2), -3, 3); L.bz = clamp(rd((+L.bz || 0) + 0.15, 2), -3, 3); d.layers.splice(d.sel + 1, 0, L); d.sel++; U.draw(); say(tr('fpb.pasted')); }).catch(() => say(tr('fpb.pasteBad'), true)); }
    else if (clip) { if (addCopy(d, clip, true)) say(tr('fpb.pasted')); } else say(tr('fpb.nothing'), true); }
  if (!kbOn) { kbOn = true; document.addEventListener('keydown', onKey); document.addEventListener('copy', onCopy); document.addEventListener('paste', onPaste); }

  // ---------- tab của hộp particle ----------
  function pane(d, L, full, tab) {
    const p = el('div', 'fp-pane gd'), E = L.em; d.syncs = []; if (!d.hook) d.hook = mkHook(d); if (tab === 'bx_pos' || isPos(L)) d.pv.mode = 'stamp';
    p.addEventListener('pointerdown', () => push(d), true); p.addEventListener('focusin', () => push(d)); const th = () => { L.ver = (L.ver || 0) + 1; full.thumb(); };
    const pe = isBox(L), P = (...a) => prow(d, E, ...a);
    if (tab === 'bx_motion' && pe) {
      const g = el('div', 'gd-g'); const mode = el('div', 'gd-r solo'); mode.append(el('label', '', tr('fpb.mm')), segB(E, 'rm', [[0, 'fpb.m.grav'], [1, 'fpb.m.rad']], () => d.redraw()));
      g.append(mode, P('fpb.max', 'max', 1, 60, 1, null), P('fpb.dur', 'dur', -1, 10, 0.05), P('fpb.life', 'life', 0.1, 6, 0.05, 'lifev', 3), P('fpb.rate', 'rate', 1, 200, 1), P('fpb.yaw', 'dir', -180, 180, 1, 'dirv', 180), P('fpb.pitch', 'pitch', -90, 90, 1, 'pitchv', 90), P('fpb.speed', 'speed', 0, 6, 0.01, 'speedv', 3));
      if (E.rm) g.append(P('fpb.r0', 'r0', 0, 3, 0.01, 'r0v', 2), P('fpb.r1', 'r1', 0, 3, 0.01, 'r1v', 2), chk('fpb.r1eq', E, 'r1eq'), P('fpb.rps', 'rps', -5, 5, 0.01, 'rpsv', 3), chk('fpb.rdir', E, 'rdir'));
      else g.append(P('fpb.gx', 'gx', -10, 10, 0.05), P('fpb.gy', 'gy', -10, 10, 0.05), P('fpb.gz', 'gz', -10, 10, 0.05), P('fpb.ar', 'ar', -10, 10, 0.05, 'arv', 5), P('fpb.at', 'at', -10, 10, 0.05, 'atv', 5));
      g.append(P('fpb.fpos', 'fpos', 0, 1, 0.01), P('fpb.fsiz', 'fsiz', 0, 1, 0.01), P('fpb.frot', 'frot', 0, 1, 0.01), el('h4', '', tr('fpb.spawn')), P('fpb.pvx', 'pvx', 0, 3, 0.01), P('fpb.pvy', 'pvy', 0, 3, 0.01), P('fpb.pvz', 'pvz', 0, 3, 0.01));
      const sh = el('div', 'gd-r solo'); sh.append(el('label', '', tr('fpb.shape')), segB(E, 'shape', [['box', 'fpb.sh.box'], ['sphere', 'fpb.sh.sphere'], ['ring', 'fpb.sh.ring']])); g.append(sh, chk('fpb.floor', E, 'floor'), el('p', 'fp-hint', tr('fpb.motionHint')));
      p.append(g);
    } else if (tab === 'bx_visual' && pe) {
      const g = el('div', 'gd-g'); g.append(P('fpb.s0', 's0', 0.01, 3, 0.01, 's0v', 2, th), P('fpb.s1', 's1', 0.01, 3, 0.01, 's1v', 2, th), chk('fpb.s1eq', E, 's1eq'), P('fpb.sp0', 'sp0', -720, 720, 1, 'sp0v', 720), P('fpb.sp1', 'sp1', -720, 720, 1, 'sp1v', 720), chk('fpb.sp1eq', E, 'sp1eq'),
        colorRow(d, E, 'fpb.cs', 's', 'sv', th), colorRow(d, E, 'fpb.ce', 'e', 'ev', th), P('fpb.fi', 'fi', 0, 1, 0.01, 'fiv', 1), P('fpb.fo', 'fo', 0, 1, 0.01, 'fov', 1));
      p.append(g);
    } else if (tab === 'bx_extra') {
      if (L.gl === undefined) L.gl = L.blend === 'add' ? 0.55 : 0;
      const g = el('div', 'gd-g'), nm = el('input'); nm.maxLength = 20; nm.placeholder = tr('fp.layerName'); nm.value = L.name || ''; nm.oninput = () => { L.name = nm.value; const x = U.S.panel.querySelector('.fp-ly.on .fp-lname'); if (x) x.textContent = nm.value || tr('fp.layer', { n: d.sel + 1 }); };
      const r0 = el('div', 'gd-r solo'); r0.append(el('label', '', tr('cm.name')), nm);
      const b = el('div', 'gd-r solo'); b.append(el('label', '', tr('fp.blend')), segB(L, 'blend', [['normal', 'fp.bl.normal'], ['add', 'fp.bl.add']]));
      const m = el('div', 'gd-r solo'); m.append(el('label', '', tr('fp.mode')), segB(L, 'mode', [['flat', 'fp.m.flat'], ['billboard', 'fp.m.billboard'], ['spin', 'fp.m.spin'], ['cross', 'fp.m.cross']]));
      g.append(r0, b, m, prow(d, L, 'fp.l.delay', 'delay', 0, 3, 0.05), prow(d, L, 'fpb.gl', 'gl', 0, 1, 0.01), prow(d, L, 'fpb.gs', 'gs', 1, 4, 0.05), prow(d, L, 'fpb.gn', 'gn', 1, 8, 1), el('p', 'fp-hint', tr('fpb.glHint')), el('p', 'fp-hint', tr('fp.modeHint')));
      if (pe) { const l2 = el('div', 'gd-r solo'); l2.append(el('label', '', tr('fpb.budget')), el('b', total(d) > EM_TOTAL ? 'bad' : '', total(d) + ' / ' + EM_TOTAL)); g.append(l2); }
      p.append(g);
    } else if (tab === 'bx_tex') {
      const g = el('div', 'gd-g'), pg = el('div', 'fp-presets');
      Object.keys(U.PRESETS).filter((k) => !U.ANIM[k]).forEach((k) => { const b = btn('', 'fp-pb' + (!L.up && L.preset === k ? ' on' : ''), () => { push(d); L.cube = ''; L.preset = k; L.up = false; L.im = U.presetCanvasOne(k); L.frames = 1; L.seq = null; L.fsel = 0; L.ver = (L.ver || 0) + 1; L.key = U.uidKey(); U.draw(); }); b.append(U.presetCanvasOne(k)); b.title = tr('fp.s.' + k); pg.append(b); });
      const file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp,image/gif'; file.hidden = true;
      file.onchange = async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; try { push(d); L.cube = ''; L.upFrames = L.upFrames || 1; L.im = await U.toStrip(f, L.upFrames); L.frames = L.upFrames; L.seq = null; L.fsel = 0; L.up = true; L.ver = (L.ver || 0) + 1; L.key = U.uidKey(); U.draw(); say(tr('fp.imgOk')); } catch { say(tr('fp.imgBad'), true); } };
      const fs = el('div', 'fp-seg'); [1, 2, 3, 4, 6, 8, 12, 16].forEach((n) => fs.append(btn(String(n), (L.upFrames || 1) === n ? 'on' : '', () => { L.upFrames = n; U.draw(); })));
      const r1 = el('div', 'gd-r solo'); r1.append(el('label', '', tr('fp.stamp')), pg); const r2 = el('div', 'gd-r solo'); r2.append(el('label', '', tr('fp.upload')), btn(tr('fp.upload'), 'ghost', () => file.click()), file, el('small', '', L.up ? tr('fp.usingOwn') : tr('fp.usingPreset')));
      const p3 = el('div', 'fp-presets'); Object.keys(T3).forEach((k) => { const b = btn('', 'fp-pb', () => { push(d); L.cube = ''; L.preset = 't3_' + k; L.up = false; L.im = t3Canvas(k); L.frames = 1; L.seq = null; L.fsel = 0; L.ver = (L.ver || 0) + 1; L.key = U.uidKey(); U.draw(); }); b.append(t3Canvas(k)); b.title = tr('fpb.t3.' + k); p3.append(b); });
      const r4 = el('div', 'gd-r solo'); r4.append(el('label', '', tr('fpb.tex3d')), p3);
      const pm = el('div', 'fp-presets'); ['solid', 'glow', 'slime'].forEach((k) => { const b = btn('', 'fp-pb', () => applyMc(d, L, k)); b.append(MC3[k][0]()); b.title = tr('fpb.mc.' + k); pm.append(b); });
      const pc = el('div', 'fp-presets'); ['solid', 'glow', 'slime'].forEach((k) => { const b = btn('', 'fp-pb' + (L.cube === k ? ' on' : ''), () => applyCube(d, L, k)); b.append(cubeIcon(k)); b.title = tr('fpb.cube.' + k); pc.append(b); });
      const r6 = el('div', 'gd-r solo'); r6.append(el('label', '', tr('fpb.cube')), pc, el('small', '', tr('fpb.cubeHint')));
      const r7 = el('div', 'gd-r solo'); r7.append(el('label', '', tr('fpb.cm')), segB(L, 'cm', [['up', 'fpb.cm.up'], ['spin', 'fpb.cm.spin'], ['rand', 'fpb.cm.rand']]));
      const r5 = el('div', 'gd-r solo'); r5.append(el('label', '', tr('fpb.mc')), pm, el('small', '', tr('fpb.mcHint')));
      const r3 = el('div', 'gd-r solo'); r3.append(el('label', '', tr('fp.upFrames')), fs);
      g.append(r1, r6, ...(L.cube ? [r7, el('p', 'fp-hint', tr('fpb.cmHint'))] : []), r5, r4, r2, r3, prow(d, L, 'fp.l.fps', 'fps', 1, 30, 1), chk('fp.l.loopOn', L, 'loop'), U.framesPane(d, L, full)); p.append(g);
    } else { // bx_pos: vị trí / xoay / tỉ lệ + nút điều khiển
      const g = el('div', 'gd-g'); g.append(prow(d, L, 'fpb.bx', 'bx', -3, 3, 0.01), prow(d, L, 'fpb.by', 'by', -1, 4, 0.01), prow(d, L, 'fpb.bz', 'bz', -3, 3, 0.01), prow(d, L, 'fpb.rotY', 'rotY', -180, 180, 1), prow(d, L, 'fpb.bsc', 'bsc', 0.2, 3, 0.01));
      const pad = el('div', 'gd-pad'), mk = (t, dx, dz, dy) => btn(t, 'ghost', () => { push(d); move(d, dx * 0.1, dz * 0.1, dy * 0.1); });
      pad.append(mk('Q ▼', 0, 0, -1), mk('W ▲', 0, 1, 0), mk('E ⤒', 0, 0, 1), mk('A ◀', -1, 0, 0), mk('S ▼', 0, -1, 0), mk('D ▶', 1, 0, 0));
      const ops = el('div', 'fp-act'); ops.append(btn(tr('fpb.center'), 'ghost', () => { push(d); L.bx = L.bz = 0; (d.syncs || []).forEach((f) => f()); }), btn(tr('fpb.mirror'), 'ghost', () => { push(d); L.bx = -L.bx; L.rotY = -L.rotY; if (pe) E.dir = -E.dir; (d.syncs || []).forEach((f) => f()); }),
        btn(tr('fpb.ground'), 'ghost', () => { push(d); L.by = 0; (d.syncs || []).forEach((f) => f()); }), btn(tr('fpb.dup'), 'ghost', () => addCopy(d, L, true)));
      g.append(pad, ops, el('p', 'fp-hint', tr('fpb.posHint'))); if (pe) g.append(el('p', 'fp-hint', tr('fpb.dirHint'))); p.append(g);
    }
    return p;
  }
  function upgrade(d, L) { const w = el('div', 'gd-up'); if (isBox(L)) return w; w.append(el('span', '', tr('fpb.oldEm')), btn(tr('fpb.upgrade'), 'solid', () => { push(d); toBox(L); d.etab = 'bx_motion'; U.draw(); })); return w; }
  function modelLook(d, L, full) {
    const p = el('div', 'fp-pane gd'), g = el('div', 'gd-g'), M = L.model || { els: [] }, nm = el('input'); nm.maxLength = 20; nm.value = L.name || ''; nm.placeholder = tr('fp.layerName'); nm.oninput = () => { L.name = nm.value; const x = U.S.panel.querySelector('.fp-ly.on .fp-lname'); if (x) x.textContent = nm.value || tr('fp.layer', { n: d.sel + 1 }); };
    const r0 = el('div', 'gd-r solo'); r0.append(el('label', '', tr('cm.name')), nm); const info = el('p', 'fp-hint', tr('fpb.modelInfo', { e: M.els.length, w: M.w || L.im.width, h: M.h || L.im.height }));
    const tc = el('div', 'gd-r solo'), ci = el('input'); ci.type = 'color'; ci.value = L.tint || '#ffffff'; ci.oninput = () => { L.tint = ci.value; }; tc.append(el('label', '', tr('fp.tint')), ci, btn(tr('fp.noTint'), 'ghost', () => { L.tint = ''; }));
    const b = el('div', 'gd-r solo'); b.append(el('label', '', tr('fp.blend')), segB(L, 'blend', [['normal', 'fp.bl.normal'], ['add', 'fp.bl.add']]));
    g.append(r0, info, tc, b, importBtn(d, tr('fpb.reimport'), L), el('p', 'fp-hint', tr('fpb.modelHint'))); p.append(g); return p;
  }

  // ---------- Blockbench ----------
  function importBtn(d, label, replace) {
    const w = el('span', 'gd-imp'), f = el('input'); f.type = 'file'; f.accept = '.bbmodel,.json,application/json'; f.hidden = true;
    f.onchange = async () => { const file = f.files && f.files[0]; f.value = ''; if (!file) return; try {
      if (file.size > 2_000_000) throw new Error('cm_big'); const bb = JSON.parse(await file.text()), r = window.CosModel.fromBB(bb); if (r.error) throw new Error(r.error);
      const im = await U.loadImg(r.tex), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0);
      if (d.layers.length >= LMAX() && !replace) return say(tr('rk.fpMax', { n: LMAX() }), true); push(d);
      const base = { type: 'model', model: r.model, im: c, up: true, preset: '', frames: 1, mode: 'flat', blend: 'normal', size0: 1, size1: 1, op0: 1, op1: 0, name: file.name.replace(/\.[^.]+$/, '').slice(0, 20), key: U.uidKey(), ver: 0 };
      if (replace) Object.assign(replace, base, { name: replace.name || base.name }); else { d.layers.push({ ...U.LD, ...base }); d.sel = d.layers.length - 1; } d.etab = 'look'; U.draw(); say(tr('fpb.imported', { n: r.model.els.length }));
    } catch (e) { say(tr('fpb.impBad') + ' ' + U.errTxt(e), true); } };
    w.append(btn(label, 'ghost', () => f.click()), f); return w;
  }
  function addButtons(d) {
    const out = [], sel = el('select', 'fp-sel'); sel.append(Object.assign(el('option', '', '+ ' + tr('fpb.addBox')), { value: '' }));
    Object.keys(BOXP).forEach((k) => sel.append(Object.assign(el('option', '', tr('fpb.p.' + k)), { value: k })));
    sel.onchange = () => { const k = sel.value; if (!k) return; if (d.layers.length >= LMAX()) { sel.value = ''; return say(tr('rk.fpMax', { n: LMAX() }), true); } push(d); d.layers.push(newBox(k, { name: tr('fpb.p.' + k).slice(0, 20) })); d.sel = d.layers.length - 1; d.etab = 'bx_motion'; U.draw(); };
    const cubeBtn = btn('+ ' + tr('fpb.addCube'), 'ghost fp-cubeadd', () => { if (d.layers.length >= LMAX()) return say(tr('rk.fpMax', { n: LMAX() }), true); push(d); const L = newBox('fountain', { name: tr('fpb.addCube').slice(0, 20) }); d.layers.push(L); d.sel = d.layers.length - 1; applyCube(d, L, 'solid'); d.etab = 'bx_tex'; U.draw(); d.redraw && d.redraw(); });
    out.push(cubeBtn, sel, importBtn(d, '+ ' + tr('fpb.addModel')));
    const nb = el('small', 'fpb-budget' + (total(d) > EM_TOTAL ? ' bad' : ''), tr('fpb.layersCount', { n: d.layers.length, p: total(d), m: EM_TOTAL })); out.push(nb);
    out.push(btn(tr('fpb.undo'), 'ghost', () => undo(d)), btn(tr('fpb.redo'), 'ghost', () => redo(d))); return out;
  }

  // ---------- ảnh bìa 1080p ----------
  async function capture(d, pvState) {
    const pv = { ...d.pv, mode: 'walk', t: 2.5, play: false, auto: false, ...FPFX.VIEWS.d3, dist: 6.2, ...(pvState || {}) }, cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080;
    FPFX.render(cv, FPFX.scene({ ...d.fp, tint: '' }, d.layers.filter((l) => !l.mute), pv));
    let q = 0.92, pvj = cv.toDataURL('image/jpeg', q); while (pvj.length > 280000 && q > 0.35) { q -= 0.07; pvj = cv.toDataURL('image/jpeg', q); }
    const t = document.createElement('canvas'); t.width = 480; t.height = 270; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, 480, 270);
    let q2 = 0.85, thj = t.toDataURL('image/jpeg', q2); while (thj.length > 40000 && q2 > 0.3) { q2 -= 0.08; thj = t.toDataURL('image/jpeg', q2); }
    if (pvj.length > 280000) throw new Error('cm_pv_big'); return { pv: pvj, th: thj };
  }

  // ---------- CỬA HÀNG ----------
  const ICON = { like: 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 5 6 5c2 0 3.3 1 4 2.2C10.700 6 12 5 14 5c3.400 0 5.100 3.400 3.600 6.800C19.500 16.400 12 21 12 21z', save: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z', share: 'M18 8a3 3 0 1 0-2.800-4L8.800 7.200a3 3 0 1 0 0 5.600l6.400 3.200A3 3 0 1 0 16 14l-6.300-3.200L16 7.600A3 3 0 0 0 18 8z' };
  const ic = (k, sz = 16) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', sz); s.setAttribute('height', sz); s.innerHTML = '<path fill="currentColor" d="' + ICON[k] + '"/>'; return s; };
  const patch = (it, r) => { Object.assign(it, { likes: r.likes, saves: r.saves, shares: r.shares, liked: r.liked, saved: r.saved, shared: r.shared }); };
  async function react(it, kind, on) { try { const r = await glory.cosmReact(it.id, kind, on); patch(it, r); return true; } catch (e) { say(U.errTxt(e), true); return false; } }
  function stat(it, kind, onDone) {
    const on = kind === 'like' ? it.liked : kind === 'save' ? it.saved : it.shared, n = kind === 'like' ? it.likes : kind === 'save' ? it.saves : it.shares;
    const b = btn('', 'fps-st' + (on ? ' on' : '') + ' k-' + kind, async (e) => { e.stopPropagation(); if (kind === 'share') { try { await navigator.clipboard.writeText('glory-fp:' + it.id); say(tr('fpb.codeCopied', { c: 'glory-fp:' + it.id })); } catch { say('glory-fp:' + it.id); } if (!it.shared) await react(it, 'share', true); } else await react(it, kind, !on); if (onDone) onDone(); });
    b.append(ic(kind, 15), el('b', '', fmt(n || 0))); b.title = tr('fpb.' + kind); return b;
  }
  function card(it) {
    const c = el('article', 'fps-card'), im = el('div', 'fps-img');
    if (it.th) { const i = el('img'); i.src = it.th; i.alt = it.name; i.loading = 'lazy'; im.append(i); } else im.append(U.thumb(it, 480, 270));
    const own = it.owned, pr = it.free ? el('span', 'fps-pr free', tr('fp.free')) : el('span', 'fps-pr'); if (!it.free) pr.append(window.gsIcon ? window.gsIcon('shard', 14) : el('i', '', '◆'), document.createTextNode(' ' + fmt(it.price))); im.append(pr); if (own) im.append(el('span', 'fps-own', tr('cm.owned')));
    const b = el('div', 'fps-b'), h = el('h4', '', it.name), a = el('small', '', tr('cm.by', { n: it.by })); b.append(h, a);
    const row = el('div', 'fps-sts'), sync = () => { row.replaceChildren(stat(it, 'like', sync), stat(it, 'save', sync), stat(it, 'share', sync)); }; sync(); b.append(row);
    c.append(im, b); c.onclick = () => detail(it); c.tabIndex = 0; c.onkeydown = (e) => { if (e.key === 'Enter') detail(it); }; return c;
  }
  async function detail(it0) {
    const it = { ...it0 }, ov = el('div', 'fps-ov'), box = el('div', 'fps-modal'), close = () => { if (stop) stop(); ov.remove(); document.removeEventListener('keydown', esc, true); U.draw(); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    let stop = null; document.addEventListener('keydown', esc, true); ov.onclick = (e) => { if (e.target === ov) close(); };
    const media = el('div', 'fps-media'), info = el('div', 'fps-info'), img = el('img', 'fps-hd'); img.alt = it.name; if (it.th) img.src = it.th; media.append(img);
    glory.cosmPv(it.id).then((r) => { if (r && r.pv) img.src = r.pv; }).catch(() => {});
    const tg = U.tags(it.fp), cm = el('div', 'fps-tags'); tg.forEach((x) => cm.append(el('span', '', x)));
    const stats = el('div', 'fps-sts big'), sync = () => { stats.replaceChildren(stat(it, 'like', sync), stat(it, 'save', sync), stat(it, 'share', sync)); [['likes'], ['saves'], ['shares']].forEach(([k]) => { it0[k] = it[k]; }); it0.liked = it.liked; it0.saved = it.saved; it0.shared = it.shared; }; sync();
    const who = btn(it.by, 'fps-au', () => { U.S.filt = 'by:' + it.byId; close(); U.loadMarket().then(U.draw); }); who.title = tr('fpb.moreBy');
    const act = el('div', 'fp-row'), worn = U.S.mine.foot.equip === it.id;
    if (it.owned) act.append(btn(worn ? tr('cm.takeOff') : tr('cm.wear'), worn ? 'ghost' : 'solid', async () => { await U.equip(it, worn); close(); }), el('span', 'fp-own', tr('cm.owned')));
    else act.append(btn(it.free ? tr('fp.get') : tr('cm.buy'), 'solid', async () => { await U.buy(it); close(); }), it.free ? el('b', 'fp-pr free', tr('fp.free')) : U.priceEl(it.price));
    const live3 = btn(tr('fpb.live3d'), 'ghost', async () => { if (stop) { stop(); stop = null; media.replaceChildren(img); live3.textContent = tr('fpb.live3d'); return; } live3.textContent = tr('fpb.show1080'); const f = await U.full(it.id), fp = { ...U.D, ...(f.fp || it.fp || {}) };
      const ly = fp.layers && fp.layers.length ? await Promise.all(fp.layers.map(async (l) => ({ ...U.LD, ...l, em: l.em || null, keys: l.keys || null, seq: l.seq || null, im: await U.loadImg(l.img), key: 'd' + it.id + Math.random() }))) : FPFX.legacy(fp, await U.loadImg(f.tex));
      const dd = { fp, layers: ly, pv: { mode: 'walk', t: 0, play: true, speed: 1, auto: true, right: false, ...FPFX.VIEWS.d3 } }, pb = U.previewBlock(dd); media.replaceChildren(pb); stop = pb._stop; });
    info.append(el('h2', '', it.name), el('p', 'fps-by', ''), stats, el('p', 'fps-desc', it.desc || tr('fpb.noDesc')), cm, act, live3);
    info.querySelector('.fps-by').append(document.createTextNode(tr('fpb.author') + ' '), who);
    const x = btn('✕', 'fps-x', close); box.append(x, media, info); ov.append(box); document.body.append(ov);
  }
  function body() {
    const S = U.S, w = el('div', 'fp-sec fps'), bar = el('div', 'fps-bar'), s = el('input'); s.type = 'search'; s.placeholder = tr('cm.search'); s.value = S.q; s.maxLength = 30;
    let tm = 0; s.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { S.q = s.value.trim(); await U.loadMarket(); U.draw(); const n = S.panel.querySelector('.fps-bar input[type=search]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); };
    const seg = (cur, opts, set) => { const dv = el('div', 'fp-seg'); opts.forEach(([v, k]) => dv.append(btn(tr(k), v === cur ? 'on' : '', async () => { set(v); await U.loadMarket(); U.draw(); }))); return dv; };
    const code = el('input', 'fps-code'); code.placeholder = tr('fpb.codePh'); code.onkeydown = async (e) => { if (e.key !== 'Enter') return; const m = /glory-fp:([0-9a-f]{6,16})/i.exec(code.value); if (!m) return say(tr('fpb.codeBad'), true); try { const f = await U.full(m[1].toLowerCase()); code.value = ''; detail({ ...f, id: m[1].toLowerCase(), by: f.by, byId: f.byId, likes: f.likes || 0, saves: f.saves || 0, shares: f.shares || 0 }); } catch (er) { say(U.errTxt(er), true); } };
    bar.append(s, seg(S.kind, [['', 'cm.all'], ['free', 'fp.free'], ['paid', 'fp.paid']], (v) => { S.kind = v; }), seg(S.filt.startsWith('by:') ? 'by' : S.filt, [['', 'fpb.f.all'], ['saved', 'fpb.f.saved'], ...(S.filt.startsWith('by:') ? [['by', 'fpb.f.author']] : [])], (v) => { S.filt = v === 'by' ? S.filt : v; }),
      seg(S.sort, [['new', 'cm.sort.new'], ['likes', 'fpb.sort.likes'], ['top', 'cm.sort.top'], ['cheap', 'cm.sort.cheap']], (v) => { S.sort = v; }), code); w.append(bar);
    const g = el('div', 'fps-grid'), items = S.market.items || [];
    if (!items.length) g.append(el('p', 'fp-empty', S.market.err || (S.q || S.kind || S.filt ? tr('cm.noMatch') : tr('fp.emptyShop')))); items.forEach((it) => g.append(card(it)));
    w.append(g); if (!items.length && !S.q && !S.kind && !S.filt) w.append(btn(tr('fp.goMake'), 'solid', () => { S.sub = 'make'; U.draw(); })); return w;
  }

  U.box = { isBox, isPos, newBox, pane, upgrade, modelLook, addButtons, capture, push, undo, redo, mark };
  U.shop = { body, detail, card };
})();
