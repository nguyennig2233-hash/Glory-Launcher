// Trang Mods: duyệt / cài từ Modrinth hoặc CurseForge, quản lý mod đã cài, nhập API key.
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const page = $('#page-mods'), grid = $('#mx-grid'), stateBox = $('#mx-state'), sentinel = $('#mx-sentinel');
  const SRC = ['modrinth', 'curseforge'];
  const TYPES = ['mod', 'modpack', 'shader', 'resourcepack'], DIR = { mod: 'mods', modpack: 'mods', shader: 'shaderpacks', resourcepack: 'resourcepacks' };   // loại nội dung: mod / shader / resource pack
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const I = {   // biểu tượng nhỏ (chuỗi tĩnh, không có dữ liệu người dùng)
    dl: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 11l5 5 5-5M5 20h14"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    spin: '<svg class="sp" viewBox="0 0 24 24"><path d="M12 3a9 9 0 019 9" /></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/></svg>',
    box: '<svg viewBox="0 0 24 24"><path d="M12 2l9 5v10l-9 5-9-5V7zM12 12l9-5M12 12v10M12 12L3 7"/></svg>',
    wifi: '<svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  };
  const html = (e, s) => { e.innerHTML = s; return e; };
  const fmtSize = (b) => (b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : (b / 1048576).toFixed(1) + ' MB');

  const M = { src: SRC.includes(ls.get('glory.mods.src')) ? ls.get('glory.mods.src') : 'modrinth', type: TYPES.includes(ls.get('glory.mods.type')) ? ls.get('glory.mods.type') : 'mod', tab: 'browse', q: '', sort: 'downloads', sortTouched: false, cat: '', page: 0, items: [], more: false, loading: false, seq: 0,
    cats: {}, installed: [], upd: {}, status: { modrinth: true, curseforge: true }, total: 0, busy: new Set(), ctxKey: '', btns: new Set(), drawer: null };
  const cx = () => ({ v: S.settings.version, l: S.settings.loader || 'fabric' });
  const tname = (t) => tr('mx.type.' + t);
  const nf = () => new Intl.NumberFormat(I18N.getLang() === 'vi' ? 'vi-VN' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 });

  function ago(d) {
    const t = Date.parse(d); if (!t) return '';
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 90) return tr('mx.ago.now'); if (s < 3600) return tr('mx.ago.min', { n: Math.round(s / 60) });
    if (s < 86400) return tr('mx.ago.h', { n: Math.round(s / 3600) }); if (s < 2592000) return tr('mx.ago.d', { n: Math.round(s / 86400) });
    if (s < 31536000) return tr('mx.ago.mo', { n: Math.round(s / 2592000) }); return tr('mx.ago.y', { n: Math.round(s / 31536000) });
  }
  function errMsg(e) {
    const m = /^E:([a-z]+)(?::(.*))?$/.exec(clean(e));
    return m ? tr('mx.e.' + m[1], { x: m[2] || '' }) : tr('mx.e.other');
  }
  const errCode = (e) => ((/^E:([a-z]+)/.exec(clean(e))) || [])[1] || 'other';

  let toastT = 0;
  function toast(t, bad) {
    const e = $('#mx-toast'); e.textContent = t; e.hidden = false; e.style.background = bad ? 'linear-gradient(180deg,#ff8a7e,#ff6b5e)' : ''; e.style.color = bad ? '#2b0805' : '';
    e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => (e.hidden = true), 3200);
  }

  // ---------- Nền trang trí ----------
  const cubes = $('#mx-cubes');
  for (let i = 0; i < 14; i++) { const c = el('i'); c.style.cssText = `--l:${Math.round(Math.random() * 96)}%;--s:${8 + Math.round(Math.random() * 16)}px;--d:${14 + Math.round(Math.random() * 16)}s;--dl:-${Math.round(Math.random() * 24)}s`; cubes.append(c); }

  // ---------- Nguồn + tab ----------
  function placeInk() {
    const b = page.querySelector('#mx-tabs button.on'), ink = page.querySelector('.mx-ink'); if (!b) return;
    ink.style.setProperty('--x', b.offsetLeft + 'px'); ink.style.setProperty('--w', b.offsetWidth + 'px');
  }
  const swap = (node) => { node.classList.remove('swap'); void node.offsetWidth; node.classList.add('swap'); };
  function setSrc(s, first) {
    M.src = s; ls.set('glory.mods.src', s); page.dataset.src = s;
    page.querySelectorAll('#srcsw button').forEach((b) => { const on = b.dataset.src === s; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    M.cat = ''; M.items = []; grid.replaceChildren(); M.btns.clear();
    if (!first) swap($(M.tab === 'browse' ? '#mx-browse' : '#mx-installed'));
    heroSrc(); loadCats(); if (M.tab === 'browse') load(true);
  }
  function setTab(t) {
    M.tab = t;
    page.querySelectorAll('#mx-tabs button').forEach((b) => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $('#mx-browse').hidden = t !== 'browse'; $('#mx-installed').hidden = t !== 'installed';
    swap($(t === 'browse' ? '#mx-browse' : '#mx-installed'));
    placeInk();
    if (t === 'browse' && !M.items.length && !M.loading) load(true);
    if (t === 'installed') loadInstalled();
  }
  page.querySelectorAll('#srcsw button').forEach((b) => (b.onclick = () => { if (M.src !== b.dataset.src) setSrc(b.dataset.src); }));
  page.querySelectorAll('#mx-tabs button').forEach((b) => (b.onclick = () => setTab(b.dataset.t)));
  $('#mx-change').onclick = () => $('#ver-btn').click();
  addEventListener('resize', () => { if (!page.hidden) placeInk(); });

  function ctxLabel() { const c = cx(); $('#mx-ctx').textContent = tr('mx.ctx', { l: tr('ld.' + c.l), v: c.v }); }

  // ---------- Danh mục + sắp xếp ----------
  function buildSort() {
    const sel = $('#mx-sort'); sel.replaceChildren();
    for (const k of ['downloads', 'relevance', 'updated', 'newest', 'follows']) { const o = el('option', '', tr('mx.sort.' + k)); o.value = k; sel.append(o); }
    sel.value = M.sort;
  }
  const catKey = () => `${M.src}:${M.type}`;
  async function loadCats() {
    const k = catKey();
    if (!M.cats[k]) { try { M.cats[k] = (await glory.modsCategories(M.src, M.type)).slice(0, 18); } catch { M.cats[k] = null; } }
    if (k === catKey()) renderCats();
  }
  // Một hàng chip duy nhất: [Mods | Shaders | Resource Packs] | Tất cả + danh mục của loại đang chọn
  function renderCats() {
    const box = $('#mx-cats'); box.replaceChildren();
    TYPES.forEach((t, i) => {
      const b = el('button', 'ty' + (M.type === t ? ' on' : ''), tname(t)); b.type = 'button'; b.dataset.type = t; b.style.setProperty('--i', i);
      b.onclick = () => setType(t); box.append(b);
    });
    const list = M.cats[catKey()]; if (!list || !list.length) return;
    box.append(el('i', 'sep'));
    const mk = (id, name, i) => { const b = el('button', M.cat === id ? 'on' : '', name); b.type = 'button'; b.style.setProperty('--i', i + TYPES.length); b.onclick = () => { M.cat = id; renderCats(); load(true); }; box.append(b); };
    mk('', tr('mx.cat.all'), 0); list.forEach((c, i) => mk(c.id, c.name.replace(/-/g, ' '), i + 1));
  }
  function typeUI() {
    $('#mx-q').placeholder = tr('mx.search.' + M.type);
    $('#mx-addjar').textContent = tr('mx.add.' + M.type); $('#mx-openmods').textContent = tr('mx.open.' + M.type);
    $('#mx-drawer').setAttribute('aria-label', tname(M.type));
  }
  function setType(t) {
    if (M.type === t) return;
    M.type = t; ls.set('glory.mods.type', t); M.cat = ''; M.items = []; grid.replaceChildren(); M.btns.clear();
    typeUI(); renderCats(); loadCats(); load(true);
  }
  $('#mx-sort').onchange = (e) => { M.sort = e.target.value; M.sortTouched = true; load(true); };
  let qT = 0;
  $('#mx-q').oninput = (e) => {
    clearTimeout(qT); qT = setTimeout(() => {
      M.q = e.target.value.trim();
      if (!M.sortTouched) { M.sort = M.q ? 'relevance' : 'downloads'; $('#mx-sort').value = M.sort; }
      load(true);
    }, 350);
  };

  // ---------- Hiển thị trạng thái ----------
  function showState(kind, extra) {
    stateBox.hidden = false; stateBox.replaceChildren(); grid.replaceChildren(); M.btns.clear(); sentinel.hidden = true;
    const c = cx(), ic = html(el('div', 'st-ic'), kind === 'nokey' ? I.key : kind === 'err' ? I.wifi : kind === 'none' ? I.search : I.box);
    let t, d, b, fn;
    if (kind === 'nokey') { t = tr('mx.st.nokey.t'); d = tr('mx.st.nokey.d'); }
    else if (kind === 'vanilla') { t = tr('mx.st.vanilla.t'); d = tr('mx.st.vanilla.d'); b = tr('mx.st.vanilla.b'); fn = () => $('#ver-btn').click(); }
    else if (kind === 'none') { t = tr('mx.st.none.t2', { w: tname(M.type).toLowerCase() }); d = tr('mx.st.none.d', { l: tr('ld.' + c.l), v: c.v }); }
    else { t = tr('mx.st.err.t'); d = extra; b = tr('mx.st.err.b'); fn = () => load(true); }
    stateBox.append(ic, el('h3', '', t), el('p', '', d));
    if (b) { const bt = el('button', 'solid', b); bt.type = 'button'; bt.onclick = fn; stateBox.append(bt); }
  }
  function skeleton(n = 6) {
    stateBox.hidden = true; grid.replaceChildren();
    for (let i = 0; i < n; i++) {
      const c = el('div', 'card mcard sk'); c.style.setProperty('--i', i);
      const ic = el('div', 'ic'); ic.append(el('i')); ic.firstChild.style.cssText = 'width:60px;height:60px;border-radius:14px';
      const b = el('div', 'mc-b'); for (const w of ['55%', '95%', '70%', '40%']) { const l = el('i'); l.style.cssText = `height:${w === '55%' ? 14 : 10}px;width:${w};margin:4px 0`; b.append(l); }
      c.append(ic, b); grid.append(c);
    }
  }

  // ---------- Duyệt ----------
  async function load(reset) {
    if (M.loading && !reset) return;
    const my = ++M.seq, c = cx();
    if (c.l === 'vanilla' && (M.type === 'mod' || M.type === 'modpack')) { M.items = []; return showState('vanilla'); }
    if (M.src === 'curseforge' && !M.status.curseforge) { M.items = []; return showState('nokey'); }
    if (reset) { M.page = 0; M.items = []; M.btns.clear(); skeleton(); }
    M.loading = true; sentinel.hidden = !reset ? false : true;
    try {
      const r = await glory.modsSearch({ source: M.src, q: M.q, sort: M.sort === 'relevance' && !M.q ? 'downloads' : M.sort, page: M.page, category: M.cat, type: M.type });
      if (my !== M.seq) return;
      const start = M.items.length; M.items = M.items.concat(r.hits); countTo(r.total); M.more = r.more; M.page = r.page + 1;
      if (reset) grid.replaceChildren();
      if (!M.items.length) return showState('none');
      stateBox.hidden = true;
      r.hits.forEach((h, i) => grid.append(card(h, reset ? i : Math.min(i, 8))));
      void start;
    } catch (e) {
      if (my !== M.seq) return;
      const code = errCode(e);
      if (code === 'key' && M.src === 'curseforge') return showState('nokey');
      if (code === 'vanilla' && (M.type === 'mod' || M.type === 'modpack')) return showState('vanilla');
      showState('err', errMsg(e));
    } finally { if (my === M.seq) { M.loading = false; sentinel.hidden = !M.more; } }
  }
  new IntersectionObserver((es) => { if (es[0].isIntersecting && M.more && !M.loading && M.tab === 'browse' && !page.hidden) load(false); }, { root: document.querySelector('main'), rootMargin: '300px' }).observe(sentinel);

  function icon(url, name, cls = 'ic') {
    const ph = () => { const p = el('span', cls + ' ph', (name || '?')[0].toUpperCase()); return p; };
    if (!url) return ph();
    const im = el('img', cls); im.loading = 'lazy'; im.alt = ''; im.src = url;
    im.addEventListener('error', () => im.replaceWith(ph()), { once: true });
    return im;
  }
  const typeIs = (x, h) => (x.type || 'mod') === (h.type || 'mod');
  const haveOf = (h) => M.installed.find((x) => x.source === h.source && String(x.id) === String(h.id) && typeIs(x, h));

  // Nút Cài: trạng thái lấy từ M.installed / M.busy / M.upd
  function paint(btn, h) {
    const key = `${h.source}:${h.id}`, have = haveOf(h), u = have && M.upd[have.file];
    btn.className = 'ibtn'; btn.disabled = false;
    if (M.busy.has(key)) { btn.classList.add('busy'); html(btn, I.spin + '<span></span>'); btn.lastChild.textContent = tr('mx.installing'); btn.disabled = true; }
    else if (u && !u.blocked) { btn.classList.add('upd'); html(btn, I.up + '<span></span>'); btn.lastChild.textContent = tr('mx.update'); }
    else if (have) { btn.classList.add('done'); html(btn, I.check + '<span></span>'); btn.lastChild.textContent = tr('mx.have'); btn.disabled = true; }
    else { html(btn, I.plus + '<span></span>'); btn.lastChild.textContent = tr('mx.install'); }
  }
  function track(h, fileId) {
    const b = el('button', 'ibtn'); b.type = 'button';
    const rec = { b, h }; M.btns.add(rec); paint(b, h);
    b.onclick = (e) => { e.stopPropagation(); const have = haveOf(h); install(h, fileId || '', have ? have.file : ''); };
    return b;
  }
  const repaint = () => { for (const r of [...M.btns]) { if (!r.b.isConnected) M.btns.delete(r); else paint(r.b, r.h); } };

  function card(h, i) {
    const c = el('article', 'card mcard'); c.style.setProperty('--i', i);
    const top = el('div', 'mc-t'); top.append(el('b', '', h.name), el('span', '', tr('mx.by', { a: h.author })));
    const meta = el('div', 'mc-m');
    meta.append(html(el('span'), I.dl + `<bdi></bdi>`), html(el('span'), I.clock + `<bdi></bdi>`));
    meta.children[0].lastChild.textContent = tr('mx.stat.dl', { n: nf().format(h.downloads || 0) }); meta.children[1].lastChild.textContent = ago(h.updated);
    for (const t of (h.categories || []).slice(0, 2)) meta.append(el('em', '', String(t).replace(/-/g, ' ')));
    const body = el('div', 'mc-b'); body.append(top, el('p', 'mc-s', h.summary || ''), meta);
    const act = el('div', 'mc-a'); act.append(track(h));
    const v = el('button', 'mini', tr('mx.versions')); v.type = 'button'; v.onclick = (e) => { e.stopPropagation(); openDrawer(h); }; act.append(v);
    c.append(icon(h.icon, h.name), body, act); c.onclick = () => openDrawer(h);
    return c;
  }

  // ---------- Cài đặt ----------
  async function install(h, fileId, replace) {
    const key = `${h.source}:${h.id}`; if (M.busy.has(key)) return;
    M.busy.add(key); repaint();
    try {
      const r = await glory.modsInstall(h.source, h.id, { fileId, replace, type: h.type || 'mod' });
      const main = r.installed.find((x) => !x.dep), deps = r.installed.filter((x) => x.dep).length;
      if (main && h.type === 'modpack') { toast(tr('mx.toast.pack', { name: main.name, n: main.count || 0 })); burst(h); }
      else if (main && h.type === 'shader') { toast(tr('mx.toast.shader', { name: main.name })); burst(h); }
      else if (main && h.type === 'resourcepack') { toast(tr('mx.toast.rp', { name: main.name })); burst(h); }
      else if (main) { toast(deps ? tr('mx.toast.deps', { name: main.name, n: deps }) : tr('mx.toast.one', { name: main.name })); burst(h); }
      else if (r.blocked.length) { toast(tr('mx.toast.blocked', { name: r.blocked[0].name })); if (r.blocked[0].url) setTimeout(() => glory.extOpen(r.blocked[0].url), 900); }
      else if (r.skipped.length) { const s = r.skipped[0]; toast(s.reason === 'dup' ? tr('mx.toast.dup', { name: s.name, other: s.other }) : s.reason === 'exists' ? tr('mx.toast.exists', { name: s.name }) : tr('mx.toast.none'), true); }
      else toast(tr('mx.toast.none'), true);
      if (main && r.blocked.length) setTimeout(() => toast(tr('mx.toast.blocked', { name: r.blocked[0].name })), 3300);
    } catch (e) { toast(errMsg(e), true); }
    finally { M.busy.delete(key); await loadInstalled(true); repaint(); if (M.drawer && M.drawer.h === h) renderVersions(); }
  }
  glory.onModsProgress((p) => { if (p && p.label) M.btns.forEach((r) => { if (r.b.classList.contains('busy')) r.b.title = p.label; }); });

  // ---------- Ngăn chi tiết ----------
  function openDrawer(h) {
    M.drawer = { h, vers: null }; const d = $('#mx-drawer'), sc = $('#mx-scrim');
    $('#dr-ic').replaceChildren(icon(h.icon, h.name)); $('#dr-title').textContent = h.name; $('#dr-by').textContent = tr('mx.by', { a: h.author }); $('#dr-sum').textContent = h.summary || '';
    $('#dr-open').onclick = () => glory.extOpen(h.url);
    const ul = $('#dr-list'); ul.replaceChildren(); for (let i = 0; i < 4; i++) { const s = el('li', 'sk'); s.append(el('i', 'dr-skel')); ul.append(s); }
    d.hidden = false; sc.hidden = false; requestAnimationFrame(() => { d.classList.add('open'); sc.classList.add('open'); });
    glory.modsVersions(h.source, h.id, h.type || 'mod').then((v) => { if (M.drawer && M.drawer.h === h) { M.drawer.vers = v; renderVersions(); } })
      .catch((e) => { if (M.drawer && M.drawer.h === h) { ul.replaceChildren(el('li', 'mx-empty', errMsg(e))); } });
  }
  function renderVersions() {
    const D = M.drawer; if (!D || !D.vers) return; const ul = $('#dr-list'), h = D.h, have = haveOf(h), c = cx(); ul.replaceChildren();
    if (!D.vers.length) return ul.append(el('li', 'mx-empty', tr('mx.e.noversion')));
    D.vers.forEach((v, i) => {
      const li = el('li', 'vrow' + (have && have.versionId === v.id ? ' cur' : '')); li.style.setProperty('--i', Math.min(i, 8));
      const vi = el('div', 'vi'), b = el('b'); b.append(el('span', '', v.name || v.number), el('span', 'ch ' + v.channel, tr('mx.ch.' + v.channel)));
      vi.append(b, el('small', '', `${v.number} · ${ago(v.date)}${v.size ? ' · ' + fmtSize(v.size) : ''}`));
      const bt = el('button', 'ibtn'); bt.type = 'button';
      const key = `${h.source}:${h.id}`, cur = have && have.versionId === v.id;
      if (M.busy.has(key)) { bt.classList.add('busy'); bt.disabled = true; html(bt, I.spin); }
      else if (v.blocked) { bt.classList.add('lock'); html(bt, I.ext + '<span></span>'); bt.lastChild.textContent = tr('mx.openOnCf'); bt.onclick = () => glory.extOpen(h.url); }
      else if (cur) { bt.classList.add('done'); html(bt, I.check); bt.disabled = true; }
      else { html(bt, (have ? I.up : I.plus) + '<span></span>'); bt.lastChild.textContent = have ? tr('mx.update') : tr('mx.install'); bt.onclick = () => install(h, v.id, have ? have.file : ''); }
      li.append(vi, bt); ul.append(li);
    });
    void c;
  }
  function closeDrawer() {
    const d = $('#mx-drawer'), sc = $('#mx-scrim'); if (d.hidden) return; M.drawer = null;
    d.classList.remove('open'); sc.classList.remove('open'); setTimeout(() => { if (!M.drawer) { d.hidden = true; sc.hidden = true; } }, 420);
  }
  $('#dr-x').onclick = closeDrawer; $('#mx-scrim').onclick = closeDrawer;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#mx-drawer').hidden) { e.stopPropagation(); closeDrawer(); } }, true);

  // ---------- Đã cài ----------
  async function loadInstalled(silent) {
    try { const l = await glory.modsList(); const changed = l.length !== M.installed.length; M.installed = l; const cnt = $('#mx-cnt'); cnt.textContent = l.length; if (changed) { cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); } }
    catch { M.installed = []; }
    if (M.tab === 'installed') renderList(); repaint(); requestAnimationFrame(placeInk);
  }
  function srcBadge(x) {
    const k = x.managed ? 'builtin' : x.source || 'local';
    return el('span', 'sb ' + k, k === 'modrinth' ? 'Modrinth' : k === 'curseforge' ? 'CurseForge' : tr('mx.src.' + k));
  }
  function renderList() {
    const ul = $('#mx-list'), f = $('#mx-fq').value.trim().toLowerCase(); ul.replaceChildren();
    const rows = M.installed.filter((x) => !f || x.name.toLowerCase().includes(f) || x.file.toLowerCase().includes(f));
    const empty = $('#mx-lempty'); empty.hidden = rows.length > 0; empty.textContent = M.installed.length ? tr('mx.l.nomatch') : tr('mx.l.empty');
    rows.forEach((x, i) => {
      const li = el('li', x.enabled ? '' : 'off'); li.style.setProperty('--i', Math.min(i, 10));
      const nm = el('div', 'nm'), b = el('b'); b.append(el('span', 'n', x.name), srcBadge(x)); if ((x.type || 'mod') !== 'mod') b.append(el('span', 'sb ty-' + x.type, tname(x.type))); if (!x.enabled) b.append(el('span', 'sb off', tr('mx.l.off')));
      nm.append(b, el('small', '', x.type === 'modpack' ? `${x.version ? x.version + ' · ' : ''}${tr('mx.l.files', { n: x.count || 0 })}` : `${x.version ? x.version + ' · ' : ''}${x.base} · ${fmtSize(x.size)}`));
      li.append(icon(x.icon, x.name), nm);
      const u = (x.type || 'mod') === 'mod' && M.upd[x.file];
      if (u && !u.blocked) { const ub = el('button', 'upd-chip', tr('mx.upd.to', { v: u.to })); ub.type = 'button'; ub.onclick = () => updateOne(x, u); li.append(ub); }
      if (!x.managed) {
        const tg = el('span', 'tg'), inp = el('input'); inp.type = 'checkbox'; inp.checked = x.enabled; tg.append(inp, el('i'));
        inp.onchange = async () => { try { await glory.modsToggle(x.file, x.type || 'mod'); toast(tr(inp.checked ? 'mx.toast.on' : 'mx.toast.off', { name: x.name })); } catch (e) { toast(errMsg(e), true); } await loadInstalled(true); };
        const rm = html(el('button', 'rm'), I.trash); rm.type = 'button'; rm.setAttribute('aria-label', tr('mx.l.remove'));
        let armed = 0;
        rm.onclick = async () => {
          if (!armed) { armed = setTimeout(() => { armed = 0; rm.classList.remove('arm'); html(rm, I.trash); }, 2800); rm.classList.add('arm'); rm.textContent = tr('mx.l.confirm'); return; }
          clearTimeout(armed); try { await glory.modsRemove(x.file, x.type || 'mod'); toast(tr('mx.toast.removed', { name: x.name })); } catch (e) { toast(errMsg(e), true); } delete M.upd[x.file]; await loadInstalled(true); updBar();
        };
        if (x.type === 'modpack') li.append(rm); else li.append(tg, rm);
      }
      ul.append(li);
    });
  }
  $('#mx-fq').oninput = renderList;
  async function updateOne(x, u) {
    try { await glory.modsInstall(u.source, u.id, { fileId: u.fileId, replace: x.file }); toast(tr('mx.toast.updated', { n: 1 })); delete M.upd[x.file]; }
    catch (e) { toast(errMsg(e), true); }
    await loadInstalled(true); updBar();
  }
  function updBar() {
    const n = Object.values(M.upd).filter((u) => !u.blocked).length, b = $('#mx-updall');
    b.hidden = !n; b.textContent = tr('mx.updall', { n });
  }
  $('#mx-check').onclick = async () => {
    const b = $('#mx-check'); b.disabled = true; b.textContent = tr('mx.check.run');
    try {
      const l = await glory.modsUpdates(); M.upd = Object.fromEntries(l.map((u) => [u.file, u]));
      if (!l.length) toast(tr('mx.check.none'));
    } catch (e) { toast(errMsg(e), true); }
    b.disabled = false; b.textContent = tr('mx.check'); updBar(); renderList(); repaint();
  };
  $('#mx-updall').onclick = async () => {
    const todo = M.installed.map((x) => [x, M.upd[x.file]]).filter(([, u]) => u && !u.blocked); let n = 0;
    $('#mx-updall').disabled = true;
    for (const [x, u] of todo) { try { await glory.modsInstall(u.source, u.id, { fileId: u.fileId, replace: x.file }); delete M.upd[x.file]; n++; } catch (e) { toast(errMsg(e), true); } }
    $('#mx-updall').disabled = false; if (n) toast(tr('mx.toast.updated', { n })); await loadInstalled(true); updBar();
  };
  $('#mx-addjar').onclick = async () => {
    if (M.type === 'modpack') { try { const r = await glory.modsPackImport(); if (r) { const p = r.installed[0]; toast(tr('mx.toast.pack', { name: p.name, n: p.count || 0 })); loadInstalled(true); } } catch (e) { toast(errMsg(e), true); } return; }
    const n = await glory.foldersAdd(DIR[M.type]); if (n) { toast(tr('mx.toast.added', { n })); loadInstalled(true); } };
  $('#mx-openmods').onclick = () => glory.foldersOpen(DIR[M.type]);

  // ---------- Trạng thái nguồn (key nằm sẵn trong apikeys.js, không cần nhập) ----------
  async function refreshStatus() { try { M.status = await glory.modsStatus(); } catch {} page.classList.toggle('nokey', M.src === 'curseforge' && !M.status.curseforge); }

  // ---------- Hiệu ứng thêm: đếm số, nghiêng thẻ, pháo giấy khi cài xong ----------
  const reduced = () => document.body.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cntRaf = 0;
  function countTo(n) {
    const out = $('#mx-total'), from = M.total || 0; M.total = n || 0; cancelAnimationFrame(cntRaf);
    const fmt = (v) => tr('mx.found', { n: Math.round(v).toLocaleString(I18N.getLang() === 'vi' ? 'vi-VN' : 'en-US') });
    if (reduced() || from === M.total) { out.textContent = fmt(M.total); return; }
    const t0 = performance.now(), dur = 700;
    const tick = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); out.textContent = fmt(from + (M.total - from) * e); if (k < 1) cntRaf = requestAnimationFrame(tick); };
    cntRaf = requestAnimationFrame(tick);
  }
  function heroSrc() { $('#mx-sub').textContent = tr('mx.sub.' + M.src); page.classList.toggle('nokey', M.src === 'curseforge' && !M.status.curseforge); }
  // Thẻ nghiêng nhẹ theo con trỏ
  grid.addEventListener('pointermove', (e) => {
    if (reduced()) return;
    const c = e.target.closest('.mcard:not(.sk)'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
  });
  grid.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.mcard'); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  // Pháo giấy nhỏ bắn ra từ nút Cài
  function burst(h) {
    if (reduced()) return;
    const rec = [...M.btns].find((r) => r.h === h && r.b.isConnected); if (!rec) return;
    const b = rec.b.getBoundingClientRect(), root = page.getBoundingClientRect(), box = el('div', 'burst');
    box.style.left = b.left - root.left + b.width / 2 + 'px'; box.style.top = b.top - root.top + b.height / 2 + 'px';
    for (let i = 0; i < 14; i++) {
      const p = el('i'), a = (i / 14) * Math.PI * 2 + Math.random() * 0.4, d = 34 + Math.random() * 38;
      p.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 10}px;--r:${Math.round(Math.random() * 360)}deg;--c:${i % 3 ? 'var(--gold-hi)' : '#fff'};animation-delay:${Math.round(Math.random() * 60)}ms`;
      box.append(p);
    }
    page.append(box); setTimeout(() => box.remove(), 1100);
  }

  // ---------- Móc vào vòng đời app ----------
  window.modsOpen = async () => {
    ctxLabel(); await refreshStatus(); placeInk(); loadInstalled(true);
    if (!M.items.length && M.tab === 'browse') load(true);
  };
  renderHooks.push(() => {
    ctxLabel();
    const k = `${S.settings.version}|${S.settings.loader || 'fabric'}`;
    if (M.ctxKey && M.ctxKey !== k) { M.items = []; M.installed = []; M.upd = {}; M.cats = {}; if (!page.hidden) { loadCats(); load(true); loadInstalled(true); } }
    M.ctxKey = k;
  });
  langHooks.push(() => { ctxLabel(); buildSort(); typeUI(); renderCats(); if (M.tab === 'installed') renderList(); updBar(); repaint(); heroSrc(); });

  // ---------- Khởi tạo ----------
  I18N.apply(page); buildSort(); typeUI(); page.dataset.src = M.src;
  page.querySelectorAll('#srcsw button').forEach((b) => b.classList.toggle('on', b.dataset.src === M.src));
  heroSrc(); ctxLabel(); M.ctxKey = `${S.settings.version}|${S.settings.loader || 'fabric'}`; loadCats();
})();
