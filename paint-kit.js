// Bộ công cụ vẽ dùng chung cho trình vẽ Skin và trình vẽ Cape:
// hình khối (đường, chữ nhật, elip), chuyển màu, làm sáng/tối, chấm xen kẽ, thay màu, tô cả mảng, con dấu pixel,
// bảng màu thông minh (gam màu, màu gần đây, màu hợp), chỉnh Hue/Sat/Light, lật, viền, nhiễu, đối xứng 3D cho skin, phím tắt.
(() => {
  'use strict';
  const PK = (window.PaintKit = {}); window.PK = PK;   // skin.js và cape-gallery.js gọi PK trực tiếp
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Màu ----------
  PK.hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  PK.rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  PK.rgb2hsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  };
  PK.hsl2rgb = (h, s, l) => {
    h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  };
  const toward = (h, target, amt) => { let d = ((target - h + 540) % 360) - 180; return h + clamp(d, -amt, amt); };   // xoay màu về phía target theo cung ngắn nhất
  // Dải 7 sắc độ kiểu pixel art: tối thì ngả lạnh (xanh tím), sáng thì ngả ấm (vàng), nhìn tự nhiên hơn là chỉ đổi độ sáng
  PK.ramp = (hex, n = 7) => {
    const [h, s, l] = PK.rgb2hsl(...PK.hex2rgb(hex)), mid = (n - 1) / 2, out = [];
    for (let i = 0; i < n; i++) {
      const k = i - mid, nl = clamp(l + k * 0.085, 0.06, 0.95), nh = k < 0 ? toward(h, 250, -k * 7) : toward(h, 55, k * 7), ns = clamp(s + (k < 0 ? 0.03 : -0.025) * Math.abs(k), 0, 1);
      out.push(PK.rgb2hex(...PK.hsl2rgb(nh, ns, nl)));
    }
    return out;
  };
  PK.harmony = (hex) => {
    const [h, s, l] = PK.rgb2hsl(...PK.hex2rgb(hex)), at = (d) => PK.rgb2hex(...PK.hsl2rgb(h + d, s, l));
    return [at(180), at(-30), at(30), at(120), at(-120)];
  };
  const RK = 'glory.paint.recent';
  PK.recent = () => { try { const a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a.filter((c) => /^#[0-9a-f]{6}$/i.test(c)) : []; } catch { return []; } };
  PK.addRecent = (hex) => {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return; hex = hex.toLowerCase();
    const a = PK.recent(); if (a[0] === hex) return;
    try { localStorage.setItem(RK, JSON.stringify([hex].concat(a.filter((c) => c !== hex)).slice(0, 14))); } catch {}
    document.dispatchEvent(new Event('pk-recent'));
  };
  PK.color2 = '#17130a'; PK.stamp = 'heart';

  // ---------- Con dấu pixel ('#' = có pixel) ----------
  PK.STAMPS = {
    heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
    star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
    skull: ['.#####.', '#######', '##.#.##', '#######', '.#####.', '.#.#.#.', '.#####.'],
    sword: ['.....##', '....###', '...###.', '#.###..', '.###...', '.##....', '#.#....'],
    creeper: ['##..##', '##..##', '..##..', '.####.', '.#..#.', '.#..#.'],
    flame: ['...#...', '..##...', '..###..', '.#####.', '.######', '#######', '.#####.', '..###..'],
    crown: ['#..#..#', '##.#.##', '#######', '#######', '.#####.'],
    gem: ['..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
    bolt: ['...##', '..##.', '.##..', '#####', '...##', '..##.', '.##..'],
    shield: ['#######', '#######', '#######', '#######', '.#####.', '.#####.', '..###..', '...#...'],
    smile: ['.#...#.', '.#...#.', '.......', '#.....#', '.#####.'],
    plus: ['..#..', '..#..', '#####', '..#..', '..#..'],
  };

  // ---------- Đối xứng 3D cho skin 64x64 ----------
  PK.skinBoxes = (slim) => {
    const aw = slim ? 3 : 4;                                        // [u, v, rộng, cao, sâu, hộp đối xứng]
    return { head: [0, 0, 8, 8, 8, 'head'], hat: [32, 0, 8, 8, 8, 'hat'], body: [16, 16, 8, 12, 4, 'body'], jacket: [16, 32, 8, 12, 4, 'jacket'],
      rarm: [40, 16, aw, 12, 4, 'larm'], larm: [32, 48, aw, 12, 4, 'rarm'], rsleeve: [40, 32, aw, 12, 4, 'lsleeve'], lsleeve: [48, 48, aw, 12, 4, 'rsleeve'],
      rleg: [0, 16, 4, 12, 4, 'lleg'], lleg: [16, 48, 4, 12, 4, 'rleg'], rpants: [0, 32, 4, 12, 4, 'lpants'], lpants: [0, 48, 4, 12, 4, 'rpants'] };
  };
  PK.skinFaces = (u, v, w, h, d) => ({ top: [u + d, v, w, d], bottom: [u + d + w, v, w, d], right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h] });
  PK.skinRegions = (slim) => { const out = []; for (const b of Object.values(PK.skinBoxes(slim))) for (const r of Object.values(PK.skinFaces(...b.slice(0, 5)))) out.push(r); return out; };
  PK.skinMirror = (slim) => {                                       // (x, y) -> [[x', y']] hoặc null: điểm đối xứng qua mặt phẳng giữa người
    const B = PK.skinBoxes(slim), list = [];
    for (const [name, b] of Object.entries(B)) for (const [fname, r] of Object.entries(PK.skinFaces(...b.slice(0, 5)))) list.push({ name, fname, r, partner: b[5] });
    return (x, y) => {
      for (const f of list) {
        const [fx, fy, fw, fh] = f.r; if (x < fx || y < fy || x >= fx + fw || y >= fy + fh) continue;
        const i = x - fx, j = y - fy, pb = B[f.partner], pf = PK.skinFaces(...pb.slice(0, 5));
        const tn = f.fname === 'right' ? 'left' : f.fname === 'left' ? 'right' : f.fname, t = pf[tn];
        return [[t[0] + (fw - 1 - i), t[1] + j]];
      }
      return null;
    };
  };

  // ---------- Nét vẽ ----------
  const SHAPES = ['line', 'rect', 'rectf', 'ellipse', 'ellipsef', 'gradient'], BRUSH = ['shade+', 'shade-', 'dither'], CLICK = ['stamp', 'replace', 'partfill'];
  PK.EXT = SHAPES.concat(BRUSH, CLICK);
  PK.isExt = (t) => PK.EXT.includes(t); PK.isShape = (t) => SHAPES.includes(t);
  PK.needs2D = (t) => ['line', 'rect', 'rectf', 'ellipse', 'ellipsef', 'gradient'].includes(t);

  PK.Stroke = class {
    constructor(o) {
      Object.assign(this, { size: 1, shade: 0.08, tol: 28, regions: [], mirror: null, stamp: 'heart', color2: '#000000', keepAlpha: false }, o);
      this.img = this.ctx.getImageData(0, 0, this.W, this.H); this.d = this.img.data;
      this.base = SHAPES.includes(this.tool) ? new Uint8ClampedArray(this.d) : null;
      this.seen = new Set(); this.rgb = PK.hex2rgb(this.color); this.rgb2 = PK.hex2rgb(this.color2); this.start = null; this.last = null;
    }
    flush() { this.ctx.putImageData(this.img, 0, 0); }
    set(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const i = (y * this.W + x) * 4, d = this.d; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; }
    each(x, y, fn) { fn(x, y); if (this.mirror) { const m = this.mirror(x, y); if (m) for (const [mx, my] of m) fn(mx, my); } }   // vẽ cả điểm đối xứng
    block(x, y, fn) { const s = this.size, o = (s - 1) >> 1; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) this.each(x - o + dx, y - o + dy, fn); }
    dot(x, y) { this.block(x, y, (px, py) => this.set(px, py, this.rgb)); }
    bres(a, b, fn) {
      let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { fn(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    }
    region(x, y) { for (const r of this.regions) if (x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3]) return r; return null; }
    alphaAt(x, y) { return this.base ? this.base[(y * this.W + x) * 4 + 3] : this.d[(y * this.W + x) * 4 + 3]; }
    shadePix(x, y) {
      if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const key = y * this.W + x; if (this.seen.has(key)) return; this.seen.add(key);
      const i = key * 4, d = this.d; if (!d[i + 3]) return; const up = this.tool === 'shade+', [h, s, l] = PK.rgb2hsl(d[i], d[i + 1], d[i + 2]);
      const [r, g, b] = PK.hsl2rgb(toward(h, up ? 55 : 250, 4), s, clamp(l + (up ? 1 : -1) * this.shade, 0, 1)); d[i] = Math.round(r); d[i + 1] = Math.round(g); d[i + 2] = Math.round(b);
    }
    brushAt(x, y) {
      if (this.tool === 'dither') this.block(x, y, (px, py) => this.set(px, py, (px + py) % 2 ? this.rgb2 : this.rgb));
      else this.block(x, y, (px, py) => this.shadePix(px, py));
    }
    stampAt(x, y) {
      const rows = PK.STAMPS[this.stamp] || PK.STAMPS.heart, s = this.size, w = rows[0].length, h = rows.length, ox = x - Math.floor((w * s) / 2), oy = y - Math.floor((h * s) / 2);
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '#') return; for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) this.each(ox + i * s + dx, oy + j * s + dy, (px, py) => this.set(px, py, this.rgb)); }));
    }
    replaceAt(x, y) {
      const d = this.d, i0 = (y * this.W + x) * 4; if (!d[i0 + 3]) return; const t = [d[i0], d[i0 + 1], d[i0 + 2]], tol2 = this.tol * this.tol;
      for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const dr = d[i] - t[0], dg = d[i + 1] - t[1], db = d[i + 2] - t[2]; if (dr * dr + dg * dg + db * db <= tol2) { d[i] = this.rgb[0]; d[i + 1] = this.rgb[1]; d[i + 2] = this.rgb[2]; } }
    }
    partFill(x, y) {
      const r = this.region(x, y); if (!r) return; const a = this.keepAlpha ? this.alphaAt.bind(this) : () => 255;
      for (let py = r[1]; py < r[1] + r[3]; py++) for (let px = r[0]; px < r[0] + r[2]; px++) if (a(px, py) > 0) this.set(px, py, this.rgb, this.keepAlpha ? a(px, py) : 255);
    }
    drawShape(a, b) {
      const t = this.tool; this.d.set(this.base);
      if (t === 'gradient') return this.gradient(a, b);
      const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), px = (x, y) => this.block(x, y, (qx, qy) => this.set(qx, qy, this.rgb));
      if (t === 'line') this.bres(a, b, px);
      else if (t === 'rectf') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(x, y); }
      else if (t === 'rect') { this.bres([x0, y0], [x1, y0], px); this.bres([x0, y1], [x1, y1], px); this.bres([x0, y0], [x0, y1], px); this.bres([x1, y0], [x1, y1], px); }
      else {
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 0.5, ry = (y1 - y0) / 2 + 0.5, filled = t === 'ellipsef', rxi = rx - this.size, ryi = ry - this.size;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny > 1) continue;
          if (!filled && rxi > 0 && ryi > 0) { const mx = (x - cx) / rxi, my = (y - cy) / ryi; if (mx * mx + my * my < 1) continue; }
          this.each(x, y, (qx, qy) => this.set(qx, qy, this.rgb));
        }
      }
    }
    gradient(a, b) {
      const r = this.region(a[0], a[1]) || [0, 0, this.W, this.H], vx = b[0] - a[0], vy = b[1] - a[1], len2 = vx * vx + vy * vy;
      for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) {
        const al = this.base[(y * this.W + x) * 4 + 3]; if (this.keepAlpha && !al) continue;
        const t = len2 ? clamp(((x - a[0]) * vx + (y - a[1]) * vy) / len2, 0, 1) : 0;
        const c = [0, 1, 2].map((k) => Math.round(this.rgb[k] + (this.rgb2[k] - this.rgb[k]) * t));
        this.each(x, y, (qx, qy) => { if (qx >= r[0] && qy >= r[1] && qx < r[0] + r[2] && qy < r[1] + r[3]) this.set(qx, qy, c, this.keepAlpha ? this.alphaAt(qx, qy) || al : 255); });
      }
    }
    constrain(a, b) {                                                // giữ Shift: vuông / tròn / đường chéo 45°
      const dx = b[0] - a[0], dy = b[1] - a[1], t = this.tool;
      if (t === 'line' || t === 'gradient') { const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy); return [a[0] + Math.round(Math.cos(ang) * len), a[1] + Math.round(Math.sin(ang) * len)]; }
      const m = Math.max(Math.abs(dx), Math.abs(dy)); return [a[0] + Math.sign(dx || 1) * m, a[1] + Math.sign(dy || 1) * m];
    }
    down(x, y) {
      this.start = this.last = [x, y];
      if (this.tool === 'stamp') this.stampAt(x, y); else if (this.tool === 'replace') this.replaceAt(x, y); else if (this.tool === 'partfill') this.partFill(x, y);
      else if (this.base) this.drawShape([x, y], [x, y]); else this.brushAt(x, y);
      this.flush();
    }
    paint(x, y) { if (BRUSH.includes(this.tool)) { this.brushAt(x, y); this.flush(); } }   // dùng khi vẽ trực tiếp trên mô hình 3D (mỗi lần chạm một điểm)
    move(x, y, shift) {
      if (!this.start || CLICK.includes(this.tool)) return;
      if (this.base) { let b = [x, y]; if (shift) b = this.constrain(this.start, b); this.drawShape(this.start, b); }
      else if (this.last && (this.last[0] !== x || this.last[1] !== y)) this.bres(this.last, [x, y], (px, py) => this.brushAt(px, py));
      this.last = [x, y]; this.flush();
    }
  };

  // ---------- Chỉnh cả ảnh / một mảng ----------
  const rectOf = (r, W, H) => r || [0, 0, W, H];
  const eachPx = (ctx, W, H, r, fn) => { const [rx, ry, rw, rh] = rectOf(r, W, H), img = ctx.getImageData(rx, ry, rw, rh), d = img.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) fn(d, i); ctx.putImageData(img, rx, ry); };
  PK.adjust = (ctx, W, H, o, r) => eachPx(ctx, W, H, r, (d, i) => {
    const [h, s, l] = PK.rgb2hsl(d[i], d[i + 1], d[i + 2]), c = PK.hsl2rgb(h + (o.h || 0), clamp(s * (1 + (o.s || 0) / 100), 0, 1), clamp(l + (o.l || 0) / 100, 0, 1));
    d[i] = Math.round(c[0]); d[i + 1] = Math.round(c[1]); d[i + 2] = Math.round(c[2]);
  });
  PK.noise = (ctx, W, H, amt, r) => eachPx(ctx, W, H, r, (d, i) => {
    const [h, s, l] = PK.rgb2hsl(d[i], d[i + 1], d[i + 2]), c = PK.hsl2rgb(h, s, clamp(l + (Math.random() - 0.5) * 2 * (amt / 100), 0, 1));
    d[i] = Math.round(c[0]); d[i + 1] = Math.round(c[1]); d[i + 2] = Math.round(c[2]);
  });
  PK.flip = (ctx, W, H, r, axis) => {
    const [rx, ry, rw, rh] = rectOf(r, W, H), a = ctx.getImageData(rx, ry, rw, rh), o = ctx.getImageData(rx, ry, rw, rh);
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) { const sx = axis === 'h' ? rw - 1 - x : x, sy = axis === 'v' ? rh - 1 - y : y, i = (y * rw + x) * 4, j = (sy * rw + sx) * 4; for (let k = 0; k < 4; k++) o.data[i + k] = a.data[j + k]; }
    ctx.putImageData(o, rx, ry);
  };
  PK.outline = (ctx, W, H, hex, r) => {
    const [rx, ry, rw, rh] = rectOf(r, W, H), img = ctx.getImageData(rx, ry, rw, rh), src = new Uint8ClampedArray(img.data), c = PK.hex2rgb(hex), A = (x, y) => (x < 0 || y < 0 || x >= rw || y >= rh ? 0 : src[(y * rw + x) * 4 + 3]);
    for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) if (!A(x, y) && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1))) { const i = (y * rw + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; }
    ctx.putImageData(img, rx, ry);
  };

  // ---------- Giao diện (nạp sau khi trang đã sẵn sàng) ----------
  const L = {
    en: { 'pk.title': 'Pro tools', 'pk.tab.tools': 'Tools', 'pk.tab.colors': 'Colors', 'pk.tab.stamps': 'Stamps', 'pk.tab.adjust': 'Adjust',
      'pk.t.line': 'Line', 'pk.t.rect': 'Rectangle', 'pk.t.rectf': 'Filled box', 'pk.t.ellipse': 'Ellipse', 'pk.t.ellipsef': 'Filled oval', 'pk.t.gradient': 'Gradient', 'pk.t.shade+': 'Lighten', 'pk.t.shade-': 'Darken', 'pk.t.dither': 'Dither', 'pk.t.replace': 'Swap color', 'pk.t.partfill': 'Fill part', 'pk.t.stamp': 'Stamp',
      'pk.hint': 'Hold Shift for perfect squares, circles and 45° lines. Gradient: drag from the start to the end (uses Color 1 and Color 2). Swap color: click a color to replace it everywhere. Keys: B pen · E eraser · G fill · I pick · L line · R box · O oval · U gradient · D dither · S lighten (Shift+S darken) · T stamp · X swap colors · [ ] size.',
      'pk.sym': 'Symmetry: draw one side, the other follows', 'pk.2d': 'Shapes and gradients work in the 2D view, so we switched you to it.',
      'pk.hex': 'Hex color', 'pk.c1': 'Color 1', 'pk.c2': 'Color 2', 'pk.swap': 'Swap colors', 'pk.recent': 'Recent colors', 'pk.shades': 'Shades of this color', 'pk.harm': 'Colors that match',
      'pk.stamps.hint': 'Pick a stamp, then click on the canvas. A bigger brush size makes it bigger.',
      'pk.target': 'Apply to', 'pk.all': 'Everything', 'pk.hue': 'Hue', 'pk.sat': 'Saturation', 'pk.lit': 'Lightness', 'pk.apply': 'Apply', 'pk.reset': 'Reset sliders', 'pk.noise': 'Texture noise', 'pk.addnoise': 'Add noise',
      'pk.flipH': 'Flip left-right', 'pk.flipV': 'Flip up-down', 'pk.outline': 'Outline in Color 1', 'pk.extra': 'Shortcuts for this editor' },
    vi: { 'pk.title': 'Công cụ nâng cao', 'pk.tab.tools': 'Công cụ', 'pk.tab.colors': 'Màu', 'pk.tab.stamps': 'Hình mẫu', 'pk.tab.adjust': 'Chỉnh sửa',
      'pk.t.line': 'Đường thẳng', 'pk.t.rect': 'Khung chữ nhật', 'pk.t.rectf': 'Khối đặc', 'pk.t.ellipse': 'Khung elip', 'pk.t.ellipsef': 'Elip đặc', 'pk.t.gradient': 'Chuyển màu', 'pk.t.shade+': 'Làm sáng', 'pk.t.shade-': 'Làm tối', 'pk.t.dither': 'Chấm xen kẽ', 'pk.t.replace': 'Đổi màu', 'pk.t.partfill': 'Tô cả mảng', 'pk.t.stamp': 'Con dấu',
      'pk.hint': 'Giữ Shift để ra hình vuông, tròn và đường chéo 45° chuẩn. Chuyển màu: kéo từ điểm đầu tới điểm cuối (dùng Màu 1 và Màu 2). Đổi màu: bấm vào một màu để thay nó trên toàn ảnh. Phím tắt: B bút · E tẩy · G đổ màu · I hút màu · L đường · R khối · O elip · U chuyển màu · D chấm xen kẽ · S làm sáng (Shift+S làm tối) · T con dấu · X đổi 2 màu · [ ] cỡ cọ.',
      'pk.sym': 'Đối xứng: vẽ một bên, bên kia tự theo', 'pk.2d': 'Hình khối và chuyển màu dùng ở chế độ 2D nên t đã chuyển giúp bạn.',
      'pk.hex': 'Mã màu hex', 'pk.c1': 'Màu 1', 'pk.c2': 'Màu 2', 'pk.swap': 'Đổi chỗ 2 màu', 'pk.recent': 'Màu dùng gần đây', 'pk.shades': 'Sắc độ của màu này', 'pk.harm': 'Màu hợp với nhau',
      'pk.stamps.hint': 'Chọn một con dấu rồi bấm lên tranh. Cỡ cọ lớn hơn thì con dấu to hơn.',
      'pk.target': 'Áp dụng cho', 'pk.all': 'Toàn bộ', 'pk.hue': 'Sắc độ (Hue)', 'pk.sat': 'Độ bão hòa', 'pk.lit': 'Độ sáng', 'pk.apply': 'Áp dụng', 'pk.reset': 'Đặt lại thanh trượt', 'pk.noise': 'Nhiễu tạo vân', 'pk.addnoise': 'Thêm nhiễu',
      'pk.flipH': 'Lật trái-phải', 'pk.flipV': 'Lật trên-dưới', 'pk.outline': 'Viền bằng Màu 1', 'pk.extra': 'Thao tác nhanh cho trình vẽ này' },
  };
  if (typeof I18N !== 'undefined' && I18N.extend) { I18N.extend('en', L.en); I18N.extend('vi', L.vi); }
  const T = (k) => (typeof tr === 'function' ? tr(k) : (L.en[k] || k));
  const ICON = {
    line: '<path d="M3 13L13 3"/>', rect: '<rect x="3" y="4" width="10" height="8"/>', rectf: '<rect x="3" y="4" width="10" height="8" fill="currentColor"/>',
    ellipse: '<ellipse cx="8" cy="8" rx="5.5" ry="4"/>', ellipsef: '<ellipse cx="8" cy="8" rx="5.5" ry="4" fill="currentColor"/>',
    gradient: '<path d="M3 3h10" stroke-opacity="1"/><path d="M3 6h10" stroke-opacity=".75"/><path d="M3 9h10" stroke-opacity=".5"/><path d="M3 12h10" stroke-opacity=".25"/>',
    'shade+': '<circle cx="8" cy="8" r="2.6"/><path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M3.8 12.2l1.1-1.1M11.1 4.9l1.1-1.1"/>',
    'shade-': '<path d="M12.5 10.5A5.2 5.2 0 0 1 5.5 3.5a5.2 5.2 0 1 0 7 7z"/>',
    dither: '<path d="M3 3h3v3H3zM9 3h3v3H9zM6 6h3v3H6zM3 9h3v3H3zM9 9h3v3H9z" fill="currentColor" stroke="none"/>',
    replace: '<path d="M3 6h9l-2-2M13 10H4l2 2"/>', partfill: '<rect x="3" y="3" width="10" height="10" fill="currentColor" fill-opacity=".35"/><path d="M3 8h10M8 3v10"/>',
    stamp: '<path d="M8 2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6z"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 16 16" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // api: { ctx(), W(), H(), push(), redraw(), setTool(t), getColor(), setColor(h), parts(): [{name, rect}], sym?: {get, set}, extras?: [{label(), fn}] }
  PK.mountLab = (host, api) => {
    const root = mk('details', 'pk-lab'); try { root.open = localStorage.getItem('glory.pk.open') === '1'; root.addEventListener('toggle', () => { try { localStorage.setItem('glory.pk.open', root.open ? '1' : '0'); } catch {} }); } catch { root.open = false; }   // người mới: thu gọn sẵn
    const sum = mk('summary', '', ''), tabs = mk('div', 'pk-tabs'), panes = {}, tabBtns = {};
    root.append(sum, tabs);
    ['tools', 'colors', 'stamps', 'adjust'].forEach((k, i) => { const b = mk('button', i ? '' : 'on'); b.type = 'button'; b.dataset.t = k; tabBtns[k] = b; tabs.append(b); const p = mk('div', 'pk-pane'); p.hidden = !!i; panes[k] = p; root.append(p); b.onclick = () => { Object.keys(panes).forEach((x) => { panes[x].hidden = x !== k; tabBtns[x].classList.toggle('on', x === k); }); }; });

    // --- Công cụ ---
    const grid = mk('div', 'pk-grid'), toolBtns = {};
    PK.EXT.forEach((t) => { const b = mk('button', 'pk-t', svg(t) + '<span></span>'); b.type = 'button'; b.dataset.tool = t; b.onclick = () => api.setTool(t); toolBtns[t] = b; grid.append(b); });
    const hint = mk('p', 'pk-hint'); panes.tools.append(grid);
    let symLab = null;
    if (api.sym) { symLab = mk('label', 'pk-chk'); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!api.sym.get(); c.onchange = () => api.sym.set(c.checked); const s = mk('bdi'); symLab.append(c, s); panes.tools.append(symLab); symLab._s = s; }
    panes.tools.append(hint);

    // --- Màu ---
    const c1 = document.createElement('input'); c1.type = 'color'; c1.className = 'pk-c'; const c2 = document.createElement('input'); c2.type = 'color'; c2.className = 'pk-c'; c2.value = PK.color2;
    const hex = document.createElement('input'); hex.type = 'text'; hex.className = 'pk-hex'; hex.maxLength = 7; hex.spellcheck = false;
    const swap = mk('button', 'ghost pk-swap', '&#8646;'); swap.type = 'button';
    const crow = mk('div', 'pk-crow'), l1 = mk('label', 'pk-cl'), l2 = mk('label', 'pk-cl'); const l1t = mk('span'), l2t = mk('span'); l1.append(l1t, c1); l2.append(l2t, c2); crow.append(l1, swap, l2, hex);
    const secRecent = mk('div', 'pk-sec'), rowRecent = mk('div', 'pk-sws'), tRecent = mk('h5'); secRecent.append(tRecent, rowRecent);
    const secShade = mk('div', 'pk-sec'), rowShade = mk('div', 'pk-sws'), tShade = mk('h5'); secShade.append(tShade, rowShade);
    const secHarm = mk('div', 'pk-sec'), rowHarm = mk('div', 'pk-sws'), tHarm = mk('h5'); secHarm.append(tHarm, rowHarm);
    panes.colors.append(crow, secRecent, secShade, secHarm);
    const sw = (h, pick) => { const b = mk('button', 'pk-sw'); b.type = 'button'; b.style.background = h; b.title = h; b.onclick = () => pick(h); return b; };
    const useColor = (h) => { api.setColor(h); syncColor(); };
    function fillRows() {
      const cur = api.getColor();
      rowRecent.replaceChildren(...PK.recent().map((h) => sw(h, useColor))); secRecent.hidden = !rowRecent.children.length;
      rowShade.replaceChildren(...PK.ramp(cur).map((h) => sw(h, useColor)));
      rowHarm.replaceChildren(...PK.harmony(cur).map((h) => sw(h, useColor)));
    }
    function syncColor() { const cur = api.getColor(); c1.value = cur; hex.value = cur; c2.value = PK.color2; fillRows(); }
    c1.oninput = () => useColor(c1.value);
    c2.oninput = () => (PK.color2 = c2.value);
    hex.onchange = () => { let v = hex.value.trim(); if (/^[0-9a-f]{6}$/i.test(v)) v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) useColor(v.toLowerCase()); else hex.value = api.getColor(); };
    swap.onclick = () => { const a = api.getColor(), b = PK.color2; PK.color2 = a; c2.value = a; useColor(b); };
    document.addEventListener('pk-recent', () => { if (!root.isConnected) return; rowRecent.replaceChildren(...PK.recent().map((h) => sw(h, useColor))); secRecent.hidden = !rowRecent.children.length; });

    // --- Con dấu ---
    const sg = mk('div', 'pk-stamps'), stBtns = {}, sh = mk('p', 'pk-hint');
    Object.entries(PK.STAMPS).forEach(([name, rows]) => {
      const b = mk('button', 'pk-st'); b.type = 'button'; const cv = document.createElement('canvas'), s = 3; cv.width = 8 * s; cv.height = 8 * s; const g = cv.getContext('2d'); g.fillStyle = '#ffd36b';
      const w = rows[0].length, h = rows.length, ox = Math.floor((8 - w) / 2), oy = Math.floor((8 - h) / 2); rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && g.fillRect((ox + i) * s, (oy + j) * s, s, s)));
      b.append(cv); b.onclick = () => { PK.stamp = name; Object.entries(stBtns).forEach(([k, x]) => x.classList.toggle('on', k === name)); api.setTool('stamp'); }; stBtns[name] = b; sg.append(b);
    });
    stBtns[PK.stamp].classList.add('on'); panes.stamps.append(sg, sh);

    // --- Chỉnh sửa ---
    const target = document.createElement('select'), tl = mk('label', 'pk-row'), tlt = mk('span'); tl.append(tlt, target);
    const sl = (min, max) => { const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.value = 0; const v = mk('em', '', '0'); r.oninput = () => (v.textContent = r.value); return { r, v }; };
    const sH = sl(-180, 180), sS = sl(-100, 100), sL = sl(-50, 50), sN = sl(0, 30); sN.r.value = 8; sN.v.textContent = '8';
    const rowS = (s) => { const d = mk('label', 'pk-rg'), t = mk('span'); d.append(t, s.r, s.v); d._t = t; return d; };
    const rH = rowS(sH), rS = rowS(sS), rL = rowS(sL), rN = rowS(sN);
    const bApply = mk('button', 'solid'), bReset = mk('button', 'ghost'), bNoise = mk('button', 'ghost'), bFh = mk('button', 'ghost'), bFv = mk('button', 'ghost'), bOut = mk('button', 'ghost');
    [bApply, bReset, bNoise, bFh, bFv, bOut].forEach((b) => (b.type = 'button'));
    const tgt = () => { const v = target.value; if (v === 'all') return null; const p = api.parts()[+v]; return p ? p.rect : null; };
    const run = (fn) => { api.push(); fn(); api.redraw(); };
    bApply.onclick = () => { run(() => PK.adjust(api.ctx(), api.W(), api.H(), { h: +sH.r.value, s: +sS.r.value, l: +sL.r.value }, tgt())); resetSl(); };
    const resetSl = () => { [sH, sS, sL].forEach((s) => { s.r.value = 0; s.v.textContent = '0'; }); };
    bReset.onclick = resetSl;
    bNoise.onclick = () => run(() => PK.noise(api.ctx(), api.W(), api.H(), +sN.r.value, tgt()));
    bFh.onclick = () => run(() => PK.flip(api.ctx(), api.W(), api.H(), tgt(), 'h'));
    bFv.onclick = () => run(() => PK.flip(api.ctx(), api.W(), api.H(), tgt(), 'v'));
    bOut.onclick = () => run(() => PK.outline(api.ctx(), api.W(), api.H(), api.getColor(), tgt()));
    const btnRow = mk('div', 'pk-btns'); btnRow.append(bApply, bReset); const btnRow2 = mk('div', 'pk-btns'); btnRow2.append(bFh, bFv, bOut);
    const nRow = mk('div', 'pk-btns'); nRow.append(bNoise);
    const exTitle = mk('h5'), exRow = mk('div', 'pk-btns'); const exBtns = [];
    (api.extras || []).forEach((x) => { const b = mk('button', 'ghost'); b.type = 'button'; b.onclick = () => (x.raw ? x.fn() : run(x.fn)); b._x = x; exBtns.push(b); exRow.append(b); });
    panes.adjust.append(tl, rH, rS, rL, btnRow, rN, nRow, btnRow2);
    if (exBtns.length) panes.adjust.append(exTitle, exRow);

    function fillTargets() { const keep = target.value; target.replaceChildren(); const o = document.createElement('option'); o.value = 'all'; o.textContent = T('pk.all'); target.append(o); api.parts().forEach((p, i) => { const q = document.createElement('option'); q.value = String(i); q.textContent = p.name; target.append(q); }); if ([...target.options].some((x) => x.value === keep)) target.value = keep; }

    function relabel() {
      sum.textContent = T('pk.title'); tabBtns.tools.textContent = T('pk.tab.tools'); tabBtns.colors.textContent = T('pk.tab.colors'); tabBtns.stamps.textContent = T('pk.tab.stamps'); tabBtns.adjust.textContent = T('pk.tab.adjust');
      PK.EXT.forEach((t) => { const b = toolBtns[t]; b.querySelector('span').textContent = T('pk.t.' + t); b.title = T('pk.t.' + t); });
      hint.textContent = T('pk.hint'); sh.textContent = T('pk.stamps.hint'); if (symLab) symLab._s.textContent = T('pk.sym');
      l1t.textContent = T('pk.c1'); l2t.textContent = T('pk.c2'); swap.title = T('pk.swap'); hex.title = T('pk.hex'); tRecent.textContent = T('pk.recent'); tShade.textContent = T('pk.shades'); tHarm.textContent = T('pk.harm');
      tlt.textContent = T('pk.target'); rH._t.textContent = T('pk.hue'); rS._t.textContent = T('pk.sat'); rL._t.textContent = T('pk.lit'); rN._t.textContent = T('pk.noise');
      bApply.textContent = T('pk.apply'); bReset.textContent = T('pk.reset'); bNoise.textContent = T('pk.addnoise'); bFh.textContent = T('pk.flipH'); bFv.textContent = T('pk.flipV'); bOut.textContent = T('pk.outline');
      exTitle.textContent = T('pk.extra'); exBtns.forEach((b) => (b.textContent = b._x.label())); fillTargets();
    }
    host.append(root); relabel(); syncColor();
    if (typeof langHooks !== 'undefined') langHooks.push(relabel);
    return { el: root, relabel, syncColor, sync(tool) { Object.entries(toolBtns).forEach(([k, b]) => b.classList.toggle('on', k === tool)); }, refreshTargets: fillTargets };
  };

  // ---------- Phím tắt ----------
  PK.bindKeys = (o) => {                                            // o: { active(), setTool(t), size(delta), swap(), undo?, redo? }
    document.addEventListener('keydown', (e) => {
      if (!o.active() || e.altKey || /input|textarea|select/i.test((document.activeElement || {}).tagName || '')) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) { if (o.undo && k === 'z') { e.preventDefault(); o.undo(); } else if (o.redo && k === 'y') { e.preventDefault(); o.redo(); } return; }
      const m = { b: 'pen', e: 'eraser', g: 'fill', i: 'pick', l: 'line', r: e.shiftKey ? 'rectf' : 'rect', o: e.shiftKey ? 'ellipsef' : 'ellipse', u: 'gradient', d: 'dither', s: e.shiftKey ? 'shade-' : 'shade+', t: 'stamp', q: 'replace', f: 'partfill' }[k];
      if (m) { e.preventDefault(); o.setTool(m); } else if (k === 'x') { e.preventDefault(); o.swap(); } else if (k === '[') o.size(-1); else if (k === ']') o.size(1);
    });
  };
})();
