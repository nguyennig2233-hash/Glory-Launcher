// Thẻ hồ sơ kiểu Discord: dùng chung cho trang Hồ sơ (xem trước), cửa sổ hồ sơ bạn bè và danh sách.
// Mọi thứ dựng bằng DOM (không innerHTML) nên nội dung người khác gửi tới không chèn được mã.
const ProfileCard = (() => {
  const MODES = [['online', '#3ba55d'], ['idle', '#faa61a'], ['dnd', '#ed4245'], ['invisible', '#747f8d']];
  const EMOJIS = ['⚔️', '🛡️', '⛏️', '💎', '🔥', '🎮', '🌙', '⭐', '💀', '🏹', '🧪', '👑', '🌲', '🏠', '❤️', '😎'];
  const FRAMES = ['none', 'gold', 'diamond', 'emerald', 'flame', 'rainbow', 'pixel'];
  const FX = ['none', 'gradient', 'glow', 'rainbow', 'pixel'];
  const PATTERNS = ['none', 'stripes', 'dots', 'grid', 'blocks', 'stars'];
  const TAGS = ['pvp', 'survival', 'builder', 'redstone', 'speedrun', 'modded', 'creative', 'hardcore', 'skyblock', 'bedwars', 'minigames', 'explorer', 'roleplay', 'trader'];
  const PREMIUM = { frame: ['flame', 'rainbow'], nameFx: ['gradient', 'rainbow', 'pixel'], bannerPattern: ['stars', 'blocks'] };   // khoá sau Glory Premium (máy chủ cũng kiểm tra)
  const MAX_TAGS = 5, MAX_LINKS = 4;
  // Liên kết: chỉ ghép từ mẫu cố định + tên người dùng đã lọc, nên không thể trỏ tới trang lạ
  const LINKS = { discord: { url: null, ph: 'name#0000 / name' }, youtube: { url: (v) => `https://www.youtube.com/@${v}`, ph: 'channel' }, twitch: { url: (v) => `https://www.twitch.tv/${v}`, ph: 'channel' }, github: { url: (v) => `https://github.com/${v}`, ph: 'username' }, x: { url: (v) => `https://x.com/${v}`, ph: 'username' }, tiktok: { url: (v) => `https://www.tiktok.com/@${v}`, ph: 'username' }, instagram: { url: (v) => `https://www.instagram.com/${v}`, ph: 'username' }, kofi: { url: (v) => `https://ko-fi.com/${v}`, ph: 'username' } };
  const HANDLE_RE = /^[A-Za-z0-9_.\-#]{1,40}$/;
  const THEMES = {
    gold: { accent: '#ffbe2e', bannerColor: '#2a1b06', bannerColor2: '#8a5a0c', bannerPattern: 'stripes' },
    diamond: { accent: '#4aedd9', bannerColor: '#06222a', bannerColor2: '#1a7a85', bannerPattern: 'dots' },
    emerald: { accent: '#3ddc84', bannerColor: '#061f12', bannerColor2: '#15803d', bannerPattern: 'blocks' },
    nether: { accent: '#ff5a3c', bannerColor: '#2a0808', bannerColor2: '#9a1a14', bannerPattern: 'stripes' },
    amethyst: { accent: '#b36bff', bannerColor: '#1a0a2a', bannerColor2: '#5b2a99', bannerPattern: 'stars' },
    ocean: { accent: '#4aa8ff', bannerColor: '#07182a', bannerColor2: '#1d5fa8', bannerPattern: 'grid' },
    sakura: { accent: '#ff8fc2', bannerColor: '#2a0a18', bannerColor2: '#a8336b', bannerPattern: 'dots' },
    mono: { accent: '#e6e6e6', bannerColor: '#101012', bannerColor2: '#474750', bannerPattern: 'none' },
  };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const tr = (k, v) => (typeof I18N !== 'undefined' ? I18N.tr(k, v) : k);

  // Biểu tượng mạng xã hội (SVG vẽ sẵn, không cần tải ảnh)
  const NS = 'http://www.w3.org/2000/svg';
  const G = {
    discord: ['<path d="M5.5 7.2c1.8-1.3 3.7-1.9 6.5-1.9s4.7.6 6.5 1.9c1.2 2.4 1.9 5 1.9 8.1-1.2 1-2.5 1.7-3.9 2.2l-.9-1.5c.5-.2 1-.4 1.4-.7-2.8 1.2-6.3 1.2-9.1 0 .4.3.9.5 1.4.7l-.9 1.5c-1.4-.5-2.7-1.2-3.9-2.2 0-3.1.7-5.7 1.9-8.1z" fill="#fff"/><circle cx="9.2" cy="12.6" r="1.35" fill="@c"/><circle cx="14.8" cy="12.6" r="1.35" fill="@c"/>', '#5865f2'],
    youtube: ['<rect x="3" y="6.2" width="18" height="11.6" rx="3.4" fill="#fff"/><path d="M10 9.3v5.4l4.6-2.7z" fill="@c"/>', '#ff0033'],
    twitch: ['<path d="M5 3.5h15v10.2l-4 4h-3.6l-2.4 2.4V17.7H5z" fill="#fff"/><path d="M11 7.3v4.6M15 7.3v4.6" stroke="@c" stroke-width="1.8" stroke-linecap="round"/>', '#9146ff'],
    github: ['<path transform="translate(2.5 2.5) scale(1.19)" fill="#fff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>', '#2b3137'],
    x: ['<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>', '#000'],
    tiktok: ['<path d="M13.8 4v10.2a3.4 3.4 0 1 1-3.4-3.4M13.8 4c.4 2.4 1.9 3.9 4.4 4.2" fill="none" stroke="#25f4ee" stroke-width="2.4" stroke-linecap="round" transform="translate(-.9 .6)"/><path d="M13.8 4v10.2a3.4 3.4 0 1 1-3.4-3.4M13.8 4c.4 2.4 1.9 3.9 4.4 4.2" fill="none" stroke="#fe2c55" stroke-width="2.4" stroke-linecap="round" transform="translate(.9 -.6)"/><path d="M13.8 4v10.2a3.4 3.4 0 1 1-3.4-3.4M13.8 4c.4 2.4 1.9 3.9 4.4 4.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>', '#111'],
    instagram: ['<rect x="4.5" y="4.5" width="15" height="15" rx="4.6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="16.6" cy="7.4" r="1.15" fill="#fff"/>', 'linear-gradient(45deg,#fdc468,#df4996 55%,#4f5bd5)'],
    kofi: ['<path d="M4 8h12.5v6.2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#fff"/><path d="M16.5 9.5h1.2a2.4 2.4 0 0 1 0 4.8h-1.2" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M10.2 15.6c-2-1.3-2.7-2.2-2.7-3.1 0-.8.6-1.4 1.4-1.4.6 0 1 .3 1.3.8.3-.5.7-.8 1.3-.8.8 0 1.4.6 1.4 1.4 0 .9-.7 1.8-2.7 3.1z" fill="@c" transform="translate(.6 0)"/>', '#ff5e5b'],
  };
  const icon = (t) => {
    const g = G[t], w = el('span', 'ic'); if (!g) return w;
    w.style.background = g[1]; const c = g[1].startsWith('#') ? g[1] : '#df4996';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = g[0].replace(/@c/g, c); w.append(svg); return w;
  };

  // PvP: bộ kit, bậc (HT1 mạnh nhất … LT5) và danh hiệu chiến đấu — người chơi tự khai
  const KITS = [['crystal', '💎'], ['sword', '⚔️'], ['axe', '🪓'], ['mace', '🔨'], ['pot', '🧪'], ['nethpot', '🔥'], ['smp', '🌍'], ['uhc', '❤️'], ['beast', '🐺'], ['elytra', '🦅']];
  const TIERS = ['HT1', 'LT1', 'HT2', 'LT2', 'HT3', 'LT3', 'HT4', 'LT4', 'HT5', 'LT5'];
  const RANKS = [['rookie', '#9aa5b1'], ['fighter', '#4aa3ff'], ['veteran', '#3ddc84'], ['elite', '#b57bff'], ['master', '#ff8a3d'], ['legend', '#ffd23d']];
  const TIER_COL = { 1: '#ffcf40', 2: '#d5deeb', 3: '#e0955a', 4: '#8fa6bf', 5: '#74808c' };
  const tierCol = (t) => TIER_COL[+String(t).slice(2)] || '#74808c';
  const cleanPvp = (v) => {
    const o = { rank: '', main: '', kits: {} }; if (!v || typeof v !== 'object') return o;
    if (RANKS.some((r) => r[0] === v.rank)) o.rank = v.rank;
    const k = v.kits && typeof v.kits === 'object' ? v.kits : {};
    for (const [id] of KITS) if (TIERS.includes(k[id])) o.kits[id] = k[id];
    if (KITS.some((x) => x[0] === v.main) && o.kits[v.main]) o.main = v.main;
    return o;
  };
  const tierBadge = (t) => { const b = el('b', 'tier', t); b.style.setProperty('--tc', tierCol(t)); return b; };
  const linkUrl = (l) => { const d = LINKS[l && l.t]; return d && d.url && HANDLE_RE.test(l.v || '') ? d.url(l.v.replace(/^[@#]+/, '')) : null; };

  // Markdown rút gọn: **đậm**  *nghiêng*  `mã`  xuống dòng
  function lite(text) {
    const frag = document.createDocumentFragment();
    String(text || '').split('\n').forEach((line, i) => {
      if (i) frag.append(document.createElement('br'));
      const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g; let last = 0, m;
      while ((m = re.exec(line))) {
        if (m.index > last) frag.append(line.slice(last, m.index));
        const s = m[0], n = s.startsWith('**') ? el('b', '', s.slice(2, -2)) : s.startsWith('`') ? el('code', '', s.slice(1, -1)) : el('i', '', s.slice(1, -1));
        frag.append(n); last = m.index + s.length;
      }
      if (last < line.length) frag.append(line.slice(last));
    });
    return frag;
  }

  const avatarOf = (u) => (u.profile && u.profile.avatar) || `https://minotar.net/helm/${encodeURIComponent(u.name)}/128`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;

  const SVGNS = 'http://www.w3.org/2000/svg';
  const ownerBadge = () => {
    const b = el('span', 'bdg-owner'); b.title = 'Glory Owner';
    const g = document.createElementNS(SVGNS, 'svg'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('width', '14'); g.setAttribute('height', '14');
    g.innerHTML = '<g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19M4.2 7h15.6M4.2 17h15.6"/></g>';
    b.append(g, el('b', '', 'OWNER')); return b;
  };
  const titleChip = (t) => {
    if (window.glTitleChip) return window.glTitleChip(t);
    const b = el('span', 'tt-chip'); b.style.setProperty('--tc', /^#[0-9a-fA-F]{6}$/.test(t.color) ? t.color : '#e03131'); b.title = t.name;
    if (typeof t.img === 'string' && t.img.startsWith('data:image/png;base64,')) { const i = el('img'); i.src = t.img; i.alt = ''; b.append(i); }
    b.append(el('b', '', String(t.name).slice(0, 20))); return b;
  };
  // u = { name, profile, premium, vip, owner, since, presence }
  function render(u, opts = {}) {
    const p = u.profile || {}, c = el('div', 'pcard'), acc = hex(p.accent, '#ffbe2e');
    c.style.setProperty('--acc', acc);
    const b1 = hex(p.bannerColor, '#2a1b06'), b2 = hex(p.bannerColor2, '');
    const ban = el('div', 'pc-banner pat-' + pick(p.bannerPattern, PATTERNS, 'none'));
    if (p.banner) { const i = el('img'); i.src = p.banner; i.alt = ''; ban.append(i); } else ban.style.background = b2 ? `linear-gradient(120deg, ${b1}, ${b2})` : b1;
    ban.append(el('i', 'pc-pat'));
    const mode = pick(p.mode, MODES.map((m) => m[0]), 'online');
    const wrap = el('div', 'pc-avwrap fr-' + pick(p.frame, FRAMES, 'none'));
    const av = el('img', 'pc-avatar'); av.src = avatarOf(u); av.alt = '';
    wrap.append(av);
    { const rm = u.rk && window.glRankBadge ? window.glRankBadge(u.rk, true) : null; if (rm) { rm.classList.add('pc-rk'); wrap.append(rm); } }   // biểu tượng rank ở góc avatar
    if (opts.dot !== false) { const dot = el('i', 'pc-dot m-' + mode); dot.title = tr('pf.mode.' + mode); wrap.append(dot); }
    const body = el('div', 'pc-body');
    const head = el('div', 'pc-head');
    const nm = el('span', 'pc-name fx-' + pick(p.nameFx, FX, 'none'), dname(u)); nm.dataset.t = dname(u);
    head.append(nm);
    { const rb = u.rk && window.glRankBadge ? window.glRankBadge(u.rk) : null; if (rb) head.append(rb); }   // rank ngay cạnh tên (như VIP)
    const bd = el('span', 'pc-badges');
    if (u.owner) bd.append(ownerBadge());
    if (u.staff) bd.append(Object.assign(el('span', 'bdg-staff ' + u.staff, u.staff === 'admin' ? 'ADMIN' : 'MOD'), { title: u.staff === 'admin' ? 'Glory Admin' : 'Glory Mod' }));
    if (u.premium) bd.append(Object.assign(el('i', 'bdg ms', '✔'), { title: tr('fr.premium') }));
    if (u.vip && !u.rk) bd.append(Object.assign(el('i', 'bdg vip', '♛'), { title: 'Glory Premium' }));
    if (u.title && u.title.name) bd.append(titleChip(u.title));
    if (bd.children.length) head.append(bd);
    body.append(head);
    body.append(el('div', 'pc-user', '@' + u.name + (p.pronouns ? ' · ' + p.pronouns : '')));
    const emoji = EMOJIS.includes(p.statusEmoji) ? p.statusEmoji : '';
    if (emoji || p.status) { const s = el('div', 'pc-status'); if (emoji) s.append(el('span', 'em', emoji)); s.append(p.status || ''); body.append(s); }
    const tags = (Array.isArray(p.tags) ? p.tags : []).filter((t) => TAGS.includes(t)).slice(0, MAX_TAGS);
    if (tags.length) { const w = el('div', 'pc-tags'); tags.forEach((t) => w.append(el('span', 'ptg', tr('pf.tag.' + t)))); body.append(w); }

    const pv = cleanPvp(p.pvp), ks = Object.keys(pv.kits).sort((x, y) => TIERS.indexOf(pv.kits[x]) - TIERS.indexOf(pv.kits[y]));
    if (pv.rank || ks.length) {
      body.append(el('div', 'pc-h', 'PvP'));
      const box = el('div', 'pc-pvp');
      if (pv.rank) { const r = RANKS.find((x) => x[0] === pv.rank), b = el('div', 'pvp-rank', tr('pvp.rank.' + pv.rank)); b.style.setProperty('--rc', r[1]); box.append(b); }
      if (ks.length) {
        const g = el('div', 'pvp-kits');
        ks.forEach((id) => { const k = KITS.find((x) => x[0] === id), c = el('div', 'pvp-kit' + (pv.main === id ? ' main' : '')); c.title = tr('pvp.kit.' + id) + ' · ' + pv.kits[id]; c.style.setProperty('--tc', tierCol(pv.kits[id])); c.append(el('span', 'ke', k[1]), el('span', 'kn', tr('pvp.kit.' + id)), tierBadge(pv.kits[id])); g.append(c); });
        box.append(g);
      }
      body.append(box);
    }
    if (p.bio) { body.append(el('div', 'pc-h', tr('pf.about'))); const bio = el('div', 'pc-bio'); bio.append(lite(p.bio)); body.append(bio); }
    const links = (Array.isArray(p.links) ? p.links : []).filter((l) => LINKS[l && l.t] && HANDLE_RE.test(l.v || '')).slice(0, MAX_LINKS);
    if (links.length) {
      body.append(el('div', 'pc-h', tr('pf.links')));
      const w = el('div', 'pc-links');
      links.forEach((l) => {
        const url = linkUrl(l), a = el(url ? 'button' : 'span', 'lk lk-' + l.t); a.type = 'button';
        a.append(icon(l.t), el('span', '', l.v));
        if (url && opts.interactive) a.onclick = () => window.glory && glory.extOpen(url);
        else if (!url && opts.interactive) a.onclick = () => { try { navigator.clipboard.writeText(l.v); a.classList.add('copied'); setTimeout(() => a.classList.remove('copied'), 1200); } catch {} };
        w.append(a);
      });
      body.append(w);
    }
    if (u.since) body.append(el('div', 'pc-since', tr('pf.since', { d: new Date(u.since).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) })));
    c.append(ban, wrap, body);
    return c;
  }
  return { render, lite, PREMIUM, MODES, EMOJIS, FRAMES, FX, PATTERNS, TAGS, LINKS, icon, KITS, TIERS, RANKS, cleanPvp, tierBadge, tierCol, THEMES, MAX_TAGS, MAX_LINKS, HANDLE_RE, linkUrl, avatarOf, dname };
})();
