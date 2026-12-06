// Footprint FX: mô hình hiệu ứng dùng chung (keyframe, khung hình, máy phát hạt) + bộ vẽ 3D xoay mọi hướng cho bản xem trước.
// Công thức giống hệt mod (Footprints.java) nên xem trước ≈ trong game. Không phụ thuộc phần còn lại của launcher.
(() => {
  'use strict';
  const DEG = Math.PI / 180;
  const hx = (h) => (typeof h === 'string' && /^#[0-9a-fA-F]{6}$/.test(h) ? [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] : null);
  const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const EASE = { lin: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), io: (u) => (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)) };
  // cùng hàm băm số nguyên với mod -> hạt giống nhau ở launcher và trong game
  const rnd = (seed, k, salt) => { let h = (Math.imul(seed | 0, 374761393) + Math.imul(k | 0, 668265263) + Math.imul(salt | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 8) / 16777216; };
  const EMD = { rate: 10, life: 1, speed: 0.6, spread: 360, dir: 0, up: 0.8, grav: 1.5, rad: 0.2, s0: 0.3, s1: 0.05, o0: 1, o1: 0, c0: '', c1: '', spin: 0, max: 16 };

  // trạng thái của một lớp tại phần trăm đời lk (0..1): size, op, rot, ox, oy, h, r, g, b
  function evalLayer(l, lk) {
    const lerp = (a, b, u) => a + (b - a) * u;
    let sz = lerp(l.size0, l.size1, lk), op = lerp(l.op0, l.op1, lk), rot = 0, ox = l.ox || 0, oy = l.oy || 0, h = lerp(l.h0 || 0, l.h1 || 0, lk);
    const c1 = hx(l.tint) || [255, 255, 255], c2 = hx(l.tint2);
    let r = c1[0], g = c1[1], b = c1[2];
    if (c2) { r += (c2[0] - r) * lk; g += (c2[1] - g) * lk; b += (c2[2] - b) * lk; }
    const k = l.keys;
    if (k && k.length >= 2) {
      const n = k.length; let a, c, u = 0;
      if (lk <= k[0].t) a = c = k[0]; else if (lk >= k[n - 1].t) a = c = k[n - 1];
      else { let i = 0; while (i < n - 2 && lk > k[i + 1].t) i++; a = k[i]; c = k[i + 1]; u = (EASE[a.ease] || EASE.lin)((lk - a.t) / Math.max(1e-4, c.t - a.t)); }
      sz = lerp(a.size, c.size, u); op = lerp(a.op, c.op, u); rot = lerp(a.rot, c.rot, u); ox = lerp(a.ox, c.ox, u); oy = lerp(a.oy, c.oy, u); h = lerp(a.h, c.h, u);
      const ka = hx(a.col), kb = hx(c.col);
      if (ka || kb) { const A = ka || [r, g, b], B = kb || [r, g, b]; r = lerp(A[0], B[0], u); g = lerp(A[1], B[1], u); b = lerp(A[2], B[2], u); }
    }
    return { size: sz, op, rot, ox, oy, h, r, g, b };
  }
  // chỉ số khung hình đang hiển thị t giây sau khi lớp bắt đầu (theo thứ tự seq nếu có)
  function frameIdx(l, t) {
    const n = l.frames || 1; if (n <= 1 && !(l.seq && l.seq.length)) return 0;
    const step = Math.floor(Math.max(0, t) * (l.fps || 8)); let i;
    if (l.seq && l.seq.length) i = l.seq[l.loop !== false ? step % l.seq.length : Math.min(l.seq.length - 1, step)]; else i = l.loop !== false ? step % n : Math.min(n - 1, step);
    return Math.max(0, Math.min(n - 1, i | 0));
  }
  const tintCache = new Map();
  // nhân màu như mod (màu đỉnh × ảnh); ảnh trắng -> đúng màu, ảnh có màu riêng -> pha màu
  function tinted(im, key, r, g, b) {
    r = Math.round(r / 8) * 8; g = Math.round(g / 8) * 8; b = Math.round(b / 8) * 8; if (r > 247 && g > 247 && b > 247) return im;
    const k = key + '|' + r + ',' + g + ',' + b; if (tintCache.has(k)) return tintCache.get(k);
    if (tintCache.size > 600) tintCache.clear();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(' + Math.min(255, r) + ',' + Math.min(255, g) + ',' + Math.min(255, b) + ')'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    tintCache.set(k, c); return c;
  }

  // ---- hình học: một ô vuông trong 3D theo chế độ của lớp ----
  const MODE = { flat: 0, billboard: 1, spin: 2, cross: 3 };
  // ---- hạt KHỐI 3D thật (l.cube = solid | glow | slime): mỗi hạt là một khối lập phương xoay, đổ bóng theo mặt ----
  function cubeP(out, base, l, cx, cy, cz, half, rad) {
    const cm = l.cm || 'rand', yaw = cm === 'up' ? 0 : rad, pit = cm === 'rand' ? rad * 0.55 + 0.35 : 0, rol = cm === 'rand' ? rad * 0.31 : 0, cy2 = Math.cos(pit), sy2 = Math.sin(pit), cyw = Math.cos(yaw), syw = Math.sin(yaw), cr2 = Math.cos(rol), sr2 = Math.sin(rol);
    const R = (v) => { const x0 = v[0] * cr2 - v[1] * sr2, y0 = v[0] * sr2 + v[1] * cr2, y = y0 * cy2 - v[2] * sy2, z = y0 * sy2 + v[2] * cy2; return [x0 * cyw + z * syw, y, -x0 * syw + z * cyw]; };
    const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], iw = (l.im && l.im.width) || 16, ih = (l.im && l.im.height) || 16, uv = [iw * 0.25, ih * 0.25, iw * 0.75, ih * 0.75];
    const cc = [cx, cy + (MODE[l.mode] ? 0 : half * 0.9), cz], lt = [0.35, 0.8, 0.45];
    const draw = (h, a, add) => {
      if (a <= 0.004) return;
      for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
        const n = R(AX[ax].map((v) => v * sg)), u = R(AX[(ax + 1) % 3]), v = R(AX[(ax + 2) % 3]), sh = 0.5 + 0.5 * Math.max(0, n[0] * lt[0] + n[1] * lt[1] + n[2] * lt[2]);
        const P = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a1, b1]) => [cc[0] + (n[0] + u[0] * a1 + v[0] * b1) * h, cc[1] + (n[1] + u[1] * a1 + v[1] * b1) * h, cc[2] + (n[2] + u[2] * a1 + v[2] * b1) * h]);
        out.push({ l, li: base.li, fi: 0, mir: false, col: [base.col[0] * sh, base.col[1] * sh, base.col[2] * sh], a, add, flat: false, p: P, uv, model: true });
      }
    };
    const h0 = half * 0.9, a0 = base.a;
    if (l.cube === 'slime') { draw(h0 * 0.55, a0 * 0.95, false); draw(h0, a0 * 0.45, false); return; }
    if (l.cube === 'glow') {
      const gl = +l.gl || 0.8, gn = Math.max(1, Math.min(8, Math.round(+l.gn || 4))), gs = Math.max(1, Math.min(4, +l.gs || 1.8));
      for (let i = gn; i >= 1; i--) draw(h0 * (1 + (gs - 1) * 0.35 * (i / gn)), a0 * Math.min(1, gl * 0.4 * (1 - 0.75 * (i - 1) / gn)), true);
    }
    draw(h0, a0, l.cube === 'glow' ? false : base.add);
  }
  // glow nhiều lớp: gn vòng đồng tâm, vòng ngoài mờ nhất & to nhất, càng vào trong càng đậm, trong cùng là lớp màu chính (vẽ sau cùng)
  function place(out, base, l, p, cx, cy, cz, half, rad, cam) {
    if (l.cube) { cubeP(out, base, l, cx, cy, cz, half, rad); return; }
    const gl = l.gl === undefined || l.gl === null ? (l.blend === 'add' ? 0.55 : 0) : +l.gl || 0;
    if (gl > 0) {
      const gn = Math.max(1, Math.min(8, Math.round(+l.gn || 4))), gs = Math.max(1, Math.min(4, +l.gs || 1.7));
      for (let i = gn; i >= 1; i--) {
        const t = i / gn, fall = 1 - 0.75 * (i - 1) / gn;
        placeQ(out, { ...base, a: base.a * Math.min(1, gl * 0.4 * fall) }, l, p, cx, cy, cz, half * (1 + (gs - 1) * t), rad, cam);
      }
    }
    placeQ(out, base, l, p, cx, cy, cz, half, rad, cam);
  }
  function placeQ(out, base, l, p, cx, cy, cz, half, rad, cam) {
    const ca = Math.cos(rad), sa = Math.sin(rad), rx = -p.fz, rz = p.fx, m = MODE[l.mode] || 0;
    const quad = (hx2, hy, hz, ux, uy, uz) => out.push({ ...base, flat: m === 0, p: [[cx + (ux - hx2) * half, cy + (uy - hy) * half, cz + (uz - hz) * half], [cx + (-ux - hx2) * half, cy + (-uy - hy) * half, cz + (-uz - hz) * half], [cx + (-ux + hx2) * half, cy + (-uy + hy) * half, cz + (-uz + hz) * half], [cx + (ux + hx2) * half, cy + (uy + hy) * half, cz + (uz + hz) * half]] });
    if (m === 0) quad(rx * ca - p.fx * sa, 0, rz * ca - p.fz * sa, p.fx * ca + rx * sa, 0, p.fz * ca + rz * sa);
    else if (m === 1) { const dx = cx - cam.x, dz = cz - cam.z; let len = Math.hypot(dx, dz); if (len < 1e-3) len = 1; const bx = -dz / len, bz = dx / len; quad(bx * ca, sa, bz * ca, -bx * sa, ca, -bz * sa); }
    else { quad(ca, 0, sa, 0, 1, 0); if (m === 3) quad(-sa, 0, ca, 0, 1, 0); }
  }
  // máy phát hạt: mỗi hạt là hàm của (seed, số thứ tự, tuổi) -> không cần lưu trạng thái
  function particles(out, c, l, li, p, age, bx, by, bz, rx, rz, cam) {
    const m = { ...EMD, ...(l.em || {}) }, tL = age - (l.delay || 0), lifeL = c.life - (l.delay || 0);
    const kmax = Math.floor(tL * m.rate); let kmin = Math.max(0, Math.ceil((tL - m.life) * m.rate)); if (kmax - kmin + 1 > m.max) kmin = kmax - m.max + 1;
    const c0 = hx(m.c0) || [255, 255, 255], c1 = hx(m.c1);
    for (let k = kmin; k <= kmax; k++) {
      const tk = k / m.rate; if (tk > lifeL) break; const tau = tL - tk; if (tau < 0 || tau > m.life) continue;
      const u = tau / m.life, ang = (m.dir + (rnd(p.seed, k, 1) - 0.5) * m.spread) * DEG, sp = m.speed * (0.4 + 0.6 * rnd(p.seed, k, 2));
      let lx = Math.sin(ang) * sp * tau, lz = Math.cos(ang) * sp * tau; const sa = rnd(p.seed, k, 3) * 6.2831853, sr = m.rad * Math.sqrt(rnd(p.seed, k, 4)); lx += Math.cos(sa) * sr; lz += Math.sin(sa) * sr;
      let y = (l.h0 || 0) + m.up * tau * (0.5 + 0.5 * rnd(p.seed, k, 5)) - 0.5 * m.grav * tau * tau; if (y < 0) y = 0;
      const sz = (m.s0 + (m.s1 - m.s0) * u) * (0.75 + 0.5 * rnd(p.seed, k, 6)) * c.size, a = c.op * (m.o0 + (m.o1 - m.o0) * u); if (a <= 0.01 || sz <= 0.02) continue;
      const col = c1 ? [c0[0] + (c1[0] - c0[0]) * u, c0[1] + (c1[1] - c0[1]) * u, c0[2] + (c1[2] - c0[2]) * u] : c0;
      const half = sz * 0.4, rot = rnd(p.seed, k, 7) * 360 + m.spin * tau, md = MODE[l.mode] || 0;
      const cx = bx + rx * lx + p.fx * lz, cz = bz + rz * lx + p.fz * lz, cy = by + y + (md === 0 ? 0 : half);
      place(out, { l, li, fi: frameIdx(l, tau), mir: false, col, a, add: l.blend === 'add' }, l, p, cx, cy, cz, half, rot * DEG, cam);
    }
  }

  // ================= Hộp hạt kiểu Geometry Dash (em.v === 2) =================
  // Mọi tham số có "±" (biến thiên) lấy ngẫu nhiên theo (seed, k, salt). Công thức giống hệt FpMath.java của mod.
  const D2 = { v: 2, max: 30, dur: -1, life: 1, lifev: 0.3, rate: 30, dir: 0, dirv: 180, pitch: 45, pitchv: 0, speed: 0.6, speedv: 0, pvx: 0.2, pvy: 0, pvz: 0.2, shape: 'box', gx: 0, gy: 1.5, gz: 0, ar: 0, arv: 0, at: 0, atv: 0,
    fpos: 0, fsiz: 0, frot: 0, rm: 0, r0: 0.3, r0v: 0, r1: 0.3, r1v: 0, r1eq: false, rps: 0.5, rpsv: 0, s0: 0.3, s0v: 0.05, s1: 0.05, s1v: 0, s1eq: false, sp0: 0, sp0v: 0, sp1: 0, sp1v: 0, sp1eq: false, rdir: false,
    s: [1, 1, 1, 1], sv: [0, 0, 0, 0], e: [1, 1, 1, 0], ev: [0, 0, 0, 0], fi: 0, fiv: 0, fo: 0, fov: 0, floor: true };
  const norm2 = (e) => { const o = { ...D2, ...(e || {}) }; ['s', 'sv', 'e', 'ev'].forEach((k) => { const a = Array.isArray(o[k]) ? o[k] : D2[k]; o[k] = [0, 1, 2, 3].map((i) => (Number.isFinite(+a[i]) ? +a[i] : D2[k][i])); }); o.v = 2; return o; };
  const cl01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  // một hạt ở tuổi tau: trả về null nếu đã chết, ngược lại { x, y, z (phải, lên, tiến), sz, rot (độ), r, g, b (0..255), a }
  function p2(m, seed, k, tau) {
    const R = (s) => rnd(seed, k, s), S = (s) => 2 * R(s) - 1, life = Math.max(0.1, m.life + S(11) * m.lifev);
    if (tau < 0 || tau > life) return null;
    const u = tau / life, yawD = m.dir + S(1) * m.dirv, yaw = yawD * DEG, pit = Math.max(-90, Math.min(90, m.pitch + S(12) * m.pitchv)) * DEG;
    const sp = Math.max(0, m.speed + S(2) * m.speedv), cp = Math.cos(pit), dx = Math.sin(yaw) * cp, dy = Math.sin(pit), dz = Math.cos(yaw) * cp;
    let ox, oy, oz;
    if (m.shape === 'sphere') { const ct = S(3), ph = R(4) * 6.2831853, st = Math.sqrt(Math.max(0, 1 - ct * ct)), rr = Math.cbrt(R(5)); ox = m.pvx * st * Math.cos(ph) * rr; oy = m.pvy * ct * rr; oz = m.pvz * st * Math.sin(ph) * rr; }
    else if (m.shape === 'ring') { const ph = R(4) * 6.2831853; ox = m.pvx * Math.cos(ph); oy = m.pvy * S(5); oz = m.pvz * Math.sin(ph); }
    else { ox = m.pvx * S(3); oy = m.pvy * S(4); oz = m.pvz * S(5); }
    const fpos = m.fpos > 0 ? (1 - Math.exp(-m.fpos * tau)) / m.fpos : tau, arK = m.ar + S(13) * m.arv, atK = m.at + S(14) * m.atv, hl = Math.hypot(dx, dz) || 1, tx = -dz / hl, tz = dx / hl, t2 = 0.5 * tau * tau;
    let x, y, z;
    if (m.rm) {
      const th = R(6) * 6.2831853 + (m.rps + S(15) * m.rpsv) * 6.2831853 * tau, a0 = Math.max(0, m.r0 + S(16) * m.r0v), a1 = m.r1eq ? a0 : Math.max(0, m.r1 + S(17) * m.r1v), rad = a0 + (a1 - a0) * u;
      x = ox + Math.cos(th) * rad; z = oz + Math.sin(th) * rad; y = oy + dy * sp * fpos - t2 * m.gy;
    } else {
      x = ox + dx * sp * fpos + t2 * (m.gx + dx * arK + tx * atK); y = oy + dy * sp * fpos + t2 * (-m.gy + dy * arK); z = oz + dz * sp * fpos + t2 * (m.gz + dz * arK + tz * atK);
    }
    const s0 = Math.max(0.02, m.s0 + S(7) * m.s0v), s1 = m.s1eq ? s0 : Math.max(0.02, m.s1 + S(8) * m.s1v), sz = s0 + (s1 - s0) * Math.pow(u, 1 + m.fsiz);
    const sa = m.sp0 + S(9) * m.sp0v, sb = m.sp1eq ? sa : m.sp1 + S(10) * m.sp1v, rot = sa + (sb - sa) * Math.pow(u, 1 + m.frot) + (m.rdir ? yawD : 0);
    const c0 = [0, 1, 2, 3].map((i) => cl01(m.s[i] + S(20 + i) * m.sv[i])), c1 = [0, 1, 2, 3].map((i) => cl01(m.e[i] + S(24 + i) * m.ev[i]));
    const fi = Math.max(0, m.fi + S(28) * m.fiv), fo = Math.max(0, m.fo + S(29) * m.fov);
    const a = (c0[3] + (c1[3] - c0[3]) * u) * (fi > 0 ? Math.min(1, tau / fi) : 1) * (fo > 0 ? Math.min(1, (life - tau) / fo) : 1);
    return { x, y, z, sz, rot, r: 255 * (c0[0] + (c1[0] - c0[0]) * u), g: 255 * (c0[1] + (c1[1] - c0[1]) * u), b: 255 * (c0[2] + (c1[2] - c0[2]) * u), a };
  }
  // hộp hạt v2 -> các ô vuông. bx,by,bz = vị trí hộp (phải, lên, tiến) so với tâm dấu; rotY = xoay hộp quanh trục đứng
  function particles2(out, c, l, li, p, age, bx, by, bz, rx, rz, cam) {
    const m = norm2(l.em), tL = age - (l.delay || 0), lifeL = c.life - (l.delay || 0);
    const bsc = l.bsc || 1, bxo = l.bx || 0, byo = l.by || 0, bzo = l.bz || 0, ry = (l.rotY || 0) * DEG, cr = Math.cos(ry), sr = Math.sin(ry);
    const fx2 = p.fx * cr + rx * sr, fz2 = p.fz * cr + rz * sr, rx2 = -fz2, rz2 = fx2;
    const ox0 = bx + rx * bxo + p.fx * bzo, oz0 = bz + rz * bxo + p.fz * bzo;
    const kmax = Math.floor(tL * m.rate); let kmin = Math.max(0, Math.ceil((tL - (m.life + m.lifev)) * m.rate)); if (kmax - kmin + 1 > m.max) kmin = kmax - m.max + 1;
    const md = MODE[l.mode] || 0;
    for (let k = kmin; k <= kmax; k++) {
      const tk = k / m.rate; if (tk > lifeL || (m.dur >= 0 && tk > m.dur)) break;
      const q = p2(m, p.seed, k, tL - tk); if (!q) continue;
      const a = c.op * q.a, sz = q.sz * c.size * bsc; if (a <= 0.01 || sz <= 0.02) continue;
      let ly = byo + q.y * bsc; if (m.floor && ly < 0.002) ly = 0.002; const y = by + ly;   // mặt đất = đáy dấu chân
      const half = sz * 0.4, lx = q.x * bsc, lz = q.z * bsc;
      place(out, { l, li, fi: frameIdx(l, tL - tk), mir: false, col: [q.r, q.g, q.b], a, add: l.blend === 'add' }, l, p, ox0 + rx2 * lx + fx2 * lz, y + (md === 0 ? 0 : half), oz0 + rz2 * lx + fz2 * lz, half, q.rot * DEG, cam);
    }
  }

  // ================= Mô hình Blockbench (lớp type 'model'): khối hộp + UV, dùng chung định dạng với cosmetic 3D =================
  const FV = { down: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], up: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], north: [[1, 1, 0], [1, 0, 0], [0, 0, 0], [0, 1, 0]], south: [[0, 1, 1], [0, 0, 1], [1, 0, 1], [1, 1, 1]], west: [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], east: [[1, 1, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0]] };
  const SHADE = { up: 1, down: 0.5, north: 0.8, south: 0.8, east: 0.6, west: 0.6 };
  const D2R = Math.PI / 180;
  function rotXYZ(p, o, r) {
    let x = p[0] - o[0], y = p[1] - o[1], z = p[2] - o[2], c, s, t;
    if (r[0]) { c = Math.cos(r[0] * D2R); s = Math.sin(r[0] * D2R); t = y * c - z * s; z = y * s + z * c; y = t; }
    if (r[1]) { c = Math.cos(r[1] * D2R); s = Math.sin(r[1] * D2R); t = x * c + z * s; z = -x * s + z * c; x = t; }
    if (r[2]) { c = Math.cos(r[2] * D2R); s = Math.sin(r[2] * D2R); t = x * c - y * s; y = x * s + y * c; x = t; }
    return [x + o[0], y + o[1], z + o[2]];
  }
  // mô hình (CosModel) -> danh sách mặt { p:[4 điểm (phải, lên, tiến) tính bằng block], uv:[u0,v0,u1,v1] (điểm ảnh), sh }. Điểm (8,0,8) là tâm đáy; mặt trước (bắc) hướng về phía đi.
  function modelFaces(md) {
    if (!md || !Array.isArray(md.els)) return [];
    const out = [], tf = md.tf || {}, ts = tf.s || [1, 1, 1], tm = tf.m || [0, 0, 0], tr = tf.r || [0, 0, 0];
    for (const e of md.els) for (const n of Object.keys(FV)) {
      const q = e.fc && e.fc[n]; if (!q) continue;
      const uv = [q[0], q[1], q[2], q[3]];
      const P = FV[n].map((v) => { const w = rotXYZ([v[0] ? e.t[0] : e.f[0], v[1] ? e.t[1] : e.f[1], v[2] ? e.t[2] : e.f[2]], e.o, e.r), l = rotXYZ([(w[0] - 8) * ts[0], w[1] * ts[1], (w[2] - 8) * ts[2]], [0, 0, 0], tr); return [(l[0] + tm[0]) / 16, (l[1] + tm[1]) / 16, -(l[2] + tm[2]) / 16]; });
      out.push({ p: P, uv, sh: SHADE[n] });
    }
    return out;
  }
  // các mặt đã quay quanh Y + phóng to, đặt vào thế giới
  function model(out, c, l, li, p, age, bx, by, bz, rx, rz, e, lk) {
    if (!l._mf || l._mfsrc !== l.model) { l._mf = modelFaces(l.model); l._mfsrc = l.model; }
    const bsc = l.bsc || 1, s = c.size * e.size * bsc, ry = ((l.rotY || 0) + e.rot + (l.rot || 0) + (l.spin || 0) * age) * DEG, cr = Math.cos(ry), sr = Math.sin(ry), a = c.op * e.op;
    if (a <= 0.01 || s <= 0.02) return;
    const ox = bx + rx * ((l.bx || 0) + e.ox * 0.4 * c.size) + p.fx * ((l.bz || 0) + e.oy * 0.4 * c.size), oz = bz + rz * ((l.bx || 0) + e.ox * 0.4 * c.size) + p.fz * ((l.bz || 0) + e.oy * 0.4 * c.size), oy = by + (l.by || 0) + e.h;
    const col = [e.r, e.g, e.b];
    let mx = 0, my = 0, mz = 0, np = 0; for (const f of l._mf) for (const v of f.p) { mx += v[0]; my += v[1]; mz += v[2]; np++; } if (np) { mx /= np; my /= np; mz /= np; }
    const gl = l.gl === undefined || l.gl === null ? (l.blend === 'add' ? 0.55 : 0) : +l.gl || 0, gn = Math.max(1, Math.min(8, Math.round(+l.gn || 4))), gs = Math.max(1, Math.min(4, +l.gs || 1.7));
    for (let ring = gl > 0 ? gn : 0; ring >= 0; ring--) {   // glow 3D: bản phồng nhẹ, vòng ngoài mờ nhất, lõi vẽ sau cùng
      const k = ring ? 1 + (gs - 1) * 0.1 * (ring / gn) : 1, al = ring ? a * Math.min(1, gl * 0.4 * (1 - 0.75 * (ring - 1) / gn)) : a;
      for (const f of l._mf) {
        const P = f.p.map((v) => { const vx = mx + (v[0] - mx) * k, vy = my + (v[1] - my) * k, vz = mz + (v[2] - mz) * k, X = (vx * cr + vz * sr) * s, Z = (-vx * sr + vz * cr) * s; return [ox + rx * X + p.fx * Z, oy + vy * s, oz + rz * X + p.fz * Z]; });
        out.push({ l, li, fi: 0, mir: false, col: [col[0] * f.sh, col[1] * f.sh, col[2] * f.sh], a: al, add: l.blend === 'add', flat: false, p: P, uv: f.uv, model: true });
      }
    }
  }

  // tất cả ô vuông của mọi dấu chân (toạ độ thế giới: x đông = hướng đi, y lên, z = bên phải người đi)
  function build(c, layers, prints, cam) {
    const out = [];
    layers.forEach((l, li) => prints.forEach((p) => {
      const age = p.age, t = age - (l.delay || 0); if (t < 0 || age >= c.life) return;
      const lk = Math.min(1, t / Math.max(0.2, c.life - (l.delay || 0))), rx = -p.fz, rz = p.fx, side = (c.alt ? (p.right ? 0.24 : -0.24) : 0) * Math.max(0.6, c.size);
      const bx = p.x + rx * side, bz = p.z + rz * side, by = 0.004 * li;
      if (l.type === 'emit') { if (l.em && l.em.v === 2) particles2(out, c, l, li, p, age, bx, by, bz, rx, rz, cam); else particles(out, c, l, li, p, age, bx, by, bz, rx, rz, cam); return; }
      if (l.type === 'model') { model(out, c, l, li, p, age, bx, by, bz, rx, rz, evalLayer(l, lk), lk); return; }
      const e = evalLayer(l, lk); let s = c.size * e.size, a = c.op * e.op; const rot = e.rot + (l.rot || 0) + (l.spin || 0) * age;
      if (l.pulse) s *= 1 + l.pulse * Math.sin(age * 7 + li); if (l.flick) a *= 1 - l.flick * (0.5 + 0.5 * Math.sin(age * 31 + p.seed % 97));
      if (a <= 0.01 || s <= 0.02) return;
      const half = s * 0.4, md = MODE[l.mode] || 0, cx = bx + rx * (e.ox * 0.4 * c.size) + p.fx * (e.oy * 0.4 * c.size), cz = bz + rz * (e.ox * 0.4 * c.size) + p.fz * (e.oy * 0.4 * c.size), cy = by + e.h + (md === 0 ? 0 : half);
      const base = { l, li, fi: frameIdx(l, t), mir: !!(l.mirror && p.right), col: [e.r, e.g, e.b], a, add: l.blend === 'add' };
      place(out, base, l, p, cx, cy, cz, half, rot * DEG, cam);
      if (li === 0 && c.glow > 0 && !base.add && md === 0) place(out, { ...base, a: a * 0.16 * c.glow }, l, p, cx, cy + 0.002, cz, half * (1.25 + 0.1 * c.glow), rot * DEG, cam);
    }));
    return out;
  }

  // ---- máy ảnh quỹ đạo ----
  function camera(v, W, H) {
    const cp = Math.cos(v.pitch), C = { x: v.tx + v.dist * cp * Math.sin(v.yaw), y: v.ty + v.dist * Math.sin(v.pitch), z: v.tz + v.dist * cp * Math.cos(v.yaw) };
    let fx = v.tx - C.x, fy = v.ty - C.y, fz = v.tz - C.z; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    let rx = -fz, rz = fx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;                 // right = f × up(0,1,0)
    const U = { x: -rz * fy, y: rz * fx - rx * fz, z: rx * fy }, F = H * 0.9;                       // up = right × f
    const cam = (P) => { const dx = P[0] - C.x, dy = P[1] - C.y, dz = P[2] - C.z; return [dx * rx + dz * rz, dx * U.x + dy * U.y + dz * U.z, dx * fx + dy * fy + dz * fz]; };
    return { C, F, W, H, cam, proj(P) { const q = cam(P); return { sx: W / 2 + F * q[0] / q[2], sy: H / 2 - F * q[1] / q[2], z: q[2] }; } };
  }
  const NEAR = 0.15;
  function render(cv, S) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, v = S.view, cm = camera(v, W, H), c = S.c;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f1018'); bg.addColorStop(1, '#1a1c27'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // sàn + lưới (mỗi ô = 1 block)
    const gx = Math.round(v.tx), gz = Math.round(v.tz), R = 12;
    const line = (a, b, col, w) => { let A = cm.cam(a), B = cm.cam(b); if (A[2] < NEAR && B[2] < NEAR) return; if (A[2] < NEAR) { const u = (NEAR - A[2]) / (B[2] - A[2]); A = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, NEAR]; } else if (B[2] < NEAR) { const u = (NEAR - B[2]) / (A[2] - B[2]); B = [B[0] + (A[0] - B[0]) * u, B[1] + (A[1] - B[1]) * u, NEAR]; }
      g.strokeStyle = col; g.lineWidth = w * Math.max(1, W / 640); g.beginPath(); g.moveTo(W / 2 + cm.F * A[0] / A[2], H / 2 - cm.F * A[1] / A[2]); g.lineTo(W / 2 + cm.F * B[0] / B[2], H / 2 - cm.F * B[1] / B[2]); g.stroke(); };
    if (S.grid !== false) { for (let i = -R; i <= R; i++) { const edge = Math.abs(i) === R, col = edge ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,' + (i + gx === 0 ? 0.16 : 0.07) + ')'; line([gx + i, 0, gz - R], [gx + i, 0, gz + R], col, 1); line([gx - R, 0, gz + i], [gx + R, 0, gz + i], 'rgba(255,255,255,' + (i + gz === 0 ? 0.16 : 0.07) + ')', 1); }
      line([gx - R, 0.002, 0], [gx + R, 0.002, 0], 'rgba(255,210,74,.22)', 1.5); }
    const quads = build(c, S.layers, S.prints, cm.C), items = [];
    for (const q of quads) { const P = q.p.map(cm.proj, cm); if (P.some((a) => a.z < NEAR)) continue; q.P = P; q.d = (P[0].z + P[1].z + P[2].z + P[3].z) / 4; items.push(q); }
    items.sort((a, b) => (a.flat !== b.flat ? (a.flat ? -1 : 1) : a.flat && a.li !== b.li ? a.li - b.li : b.d - a.d));
    if (S.walker) { const w = S.walker, A = cm.proj([w.x, 0, w.z]), B = cm.proj([w.x, 1.75, w.z]); if (A.z > NEAR && B.z > NEAR) { const sw = Math.max(3, cm.F * 0.2 / A.z); g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = sw * 1.2; g.beginPath(); g.moveTo(A.sx, A.sy); g.lineTo(A.sx + 0.1, A.sy + 0.1); g.stroke(); g.strokeStyle = '#ffd24a'; g.lineWidth = sw; g.beginPath(); g.moveTo(A.sx, A.sy); g.lineTo(B.sx, B.sy); g.stroke(); g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(B.sx, B.sy, sw * 0.62, 0, 7); g.fill(); } }
    for (const q of items) {
      const l = q.l, im0 = l.im, fr = q.model ? 1 : l.frames || 1, fw = im0.width / fr, im = tinted(im0, (l.key || 'k') + ':' + (l.ver || 0), q.col[0], q.col[1], q.col[2]);
      const P = q.P; let o = P[0], X = P[3], Y = P[1]; if (q.mir) { o = P[3]; X = P[0]; Y = P[2]; }
      const ex = Math.hypot(X.sx - o.sx, X.sy - o.sy); if (ex < 0.4 && Math.hypot(Y.sx - o.sx, Y.sy - o.sy) < 0.4) continue;
      g.globalAlpha = Math.min(1, q.a); g.globalCompositeOperation = q.add ? 'lighter' : 'source-over'; g.imageSmoothingEnabled = !(q.l && q.l.px) && ex < fw * 1.4;
      g.setTransform(X.sx - o.sx, X.sy - o.sy, Y.sx - o.sx, Y.sy - o.sy, o.sx, o.sy);
      if (q.model) { let [u0, v0, u1, v1] = q.uv; const sx = Math.min(u0, u1), sy = Math.min(v0, v1), sw = Math.max(0.5, Math.abs(u1 - u0)), sh = Math.max(0.5, Math.abs(v1 - v0)); if (u1 < u0) g.transform(-1, 0, 0, 1, 1, 0); if (v1 < v0) g.transform(1, 0, 0, -1, 0, 1); g.imageSmoothingEnabled = false; g.drawImage(im, sx, sy, sw, sh, 0, 0, 1, 1); }
      else g.drawImage(im, q.fi * fw, 0, fw, im0.height, 0, 0, 1, 1);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (S.overlay) S.overlay(g, cm, W, H);
    return items.length;
  }

  // ---- cảnh: đi bộ (nhiều dấu) hoặc một dấu đơn ----
  // pv: { mode:'walk'|'stamp', t, yaw, pitch, dist }   cfg: { size, gap, life, op, alt, glow, when }
  function scene(cfg, layers, pv) {
    const gap = cfg.gap || 0.8, life = cfg.life || 4, v = cfg.when === 'sprint' ? 5.6 : 4.3, prints = [];
    const view = { yaw: pv.yaw, pitch: pv.pitch, dist: pv.mode === 'stamp' ? pv.dist * 0.55 : pv.dist, tx: 0, ty: pv.mode === 'stamp' ? 0.25 : 0.35, tz: 0 };
    if (pv.mode === 'stamp') {
      const loop = life + 0.6, age = ((pv.t % loop) + loop) % loop; prints.push({ x: 0, z: 0, fx: 1, fz: 0, right: !!pv.right, seed: 12345, age });
      return { c: cfg, layers, prints, view, walker: null, age, loop };
    }
    const span = 16, loop = span / v, dist = (((pv.t % loop) + loop) % loop) * v, N = Math.floor(dist / gap);
    for (let k = 0; k <= N; k++) { const d = k * gap, age = (dist - d) / v; if (age < life) prints.push({ x: d, z: 0, fx: 1, fz: 0, right: !!(k % 2), seed: k * 977 + 11, age }); }
    view.tx = dist - 2.2;
    return { c: cfg, layers, prints, view, walker: { x: dist, z: 0 }, age: 0, loop };
  }
  // dấu chân cũ (một ảnh + fade/shrink) -> một lớp để dùng cùng bộ vẽ
  function legacy(fp, im) { return [{ im, key: 'lg', frames: 1, fps: 8, loop: true, mode: 'flat', h0: 0, h1: 0, tint: fp.tint || '', tint2: '', blend: 'normal', size0: 1, size1: fp.fade === 'shrink' ? 0.05 : 1, ox: 0, oy: 0, rot: 0, spin: 0, op0: 1, op1: fp.fade === 'out' ? 0 : 1, pulse: 0, flick: 0, delay: 0, mirror: true }]; }
  const VIEWS = { d3: { yaw: 0.75, pitch: 0.62, dist: 7 }, top: { yaw: 0, pitch: 1.553, dist: 8 }, side: { yaw: 0, pitch: 0.04, dist: 7 }, front: { yaw: Math.PI / 2, pitch: 0.22, dist: 6 }, back: { yaw: -Math.PI / 2, pitch: 0.22, dist: 6 } };
  window.FPFX = { D2, norm2, p2, modelFaces, rnd, evalLayer, frameIdx, tinted, build, render, scene, legacy, camera, VIEWS, EMD, EASE, hx, toHex };
})();
