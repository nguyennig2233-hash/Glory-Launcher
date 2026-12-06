// Tính màu chủ đạo của một ảnh (mảng RGBA) và độ xoay màu cho logo. Dùng chung cho launcher (renderer) và main.
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function rgb(h, s, l) {
    h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
    return [r + m, g + m, b + m].map((v) => Math.round(clamp(v, 0, 1) * 255));
  }
  const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  const parse = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  // Màu nổi bật nhất: gom theo 12 nhóm sắc độ, ưu tiên điểm ảnh rực và không quá tối / sáng; trả #rrggbb dễ đọc trên nền tối, hoặc null nếu ảnh gần như xám
  function dominant(d) {
    const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    for (let i = 0; i + 3 < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]); if (s < 0.25 || l < 0.15 || l > 0.9) continue;
      const w = s * (1 - Math.abs(2 * l - 1)) + 0.02, b = bins[Math.floor(h / 30) % 12];
      b.w += w; b.r += d[i] * w; b.g += d[i + 1] * w; b.b += d[i + 2] * w;
    }
    let best = null; for (const b of bins) if (b.w > 0 && (!best || b.w > best.w)) best = b;
    if (!best || best.w < 1) return null;
    const [h, s, l] = hsl(best.r / best.w, best.g / best.w, best.b / best.w);
    return hex(rgb(h, Math.max(s, 0.6), clamp(l, 0.5, 0.62)));
  }
  // Logo gốc màu vàng (#ffbe2e): xoay sắc độ + chỉnh độ rực / sáng cho khớp màu mới
  const GOLD_H = hsl(255, 190, 46)[0];
  function tint(h) {
    const [hh, s, l] = hsl.apply(null, parse(h));
    let d = hh - GOLD_H; if (d > 180) d -= 360; if (d < -180) d += 360;
    return { hue: Math.round(d), sat: +clamp(s, 0.15, 1).toFixed(2), bri: +clamp(l / 0.59, 0.75, 1.25).toFixed(2) };
  }
  const api = { dominant, tint, hex, parse, hsl, rgb };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BgColor = api;
})(typeof window !== 'undefined' ? window : globalThis);
