// Mục "Footprint" trong trang Cosmetics: chợ hiệu ứng dấu chân, kho của tôi, và trình tạo cho tác giả (kèm ghi chú đăng bài).
// Dùng chung chợ / mua / duyệt / đeo với cosmetic 3D (slot 'foot'). Máy chủ làm sạch mọi thông số; ở đây chỉ hiển thị và gửi yêu cầu.
(() => {
  'use strict';
  const LMAX = () => (window.rankCap ? window.rankCap('fp', 12) : 12);   // số lớp tối đa theo rank (server vẫn ép lại khi đăng)
  const page = document.getElementById('page-cosm'); if (!page) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const errTxt = (e) => { const raw = typeof e === 'string' ? e : String((e && (e.code || e.message)) || e); const m = /(?:co_)?(cm_[a-z_]{2,16}|forbidden)/.exec(raw); const k = m ? 'cm.e.' + m[1] : '', t = m ? tr(k) : ''; return t && t !== k ? t : raw.replace(/^Error invoking remote method '[^']*': (Error: )?/, '').slice(0, 140); };
  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');
  const NS = 'http://www.w3.org/2000/svg';
  const LD = { gs: 1.7, gn: 4, frames: 1, fps: 8, loop: true, mode: 'flat', h0: 0, h1: 0, tint: '', tint2: '', blend: 'normal', size0: 1, size1: 1, ox: 0, oy: 0, rot: 0, spin: 0, op0: 1, op1: 0, pulse: 0, flick: 0, delay: 0, mirror: true, name: '', type: 'sprite', keys: null, seq: null, em: null, ver: 0, fsel: 0, bx: 0, by: 0, bz: 0, rotY: 0, bsc: 1, mute: false, model: null };
  let uid = 0;
  const newLayer = (preset, o) => ({ ...LD, frames: ANIM[preset] || 1, ...(o || {}), preset, up: false, im: presetCanvas(preset), key: 'k' + (++uid) });
  const TEMPLATES = {
    classic: () => [newLayer('boot', { tint: '#7fe6ff', op1: 0.2 })],
    neon: () => [newLayer('glow', { tint: '#00e5ff', blend: 'add', size0: 1.5, size1: 2.2, op0: 0.8, op1: 0 }), newLayer('boot', { tint: '#e8fdff', op1: 0.1 })],
    fire: () => [newLayer('glow', { tint: '#ff6a00', blend: 'add', size0: 1.4, size1: 0.7, op0: 0.9, flick: 0.5 }), newLayer('flame', { tint: '#ffd24a', tint2: '#ff3d00', blend: 'add', size0: 0.9, size1: 0.3, flick: 0.6 }), newLayer('boot', { tint: '#2b1408', op1: 0.3 })],
    shock: () => [newLayer('shock', { tint: '#9be7ff', blend: 'add', size0: 0.3, size1: 2.4 }), newLayer('ring', { tint: '#ffffff', blend: 'add', size0: 0.2, size1: 1.5, delay: 0.15 }), newLayer('boot', { tint: '#1c3a52', op1: 0.2 })],
    magic: () => [newLayer('glow', { tint: '#b46bff', blend: 'add', size0: 1.7, size1: 1.1, pulse: 0.15 }), newLayer('spark', { tint: '#ffe9ff', tint2: '#b46bff', blend: 'add', spin: 180, size0: 1.1, size1: 0.4 }), newLayer('boot', { tint: '#3a1a66', op1: 0.3 })],
    pillar: () => [newLayer('a_twinkle', { tint: '#fff2a8', tint2: '#ff9d2e', blend: 'add', mode: 'billboard', h0: 0, h1: 1.6, size0: 0.7, size1: 0.3, fps: 10 }), newLayer('a_ring', { tint: '#ffd36b', blend: 'add', size0: 1.2, size1: 1.8, fps: 7, loop: false }), newLayer('boot', { tint: '#3b2a10', op1: 0.2 })],
    orbit: () => [newLayer('glow', { tint: '#6bd6ff', blend: 'add', size0: 1.1, size1: 1.4 }), newLayer('spark', { tint: '#c9f1ff', blend: 'add', mode: 'cross', spin: 240, h0: 0.1, h1: 0.8, size0: 0.9, size1: 0.5 }), newLayer('ring', { tint: '#6bd6ff', blend: 'add', h0: 0, h1: 1.2, size0: 1.3, size1: 0.6 })],
    sparkle: () => [newEmit('sparkles'), newLayer('glow', { tint: '#8a7cff', blend: 'add', size0: 1.2, size1: 0.6, op0: 0.7 }), newLayer('boot', { tint: '#2a1f5c', op1: 0.3 })],
    embers: () => [newEmit('embers'), newLayer('glow', { tint: '#ff6a00', blend: 'add', size0: 1.3, size1: 0.6, op0: 0.7, flick: 0.5 }), newLayer('boot', { tint: '#2b1408', op1: 0.3 })],
    keyed: () => [newLayer('ring', { tint: '#7fe6ff', blend: 'add', keys: [{ t: 0, size: 0.2, op: 0, rot: 0, ox: 0, oy: 0, h: 0, col: '', ease: 'out' }, { t: 0.12, size: 1.4, op: 1, rot: 90, ox: 0, oy: 0, h: 0, col: '#ffffff', ease: 'out' }, { t: 1, size: 2.6, op: 0, rot: 260, ox: 0, oy: 0, h: 0.3, col: '#2b6dff', ease: 'lin' }] }), newLayer('glow', { tint: '#7fe6ff', blend: 'add', size0: 1.2, size1: 1.6, op0: 0.6 }), newLayer('boot', { tint: '#16324a', op1: 0.2 })],
    love: () => [newLayer('glow', { tint: '#ff9ac0', blend: 'add', size0: 1.2, size1: 1.8 }), newLayer('heart', { tint: '#ff5c8a', size0: 0.9, size1: 1.4 })],
  };
  const D = { size: 1, gap: 0.8, life: 4, op: 0.9, fade: 'out', alt: true, tint: '', glow: 0, burst: 'none', when: 'walk' };
  let filt = '', SO = null, sub = 'shop', market = { items: [] }, mine = { foot: { owned: [], uploads: [], equip: null } }, sort = 'new', kind = '', q = '', draft = null, msg = null, msgT = 0, panel = null, busy = false, lim = { min: 5, max: 5000 };
  const shardBal = () => (SO && SO.me && SO.me.shard ? SO.me.shard.bal : 0);

  // ---------- ảnh dấu mẫu (vẽ bằng canvas, màu trắng để nhuộm theo ý) ----------
  const PRESETS = {
    boot: (c) => { c.beginPath(); c.ellipse(16, 10, 7.5, 8, 0, 0, 7); c.ellipse(16, 20, 5, 5, 0, 0, 7); c.ellipse(16, 26, 5.5, 5, 0, 0, 7); c.fill(); },
    bare: (c) => { c.beginPath(); c.ellipse(16, 15, 7, 9, 0, 0, 7); c.ellipse(16, 25, 4.8, 5, 0, 0, 7); c.fill(); [[22, 4.6, 2.3], [17.2, 2.6, 1.8], [13, 3, 1.6], [9.4, 4.6, 1.5], [6.6, 7.4, 1.3]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); },
    paw: (c) => { c.beginPath(); c.ellipse(16, 21, 7.5, 6, 0, 0, 7); c.fill(); [[6.5, 14, 2.8, 3.6], [12, 8.5, 2.8, 3.9], [20, 8.5, 2.8, 3.9], [25.5, 14, 2.8, 3.6]].forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }); },
    star: (c) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6.5 : 14; c[i ? 'lineTo' : 'moveTo'](16 + Math.cos(a) * r, 17 + Math.sin(a) * r); } c.closePath(); c.fill(); },
    heart: (c) => { c.beginPath(); c.moveTo(16, 28); c.bezierCurveTo(2, 18, 3, 6, 10, 6); c.bezierCurveTo(13, 6, 15, 8, 16, 10); c.bezierCurveTo(17, 8, 19, 6, 22, 6); c.bezierCurveTo(29, 6, 30, 18, 16, 28); c.fill(); },
    flame: (c) => { c.beginPath(); c.moveTo(16, 2); c.bezierCurveTo(17, 9, 25, 12, 25, 21); c.bezierCurveTo(25, 27, 21, 30, 16, 30); c.bezierCurveTo(11, 30, 7, 27, 7, 21); c.bezierCurveTo(7, 17, 9, 15, 11, 13); c.bezierCurveTo(12, 16, 13, 17, 14.500, 17); c.bezierCurveTo(13, 11, 13, 6, 16, 2); c.fill(); },
  };
  Object.assign(PRESETS, {
    ring: (g) => { g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(16, 16, 12.5, 0, 7); g.stroke(); },
    shock: (g) => { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.stroke(); g.lineWidth = 3.5; g.beginPath(); g.arc(16, 16, 9, 0, 7); g.stroke(); },
    glow: (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); },
    spark: (g) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3.2 : 15; g[i ? 'lineTo' : 'moveTo'](16 + Math.cos(i * Math.PI / 4 - Math.PI / 2) * r, 16 + Math.sin(i * Math.PI / 4 - Math.PI / 2) * r); } g.fill(); },
    dot: (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 6, 0, 7); g.fill(); },
  });
  const ANIM = { a_ring: 6, a_twinkle: 4, a_flame: 4 };
  const ANIMDRAW = {
    a_ring: (g, f, n) => { const u = f / (n - 1); g.strokeStyle = 'rgba(255,255,255,' + (1 - u * 0.85) + ')'; g.lineWidth = 3 - u * 1.5; g.beginPath(); g.arc(16, 16, 3 + u * 12, 0, 7); g.stroke(); },
    a_twinkle: (g, f, n) => { const u = f / n, sc = 0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI)), rot = u * Math.PI / 2; g.save(); g.translate(16, 16); g.rotate(rot); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = (i % 2 ? 3 : 15) * sc; g[i ? 'lineTo' : 'moveTo'](Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } g.fill(); g.restore(); },
    a_flame: (g, f, n) => { const w = [1, 1.18, 0.92, 1.1][f % 4], l2 = [1, 0.9, 1.12, 0.96][f % 4]; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(16, 31 - 27 * l2); g.quadraticCurveTo(16 + 13 * w, 20, 16, 30); g.quadraticCurveTo(16 - 13 * w, 20, 16, 31 - 27 * l2); g.fill(); },
  };
  Object.keys(ANIM).forEach((k) => { PRESETS[k] = (g) => g.fillRect(0, 0, 0, 0); });
  const presetCanvas = (k) => { if (ANIM[k]) { const n = ANIM[k], c = document.createElement('canvas'); c.width = 32 * n; c.height = 32; const g = c.getContext('2d'); for (let f = 0; f < n; f++) { g.save(); g.translate(32 * f, 0); g.beginPath(); g.rect(0, 0, 32, 32); g.clip(); ANIMDRAW[k](g, f, n); g.restore(); } return c; } return presetCanvasOne(k); };
  const presetCanvasOne = (k) => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; PRESETS[k](g); return c; };
  const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  // ---------- thành phần chung ----------
  const say = (t, bad) => { msg = t ? { t, bad } : null; paintMsg(); clearTimeout(msgT); if (t) msgT = setTimeout(() => { msg = null; paintMsg(); }, 7000); };
  const paintMsg = () => { const m = panel && panel.querySelector('.fp-msg'); if (!m) return; m.textContent = msg ? msg.t : ''; m.className = 'fp-msg' + (msg && msg.bad ? ' bad' : ''); m.hidden = !msg; };
  const fullCache = new Map(); const full = async (id) => { if (fullCache.has(id)) return fullCache.get(id); const it = await glory.cosmItem(id); fullCache.set(id, it); return it; };
  function thumb(it, w, h) {
    const cv = el('canvas', 'fp-cv'); cv.width = w; cv.height = h;
    full(it.id).then(async (f) => { const fp = { ...D, ...(f.fp || it.fp || {}) }; let ly;
      if (fp.layers && fp.layers.length) ly = await Promise.all(fp.layers.map(async (l) => ({ ...LD, ...l, em: l.em || null, keys: l.keys || null, seq: l.seq || null, im: await loadImg(l.img), key: 'i' + it.id + Math.random() })));
      else ly = FPFX.legacy(fp, await loadImg(f.tex)); FPFX.render(cv, FPFX.scene(fp, ly, { mode: 'walk', t: 2.5, ...FPFX.VIEWS.d3, dist: 6.2 })); }).catch(() => {}); return cv;
  }
  const tags = (fp) => { const t = []; if (!fp) return t; if (fp.layers && fp.layers.length > 1) t.push(tr('fp.tagLayers', { n: fp.layers.length })); if (fp.burst && fp.burst !== 'none') t.push(tr('fp.b.' + fp.burst)); if (fp.glow) t.push(tr('fp.tagGlow')); if (fp.tint) t.push(tr('fp.tagTint')); if (fp.fade === 'shrink') t.push(tr('fp.f.shrink')); return t; };
  function iconFoot(sz) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', sz); s.setAttribute('height', sz); s.setAttribute('class', 'fp-ic'); s.innerHTML = '<path fill="currentColor" d="M8.500 3.500c1.500 0 2.400 1.800 2.400 3.600S10 11 8.500 11 5.800 8.900 5.800 7.100 7 3.500 8.500 3.500zm7.500 4.500c1.400 0 2.400 1.800 2.400 3.600S17.400 16 16 16s-2.400-1.800-2.400-3.600S14.600 8 16 8zM9 13c1.800 0 3.200 1.800 3.200 3.800 0 1.700-1 3.700-3.200 3.700S5.800 18.500 5.800 16.800C5.800 14.800 7.200 13 9 13z"/>'; return s; }

  // ---------- tab: Cửa hàng ----------
  function cardOf(it) {
    const c = el('div', 'fp-card'), own = it.owned, worn = mine.foot.equip === it.id;
    c.append(thumb(it, 300, 150)); const b = el('div', 'fp-cb'); b.append(el('h4', '', it.name), el('small', '', tr('cm.by', { n: it.by }) + ' · ' + tr('cm.sales', { n: it.sales })));
    const tg = tags(it.fp); if (tg.length) { const r = el('div', 'fp-tags'); tg.forEach((x) => r.append(el('span', '', x))); b.append(r); } if (it.desc) b.append(el('p', 'fp-d', it.desc));
    const row = el('div', 'fp-row');
    if (own) row.append(btn(worn ? tr('cm.takeOff') : tr('cm.wear'), worn ? 'ghost' : 'solid', () => equip(it, worn)), el('span', 'fp-own', tr('cm.owned')));
    else row.append(btn(it.free ? tr('fp.get') : tr('cm.buy'), 'solid', () => buy(it)), it.free ? el('b', 'fp-pr free', tr('fp.free')) : priceEl(it.price));
    b.append(row); c.append(b); return c;
  }
  const priceEl = (n) => { const p = el('b', 'fp-pr'); p.append(window.gsIcon ? window.gsIcon('shard', 15) : el('i', '', '◆'), document.createTextNode(' ' + fmt(n))); return p; };
  async function buy(it) { if (busy) return; busy = true; try { await glory.cosmBuy(it.id); say(tr('fp.bought', { n: it.name })); await reload(); } catch (e) { say(errTxt(e), true); } busy = false; }
  async function equip(it, worn) { try { await glory.cosmEquip('foot', worn ? '' : it.id); mine.foot.equip = worn ? null : it.id; say(worn ? tr('fp.off') : tr('fp.on', { n: it.name })); await reload(true); } catch (e) { say(errTxt(e), true); } }
  function bodyShop() {
    if (window.FPUI && FPUI.shop) return FPUI.shop.body();
    const w = el('div', 'fp-sec'), bar = el('div', 'fp-bar'), s = el('input'); s.type = 'search'; s.placeholder = tr('cm.search'); s.value = q; s.maxLength = 30;
    let tm = 0; s.oninput = () => { clearTimeout(tm); tm = setTimeout(async () => { q = s.value.trim(); await loadMarket(); draw(); const n = panel.querySelector('.fp-bar input'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 350); };
    const seg = (cur, opts, set) => { const d = el('div', 'fp-seg'); opts.forEach(([v, k]) => d.append(btn(tr(k), v === cur ? 'on' : '', async () => { set(v); await loadMarket(); draw(); }))); return d; };
    bar.append(s, seg(kind, [['', 'cm.all'], ['free', 'fp.free'], ['paid', 'fp.paid']], (v) => { kind = v; }), seg(sort, [['new', 'cm.sort.new'], ['top', 'cm.sort.top'], ['cheap', 'cm.sort.cheap']], (v) => { sort = v; }));
    w.append(bar); const g = el('div', 'fp-grid');
    if (!market.items.length) g.append(el('p', 'fp-empty', market.err || (q || kind ? tr('cm.noMatch') : tr('fp.emptyShop')))); market.items.forEach((it) => g.append(cardOf(it)));
    w.append(g); if (!market.items.length && !q && !kind) w.append(btn(tr('fp.goMake'), 'solid', () => { sub = 'make'; draw(); })); return w;
  }

  // ---------- tab: Của tôi ----------
  function bodyMine() {
    const w = el('div', 'fp-sec'), f = mine.foot, o = el('div', 'fp-blk'), u = el('div', 'fp-blk');
    o.append(el('h3', '', tr('fp.owned'))); const g1 = el('div', 'fp-grid'); if (!f.owned.length) g1.append(el('p', 'fp-empty', tr('fp.noOwned'))); f.owned.forEach((it) => g1.append(cardOf(it))); o.append(g1);
    u.append(el('h3', '', tr('fp.uploads'))); const g2 = el('div', 'fp-ups'); if (!f.uploads.length) g2.append(el('p', 'fp-empty', tr('fp.noUps')));
    f.uploads.forEach((it) => { const r = el('div', 'fp-up'), th = thumb(it, 180, 90), i = el('div'); i.append(el('b', '', it.name), el('span', 'fp-st ' + it.status, tr('cm.st.' + it.status)), el('small', '', (it.free ? tr('fp.free') : fmt(it.price) + ' Shard') + ' · ' + tr('cm.sales', { n: it.sales })));
      if (it.status === 'rejected' && it.why) i.append(el('small', 'bad', tr('cm.why', { w: it.why })));
      r.append(th, i, btn(tr('fp.delete'), 'ghost danger', async () => { if (!confirm(tr('fp.delAsk', { n: it.name }))) return; try { await glory.cosmDelete(it.id); say(tr('fp.deleted')); await reload(); } catch (e) { say(errTxt(e), true); } })); g2.append(r); });
    u.append(g2); w.append(o, u); return w;
  }

  // ---------- xem trước 3D: kéo để xoay mọi hướng, lăn chuột để zoom, phát / dừng / kéo thời gian ----------
  let tickHook = null, pvSync = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function previewBlock(d) {
    const pv = d.pv, p = d.fp, cv = el('canvas', 'fp-big'); cv.width = 640; cv.height = 400;
    let alive = true, last = performance.now(), loopLen = 4, drag = null, scrubbing = false;
    const box = el('div', 'fp-pv'), bar1 = el('div', 'fp-seg fp-pvb'), bar2 = el('div', 'fp-seg fp-pvb'), bar3 = el('div', 'fp-pvs');
    [['d3', 'fp.pv.d3'], ['top', 'fp.pv.top'], ['side', 'fp.pv.side'], ['front', 'fp.pv.front'], ['back', 'fp.pv.back']].forEach(([k, l]) => bar1.append(btn(tr(l), '', () => { pv.auto = false; Object.assign(pv, FPFX.VIEWS[k]); sync(); })));
    const auto = btn(tr('fp.pv.auto'), '', () => { pv.auto = !pv.auto; sync(); }); bar1.append(auto);
    const mb = [['walk', 'fp.pv.walk'], ['stampL', 'fp.pv.stL'], ['stampR', 'fp.pv.stR']].map(([k, l]) => { const b = btn(tr(l), '', () => { pv.mode = k === 'walk' ? 'walk' : 'stamp'; pv.right = k === 'stampR'; sync(); }); b.dataset.k = k; bar2.append(b); return b; });
    const pp = btn('', 'fp-pp', () => { pv.play = !pv.play; sync(); }), sp = [0.25, 0.5, 1].map((x) => { const b = btn(x + '×', 'fp-spd', () => { pv.speed = x; sync(); }); b.dataset.s = String(x); return b; });
    const rg = el('input'); rg.type = 'range'; rg.min = 0; rg.max = 4; rg.step = 0.01; const out = el('output');
    rg.oninput = () => { pv.play = false; pv.t = +rg.value; scrubbing = true; sync(); }; rg.onchange = () => { scrubbing = false; };
    bar3.append(pp, rg, out, ...sp);
    function sync() {
      auto.classList.toggle('on', !!pv.auto); const cur = pv.mode === 'walk' ? 'walk' : pv.right ? 'stampR' : 'stampL'; mb.forEach((b) => b.classList.toggle('on', b.dataset.k === cur));
      pp.textContent = pv.play ? '❚❚ ' + tr('fp.pv.pause') : '▶ ' + tr('fp.pv.play'); sp.forEach((b) => b.classList.toggle('on', +b.dataset.s === pv.speed));
    }
    pvSync = sync; sync();
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); if (d.hook && d.hook.down(e, cv)) { drag = { hook: true }; return; } drag = { x: e.clientX, y: e.clientY }; pv.auto = false; sync(); };
    cv.onpointermove = (e) => { if (drag && drag.hook) { d.hook.move(e, cv); return; } if (!drag) return; pv.yaw -= (e.clientX - drag.x) * 0.008; pv.pitch = clamp(pv.pitch + (e.clientY - drag.y) * 0.008, -0.3, 1.553); drag = { x: e.clientX, y: e.clientY }; };
    cv.onpointerup = cv.onpointercancel = (e) => { if (drag && drag.hook && d.hook) d.hook.up(e, cv); drag = null; };
    cv.addEventListener('wheel', (e) => { e.preventDefault(); pv.dist = clamp(pv.dist * (e.deltaY > 0 ? 1.1 : 0.9), 2, 22); }, { passive: false });
    const frame = (now) => {
      if (!alive || !document.contains(cv) || page.hidden) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now; if (pv.play) pv.t += dt * pv.speed; if (pv.auto) pv.yaw += dt * 0.5;
      const sc = FPFX.scene({ ...p, tint: '' }, d.layers.filter((l) => !l.mute), pv); if (d.hook) sc.overlay = d.hook.overlay; d.lastSc = sc; FPFX.render(cv, sc); loopLen = sc.loop; rg.max = loopLen.toFixed(2);
      const v = ((pv.t % loopLen) + loopLen) % loopLen; if (!scrubbing) rg.value = v; out.textContent = v.toFixed(2) + ' s'; if (tickHook) tickHook(sc);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    box.append(el('h3', '', tr('fp.preview')), bar1, cv, bar2, bar3, el('p', 'fp-hint', tr('fp.pv.hint')));
    box._stop = () => { alive = false; tickHook = null; pvSync = null; }; return box;
  }

  // ---------- timeline keyframe ----------
  const mkKey = (t, size, op, h) => ({ t, size, op, rot: 0, ox: 0, oy: 0, h, col: '', ease: 'lin' });
  function keysPane(d, L, full) {
    const pane = el('div', 'fp-pane'), pv = d.pv, K = () => L.keys, span = () => Math.max(0.2, d.fp.life - (L.delay || 0));
    const scrubTo = (t) => { pv.mode = 'stamp'; pv.play = false; pv.t = (L.delay || 0) + t * span(); if (pvSync) pvSync(); };
    function paint() {
      pane.replaceChildren(); tickHook = null;
      if (!L.keys) { pane.append(el('p', 'fp-hint', tr('fp.k.hint')), btn(tr('fp.k.on'), 'solid', () => { L.keys = [mkKey(0, L.size0, L.op0, L.h0 || 0), mkKey(1, L.size1, L.op1, L.h1 || 0)]; L.ksel = 0; paint(); })); return; }
      const ks = K(); if (L.ksel == null || L.ksel >= ks.length) L.ksel = 0; const cur = () => ks[L.ksel];
      const trk = el('div', 'fp-track'), cvv = el('canvas', 'fp-curve'); cvv.width = 560; cvv.height = 96; trk.append(cvv);
      [0, 25, 50, 75, 100].forEach((x) => { const s = el('span', 'fp-tk', x + '%'); s.style.left = x + '%'; if (x === 0) s.style.transform = 'none'; else if (x === 100) s.style.transform = 'translateX(-100%)'; trk.append(s); });
      const ph = el('i', 'fp-ph'); trk.append(ph); const dm = new Map();
      const place = () => { ks.forEach((k) => { const b = dm.get(k); b.style.left = k.t * 100 + '%'; b.classList.toggle('on', k === cur()); });
        const g = cvv.getContext('2d'); g.clearRect(0, 0, 560, 96); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 140, 0); g.lineTo(i * 140, 96); g.stroke(); }
        const smax = Math.max(1.2, ...ks.map((k) => k.size)), S = [], O = []; for (let i = 0; i <= 80; i++) { const e = FPFX.evalLayer(L, i / 80); S.push(e.size / smax); O.push(e.op); }
        [[S, '#ffd24a'], [O, '#7fe6ff']].forEach(([a, c]) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); a.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](i * 7, 80 - clamp(v, 0, 1) * 66)); g.stroke(); }); };
      ks.forEach((k) => { const b = btn('', 'fp-kd'); b.title = tr('fp.k.drag'); dm.set(k, b); trk.append(b); });
      const tAt = (e) => { const r = trk.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
      let dk = null;
      trk.onpointerdown = (e) => {
        const t = tAt(e), r = trk.getBoundingClientRect(); let best = null, bd = 1e9; ks.forEach((k) => { const dd = Math.abs(k.t - t) * r.width; if (dd < bd) { bd = dd; best = k; } });
        if (best && bd < 14) { dk = best; L.ksel = ks.indexOf(best); }
        else { if (ks.length >= 8) { say(tr('fp.k.max'), true); return; } const e0 = FPFX.evalLayer(L, t), nk = { t: +t.toFixed(2), size: +e0.size.toFixed(2), op: +e0.op.toFixed(2), rot: +e0.rot.toFixed(0), ox: +e0.ox.toFixed(2), oy: +e0.oy.toFixed(2), h: +e0.h.toFixed(2), col: '', ease: 'lin' }; ks.push(nk); ks.sort((a, b) => a.t - b.t); L.ksel = ks.indexOf(nk); scrubTo(nk.t); paint(); return; }
        trk.setPointerCapture(e.pointerId); scrubTo(dk.t); place();
      };
      trk.onpointermove = (e) => { if (!dk) return; dk.t = +tAt(e).toFixed(2); ks.sort((a, b) => a.t - b.t); L.ksel = ks.indexOf(dk); scrubTo(dk.t); place(); };
      trk.onpointerup = trk.onpointercancel = () => { if (dk) { dk = null; paint(); } };
      const k = cur(), form = el('div', 'fp-lgrid'), rr = (key, lab, lo, hi, st, u, scale) => { const r = el('div', 'fp-r'), w = el('div', 'fp-rng'), i = el('input'), o = el('output'); const sc = scale || 1;
        i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = k[key] * sc; o.textContent = +(k[key] * sc).toFixed(2) + u; i.oninput = () => { k[key] = +i.value / sc; o.textContent = i.value + u; if (key === 't') { ks.sort((a, b) => a.t - b.t); L.ksel = ks.indexOf(k); } scrubTo(k.t); place(); }; w.append(i, o); r.append(el('label', '', tr(lab)), w); return r; };
      form.append(rr('t', 'fp.k.t', 0, 100, 1, '%', 100), rr('size', 'fp.k.size', 0.05, 3, 0.05, '×'), rr('op', 'fp.k.op', 0, 1, 0.05, ''), rr('rot', 'fp.k.rot', -720, 720, 5, '°'), rr('ox', 'fp.k.ox', -1.5, 1.5, 0.05, ''), rr('oy', 'fp.k.oy', -1.5, 1.5, 0.05, ''), rr('h', 'fp.k.h', -0.5, 3, 0.05, ''));
      const cr = el('div', 'fp-r'), cw = el('div', 'fp-tint'), ci = el('input'); ci.type = 'color'; ci.value = k.col || L.tint || '#ffffff'; ci.oninput = () => { k.col = ci.value; scrubTo(k.t); place(); }; cw.append(ci, btn(tr('fp.k.noCol'), 'ghost', () => { k.col = ''; })); cr.append(el('label', '', tr('fp.k.col')), cw);
      const er = el('div', 'fp-r'), es = el('div', 'fp-seg'); ['lin', 'in', 'out', 'io'].forEach((x) => { const b = btn(tr('fp.e.' + x), k.ease === x ? 'on' : '', () => { k.ease = x; es.querySelectorAll('button').forEach((y) => y.classList.toggle('on', y === b)); place(); }); es.append(b); }); er.append(el('label', '', tr('fp.k.ease')), es);
      const act = el('div', 'fp-act');
      act.append(btn('+ ' + tr('fp.k.add'), 'ghost', () => { if (ks.length >= 8) return say(tr('fp.k.max'), true); const t = pv.mode === 'stamp' ? clamp(((pv.t % (d.fp.life + 0.6)) - (L.delay || 0)) / span(), 0, 1) : 0.5, e0 = FPFX.evalLayer(L, t); ks.push({ t: +t.toFixed(2), size: +e0.size.toFixed(2), op: +e0.op.toFixed(2), rot: +e0.rot.toFixed(0), ox: +e0.ox.toFixed(2), oy: +e0.oy.toFixed(2), h: +e0.h.toFixed(2), col: '', ease: 'lin' }); ks.sort((a, b) => a.t - b.t); paint(); }),
        btn(tr('fp.k.del'), 'ghost', () => { if (ks.length <= 2) return say(tr('fp.k.min'), true); ks.splice(L.ksel, 1); L.ksel = 0; paint(); }),
        btn(tr('fp.k.loop'), 'ghost', () => { const a = ks[0], z = ks[ks.length - 1]; Object.assign(z, { size: a.size, op: a.op, rot: a.rot, ox: a.ox, oy: a.oy, h: a.h, col: a.col }); paint(); }),
        btn(tr('fp.k.off'), 'ghost danger', () => { L.keys = null; paint(); }));
      pane.append(el('p', 'fp-hint', tr('fp.k.hint2')), el('div', 'fp-legend', ''), trk, form, cr, er, act);
      pane.querySelector('.fp-legend').append(el('span', 'fp-lg1', tr('fp.k.size')), el('span', 'fp-lg2', tr('fp.k.op')), el('small', '', tr('fp.k.sel', { n: L.ksel + 1, m: ks.length, p: Math.round(k.t * 100) })));
      place();
      tickHook = (sc) => { if (pv.mode !== 'stamp') { ph.hidden = true; return; } ph.hidden = false; ph.style.left = clamp((sc.age - (L.delay || 0)) / span(), 0, 1) * 100 + '%'; };
    }
    paint(); return pane;
  }

  // ---------- trình sửa khung hình + vẽ pixel ----------
  const fresh = () => { const c = document.createElement('canvas'); c.width = c.height = 32; return c; };
  function resizeStrip(L, frames) { const c = document.createElement('canvas'); c.width = 32 * frames.length; c.height = 32; const g = c.getContext('2d'); frames.forEach((f, i) => { if (f) g.drawImage(f, 0, 0, 32, 32, 32 * i, 0, 32, 32); }); L.im = c; L.frames = frames.length; L.up = true; L.ver = (L.ver || 0) + 1; L.key = 'k' + (++uid); L.undo = []; }
  const frameOf = (L, i) => { const c = fresh(); c.getContext('2d').drawImage(L.im, 32 * i, 0, 32, 32, 0, 0, 32, 32); return c; };
  function framesPane(d, L, full) {
    const pane = el('div', 'fp-pane'), P = d.pt || (d.pt = { tool: 'pen', color: '#ffffff', size: 1, onion: true, recent: ['#ffffff', '#ff5c8a', '#ffd24a', '#7fe6ff', '#9dff4a', '#b46bff', '#ff6a00', '#000000'] });
    function paint() {
      pane.replaceChildren(); const n = L.frames || 1; if (L.fsel == null || L.fsel >= n) L.fsel = 0; const sel = L.fsel;
      const seqRemap = (fn) => { if (L.seq) { L.seq = L.seq.map(fn).filter((v) => v >= 0); if (!L.seq.length) L.seq = null; } };
      const all = () => { const a = []; for (let i = 0; i < (L.frames || 1); i++) a.push(frameOf(L, i)); return a; };
      const top = el('div', 'fp-r'); top.append(el('label', '', tr('fp.fr.title', { n })), el('small', 'fp-hint', tr('fp.fr.max')));
      const strip = el('div', 'fp-fstrip'), thumbs = [];
      for (let i = 0; i < n; i++) { const b = el('div', 'fp-fc' + (i === sel ? ' on' : '')), c = el('canvas'); c.width = c.height = 32; b.append(c, el('small', '', String(i))); b.onclick = () => { L.fsel = i; paint(); }; strip.append(b); thumbs.push(c); }
      const drawThumbs = () => thumbs.forEach((c, i) => { const g = c.getContext('2d'); g.clearRect(0, 0, 32, 32); g.fillStyle = '#12131a'; g.fillRect(0, 0, 32, 32); g.drawImage(L.im, 32 * i, 0, 32, 32, 0, 0, 32, 32); }); drawThumbs();
      const ops = el('div', 'fp-act');
      ops.append(btn('+ ' + tr('fp.fr.add'), 'ghost', () => { if (n >= 16) return say(tr('fp.fr.max'), true); const a = all(); a.splice(sel + 1, 0, a[sel]); seqRemap((v) => (v > sel ? v + 1 : v)); resizeStrip(L, a); L.fsel = sel + 1; paint(); }),
        btn(tr('fp.fr.del'), 'ghost', () => { if (n <= 1) return; const a = all(); a.splice(sel, 1); seqRemap((v) => (v === sel ? -1 : v > sel ? v - 1 : v)); resizeStrip(L, a); L.fsel = Math.max(0, sel - 1); paint(); }),
        btn('◀ ' + tr('fp.fr.left'), 'ghost', () => { if (sel < 1) return; const a = all(); [a[sel - 1], a[sel]] = [a[sel], a[sel - 1]]; seqRemap((v) => (v === sel ? sel - 1 : v === sel - 1 ? sel : v)); resizeStrip(L, a); L.fsel = sel - 1; paint(); }),
        btn(tr('fp.fr.right') + ' ▶', 'ghost', () => { if (sel >= n - 1) return; const a = all(); [a[sel + 1], a[sel]] = [a[sel], a[sel + 1]]; seqRemap((v) => (v === sel ? sel + 1 : v === sel + 1 ? sel : v)); resizeStrip(L, a); L.fsel = sel + 1; paint(); }));
      // thứ tự phát
      const sq = el('div', 'fp-seq'); const seqNow = L.seq || Array.from({ length: n }, (_, i) => i);
      seqNow.forEach((v, i) => { const c = btn(String(v), 'fp-chip' + (L.seq ? '' : ' dim'), () => { if (!L.seq) return; L.seq.splice(i, 1); if (!L.seq.length) L.seq = null; L.ver = (L.ver || 0); paint(); }); c.title = tr('fp.fr.chipDel'); sq.append(c); });
      const sops = el('div', 'fp-act'); sops.append(btn('+ ' + tr('fp.fr.seqAdd', { n: sel }), 'ghost', () => { const s = L.seq ? L.seq.slice() : []; if (s.length >= 48) return say(tr('fp.fr.seqMax'), true); s.push(sel); L.seq = s; paint(); }),
        btn(tr('fp.fr.pp'), 'ghost', () => { const s = []; for (let i = 0; i < n; i++) s.push(i); for (let i = n - 2; i >= 1; i--) s.push(i); L.seq = s.length > 1 ? s : null; paint(); }), btn(tr('fp.fr.seqClr'), 'ghost', () => { L.seq = null; paint(); }));
      // bảng vẽ
      const cvp = el('canvas', 'fp-paint'); cvp.width = cvp.height = 320; const pg = cvp.getContext('2d');
      const redrawPaint = () => { pg.imageSmoothingEnabled = false; pg.clearRect(0, 0, 320, 320); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { pg.fillStyle = (x + y) % 2 ? '#1b1c24' : '#23252f'; pg.fillRect(x * 10, y * 10, 10, 10); }
        if (P.onion && sel > 0) { pg.globalAlpha = 0.28; pg.drawImage(L.im, 32 * (sel - 1), 0, 32, 32, 0, 0, 320, 320); pg.globalAlpha = 1; } pg.drawImage(L.im, 32 * sel, 0, 32, 32, 0, 0, 320, 320); };
      redrawPaint();
      const lg = L.im.getContext('2d'), cell = (e) => { const r = cvp.getBoundingClientRect(); return [clamp(Math.floor((e.clientX - r.left) / r.width * 32), 0, 31), clamp(Math.floor((e.clientY - r.top) / r.height * 32), 0, 31)]; };
      const snap = () => { L.undo = L.undo || []; L.undo.push(lg.getImageData(0, 0, L.im.width, 32)); if (L.undo.length > 25) L.undo.shift(); };
      const dot = (x, y, erase) => { const s = P.size, x0 = clamp(x - (s >> 1), 0, 32 - s), y0 = clamp(y - (s >> 1), 0, 32 - s); if (erase) lg.clearRect(32 * sel + x0, y0, s, s); else { lg.fillStyle = P.color; lg.fillRect(32 * sel + x0, y0, s, s); } };
      const line = (a, b, erase) => { let [x0, y0] = a; const [x1, y1] = b, dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy; for (;;) { dot(x0, y0, erase); if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } } };
      const rgbaAt = (im, x, y) => { const i = (y * 32 + x) * 4; return [im.data[i], im.data[i + 1], im.data[i + 2], im.data[i + 3]]; };
      const flood = (x, y) => { const im = lg.getImageData(32 * sel, 0, 32, 32), t = rgbaAt(im, x, y), c = FPFX.hx(P.color) || [255, 255, 255], same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]; if (same(t, [c[0], c[1], c[2], 255])) return; const st = [[x, y]];
        while (st.length) { const [px, py] = st.pop(); if (px < 0 || py < 0 || px > 31 || py > 31 || !same(rgbaAt(im, px, py), t)) continue; const i = (py * 32 + px) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; st.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]); } lg.putImageData(im, 32 * sel, 0); };
      let last = null; const after = () => { L.up = true; L.ver = (L.ver || 0) + 1; redrawPaint(); drawThumbs(); if (full.thumb) full.thumb(); };
      cvp.onpointerdown = (e) => { const c = cell(e); if (P.tool === 'pick') { const px = lg.getImageData(32 * sel + c[0], c[1], 1, 1).data; if (px[3]) { P.color = FPFX.toHex(px[0], px[1], px[2]); paint(); } return; } snap(); cvp.setPointerCapture(e.pointerId);
        if (P.tool === 'fill') { flood(c[0], c[1]); after(); return; } last = c; dot(c[0], c[1], P.tool === 'eraser'); after(); };
      cvp.onpointermove = (e) => { if (!last) return; const c = cell(e); if (c[0] === last[0] && c[1] === last[1]) return; line(last, c, P.tool === 'eraser'); last = c; after(); };
      cvp.onpointerup = cvp.onpointercancel = () => { last = null; };
      const tools = el('div', 'fp-seg'); [['pen', 'fp.t.pen'], ['eraser', 'fp.t.eraser'], ['fill', 'fp.t.fill'], ['pick', 'fp.t.pick']].forEach(([k, l]) => tools.append(btn(tr(l), P.tool === k ? 'on' : '', () => { P.tool = k; tools.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === ['pen', 'eraser', 'fill', 'pick'].indexOf(k))); })));
      const sz = el('div', 'fp-seg'); [1, 2, 3, 4].forEach((s) => sz.append(btn(s + 'px', P.size === s ? 'on' : '', () => { P.size = s; sz.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i + 1 === s)); })));
      const cp = el('input'); cp.type = 'color'; cp.value = P.color; cp.oninput = () => { P.color = cp.value; P.tool = P.tool === 'eraser' ? 'pen' : P.tool; };
      cp.onchange = () => { if (!P.recent.includes(P.color)) { P.recent.unshift(P.color); P.recent.length = Math.min(P.recent.length, 12); } paint(); };
      const sw = el('div', 'fp-sw'); P.recent.forEach((c) => { const b = btn('', 'fp-swb' + (c === P.color ? ' on' : ''), () => { P.color = c; if (P.tool === 'eraser') P.tool = 'pen'; paint(); }); b.style.background = c; sw.append(b); });
      const edit = (fn) => () => { snap(); fn(); after(); };
      const tf = (fn) => edit(() => { const im = frameOf(L, sel), g = lg; g.clearRect(32 * sel, 0, 32, 32); g.save(); g.translate(32 * sel, 0); fn(g, im); g.restore(); });
      const act = el('div', 'fp-act'); act.append(
        btn(tr('fp.pt.undo'), 'ghost', () => { const u = L.undo && L.undo.pop(); if (!u || u.width !== L.im.width) return; lg.putImageData(u, 0, 0); after(); }),
        btn(tr('fp.pt.clear'), 'ghost', edit(() => lg.clearRect(32 * sel, 0, 32, 32))),
        btn(tr('fp.pt.flipH'), 'ghost', tf((g, im) => { g.translate(32, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); })), btn(tr('fp.pt.flipV'), 'ghost', tf((g, im) => { g.translate(0, 32); g.scale(1, -1); g.drawImage(im, 0, 0); })),
        btn('←', 'ghost fp-mini2', tf((g, im) => g.drawImage(im, -1, 0))), btn('→', 'ghost fp-mini2', tf((g, im) => g.drawImage(im, 1, 0))), btn('↑', 'ghost fp-mini2', tf((g, im) => g.drawImage(im, 0, -1))), btn('↓', 'ghost fp-mini2', tf((g, im) => g.drawImage(im, 0, 1))));
      if (sel > 0) act.append(btn(tr('fp.pt.prev'), 'ghost', edit(() => { lg.clearRect(32 * sel, 0, 32, 32); lg.drawImage(L.im, 32 * (sel - 1), 0, 32, 32, 32 * sel, 0, 32, 32); })));
      const onion = btn(tr('fp.pt.onion'), P.onion ? 'on' : 'ghost', () => { P.onion = !P.onion; onion.classList.toggle('on', P.onion); redrawPaint(); }); act.append(onion);
      const side = el('div', 'fp-pside'); side.append(el('h4', '', tr('fp.fr.paint', { n: sel })), tools, el('div', 'fp-r'), sz, cp, sw, act);
      const row2 = el('div', 'fp-prow'); row2.append(cvp, side);
      pane.append(el('p', 'fp-hint', tr('fp.fr.hint')), top, strip, ops, el('h4', '', tr('fp.fr.seq')), el('p', 'fp-hint', tr('fp.fr.seqHint')), sq, sops, row2);
    }
    paint(); return pane;
  }

  // ---------- máy phát hạt ----------
  const EMP = {
    sparkles: { im: 'spark', em: { rate: 14, life: 1.1, speed: 0.5, spread: 360, dir: 0, up: 0.9, grav: -0.4, rad: 0.35, s0: 0.25, s1: 0.04, o0: 1, o1: 0, c0: '#fff6b0', c1: '#ff9d2e', spin: 90, max: 20 } },
    embers: { im: 'glow', em: { rate: 12, life: 1.4, speed: 0.15, spread: 360, dir: 0, up: 1.4, grav: -0.5, rad: 0.3, s0: 0.22, s1: 0.03, o0: 1, o1: 0, c0: '#ffd24a', c1: '#ff3d00', spin: 0, max: 18 } },
    fountain: { im: 'dot', em: { rate: 20, life: 1.2, speed: 0.9, spread: 50, dir: 0, up: 2.8, grav: 3.5, rad: 0.1, s0: 0.2, s1: 0.1, o0: 1, o1: 0.2, c0: '#7fe6ff', c1: '#2b6dff', spin: 0, max: 24 } },
    snow: { im: 'dot', h0: 1.5, em: { rate: 8, life: 2.4, speed: 0.12, spread: 360, dir: 0, up: 0, grav: 0.4, rad: 0.45, s0: 0.12, s1: 0.1, o0: 1, o1: 0, c0: '#ffffff', c1: '', spin: 0, max: 20 } },
    hearts: { im: 'heart', em: { rate: 5, life: 1.8, speed: 0.15, spread: 360, dir: 0, up: 0.7, grav: -0.1, rad: 0.3, s0: 0.35, s1: 0.2, o0: 1, o1: 0, c0: '#ff5c8a', c1: '#ffb3c9', spin: 0, max: 10 } },
    burst: { im: 'star', em: { rate: 6, life: 0.8, speed: 1.6, spread: 360, dir: 0, up: 0.3, grav: 1.2, rad: 0, s0: 0.35, s1: 0.05, o0: 1, o1: 0, c0: '#ffffff', c1: '#ffd24a', spin: 240, max: 12 } },
    smoke: { im: 'glow', blend: 'normal', em: { rate: 7, life: 1.8, speed: 0.1, spread: 360, dir: 0, up: 0.5, grav: -0.1, rad: 0.2, s0: 0.2, s1: 0.8, o0: 0.55, o1: 0, c0: '#9aa0b4', c1: '#505468', spin: 20, max: 14 } },
  };
  const newEmit = (k, o) => { const P = EMP[k] || EMP.sparkles; return { ...LD, type: 'emit', mode: 'billboard', blend: P.blend || 'add', h0: P.h0 || 0, name: '', ...(o || {}), em: { ...FPFX.EMD, ...P.em }, preset: P.im, up: false, frames: 1, im: presetCanvasOne(P.im), key: 'k' + (++uid) }; };
  function emitPane(d, L) {
    const pane = el('div', 'fp-pane'), E = L.em, pg = el('div', 'fp-seg');
    Object.keys(EMP).forEach((k) => pg.append(btn(tr('fp.ep.' + k), '', () => { const n = newEmit(k, { delay: L.delay, name: L.name }); Object.assign(L, n, { key: L.key }); L.im = n.im; L.ver = (L.ver || 0) + 1; d.redraw(); })));
    const form = el('div', 'fp-lgrid'), rr = (key, lab, lo, hi, st, u) => { const r = el('div', 'fp-r'), w = el('div', 'fp-rng'), i = el('input'), o = el('output'); i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = E[key]; o.textContent = E[key] + u; i.oninput = () => { E[key] = +i.value; o.textContent = i.value + u; }; w.append(i, o); r.append(el('label', '', tr(lab)), w); return r; };
    form.append(rr('rate', 'fp.em.rate', 1, 40, 1, '/s'), rr('life', 'fp.em.life', 0.2, 3, 0.05, ' s'), rr('max', 'fp.em.max', 1, 24, 1, ''), rr('speed', 'fp.em.speed', 0, 4, 0.05, ''), rr('spread', 'fp.em.spread', 0, 360, 5, '°'), rr('dir', 'fp.em.dir', -180, 180, 5, '°'),
      rr('up', 'fp.em.up', -2, 4, 0.1, ''), rr('grav', 'fp.em.grav', -4, 4, 0.1, ''), rr('rad', 'fp.em.rad', 0, 1, 0.05, ''), rr('s0', 'fp.em.s0', 0.02, 1.5, 0.01, '×'), rr('s1', 'fp.em.s1', 0.02, 1.5, 0.01, '×'), rr('o0', 'fp.em.o0', 0, 1, 0.05, ''), rr('o1', 'fp.em.o1', 0, 1, 0.05, ''), rr('spin', 'fp.em.spin', -720, 720, 15, '°/s'));
    const h0 = el('div', 'fp-r'), hw = el('div', 'fp-rng'), hi = el('input'), ho = el('output'); hi.type = 'range'; hi.min = -0.5; hi.max = 3; hi.step = 0.05; hi.value = L.h0 || 0; ho.textContent = L.h0 || 0; hi.oninput = () => { L.h0 = +hi.value; ho.textContent = hi.value; }; hw.append(hi, ho); h0.append(el('label', '', tr('fp.em.h0')), hw); form.append(h0);
    const colr = (key, lab) => { const r = el('div', 'fp-r'), w = el('div', 'fp-tint'), ci = el('input'); ci.type = 'color'; ci.value = E[key] || '#ffffff'; ci.oninput = () => { E[key] = ci.value; }; w.append(ci, btn(tr('fp.noTint'), 'ghost', () => { E[key] = ''; ci.value = '#ffffff'; })); r.append(el('label', '', tr(lab)), w); return r; };
    pane.append(el('p', 'fp-hint', tr('fp.em.hint')), pg, form, colr('c0', 'fp.em.c0'), colr('c1', 'fp.em.c1')); return pane;
  }

  // ---------- tab: Tạo (tác giả) ----------
  const newDraft = () => ({ fp: { ...D, life: 5 }, layers: TEMPLATES.neon(), sel: 0, etab: 'look', name: '', desc: '', paid: false, price: 20, pv: { mode: 'walk', t: 0, play: true, speed: 1, auto: false, right: false, ...FPFX.VIEWS.d3 } });
  function notes() {
    const c = el('div', 'fp-notes'); c.append(el('h3', '', tr('fp.n.title')), el('p', 'fp-nl', tr('fp.n.lead')));
    for (const k of ['img', 'lay', 'anim', 'fx', 'param', 'rules', 'game', 'review', 'tips']) { const d = el('details'); if (k === 'img' || k === 'lay' || k === 'rules') d.open = true; d.append(el('summary', '', tr('fp.n.' + k + '.h'))); const ul = el('ul'); tr('fp.n.' + k + '.l').split('|').forEach((t) => ul.append(el('li', '', t.trim()))); d.append(ul); c.append(d); }
    return c;
  }
  function layerThumb(l, c) { const g = c.getContext('2d'); g.clearRect(0, 0, 32, 32); g.fillStyle = '#12131a'; g.fillRect(0, 0, 32, 32); const fr = l.frames || 1, col = FPFX.hx(l.type === 'emit' ? (l.em && l.em.c0) : l.tint) || [255, 255, 255], im = FPFX.tinted(l.im, (l.key || 'k') + ':' + (l.ver || 0), col[0], col[1], col[2]); g.drawImage(im, 0, 0, im.width / fr, im.height, 0, 0, 32, 32); }
  function bodyMake() {
    if (!draft) draft = newDraft(); const d = draft, p = d.fp, w = el('div', 'fp-make'), left = el('div', 'fp-col'), right = el('div', 'fp-col fp-sticky'); d.redraw = draw; tickHook = null; pvSync = null;
    const row = (lab, ...n) => { const r = el('div', 'fp-r'); r.append(el('label', '', tr(lab)), ...n); return r; };
    const seg = (key, opts, o = p) => { const s = el('div', 'fp-seg'); const sync = () => s.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(o[key]))); opts.forEach(([v, k]) => { const b = btn(tr(k), '', () => { o[key] = v; sync(); }); b.dataset.v = String(v); s.append(b); }); sync(); return s; };
    const range = (key, lo, hi, st, unit, ob = p) => { const r = el('div', 'fp-rng'), i = el('input'), o = el('output'); i.type = 'range'; i.min = lo; i.max = hi; i.step = st; i.value = ob[key]; o.textContent = ob[key] + unit; i.oninput = () => { ob[key] = +i.value; o.textContent = i.value + unit; }; r.append(i, o); return r; };
    if (d.sel >= d.layers.length) d.sel = d.layers.length - 1; const L = d.layers[d.sel], isE = L.type === 'emit';
    const B = window.FPUI && FPUI.box, isB = !!(B && B.isBox(L)), isM = L.type === 'model';
    const tabs = isB ? ['bx_motion', 'bx_visual', 'bx_extra', 'bx_tex', 'bx_pos'] : isM ? ['look', 'motion', 'bx_pos'] : isE ? ['look', 'parts', 'frames'] : ['look', 'motion', 'keys', 'frames']; if (!tabs.includes(d.etab)) d.etab = tabs[0];
    const pvb = previewBlock(d), thumbsC = [];
    const tpl = el('div', 'fp-tpls'); Object.keys(TEMPLATES).forEach((k) => tpl.append(btn(tr('fp.tpl.' + k), 'ghost', () => { d.layers = TEMPLATES[k](); d.sel = 0; d.pv.t = 0; draw(); })));
    const stack = el('div', 'fp-stack');
    d.layers.forEach((l, i) => {
      const c = el('canvas', 'fp-lth'); c.width = c.height = 32; layerThumb(l, c); thumbsC.push([l, c]);
      const it = el('div', 'fp-ly' + (i === d.sel ? ' on' : '')); it.onclick = () => { d.sel = i; draw(); };
      const nm = el('span', 'fp-lname', l.name || tr('fp.layer', { n: i + 1 })), bl = el('small', '', (l.type === 'model' ? tr('fpb.model') + ' · ' : l.type === 'emit' ? (l.em && l.em.v === 2 ? tr('fpb.box') : tr('fp.ty.emit')) + ' · ' : l.keys ? tr('fp.tb.keys') + ' · ' : '') + (l.frames > 1 ? l.frames + ' ' + tr('fp.fr.unit') + ' · ' : '') + (l.blend === 'add' ? tr('fp.bl.add') : tr('fp.bl.normal')));
      const ctl = el('div', 'fp-lctl'); const mk = (t, ti, fn, dis) => { const b = btn(t, 'fp-mini', (e) => { e.stopPropagation(); fn(); }); b.title = tr(ti); b.disabled = !!dis; return b; };
      ctl.append(mk(l.mute ? '◌' : '◉', 'fpb.mute', () => { l.mute = !l.mute; draw(); }),
        mk('↑', 'fp.up', () => { [d.layers[i - 1], d.layers[i]] = [d.layers[i], d.layers[i - 1]]; d.sel = i - 1; draw(); }, i === 0),
        mk('↓', 'fp.down', () => { [d.layers[i + 1], d.layers[i]] = [d.layers[i], d.layers[i + 1]]; d.sel = i + 1; draw(); }, i === d.layers.length - 1),
        mk('⧉', 'fp.dup', () => { if (d.layers.length >= LMAX()) return say(tr('rk.fpMax', { n: LMAX() }), true); const n = { ...l, key: 'k' + (++uid), keys: l.keys ? l.keys.map((k) => ({ ...k })) : null, em: l.em ? JSON.parse(JSON.stringify(l.em)) : null, seq: l.seq ? l.seq.slice() : null, undo: [], name: l.name ? (l.name + ' 2').slice(0, 20) : '' }; d.layers.splice(i + 1, 0, n); d.sel = i + 1; draw(); }),
        mk('✕', 'fp.del', () => { if (d.layers.length < 2) return say(tr('fp.min1'), true); d.layers.splice(i, 1); d.sel = Math.max(0, i - 1); draw(); }));
      const tx = el('div', 'fp-ltx'); tx.append(nm, bl); it.append(c, tx, ctl); stack.append(it);
    });
    const full = { thumb: () => thumbsC.forEach(([l, c]) => layerThumb(l, c)) };
    const addRow = el('div', 'fp-act');
    addRow.append(btn('+ ' + tr('fp.addLayer'), 'ghost', () => { if (d.layers.length >= LMAX()) return say(tr('rk.fpMax', { n: LMAX() }), true); d.layers.push(newLayer('glow', { tint: '#ffffff', blend: 'add' })); d.sel = d.layers.length - 1; draw(); }),
      btn('+ ' + tr('fp.addEmit'), 'ghost', () => { if (d.layers.length >= LMAX()) return say(tr('rk.fpMax', { n: LMAX() }), true); d.layers.push(newEmit('sparkles')); d.sel = d.layers.length - 1; d.etab = 'parts'; draw(); }));
    if (window.FPUI && FPUI.box) addRow.append(...FPUI.box.addButtons(d));
    const pg = el('div', 'fp-presets'); Object.keys(PRESETS).forEach((k) => { const b = btn('', 'fp-pb' + (!L.up && L.preset === k ? ' on' : ''), () => { L.preset = k; L.up = false; L.im = isE ? presetCanvasOne(k) : presetCanvas(k); L.frames = isE ? 1 : ANIM[k] || 1; L.seq = null; L.fsel = 0; L.ver = (L.ver || 0) + 1; L.key = 'k' + (++uid); draw(); }); b.append(presetCanvas(k)); b.title = tr('fp.s.' + k); pg.append(b); });
    const file = el('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp,image/gif'; file.hidden = true;
    file.onchange = async () => { const f = file.files && file.files[0]; file.value = ''; if (!f) return; try { L.upFrames = L.upFrames || 1; L.im = await toStrip(f, L.upFrames); L.frames = L.upFrames; L.seq = null; L.fsel = 0; L.up = true; L.ver = (L.ver || 0) + 1; L.key = 'k' + (++uid); draw(); say(tr('fp.imgOk')); } catch { say(tr('fp.imgBad'), true); } };
    const up = el('div', 'fp-upl'); up.append(btn(tr('fp.upload'), 'ghost', () => file.click()), file, el('small', '', L.up ? tr('fp.usingOwn') : tr('fp.usingPreset')));
    const col = (key) => { const w2 = el('div', 'fp-tint'), ci = el('input'); ci.type = 'color'; ci.value = L[key] || '#ffffff'; ci.oninput = () => { L[key] = ci.value; L.ver = L.ver || 0; full.thumb(); }; w2.append(ci, btn(tr('fp.noTint'), 'ghost', () => { L[key] = ''; ci.value = '#ffffff'; })); return w2; };
    const lr = (k, lab, lo, hi, st, u) => row(lab, range(k, lo, hi, st, u, L));
    const lname = el('input'); lname.maxLength = 20; lname.placeholder = tr('fp.layerName'); lname.value = L.name || ''; lname.oninput = () => { L.name = lname.value; const x = stack.querySelector('.fp-ly.on .fp-lname'); if (x) x.textContent = lname.value || tr('fp.layer', { n: d.sel + 1 }); };
    const fseg = el('div', 'fp-seg'); [1, 2, 3, 4, 6, 8, 12, 16].forEach((n) => fseg.append(btn(String(n), (L.upFrames || 1) === n ? 'on' : '', () => { L.upFrames = n; draw(); })));
    const typeSeg = el('div', 'fp-seg'); [['sprite', 'fp.ty.sprite'], ['emit', 'fp.ty.emit']].forEach(([v, k]) => typeSeg.append(btn(tr(k), (L.type || 'sprite') === v ? 'on' : '', () => { if ((L.type || 'sprite') === v) return; if (v === 'emit') Object.assign(L, newEmit('sparkles', { name: L.name, delay: L.delay }), { key: L.key }), L.ver++; else { L.type = 'sprite'; L.em = null; if (L.mode === 'billboard') L.mode = 'flat'; } d.etab = 'look'; draw(); })));
    // các tab của lớp đang chọn
    const tb = el('div', 'fp-seg fp-tabs'); tabs.forEach((k) => tb.append(btn(tr('fp.tb.' + k), d.etab === k ? 'on' : '', () => { d.etab = k; draw(); })));
    const pane = el('div', 'fp-pane');
    if (d.etab.startsWith('bx_')) pane.append(B.pane(d, L, full, d.etab));
    else if (isM && d.etab === 'look') pane.append(B.modelLook(d, L, full));
    else if (d.etab === 'look') {
      if (isE && B) pane.append(B.upgrade(d, L));
      pane.append(row('cm.name', lname), row('fp.type', typeSeg), row('fp.stamp', pg, up), row('fp.upFrames', fseg));
      if (!isE) pane.append(row('fp.tint', col('tint')), row('fp.tint2', col('tint2')));
      pane.append(row('fp.blend', seg('blend', [['normal', 'fp.bl.normal'], ['add', 'fp.bl.add']], L)), row('fp.mirror', seg('mirror', [[true, 'fp.alt.on'], [false, 'fp.alt.off']], L)), row('fp.mode', seg('mode', [['flat', 'fp.m.flat'], ['billboard', 'fp.m.billboard'], ['spin', 'fp.m.spin'], ['cross', 'fp.m.cross']], L)), el('p', 'fp-hint', tr('fp.modeHint')));
    } else if (d.etab === 'motion') {
      const mo = el('div', 'fp-lgrid'); mo.append(lr('h0', 'fp.l.h0', -0.5, 3, 0.05, ''), lr('h1', 'fp.l.h1', -0.5, 3, 0.05, ''), lr('size0', 'fp.l.size0', 0.1, 3, 0.05, '×'), lr('size1', 'fp.l.size1', 0.1, 3, 0.05, '×'), lr('op0', 'fp.l.op0', 0, 1, 0.05, ''), lr('op1', 'fp.l.op1', 0, 1, 0.05, ''),
        lr('ox', 'fp.l.ox', -1, 1, 0.05, ''), lr('oy', 'fp.l.oy', -1, 1, 0.05, ''), lr('rot', 'fp.l.rot', -180, 180, 5, '°'), lr('spin', 'fp.l.spin', -720, 720, 15, '°/s'), lr('pulse', 'fp.l.pulse', 0, 0.5, 0.02, ''), lr('flick', 'fp.l.flick', 0, 1, 0.05, ''), lr('delay', 'fp.l.delay', 0, 3, 0.1, ' s'));
      pane.append(L.keys ? el('p', 'fp-hint', tr('fp.k.override')) : el('p', 'fp-hint', tr('fp.k.rampHint')), mo);
    } else if (d.etab === 'keys') pane.append(keysPane(d, L, full));
    else if (d.etab === 'parts') { const dl = el('div', 'fp-lgrid'); dl.append(lr('delay', 'fp.l.delay', 0, 3, 0.1, ' s')); pane.append(emitPane(d, L), dl); }
    else { const fa = el('div', 'fp-lgrid'); fa.append(lr('fps', 'fp.l.fps', 1, 30, 1, ' fps'), row('fp.l.loop', seg('loop', [[true, 'fp.l.loopOn'], [false, 'fp.l.loopOff']], L))); pane.append(framesPane(d, L, full), fa); }
    left.append(el('h3', '', tr('fp.h.layers')), el('p', 'fp-hint', tr('fp.layersHint')), tpl, stack, addRow, el('h3', '', tr('fp.h.edit', { n: d.sel + 1 })), tb, pane, el('h3', '', tr('fp.h.move')),
      row('fp.size', range('size', 0.5, 2, 0.1, '×')), row('fp.gap', range('gap', 0.4, 1.6, 0.05, ' block')), row('fp.life', range('life', 1, 10, 0.5, ' s')), row('fp.op', range('op', 0.3, 1, 0.05, '')),
      row('fp.when', seg('when', [['walk', 'fp.w.walk'], ['sprint', 'fp.w.sprint'], ['all', 'fp.w.all']])),
      row('fp.alt', seg('alt', [[true, 'fp.alt.on'], [false, 'fp.alt.off']])), el('h3', '', tr('fp.h.fx')),
      row('fp.glow', seg('glow', [[0, 'fp.g0'], [1, 'fp.g1'], [2, 'fp.g2'], [3, 'fp.g3']])), row('fp.burst', seg('burst', ['none', 'spark', 'smoke', 'flame', 'heart', 'snow', 'bubble', 'note'].map((k) => [k, 'fp.b.' + k]))));
    // thông tin đăng
    const nm = el('input'); nm.maxLength = 30; nm.placeholder = tr('cm.namePh'); nm.value = d.name; nm.oninput = () => { d.name = nm.value; };
    const ds = el('input'); ds.maxLength = 120; ds.placeholder = tr('fp.descPh'); ds.value = d.desc; ds.oninput = () => { d.desc = ds.value; };
    const pr = el('input'); pr.type = 'number'; pr.min = lim.min; pr.max = lim.max; pr.value = d.price; pr.oninput = () => { d.price = +pr.value; };
    const priceRow = el('div', 'fp-pricing'); priceRow.append(seg2(d), pr, el('small', '', tr('fp.feeNote', { fee: 10, min: lim.min, max: lim.max })));
    pr.hidden = !d.paid; priceRow.lastChild.hidden = !d.paid;
    const post = btn(tr('fp.post'), 'solid', async () => { if (busy) return; busy = true; post.disabled = true; try {
      const lays = d.layers.map((l) => cleanLayer(l)); const big = lays.findIndex((l) => l.img.length > (l.type === 'model' ? 130000 : 38000)); if (big >= 0) { say(tr('fp.imgBig', { n: big + 1 }), true); busy = false; post.disabled = false; return; }
      const tex = lays[0].img; const shot = window.FPUI && FPUI.box ? (d.shot || await FPUI.box.capture(d)) : null; say(tr('fpb.sending'));
      await glory.cosmUpload({ name: d.name.trim(), desc: d.desc.trim(), slot: 'foot', paid: !!d.paid, price: d.paid ? Math.floor(+d.price) : 0, tex, fp: { ...p, tint: '', layers: lays }, ...(shot ? { hd: true, pv: shot.pv, th: shot.th } : {}) });
      draft = null; say(tr('fp.posted')); sub = 'mine'; await reload(); } catch (e) { say(errTxt(e), true); } busy = false; post.disabled = false; });
    left.append(el('h3', '', tr('fp.h.post')), row('cm.name', nm), row('cm.desc', ds), row('fp.price', priceRow), el('div', 'fp-act'));
    left.lastChild.append(post, btn(tr('fp.reset'), 'ghost', () => { draft = newDraft(); draw(); }));
    right.append(pvb, notes());
    w.append(left, right); w._stop = pvb._stop; return w;
  }
  // chỉ gửi các trường server hiểu (bỏ trạng thái chỉ dùng trong trình sửa)
  function cleanLayer(l) {
    const o = {}; for (const k of ['name', 'frames', 'fps', 'loop', 'mode', 'h0', 'h1', 'tint', 'tint2', 'blend', 'size0', 'size1', 'ox', 'oy', 'rot', 'spin', 'op0', 'op1', 'pulse', 'flick', 'delay', 'mirror', 'type']) o[k] = l[k];
    for (const k of ['bx', 'by', 'bz', 'rotY', 'bsc']) o[k] = +l[k] || (k === 'bsc' ? 1 : 0);
    o.cm = ['up', 'spin', 'rand'].includes(l.cm) ? l.cm : 'rand';
    o.px = !!l.px; o.cube = ['solid', 'glow', 'slime'].includes(l.cube) ? l.cube : '';
    o.gl = Math.max(0, Math.min(1, l.gl === undefined ? (l.blend === 'add' ? 0.55 : 0) : +l.gl || 0)); o.gs = Math.max(1, Math.min(4, +l.gs || 1.7)); o.gn = Math.max(1, Math.min(8, Math.round(+l.gn || 4)));
    o.type = l.type === 'model' ? 'model' : l.type === 'emit' ? 'emit' : 'sprite'; if (o.type === 'model') o.model = l.model; if (o.type === 'sprite' && l.keys && l.keys.length >= 2) o.keys = l.keys.map(({ t, size, op, rot, ox, oy, h, col, ease }) => ({ t, size, op, rot, ox, oy, h, col: col || '', ease })); if (l.seq && l.seq.length) o.seq = l.seq.slice(); if (o.type === 'emit') o.em = l.em && l.em.v === 2 ? FPFX.norm2(l.em) : { ...l.em };
    o.img = l.im.toDataURL('image/png'); return o;
  }
  function seg2(d) { const s = el('div', 'fp-seg'); const sync = () => s.querySelectorAll('button').forEach((b) => b.classList.toggle('on', (b.dataset.v === 'paid') === d.paid)); [['free', 'fp.free'], ['paid', 'fp.paid']].forEach(([v, k]) => { const b = btn(tr(k), '', () => { d.paid = v === 'paid'; draw(); }); b.dataset.v = v; s.append(b); }); sync(); return s; }
  // Ảnh bất kỳ → PNG nền trong suốt ≤ 32x32 (giữ tỉ lệ)
  function toStrip(f, n) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); }; im.onload = () => { URL.revokeObjectURL(u); const W = 32 * n, c = document.createElement('canvas'); c.width = W; c.height = 32; const g = c.getContext('2d'), k = Math.min(W / im.width, 32 / im.height), w = im.width * k, h = im.height * k; g.imageSmoothingEnabled = k < 1; g.drawImage(im, (W - w) / 2, (32 - h) / 2, w, h); ok(c); }; im.src = u; }); }
  function toStamp(f) { return new Promise((ok, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); }; im.onload = () => { URL.revokeObjectURL(u); const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), k = Math.min(32 / im.width, 32 / im.height), w = im.width * k, h = im.height * k; g.imageSmoothingEnabled = k < 1; g.drawImage(im, (32 - w) / 2, (32 - h) / 2, w, h); ok(c); }; im.src = u; }); }

  // ---------- khung chính ----------
  let stopMake = null;
  function draw() {
    if (!panel) return; if (stopMake) { stopMake(); stopMake = null; }
    const keepY = panel.scrollTop; const body = panel.querySelector('.fp-body'); body.replaceChildren();
    panel.querySelectorAll('.fp-sub button').forEach((b) => b.classList.toggle('on', b.dataset.k === sub));
    const n = sub === 'make' ? bodyMake() : sub === 'mine' ? bodyMine() : bodyShop(); if (n._stop) stopMake = n._stop; body.append(n); panel.scrollTop = keepY; paintMsg();
  }
  async function loadMarket() { try { market = await glory.cosmList({ slot: 'foot', sort, q, kind, saved: filt === 'saved', by: filt.startsWith('by:') ? filt.slice(3) : '' }); if (market.min) lim = { min: market.min, max: market.max || 5000 }; } catch (e) { market = { items: [], err: errTxt(e) }; } }
  async function loadMine() { try { const m = await glory.cosmMine(); mine = { ...m, foot: m.foot || { owned: [], uploads: [], equip: null } }; } catch {} }
  async function reload(soft) { try { SO = await glory.socialState(); } catch {} await Promise.all([loadMarket(), loadMine()]); if (panel) { paintBal(); draw(); } }
  const paintBal = () => { const b = panel && panel.querySelector('.fp-bal'); if (!b) return; b.replaceChildren(window.gsIcon ? window.gsIcon('shard', 18) : el('i', '', '◆'), el('b', '', fmt(shardBal()))); };
  async function open() {
    if (panel) panel.remove(); panel = el('section', 'fp-panel'); panel.id = 'fp-panel';
    const head = el('header', 'fp-head'), t = el('div'); t.append(el('h2', '', tr('fp.title')), el('p', '', tr('fp.sub')));
    const sb = el('nav', 'fp-sub'); [['shop', 'fp.t.shop'], ['mine', 'fp.t.mine'], ['make', 'fp.t.make']].forEach(([k, l]) => { const b = btn(tr(l), '', () => { sub = k; draw(); }); b.dataset.k = k; sb.append(b); });
    const bal = el('div', 'fp-bal'); head.append(t, sb, bal); panel.append(head, Object.assign(el('p', 'fp-msg'), { hidden: true }), el('div', 'fp-body'));
    mounting = true; const hd = page.querySelector('.cm-top'); (hd ? hd.after.bind(hd) : page.append.bind(page))(panel); page.classList.add('fp-open'); mounting = false; setTab(); await reload();
  }
  let mounting = false;
  function setTab() { const b = page.querySelector('.fp-tab'); if (b) b.classList.toggle('on', page.classList.contains('fp-open')); }
  function ensureTab() {
    if (mounting) return;
    if (page.classList.contains('fp-open') && !page.querySelector('#fp-panel')) { page.classList.remove('fp-open'); if (stopMake) { stopMake(); stopMake = null; } panel = null; }
    const tabs = page.querySelector('.cm-tabs'); if (tabs && !tabs.querySelector('.fp-tab')) { const b = btn('', 'fp-tab', open); b.append(iconFoot(15), document.createTextNode(' ' + tr('fp.tab'))); tabs.append(b); }
    setTab();
  }
  window.FPUI = { el, btn, say, errTxt, fmt, tr: (k, a) => tr(k, a), LD, D, newLayer, cleanLayer, PRESETS, ANIM, presetCanvas, presetCanvasOne, toStrip, framesPane, loadImg, thumb, full, tags, priceEl, previewBlock, iconFoot, buy, equip, draw, reload, loadMarket, clamp,
    draft: () => draft, newDraft: () => { draft = newDraft(); }, uidKey: () => 'k' + (++uid),
    S: { get market() { return market; }, get mine() { return mine; }, get sort() { return sort; }, set sort(v) { sort = v; }, get kind() { return kind; }, set kind(v) { kind = v; }, get q() { return q; }, set q(v) { q = v; }, get sub() { return sub; }, set sub(v) { sub = v; }, get panel() { return panel; }, get SO() { return SO; }, get filt() { return filt; }, set filt(v) { filt = v; } } };
  ['i18n-fpbox.js', 'footprint-box.js'].reduce((p, f) => p.then(() => new Promise((ok) => { const s = document.createElement('script'); s.src = f; s.onload = s.onerror = ok; document.head.append(s); })), Promise.resolve()).then(() => { if (panel && page.contains(panel)) draw(); });
  new MutationObserver(ensureTab).observe(page, { childList: true, subtree: true }); ensureTab();
  if (typeof langHooks !== 'undefined') langHooks.push(() => { const b = page.querySelector('.fp-tab'); if (b) b.lastChild.textContent = ' ' + tr('fp.tab'); if (panel && page.contains(panel)) { const h = panel.querySelector('.fp-head'); panel.querySelector('h2').textContent = tr('fp.title'); h.querySelector('p').textContent = tr('fp.sub'); const ks = ['fp.t.shop', 'fp.t.mine', 'fp.t.make']; panel.querySelectorAll('.fp-sub button').forEach((x, i) => { x.textContent = tr(ks[i]); }); draw(); } });
})();
