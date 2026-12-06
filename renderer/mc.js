// Decor phong cách Minecraft: texture khối + sprite pixel sinh bằng canvas (không cần file ảnh), mây trôi, vật phẩm lơ lửng, XP orb, đuốc, splash text.
(() => {
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // PRNG có hạt giống để mỗi lần mở app texture giống nhau
  const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const url = (c, scale = 1) => {
    if (scale === 1) return c.toDataURL();
    const o = mk(c.width * scale, c.height * scale), g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL();
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const shade = (h, d) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, v + d)).toString(16).padStart(2, '0')).join('');

  // ---- Texture khối 16x16 ----
  function noise(c, base, spread, seed, chance = 1) {
    const g = c.getContext('2d'), r = rng(seed);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (r() > chance) continue;
      g.fillStyle = shade(base, Math.round((r() - 0.5) * spread)); g.fillRect(x, y, 1, 1);
    }
  }
  const tile = {
    dirt() { const c = mk(16, 16), g = c.getContext('2d'); g.fillStyle = '#866043'; g.fillRect(0, 0, 16, 16); noise(c, '#866043', 46, 11); const r = rng(5); g.fillStyle = '#5a3f2b'; for (let i = 0; i < 14; i++) g.fillRect((r() * 16) | 0, (r() * 16) | 0, 1, 1); return c; },
    stone() { const c = mk(16, 16); noise(c, '#7d7d7d', 38, 21); return c; },
    grassTop() { const c = mk(16, 16); noise(c, '#5d9b3a', 40, 31); return c; },
    grassSide() {
      const c = tile.dirt(), g = c.getContext('2d'), r = rng(41);
      for (let x = 0; x < 16; x++) { const h = 3 + ((r() * 2.4) | 0); for (let y = 0; y < h; y++) { g.fillStyle = shade('#5d9b3a', Math.round((r() - 0.5) * 34)); g.fillRect(x, y, 1, 1); } }
      return c;
    },
    planks() {
      const c = mk(16, 16), g = c.getContext('2d'); g.fillStyle = '#b8945f'; g.fillRect(0, 0, 16, 16); noise(c, '#b8945f', 18, 51, 0.7);
      g.fillStyle = '#6b5232'; for (let y = 3; y < 16; y += 4) g.fillRect(0, y, 16, 1);
      g.fillRect(4, 0, 1, 3); g.fillRect(11, 4, 1, 3); g.fillRect(6, 8, 1, 3); g.fillRect(13, 12, 1, 3); return c;
    },
    glowstone() { const c = mk(16, 16); noise(c, '#d29a45', 70, 61); const g = c.getContext('2d'), r = rng(62); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#ffe39a' : '#8a5a1e'; g.fillRect((r() * 15) | 0, (r() * 15) | 0, 2, 1); } return c; },
    log() { const c = mk(16, 16), g = c.getContext('2d'), r = rng(71); for (let x = 0; x < 16; x++) { const d = Math.round((r() - 0.5) * 36); for (let y = 0; y < 16; y++) { g.fillStyle = shade('#6b5230', d + Math.round((r() - 0.5) * 14)); g.fillRect(x, y, 1, 1); } } return c; },
    cobble() { const c = mk(16, 16), g = c.getContext('2d'); noise(c, '#858585', 34, 81); g.fillStyle = '#4d4d4d'; for (const [x, y, w, h] of [[0, 5, 9, 1], [9, 0, 1, 5], [6, 10, 10, 1], [5, 5, 1, 5], [12, 11, 1, 5], [0, 12, 6, 1], [11, 5, 5, 1]]) g.fillRect(x, y, w, h); return c; },
    diamondOre() {
      const c = tile.stone(), g = c.getContext('2d');
      [[3, 3], [4, 3], [3, 4], [10, 5], [11, 5], [11, 6], [6, 10], [7, 10], [7, 11], [12, 11], [12, 12], [3, 12]].forEach(([x, y], i) => { g.fillStyle = i % 3 ? '#4aedd9' : '#a8fff4'; g.fillRect(x, y, 1, 1); });
      return c;
    },
  };

  // ---- Sprite pixel từ bản đồ ký tự ----
  function sprite(rows, pal, scale) {
    const c = mk(rows[0].length, rows.length), g = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
    return url(c, scale);
  }
  const GEM = ['...KKKK...', '..KWCCCK..', '.KWCCCCCK.', 'KCCCCCCBBK', 'KCCCCCCBBK', '.KCCCCBBK.', '..KCCBBK..', '...KBBK...', '....KK....'];
  const HEART = ['.KKK.KKK.', 'KRWRKRRRK', 'KWRRRRRRK', 'KRRRRRRDK', '.KRRRRDK.', '..KRRDK..', '...KRK...', '....K....'];
  const APPLE = ['....KG...', '...KGK...', '.KKK.KKK.', 'KRWRKRRRK', 'KRRRRRRRK', 'KRRRRRRDK', 'KRRRRRDDK', '.KRRRRDK.', '..KK.KK..'];
  const TORCH = ['.YY.', 'YOOY', '.OO.', 'LBBD', 'LBBD', 'LBBD', 'LBBD', 'LBBD', 'LBBD', 'LBBD'];
  const P = {
    diamond: { K: '#0b2b2b', W: '#d8fffb', C: '#4aedd9', B: '#1ea8a0' },
    emerald: { K: '#06210f', W: '#d4ffe2', C: '#3ddc84', B: '#15803d' },
    gold: { K: '#3a2a05', W: '#fff3b0', C: '#ffd23a', B: '#c4901a' },
    heart: { K: '#2a0505', R: '#e0302c', W: '#ff9c94', D: '#8a1414' },
    apple: { K: '#2a0505', R: '#d8352a', W: '#ff9c94', D: '#8a1414', G: '#4aa83a' },
    torch: { Y: '#fff08a', O: '#ff9d1c', L: '#a9764a', B: '#7a5230', D: '#4f3520' },
  };
  function orb() {
    const c = mk(9, 9), g = c.getContext('2d');
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const d = Math.hypot(x - 4, y - 4); if (d > 4.1) continue;
      g.fillStyle = d > 3.3 ? '#5fae1a' : (x + y < 8 ? '#d4ff3a' : '#8fe024'); g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = '#fffff0'; g.fillRect(2, 2, 2, 1); g.fillRect(2, 3, 1, 1);
    return url(c, 3);
  }
  function cloud() {
    const c = mk(18, 6), g = c.getContext('2d'); g.fillStyle = '#ffffff';
    [[3, 0, 6, 1], [11, 1, 4, 1], [1, 1, 9, 1], [0, 2, 17, 1], [1, 3, 16, 1], [4, 4, 8, 1]].forEach((r) => g.fillRect(...r));
    return url(c, 6);
  }

  // ---- Gắn vào trang ----
  const css = document.documentElement.style;
  css.setProperty('--tex-dirt', `url(${url(tile.dirt(), 4)})`);
  css.setProperty('--tex-stone', `url(${url(tile.stone(), 4)})`);
  css.setProperty('--tex-grass-side', `url(${url(tile.grassSide(), 4)})`);
  css.setProperty('--tex-grass-top', `url(${url(tile.grassTop(), 4)})`);
  css.setProperty('--tex-planks', `url(${url(tile.planks(), 4)})`);
  css.setProperty('--tex-diamond-ore', `url(${url(tile.diamondOre(), 4)})`);
  css.setProperty('--spr-heart', `url(${sprite(HEART, P.heart, 2)})`);
  css.setProperty('--spr-cloud', `url(${cloud()})`);
  css.setProperty('--tex-glow', `url(${url(tile.glowstone(), 4)})`);
  css.setProperty('--tex-log', `url(${url(tile.log(), 4)})`);
  css.setProperty('--tex-cobble', `url(${url(tile.cobble(), 4)})`);
  css.setProperty('--tex-block-icon', `url(${url(tile.grassSide(), 2)})`);

  const el = (tag, cls, parent, style) => { const e = document.createElement(tag); e.className = cls; if (style) Object.assign(e.style, style); if (parent) parent.append(e); return e; };
  const scene = $('#page-play');
  if (scene) {
    const sky = el('div', 'mc-sky', scene);
    sky.setAttribute('aria-hidden', 'true');
    // Mây
    [[8, 70, 90], [34, 110, 140], [62, 90, 105], [82, 130, 160]].forEach(([top, w, dur], i) => {
      const c = el('i', 'mc-cloud', sky, { top: top * 0.6 + '%', width: w + 'px', height: w / 3 + 'px', animationDuration: dur + 's', animationDelay: -i * 27 + 's', opacity: 0.05 + (i % 2) * 0.04 });
    });
    // Vật phẩm lơ lửng
    const items = [[sprite(GEM, P.diamond, 4), '47%', '13%', 0], [sprite(GEM, P.emerald, 4), '52%', '47%', 1.3], [sprite(GEM, P.gold, 3), '57%', '29%', 0.7], [sprite(APPLE, P.apple, 3), '39%', '7%', 2.1]];
    items.forEach(([src, x, y, d]) => { const i = el('img', 'mc-item', sky, { left: x, top: y, animationDelay: -d + 's' }); i.src = src; i.alt = ''; i.width = 0; });
    // XP orb bay lên
    const orbSrc = orb();
    if (!reduce) for (let i = 0; i < 5; i++) { const o = el('img', 'mc-orb', sky, { left: 8 + i * 19 + (i % 2) * 4 + '%', animationDuration: 7 + (i % 4) * 2.3 + 's', animationDelay: -i * 1.9 + 's' }); o.src = orbSrc; o.alt = ''; }
    // Mặt đất cỏ
    el('div', 'mc-ground', scene).setAttribute('aria-hidden', 'true');
    // Đuốc hai bên thẻ chính
    const torchSrc = sprite(TORCH, P.torch, 5);
    ['l', 'r'].forEach((s) => { const t = el('div', 'mc-torch ' + s, sky); const g = el('i', 'mc-glow', t), im = el('img', '', t); im.src = torchSrc; im.alt = ''; });
    // Splash text (vàng, nghiêng, nhịp)
    const hero = scene.querySelector('.hero-in .title');
    if (hero) {
      const vi = ['Cũng thử Glory đi!', 'Đào kim cương thôi!', 'Không phải của Mojang!', 'PvP là chân ái!', 'Cẩn thận Creeper!', '100% ra dáng block!', 'Hiệu năng tăng vọt!', 'GG!'];
      const en = ['Also try Glory!', 'Mine some diamonds!', 'Not a Mojang product!', 'PvP all day!', 'Watch out for Creepers!', '100% blocky!', 'Frames for days!', 'GG!'];
      const sp = el('span', 'mc-splash', hero);
      const roll = () => { const l = typeof S !== 'undefined' && S.settings && S.settings.language === 'vi' ? vi : en; sp.textContent = l[(Math.random() * l.length) | 0]; };
      roll(); sp.onclick = roll; sp.title = '↻';
    }
  }
  // Dải đá dưới thanh trên + icon khối trước tiêu đề, trái tim ở thẻ chơi
  const bar = $('.topbar'); if (bar) el('div', 'mc-strip', bar).setAttribute('aria-hidden', 'true');
  const lp = document.querySelector('.launch .lp-head');
  if (lp) { const h = el('div', 'mc-hearts'); h.setAttribute('aria-hidden', 'true'); lp.after(h); }
})();
