// Vẽ title tùy chỉnh: màu tùy ý, gradient, cầu vồng, neon/glow, hiệu ứng chuyển động, khung, icon vẽ, ảnh nhỏ.
// Dùng chung cho thẻ hồ sơ (profile-card.js) và trình chỉnh trong Shop (shop2.js). Chỉ dùng CSSOM (không inline style attribute).
(() => {
  const NS = 'http://www.w3.org/2000/svg', HEX = /^#[0-9a-fA-F]{6}$/;
  const P = {
    crown: 'M2 19h20v2H2zM3 8l4.5 4L12 4l4.5 8L21 8l-2 9H5z',
    sword: 'M20.5 3.5l.5 6.2-9.8 9.8-1.8-1.8 9.800-9.800-4-.4L5 14.700 3.300 13 14 3.300zM4.200 15.800l4 4-1.600 1.600-1-1L3 22.500 1.500 21l2.100-2.600-1-1z',
    skull: 'M12 2C7 2 4 5.500 4 10c0 3 1.500 5 3 6v4h2v-2h2v2h2v-2h2v2h2v-4c1.500-1 3-3 3-6 0-4.500-3-8-8-8zM8.500 9.200a2 2 0 110 4 2 2 0 010-4zm7 0a2 2 0 110 4 2 2 0 010-4z',
    flame: 'M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 0-4-1-6 1-9.500z',
    star: 'M12 2l3 6.500 7 .8-5.200 4.800 1.500 7L12 17.500 5.700 21l1.500-7L2 9.300l7-.8z',
    bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
    heart: 'M12 21s-8-5.500-8-11a4.500 4.500 0 018-2.800A4.500 4.500 0 0120 10c0 5.500-8 11-8 11z',
    diamond: 'M12 2l9 8-9 12L3 10z',
    shield: 'M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z',
    ghost: 'M12 2a7 7 0 00-7 7v13l3.500-2.500L12 22l3.500-2.500L19 22V9a7 7 0 00-7-7zM9.500 8.500a1.600 1.600 0 110 3.200 1.600 1.600 0 010-3.200zm5 0a1.600 1.600 0 110 3.200 1.600 1.600 0 010-3.200z',
    moon: 'M20 14.500A8.500 8.500 0 019.500 4 8.500 8.500 0 1020 14.500z',
    leaf: 'M20 3C10 3 4 8 4 15c0 1.500.5 3 1.500 4C6 14 9 10 14 8c-4 3-6 6-7 11 1 .6 2 1 3 1 7 0 10-7 10-17z',
  };
  const NAMES = Object.keys(P);
  function icon(name, size) {
    const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 14); s.setAttribute('height', size || 14); s.setAttribute('class', 'tf-ic'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[name] || ''); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
  }
  const hx = (v, d) => (typeof v === 'string' && HEX.test(v) ? v : d);
  function legacy(t) {
    const b = document.createElement('span'); b.className = 'tt-chip'; b.style.setProperty('--tc', hx(t.color, '#e03131')); b.title = t.name;
    if (typeof t.img === 'string' && t.img.startsWith('data:image/png;base64,')) { const i = document.createElement('img'); i.src = t.img; i.alt = ''; b.append(i); }
    const n = document.createElement('b'); n.textContent = String(t.name).slice(0, 20); b.append(n); return b;
  }
  // t = { name, color, img, fx? }. Không có fx → kiểu cũ (title do dự án tạo).
  function chip(t) {
    const f = t && t.fx; if (!f) return legacy(t);
    const b = document.createElement('span'), c1 = hx(f.c1, '#ffd24a'), c2 = hx(f.c2, '#ff6ec7'), c3 = hx(f.c3, '');
    b.className = 'tf-chip tf-fr-' + (f.frame || 'none') + ' tf-fo-' + (f.font || 'sans') + ' tf-a-' + (f.anim || 'none') + ' tf-g' + (+f.glow || 0);
    b.style.setProperty('--c1', c1); b.style.setProperty('--c2', c2); b.style.setProperty('--c3', c3 || c2); b.title = t.name;
    const stops = f.fill === 'rainbow' ? '#ff4d4d, #ffd24a, #9dff4a, #4ad8ff, #b07cff, #ff6ec7, #ff4d4d' : c3 ? c1 + ', ' + c2 + ', ' + c3 : c1 + ', ' + c2;
    b.style.setProperty('--grad', 'linear-gradient(' + ((+f.ang || 0) % 361) + 'deg, ' + stops + ')');
    if (typeof t.img === 'string' && t.img.startsWith('data:image/png;base64,')) { const i = document.createElement('img'); i.className = 'tf-img'; i.src = t.img; i.alt = ''; b.append(i); }
    if (f.icon && P[f.icon]) { const w = document.createElement('span'); w.className = 'tf-icw'; w.append(icon(f.icon, 14)); b.append(w); }
    const x = document.createElement('span'); x.className = 'tf-t tf-f-' + (f.fill || 'solid') + (f.bold === false ? '' : ' tf-b') + (f.italic ? ' tf-i' : ''); x.textContent = String(t.name).slice(0, 20); b.append(x);
    return b;
  }
  window.glTitleChip = chip; window.glTitleIcon = icon; window.glTitleIcons = NAMES;
})();
