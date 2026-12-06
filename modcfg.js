// Trang "Cài đặt mod": chỉnh mọi tuỳ chọn của mod Glory + nền động ngay trong launcher (thay cho menu trong game).
(() => {
  'use strict';
  const modsBtn = document.querySelector('[data-nav="mods"]'), modsPage = document.getElementById('page-mods');
  if (!modsBtn || !modsPage || document.getElementById('page-modcfg') || typeof I18N === 'undefined' || !window.glory || !glory.modcfgGet) return;
  if (!document.querySelector('link[href="modcfg.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'modcfg.css'; document.head.append(l); }
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const tr = (k, v) => I18N.tr(k, v);

  I18N.extend('en', {
    'mc.nav': 'Mod settings', 'mc.title': 'Mod settings', 'mc.sub': 'Every option of the Glory mod lives here. Changes apply right away, even while the game is running.',
    'mc.search': 'Search any setting…', 'mc.bg': 'Animated background', 'mc.reset': 'Reset to default', 'mc.on': '{n} on', 'mc.need': 'Turn on “{n}” first', 'mc.none': 'Nothing matches “{q}”.',
    'mc.results': 'Search results', 'mc.loadErr': 'Could not read the mod settings.', 'mc.saved': 'Saved', 'mc.resetDone': 'Reset to default',
    'mc.bg.title': 'Animated menu background', 'mc.bg.sub': 'Shown behind the game menus (title screen, worlds, servers, options). Pick a picture, GIF or video.',
    'mc.bg.show': 'Show it in game', 'mc.bg.preview': 'Preview', 'mc.bg.none': 'No background selected', 'mc.bg.dim': 'Darkness', 'mc.bg.speed': 'Speed', 'mc.bg.vol': 'Volume', 'mc.bg.accent': 'Accent colour', 'mc.bg.glow': 'Glow',
    'mc.bg.lib': 'Your backgrounds', 'mc.bg.add': 'Add picture / GIF / video', 'mc.bg.folder': 'Open folder', 'mc.bg.off': 'No background', 'mc.bg.addTile': 'Add file', 'mc.bg.del': 'Delete “{n}”?',
    'mc.bg.note': 'Videos are converted once when you press PLAY, so the first launch after adding a video can take a little longer. Max 300 MB per file.', 'mc.bg.big': 'Some files were skipped (over 300 MB).',
    'mc.bg.s1': 'Press “Add file” and choose a picture, GIF or video from your computer.', 'mc.bg.s2': 'Click it in the list. The preview on the left shows how it will look.', 'mc.bg.s3': 'Open the game. The background appears behind the menus, no restart of the launcher needed.',
    'mc.bg.image': 'IMAGE', 'mc.bg.gif': 'GIF', 'mc.bg.video': 'VIDEO',
    'mc.cat.Combat': 'Combat', 'mc.cat.HUD': 'HUD', 'mc.cat.Visual': 'Visual', 'mc.cat.Items': 'Item size', 'mc.cat.Crosshair': 'Crosshair', 'mc.cat.Particles': 'Particles', 'mc.cat.Sound': 'Sound', 'mc.cat.FPS Boost': 'FPS boost', 'mc.cat.Sodium': 'Sodium', 'mc.cat.Lithium': 'Lithium', 'mc.cat.Mods': 'Built-in mods', 'mc.cat.Misc': 'Misc', 'mc.cat.Cheat Indicator': 'Cheat indicator'
  });
  I18N.extend('vi', {
    'mc.nav': 'Cài đặt mod', 'mc.title': 'Cài đặt mod', 'mc.sub': 'Mọi tuỳ chọn của mod Glory nằm ở đây. Chỉnh xong có hiệu lực ngay, kể cả khi game đang chạy.',
    'mc.search': 'Tìm một cài đặt bất kỳ…', 'mc.bg': 'Nền động', 'mc.reset': 'Về mặc định', 'mc.on': '{n} đang bật', 'mc.need': 'Hãy bật “{n}” trước', 'mc.none': 'Không có cài đặt nào khớp “{q}”.',
    'mc.results': 'Kết quả tìm kiếm', 'mc.loadErr': 'Không đọc được cài đặt mod.', 'mc.saved': 'Đã lưu', 'mc.resetDone': 'Đã về mặc định',
    'mc.bg.title': 'Nền động của menu game', 'mc.bg.sub': 'Hiện phía sau các menu của game (màn hình chính, chọn thế giới, server, tùy chọn). Chọn ảnh, GIF hoặc video.',
    'mc.bg.show': 'Hiện nền này trong game', 'mc.bg.preview': 'Xem trước', 'mc.bg.none': 'Chưa chọn nền nào', 'mc.bg.dim': 'Độ tối', 'mc.bg.speed': 'Tốc độ', 'mc.bg.vol': 'Âm lượng', 'mc.bg.accent': 'Màu nhấn', 'mc.bg.glow': 'Phát sáng',
    'mc.bg.lib': 'Nền của bạn', 'mc.bg.add': 'Thêm ảnh / GIF / video', 'mc.bg.folder': 'Mở thư mục', 'mc.bg.off': 'Không dùng nền', 'mc.bg.addTile': 'Thêm tệp', 'mc.bg.del': 'Xóa “{n}”?',
    'mc.bg.note': 'Video được chuyển đổi 1 lần khi bạn bấm CHƠI NGAY, nên lần mở game đầu sau khi thêm video có thể lâu hơn một chút. Tối đa 300 MB mỗi tệp.', 'mc.bg.big': 'Một số tệp bị bỏ qua (nặng hơn 300 MB).',
    'mc.bg.s1': 'Bấm “Thêm tệp” rồi chọn ảnh, GIF hoặc video từ máy của bạn.', 'mc.bg.s2': 'Bấm vào nền đó trong danh sách. Khung xem trước bên trái cho thấy nó sẽ trông thế nào.', 'mc.bg.s3': 'Mở game. Nền hiện phía sau các menu; không cần mở lại launcher.',
    'mc.bg.image': 'ẢNH', 'mc.bg.gif': 'GIF', 'mc.bg.video': 'VIDEO',
    'mc.cat.Combat': 'Chiến đấu', 'mc.cat.HUD': 'Hiển thị (HUD)', 'mc.cat.Visual': 'Hình ảnh', 'mc.cat.Items': 'Cỡ vật phẩm', 'mc.cat.Crosshair': 'Tâm ngắm', 'mc.cat.Particles': 'Hạt hiệu ứng', 'mc.cat.Sound': 'Âm thanh', 'mc.cat.FPS Boost': 'Tăng FPS', 'mc.cat.Sodium': 'Sodium', 'mc.cat.Lithium': 'Lithium', 'mc.cat.Mods': 'Mod tích hợp', 'mc.cat.Misc': 'Khác', 'mc.cat.Cheat Indicator': 'Phát hiện hack'
  });

  const page = el('section', 'pad mc'); page.id = 'page-modcfg'; page.hidden = true; modsPage.parentNode.append(page);
  if (typeof pages !== 'undefined' && !pages.includes('modcfg')) pages.push('modcfg');
  const nb = modsBtn.cloneNode(true); nb.dataset.nav = 'modcfg'; nb.classList.remove('on'); nb.dataset.i18n = 'mc.nav'; nb.textContent = ''; nb.onclick = () => go('modcfg'); modsBtn.after(nb);
  I18N.apply();
  const og = window.go; window.go = (p) => { og(p); if (p === 'modcfg') setTimeout(open); };

  const ORDER = ['Combat', 'HUD', 'Visual', 'Crosshair', 'Items', 'Particles', 'Sound', 'FPS Boost', 'Misc', 'Mods', 'Cheat Indicator', 'Sodium', 'Lithium'];
  const ACC = [0xFFBE28, 0xF2F2F5, 0xFF5555, 0xFF9933, 0x8BFF4D, 0x55E6FF, 0x5599FF, 0xB07CFF, 0xFF77DD];
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const BGMOD = 'Glory Main Menu';
  let MODS = [], BYN = new Map(), V = {}, view = 'bg', q = '', loaded = false, B = null, parents = new Set();
  const pend = {}; let flushT = 0, bgT = 0, toastT = 0;
  const catLbl = (c) => { const k = 'mc.cat.' + c, t = tr(k); return t === k ? c : t; };
  const toast = (t) => { let n = page.querySelector('.mc-toast'); if (!n) { n = el('div', 'mc-toast'); page.append(n); } n.textContent = t; n.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove('on'), 1800); };

  const cur = (m) => { const o = V[m.n] || {}; return { enabled: o.enabled != null ? o.enabled : m.on, value: o.value != null ? o.value : m.v, index: o.index != null ? o.index : (m.i || 0) }; };
  const isOn = (name) => { const m = BYN.get(name); return m ? cur(m).enabled : true; };
  const locked = (m) => (m.rq && !isOn(m.rq)) || (m.rqo && isOn(m.rqo));
  function put(m, patch) {
    V[m.n] = { ...cur(m), ...patch };
    pend[m.n] = { ...(pend[m.n] || {}), ...patch };
    clearTimeout(flushT); flushT = setTimeout(flush, 280);
  }
  async function flush() {
    const p = { ...pend }; for (const k of Object.keys(pend)) delete pend[k];
    if (!Object.keys(p).length) return;
    try { await glory.modcfgSet(p); } catch {}
  }
  const visible = (m) => !(m.btn && m.o == null && m.v == null);

  function card(m) {
    const c = cur(m), lk = locked(m), switchable = !m.ns && m.o == null && m.v == null ? true : !m.ns;
    const d = el('div', 'mc-c' + (c.enabled && !m.ns ? ' on' : '') + (lk ? ' mc-lk' : ''));
    const r1 = el('div', 'mc-r1'); r1.append(el('b', '', m.n));
    if (!m.ns) {
      const sw = btn('', 'mc-sw' + (c.enabled ? ' on' : ''), () => {
        const v = !cur(m).enabled; put(m, { enabled: v }); sw.classList.toggle('on', v); d.classList.toggle('on', v);
        if (parents.has(m.n)) renderMain(true);
        else updateSide();
      });
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(c.enabled)); sw.setAttribute('aria-label', m.n); r1.append(sw);
    }
    d.append(r1);
    if (m.d) d.append(el('p', '', m.d));
    if (lk) d.append(el('div', 'mc-need', tr('mc.need', { n: m.rq || m.rqo })));
    if (m.v != null) {
      const row = el('div', 'mc-ctl'), rg = el('input', 'mc-rg'), val = el('span', 'mc-val');
      rg.type = 'range'; rg.min = m.min; rg.max = m.max; rg.step = (Number.isInteger(m.min) && Number.isInteger(m.max)) ? 1 : 0.1; rg.value = c.value; rg.setAttribute('aria-label', m.n);
      const show = () => { const pc = (rg.value - m.min) / ((m.max - m.min) || 1) * 100; rg.style.setProperty('--p', pc + '%'); val.textContent = rg.value + (m.u != null ? m.u : '%'); };
      rg.oninput = () => { show(); put(m, { value: Number(rg.value) }); };
      show(); row.append(rg, val); d.append(row);
    }
    if (m.o) {
      const row = el('div', 'mc-ctl');
      if (m.o.length <= 4) {
        const seg = el('div', 'mc-seg');
        m.o.forEach((o, i) => seg.append(btn(o, i === c.index ? 'on' : '', () => { put(m, { index: i }); seg.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i)); })));
        row.append(seg);
      } else {
        const sel = el('select', 'mc-sel'); m.o.forEach((o, i) => { const op = el('option', '', o); op.value = i; sel.append(op); });
        sel.value = c.index; sel.onchange = () => put(m, { index: Number(sel.value) }); sel.setAttribute('aria-label', m.n); row.append(sel);
      }
      d.append(row);
    }
    return d;
  }

  const side = el('aside', 'mc-side'), main = el('div', 'mc-main');
  const catList = () => ORDER.filter((c) => MODS.some((m) => m.c === c && visible(m))).concat([...new Set(MODS.map((m) => m.c))].filter((c) => !ORDER.includes(c)));
  function updateSide() {
    side.textContent = '';
    const b0 = btn('', 'mc-bgbtn' + (view === 'bg' && !q ? ' on' : ''), () => { view = 'bg'; q = ''; search.value = ''; updateSide(); renderMain(); });
    b0.append(el('span', '', '🎬  ' + tr('mc.bg'))); side.append(b0, el('hr'));
    for (const c of catList()) {
      const list = MODS.filter((m) => m.c === c && visible(m));
      const onN = list.filter((m) => !m.ns && cur(m).enabled).length;
      const b = btn('', view === c && !q ? 'on' : '', () => { view = c; q = ''; search.value = ''; updateSide(); renderMain(); main.scrollTop = 0; });
      b.append(el('span', '', catLbl(c)), el('em', '', String(onN)));
      b.title = tr('mc.on', { n: onN });
      side.append(b);
    }
  }
  const head = el('div', 'mc-head'), hd = el('div'); hd.append(el('h2', '', tr('mc.title')), el('p', 'hint', tr('mc.sub')));
  const search = el('input', 'mc-q'); search.type = 'search'; search.placeholder = tr('mc.search'); search.setAttribute('aria-label', tr('mc.search'));
  search.oninput = () => { q = search.value.trim(); updateSide(); renderMain(); main.scrollTop = 0; };
  head.append(hd, search);
  const body = el('div', 'mc-body'); body.append(side, main);
  page.append(head, body);
  const retitle = () => { hd.firstChild.textContent = tr('mc.title'); hd.lastChild.textContent = tr('mc.sub'); search.placeholder = tr('mc.search'); };

  function renderMain(keep) {
    const top = main.scrollTop; main.textContent = '';
    if (!loaded) { main.append(el('div', 'mc-empty', tr('mc.loadErr'))); return; }
    if (view === 'bg' && !q) { renderBg(); return; }
    let list, title;
    if (q) { const k = q.toLowerCase(); list = MODS.filter((m) => visible(m) && (m.n.toLowerCase().includes(k) || (m.d || '').toLowerCase().includes(k))); title = tr('mc.results'); }
    else { list = MODS.filter((m) => m.c === view && visible(m)); title = catLbl(view); }
    const bar = el('div', 'mc-bar'), h = el('h3', '', title); bar.append(h, el('small', '', list.length + ''));
    if (!q) bar.append(btn(tr('mc.reset'), '', () => { for (const m of list) { delete V[m.n]; } glory.modcfgReset(list.map((m) => m.n)).then(() => toast(tr('mc.resetDone'))); renderMain(true); updateSide(); }));
    main.append(bar);
    const grid = el('div', 'mc-grid'); main.append(grid);
    if (!list.length) grid.append(el('div', 'mc-empty', tr('mc.none', { q })));
    let sec = null;
    for (const m of list) {
      if (!q && m.s && m.s !== sec) { grid.append(el('div', 'mc-sec', m.s)); }
      sec = q ? null : (m.s || null);
      grid.append(card(m));
    }
    if (keep) main.scrollTop = top;
  }

  // ---------- nền động ----------
  const thumbs = new Map();
  async function thumb(name) { if (thumbs.has(name)) return thumbs.get(name); let t = null; try { t = await glory.modcfgBgThumb(name); } catch {} thumbs.set(name, t); return t; }
  function setBg(p) {
    B = { ...B, ...p }; clearTimeout(bgT);
    bgT = setTimeout(async () => { try { const r = await glory.modcfgBgSet(p); if (r && r.files) B.files = r.files; } catch {} }, 250);
  }
  async function bgNow(p) { try { const r = await glory.modcfgBgSet(p); B = r; } catch {} renderMain(true); }
  function renderBg() {
    const wrap = el('div', 'mc-bg'), L = el('div', 'mc-bgl'), R = el('div', 'mc-bgr');
    const t = el('div'); t.append(el('h3', '', tr('mc.bg.title')), el('p', 'mc-note', tr('mc.bg.sub'))); t.firstChild.classList.add('mc-h3'); L.append(t);
    const show = BYN.get(BGMOD);
    if (show) {
      const row = el('div', 'mc-row'), sw = btn('', 'mc-sw' + (cur(show).enabled ? ' on' : ''), () => { const v = !cur(show).enabled; put(show, { enabled: v }); sw.classList.toggle('on', v); });
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-label', tr('mc.bg.show')); row.append(sw, el('b', '', tr('mc.bg.show'))); row.lastChild.style.width = 'auto'; L.append(row);
    }
    const pv = el('div', 'mc-pv'), dim = el('i'), lab = el('span'), mock = el('div', 'mc-mock');
    mock.append(el('u'), el('u', 'a'), el('u'));
    pv.append(dim, mock, lab); L.append(pv);
    const paint = () => {
      const f = (B.files || []).find((x) => x.name === B.bg);
      dim.style.opacity = String((B.dim || 0) / 100); pv.style.setProperty('--ac', hex(ACC[B.accent] || ACC[0]));
      lab.textContent = !B.bg ? tr('mc.bg.none') : (f && f.kind === 'video' ? f.name : '');
      mock.hidden = !B.bg;
      if (!B.bg || !f) { pv.style.backgroundImage = ''; return; }
      thumb(f.name).then((u) => { if (B.bg === f.name) pv.style.backgroundImage = u ? 'url("' + u + '")' : ''; });
    };
    const slider = (key, lbl, min, max, unit) => {
      const row = el('div', 'mc-row'), rg = el('input', 'mc-rg'), val = el('small');
      rg.type = 'range'; rg.min = min; rg.max = max; rg.step = 1; rg.value = B[key]; rg.setAttribute('aria-label', lbl);
      const upd = () => { rg.style.setProperty('--p', (rg.value - min) / (max - min) * 100 + '%'); val.textContent = rg.value + unit; };
      rg.oninput = () => { upd(); setBg({ [key]: Number(rg.value) }); paint(); };
      upd(); row.append(el('b', '', lbl), rg, val); return row;
    };
    L.append(slider('dim', tr('mc.bg.dim'), 0, 90, '%'), slider('speed', tr('mc.bg.speed'), 25, 200, '%'), slider('vol', tr('mc.bg.vol'), 0, 100, '%'));
    const ar = el('div', 'mc-row'); ar.append(el('b', '', tr('mc.bg.accent')));
    const acc = el('div', 'mc-acc');
    ACC.forEach((c, i) => { const b = btn('', i === B.accent ? 'on' : '', () => { setBg({ accent: i }); acc.querySelectorAll('button').forEach((x, j) => x.classList.toggle('on', j === i)); paint(); }); b.style.setProperty('--c', hex(c)); b.setAttribute('aria-label', hex(c)); acc.append(b); });
    ar.append(acc); L.append(ar);
    const gr = el('div', 'mc-row'), gsw = btn('', 'mc-sw' + (B.glow ? ' on' : ''), () => { const v = !B.glow; setBg({ glow: v }); gsw.classList.toggle('on', v); });
    gsw.setAttribute('role', 'switch'); gsw.setAttribute('aria-label', tr('mc.bg.glow')); gr.append(el('b', '', tr('mc.bg.glow')), gsw); L.append(gr);
    L.append(el('p', 'mc-note', tr('mc.bg.note')));
    paint();

    const rh = el('div', 'mc-row'); rh.append(el('h3', 'mc-h3', tr('mc.bg.lib')));
    rh.firstChild.style.flex = '1';
    rh.append(btn(tr('mc.bg.folder'), '', () => glory.modcfgOpenFolder()));
    R.append(rh);
    const lib = el('div', 'mc-lib');
    const add = btn('', 'mc-t add', async () => { const r = await glory.modcfgBgAdd().catch(() => null); if (r && !r.canceled) { B = { ...B, ...r }; if (r.tooBig) toast(tr('mc.bg.big')); renderMain(true); } });
    const ath = el('div', 'mc-th', '+'); add.append(ath, el('div', 'mc-tn', tr('mc.bg.addTile'))); add.title = tr('mc.bg.add');
    const none = btn('', 'mc-t' + (!B.bg ? ' on' : ''), () => bgNow({ bg: '' })); none.append(el('div', 'mc-th ph', '∅'), el('div', 'mc-tn', tr('mc.bg.off')));
    lib.append(add, none);
    for (const f of B.files || []) {
      const t2 = btn('', 'mc-t' + (B.bg === f.name ? ' on' : ''), () => bgNow({ bg: f.name }));
      const th = el('div', 'mc-th ph', f.kind === 'video' ? '▶' : ''); t2.append(th, el('div', 'mc-tn', f.name), el('span', 'mc-tk', tr('mc.bg.' + f.kind)));
      const x = el('span', 'mc-tx', '×'); x.setAttribute('role', 'button'); x.setAttribute('aria-label', tr('mc.bg.del', { n: f.name }));
      x.onclick = async (e) => { e.stopPropagation(); if (!confirm(tr('mc.bg.del', { n: f.name }))) return; thumbs.delete(f.name); try { B = await glory.modcfgBgDel(f.name); } catch {} renderMain(true); };
      t2.append(x); lib.append(t2);
      if (f.kind !== 'video') thumb(f.name).then((u) => { if (u) { th.style.backgroundImage = 'url("' + u + '")'; th.classList.remove('ph'); } });
    }
    R.append(lib);
    const steps = el('div', 'mc-steps'); [1, 2, 3].forEach((n) => { const r = el('div'); r.append(el('i', '', String(n)), el('span', '', tr('mc.bg.s' + n))); steps.append(r); }); R.append(steps);
    wrap.append(L, R); main.append(wrap);
  }

  async function open() {
    retitle();
    try {
      const [man, got, bg] = await Promise.all([MODS.length ? Promise.resolve(null) : glory.modcfgManifest(), glory.modcfgGet(), glory.modcfgBgGet()]);
      if (man) { MODS = (man.mods || []).filter((m, i, a) => a.findIndex((x) => x.n === m.n) === i); BYN = new Map(MODS.map((m) => [m.n, m])); parents = new Set(MODS.flatMap((m) => [m.rq, m.rqo]).filter(Boolean)); }
      V = (got && got.values) || {}; B = bg; loaded = MODS.length > 0;
    } catch { loaded = false; }
    updateSide(); renderMain();
  }
  window.addEventListener('beforeunload', () => { clearTimeout(flushT); flush(); });
})();
