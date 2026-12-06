// Trang Cài đặt: chế độ Normal / Advanced, bản nháp + thanh lưu, theme, bảo trì, chẩn đoán,
// và thẻ trang trí ở các trang khác. Cài đặt gốc / kiểm tra hợp lệ nằm ở settings-core.js (GloryCfg).
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const page = $('#page-settings');
  const all = (sel) => [...page.querySelectorAll(sel)];
  const fmt = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB');
  const stable = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, v[x]])) : v));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  const ACCENTS = ['#ffbe2e', '#ff7a3d', '#ff5470', '#3ddc97', '#38bdf8', '#a78bfa'];
  const MOD_NAME = { 'fabric-api': 'Fabric API', 'ferrite-core': 'FerriteCore', immediatelyfast: 'ImmediatelyFast', entityculling: 'Entity Culling', modernfix: 'ModernFix' };
  const TABS = {   // khóa cài đặt thuộc tab nào (để chấm báo "có thay đổi")
    general: ['version', 'language', 'minimizeOnLaunch', 'autoJoin', 'logLines'],
    perf: ['ramGb', 'ramMinGb', 'jvmPreset', 'extraJvm', 'downloadThreads', 'ignoreGpuCheck', 'safeMode'],
    java: ['javaPath'], window: ['fullscreen', 'winW', 'winH'], mods: ['optMods'],
    net: ['socialUrl', 'lanAddress', 'shareActivity'], look: ['accent', 'fx', 'glow', 'reduceMotion', 'uiScale', 'bgKind', 'bgFile', 'bgDim', 'bgZoom', 'bgX', 'bgY', 'bgFit', 'bgVol', 'bgAudio', 'bgMusic', 'bgColor', 'bgColorHex'],
  };
  const WIN_PRESETS = [[1280, 720], [1600, 900], [1920, 1080], [2560, 1440]];

  let draft = clone(S.settings), tab = 'general', usage = null, diag = null, themeApplied = '';

  const dirtyKeys = () => Object.keys(draft).filter((k) => stable(draft[k]) !== stable(S.settings[k]));
  const isDirty = () => dirtyKeys().length > 0;
  const maxRam = () => Math.max(2, Math.min(32, S.maxRam || 8));

  // ---------- Theme (màu chủ đạo, hiệu ứng, cỡ giao diện) ----------
  const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (c, t, a) => c.map((v, i) => Math.round(v * (1 - a) + (Array.isArray(t) ? t[i] : t) * a));
  const toHex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  const themeKey = (s) => [s.accent, s.glow, s.reduceMotion, s.uiScale, s.fx, s.bgKind, s.bgFile, s.bgDim, s.bgZoom, s.bgX, s.bgY, s.bgFit, s.bgVol, s.bgAudio, s.bgMusic, s.bgColor, s.bgColorHex].join('|');
  function applyTheme(s, zoom) {
    const root = document.documentElement.style;
    const eff = (window.bgEffAccent && bgEffAccent(s)) || s.accent, tinted = !!eff && eff.toLowerCase() !== GloryCfg.ACCENT_DEFAULT;
    if (!tinted) ['--gold', '--gold-hi', '--gold-lo', '--glow', '--ink', '--text', '--mute', '--logo-hue', '--logo-sat', '--logo-bri'].forEach((p) => root.removeProperty(p));
    else {
      const c = hex2rgb(eff), luma = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
      root.setProperty('--gold', eff); root.setProperty('--gold-hi', toHex(mix(c, 255, 0.38))); root.setProperty('--gold-lo', toHex(mix(c, 0, 0.4)));
      root.setProperty('--glow', c.join(',')); root.setProperty('--ink', luma > 140 ? '#17130a' : '#ffffff');
      if (s.bgColor && s.bgColor !== 'off') { root.setProperty('--text', toHex(mix([241, 241, 243], c, 0.12))); root.setProperty('--mute', toHex(mix([154, 154, 163], c, 0.14))); }
      else ['--text', '--mute'].forEach((p) => root.removeProperty(p));
      if (window.BgColor) { const t = BgColor.tint(eff); root.setProperty('--logo-hue', t.hue + 'deg'); root.setProperty('--logo-sat', t.sat); root.setProperty('--logo-bri', t.bri); }
    }
    document.body.classList.toggle('logo-tint', tinted && !!window.BgColor);
    if (window.bgApply) bgApply(s);
    document.body.classList.toggle('no-glow', s.glow === false);
    document.body.classList.toggle('reduce-motion', !!s.reduceMotion);
    if (zoom) glory.setZoom((s.uiScale || 100) / 100);
    themeApplied = themeKey(s);
    if (window.fxSync) fxSync();
  }

  window.glorySettingsDraft = () => draft;
  window.addEventListener('glory-bg-color', () => { try { applyTheme(!page.hidden && isDirty() ? draft : S.settings, false); } catch {} });

  // ---------- Điều khiển <-> bản nháp ----------
  const ctl = (k) => all(`[data-k="${k}"]`);
  function write(node, v) {
    if (node.classList.contains('choice')) [...node.children].forEach((b) => b.classList.toggle('on', String(b.dataset.v) === String(v)));
    else if (node.type === 'checkbox') node.checked = !!v;
    else if ((node.type === 'number') && !v) node.value = '';
    else node.value = v == null ? '' : v;
  }
  const read = (n) => (n.type === 'checkbox' ? n.checked : n.type === 'range' ? Number(n.value) : n.type === 'number' ? (n.value === '' ? 0 : Number(n.value)) : n.value);

  function set(patch, from) {
    Object.assign(draft, patch);
    if ('ramGb' in patch && draft.ramMinGb > draft.ramGb) draft.ramMinGb = draft.ramGb;
    if ('ramMinGb' in patch && draft.ramGb < draft.ramMinGb) draft.ramGb = draft.ramMinGb;
    sync(from);
  }
  window.glorySetDraft = (p) => set(p);

  function ramState() {
    const t = maxRam(), p = Math.round((draft.ramGb / t) * 100);
    return { t, p, lvl: draft.ramGb > t - 2 || p > 85 ? 'bad' : p > 70 ? 'warn' : draft.ramGb < 2 ? 'warn' : 'ok' };
  }

  function sync(from) {
    const t = maxRam();
    all('input[data-k="ramGb"], input[data-k="ramMinGb"]').forEach((r) => (r.max = t));
    for (const k of Object.keys(draft)) ctl(k).forEach((n) => { if (n !== from) write(n, draft[k]); });
    all('[data-out]').forEach((o) => (o.textContent = draft[o.dataset.out] ?? ''));
    window.dispatchEvent(new Event('glory-draft'));
    all('[data-accents] .ac').forEach((b) => b.classList.toggle('on', b.dataset.c === draft.accent));

    // Bộ nhớ
    const rs = ramState(), tag = `${draft.ramGb} GB`;
    $('#n-ram-tag').textContent = tag; $('#a-ram-tag').textContent = `${draft.ramMinGb}–${draft.ramGb} GB`;
    $('#a-ram-tag').className = 'sc-tag ' + (rs.lvl === 'ok' ? '' : rs.lvl);
    $('#mb-max').style.width = (draft.ramGb / t) * 100 + '%'; $('#mb-min').style.width = (draft.ramMinGb / t) * 100 + '%';
    $('.membar').className = 'membar ' + (rs.lvl === 'ok' ? '' : rs.lvl);
    const msg = { ok: 's.p.ram.ok', warn: draft.ramGb < 2 ? 's.p.ram.low' : 's.p.ram.warn', bad: 's.p.ram.bad' }[rs.lvl];
    $('#a-ram-note').textContent = tr('s.p.ram.note', { p: rs.p, t, s: tr(msg) });
    $('#a-ram-note').classList.toggle('warn', rs.lvl !== 'ok');
    const pre = ramPresets();
    $('#n-ram-note').textContent = pre.some((x) => x.gb === draft.ramGb) ? tr('s.ram.sys', { n: t }) : tr('s.ram.custom', { n: draft.ramGb });

    // JVM
    const ex = GloryCfg.parseArgs(draft.extraJvm);
    $('#a-extra-note').textContent = (ex.args.length ? tr('s.p.extra.ok', { n: ex.args.length }) : tr('s.p.extra.none')) + (ex.dropped.length ? ' ' + tr('s.p.extra.drop', { l: ex.dropped.join(' ') }) : '');
    $('#a-extra-note').classList.toggle('warn', ex.dropped.length > 0);
    const cmd = $('#a-cmd'); cmd.replaceChildren();
    cmd.append(el('span', 'hl', `-Xms${Math.min(draft.ramMinGb, draft.ramGb)}G -Xmx${draft.ramGb}G`), document.createTextNode(' ' + [...GloryCfg.jvmArgs(draft), ...(draft.ignoreGpuCheck ? ['-Dsodium.checks.issue899=false'] : [])].join(' ')));

    // Cửa sổ game
    $('#win-size').style.opacity = draft.fullscreen ? 0.45 : 1;
    all('#win-size input').forEach((i) => (i.disabled = !!draft.fullscreen));
    $$winPresets();

    // Mod
    const on = GloryCfg.OPT_MODS.filter((m) => draft.optMods[m] !== false).length;
    $('#m-count').textContent = tr('s.m.count', { n: on, t: GloryCfg.OPT_MODS.length });
    all('#modlist li').forEach((li) => { const i = li.querySelector('input'); i.checked = draft.optMods[i.dataset.mod] !== false; li.classList.toggle('off', !i.checked); });

    // Tóm tắt (cột phải của Normal)
    const cur = S.accounts.find((a) => a.id === S.selected);
    $('#sa-who').textContent = cur ? cur.name : tr('acct.none');
    $('#sa-ver').textContent = `${tr('ld.' + (draft.loader || 'fabric'))} ${draft.version}`;
    $('#sa-ram').textContent = draft.ramGb;
    const g = $('.gauge'); g.className = 'gauge ' + (rs.lvl === 'ok' ? '' : rs.lvl); $('#sa-ring').style.setProperty('--p', Math.min(100, rs.p));
    $('#sa-share').textContent = tr(draft.shareActivity ? 's.on' : 's.off');
    $('#sa-java').textContent = draft.javaPath ? tr('s.custom') : tr('s.auto');
    $('#sa-preset').textContent = tr('s.j.' + draft.jvmPreset);
    $('#sa-mods').textContent = `${on}/${GloryCfg.OPT_MODS.length}`;
    $('#adv-ver').textContent = diag ? 'v' + diag.launcher : '';

    // Chế độ, thanh lưu, chấm thay đổi
    $('#mode').dataset.m = draft.uiMode;
    all('#mode button').forEach((b) => { const o = b.dataset.mode === draft.uiMode; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); });
    $('#set-normal').hidden = draft.uiMode !== 'normal'; $('#set-adv').hidden = draft.uiMode !== 'advanced';
    $('#set-sub').textContent = tr('s.sub.' + draft.uiMode);
    const dk = dirtyKeys();
    $('#savebar').classList.toggle('show', dk.length > 0);
    all('#adv-nav > button').forEach((b) => {
      const d = (TABS[b.dataset.tab] || []).some((k) => dk.includes(k)), has = b.querySelector('.dirty');
      if (d && !has) b.append(el('i', 'dirty')); else if (!d && has) has.remove();
    });
    applyTheme(draft, false);
  }

  // ---------- Phần dựng động ----------
  function ramPresets() {
    const t = maxRam(), rec = t >= 12 ? 4 : t >= 5 ? 3 : 2, heavy = t >= 24 ? 8 : t >= 14 ? 6 : t >= 8 ? 4 : 3;
    const out = [];
    [[2, 'light'], [rec, 'rec'], [heavy, 'heavy']].forEach(([gb, k]) => { if (gb <= t - 1 && !out.some((x) => x.gb === gb)) out.push({ gb, k }); });
    return out;
  }
  function buildRam() {
    const box = $('#n-ram'); box.dataset.k = 'ramGb'; box.dataset.num = '1'; box.replaceChildren();
    for (const p of ramPresets()) { const b = el('button'); b.dataset.v = p.gb; b.append(el('b', '', p.gb + ' GB'), el('small', '', tr('s.ram.' + p.k))); box.append(b); }
  }
  function buildAccents() {
    all('[data-accents]').forEach((box) => {
      box.replaceChildren();
      for (const c of ACCENTS) { const b = el('button', 'ac'); b.type = 'button'; b.dataset.c = c; b.style.setProperty('--c', c); b.setAttribute('aria-label', c); box.append(b); }
    });
  }
  function buildMods() {
    const ul = $('#modlist'); ul.replaceChildren();
    for (const slug of GloryCfg.OPT_MODS) {
      const li = el('li'), locked = GloryCfg.LOCKED_MODS.includes(slug), t = el('div', 'mt');
      t.append(el('b', '', MOD_NAME[slug] || slug), el('small', '', tr('mod.' + slug)));
      const tg = el('span', 'tg'), i = el('input'); i.type = 'checkbox'; i.dataset.mod = slug; i.disabled = locked; tg.append(i, el('i'));
      li.append(el('span', 'mi', (MOD_NAME[slug] || slug)[0]), t, ...(locked ? [el('span', 'lock', tr('s.m.locked'))] : []), tg);
      ul.append(li);
    }
  }
  function $$winPresets() {
    const box = $('#win-presets');
    if (!box.children.length || box.dataset.lang !== I18N.getLang()) {
      box.replaceChildren(); box.dataset.lang = I18N.getLang();
      const a = el('button', '', tr('s.w.auto')); a.dataset.w = 0; a.dataset.h = 0; box.append(a);
      for (const [w, h] of WIN_PRESETS) { const b = el('button', '', `${w}×${h}`); b.dataset.w = w; b.dataset.h = h; box.append(b); }
    }
  }

  // ---------- Sự kiện ----------
  page.addEventListener('input', (e) => {
    const n = e.target; if (!n.dataset || !n.dataset.k || n.dataset.now) return;
    set({ [n.dataset.k]: read(n) }, n.type === 'text' || n.tagName === 'TEXTAREA' || n.type === 'number' ? n : null);
  });
  page.addEventListener('change', async (e) => {
    const n = e.target;
    if (n.dataset && n.dataset.k === 'uiScale') applyTheme(draft, true);
    if (n.dataset && n.dataset.now) {                       // phiên bản + ngôn ngữ: lưu ngay như trước đây
      const k = n.dataset.k, v = n.value;
      await saveSet({ [k]: v }); draft[k] = S.settings[k]; sync();
    }
    if (n.dataset && n.dataset.mod) set({ optMods: { ...draft.optMods, [n.dataset.mod]: n.checked } });
  });
  page.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || !page.contains(b)) return;
    const grp = b.closest('.choice');
    if (grp && grp.dataset.k) return set({ [grp.dataset.k]: grp.dataset.num ? Number(b.dataset.v) : b.dataset.v });
    if (b.classList.contains('ac')) return set({ accent: b.dataset.c });
    if (b.closest('#win-presets')) return set({ winW: Number(b.dataset.w), winH: Number(b.dataset.h), fullscreen: false });
    if (b.dataset.mode) return setMode(b.dataset.mode);
    if (b.closest('#adv-nav') && b.dataset.tab) return showTab(b.dataset.tab);
    if (b.dataset.clear) return clear(b.dataset.clear);
    const act = b.dataset.act;
    if (act === 'open-game') glory.foldersOpen('game');
    else if (act === 'open-mods') glory.foldersOpen('mods');
    else if (act === 'open-root') glory.openFolder();
    else if (act === 'to-advanced') setMode('advanced');
    else if (act === 'clear-mods') clear('mods');
    else if (act === 'export') { await glory.settingsExport(); }
    else if (act === 'import') {
      $('#d-err').hidden = true;
      try { const st = await glory.settingsImport(); if (st) { S = { ...S, ...st }; draft = clone(S.settings); applyLang(); applyTheme(S.settings, true); render(); toast(tr('s.saved')); } }
      catch (er) { $('#d-err').textContent = clean(er); $('#d-err').hidden = false; }
    } else if (act === 'reset') {
      if (!confirm(tr('s.d.reset.ask'))) return;
      S = { ...S, ...(await glory.settingsReset()) }; draft = clone(S.settings); applyLang(); applyTheme(S.settings, true); render(); toast(tr('s.saved'));
    }
  });

  async function setMode(m) {
    if (draft.uiMode === m) return;
    await saveSet({ uiMode: m }); draft.uiMode = S.settings.uiMode; sync();
    if (m === 'advanced') showTab(tab);
  }
  function showTab(t) {
    tab = t;
    all('#adv-nav > button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    all('.tab').forEach((p) => (p.hidden = p.dataset.panel !== t));
    if (t === 'data') loadUsage(); if (t === 'diag') loadDiag();
  }

  // Java
  $('#java-test').onclick = async () => {
    const r = $('#java-res'); r.hidden = false; r.className = 'jres'; r.textContent = tr('s.j.testing');
    const x = await glory.javaTest(draft.javaPath);
    if (!x.ok) { r.className = 'jres bad'; r.textContent = tr('s.j.fail', { e: x.text }); }
    else if (x.major && x.major < 21) { r.className = 'jres warn'; r.textContent = tr('s.j.old', { v: x.text }); }
    else r.textContent = tr('s.j.ok', { v: x.text });
  };
  $('#java-auto').onclick = () => { set({ javaPath: '' }); $('#java-res').hidden = true; };

  // Dung lượng + dọn dẹp
  async function loadUsage() {
    const box = $('#d-usage'); if (!usage) box.textContent = tr('s.d.calc');
    usage = await glory.maintUsage();
    const rows = ['instances', 'assets', 'libraries', 'runtime', 'versions', 'skins', 'shots', 'logs'];
    const top = Math.max(1, ...rows.map((r) => usage[r])), total = rows.reduce((a, r) => a + usage[r], 0);
    box.replaceChildren();
    for (const r of rows) {
      const row = el('div', 'u'), bar = el('span', 'bar2'), f = el('i'); bar.append(f);
      row.append(el('span', '', tr('s.d.' + (r === 'logs' ? 'logsU' : r))), bar, el('em', '', fmt(usage[r])));
      box.append(row); requestAnimationFrame(() => (f.style.width = Math.max(usage[r] ? 2 : 0, (usage[r] / top) * 100) + '%'));
    }
    $('#d-total').textContent = fmt(total);
  }
  $('#d-refresh').onclick = loadUsage;
  async function clear(key) {
    const r = await glory.maintClear(key);
    const m = key === 'mods' ? $('#m-msg') : $('#d-msg');
    m.textContent = key === 'mods' ? tr('s.m.cleared', { n: r.n || 0 }) : tr('s.d.freed', { s: fmt(r.freed || 0) }); m.hidden = false; setTimeout(() => (m.hidden = true), 3200);
    usage = null; if (tab === 'data') loadUsage();
  }

  // Chẩn đoán
  const diagRows = () => {
    const d = diag, s = d.settings;
    return [
      [tr('s.x.launcher'), `v${d.launcher}`], [tr('s.x.electron'), `${d.electron} · Chromium ${d.chrome} · Node ${d.node}`], [tr('s.x.os'), d.os], [tr('s.x.cpu'), d.cpu],
      [tr('s.x.ram'), tr('s.x.ramv', { f: (d.ramFree / 2 ** 30).toFixed(1), t: (d.ramTotal / 2 ** 30).toFixed(1) })], [tr('s.x.version'), d.version], [tr('s.x.accounts'), d.accounts],
      [tr('s.x.root'), d.root], ['Java', s.javaPath],
      [tr('s.x.config'), `Xms${s.ramMinGb}G Xmx${s.ramGb}G · ${s.jvmPreset}${s.extraJvm ? ' + ' + s.extraJvm : ''} · ${s.downloadThreads} conn`],
      [tr('s.m.title'), Object.entries(s.optMods).map(([k, v]) => `${k}:${v ? 'on' : 'off'}`).join(' ')],
    ];
  };
  async function loadDiag() {
    diag = await glory.diag(); sync();
    const kv = $('#diag-kv'); kv.replaceChildren();
    for (const [k, v] of diagRows()) kv.append(el('dt', '', k), el('dd', '', String(v)));
  }
  $('#diag-copy').onclick = async () => {
    if (!diag) await loadDiag();
    const b = $('#diag-copy'), txt = 'Glory launcher report\n' + diagRows().map(([k, v]) => `${k}: ${v}`).join('\n');
    try { await navigator.clipboard.writeText(txt); b.textContent = tr('s.x.copied'); } catch { b.textContent = tr('log.copyfail'); }
    setTimeout(() => (b.textContent = tr('s.x.copy')), 1400);
  };

  // Lưu / hủy
  function toast(t) { const e = $('#set-toast'); e.textContent = t; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(toast.t); toast.t = setTimeout(() => (e.hidden = true), 2000); }
  async function saveAll() {
    if (!isDirty()) return;
    S = { ...S, ...(await glory.saveSettings({ ...draft })) };
    draft = clone(S.settings);
    if (window.frRefresh) frRefresh();
    applyTheme(S.settings, true); render(); toast(tr('s.saved'));
  }
  $('#sb-save').onclick = saveAll;
  $('#sb-discard').onclick = () => { draft = clone(S.settings); applyTheme(S.settings, true); sync(); all('[data-k]').forEach((n) => write(n, draft[n.dataset.k])); };
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !page.hidden) { e.preventDefault(); saveAll(); } });

  // Xem trước theme chỉ trong lúc ở trang Cài đặt
  new MutationObserver(() => { if (isDirty()) applyTheme(page.hidden ? S.settings : draft, true); }).observe(page, { attributes: true, attributeFilter: ['hidden'] });

  // ---------- Móc vào vòng đời app ----------
  const tips = [1, 2, 3, 4];
  window.setOpen = () => {
    $('#sa-tip').textContent = tr('s.sa.tip.' + tips[Math.floor(Math.random() * tips.length)]);
    if (!isDirty()) draft = clone(S.settings);
    buildRam(); sync(); if (draft.uiMode === 'advanced') showTab(tab);
    glory.diag().then((d) => { diag = d; $('#adv-ver').textContent = 'v' + d.launcher; const cv = $('#cr-ver'); if (cv) cv.textContent = 'v' + d.launcher; });
  };
  const onRender = () => {
    all('select[data-k="version"]').forEach(fillVersions);
    const v = S.versions.find((x) => x.id === S.settings.version);
    all('[data-ver-note]').forEach((n) => { n.hidden = !v || v.glory || (S.settings.loader || 'fabric') !== 'fabric'; n.textContent = tr('ver.note', { v: S.settings.version }); });
    if (!isDirty()) draft = clone(S.settings); else { draft.version = S.settings.version; draft.language = S.settings.language; draft.uiMode = S.settings.uiMode; }
    buildRam(); sync();
    if (!isDirty() && themeKey(S.settings) !== themeApplied) applyTheme(S.settings, true);
    deco();
  };
  renderHooks.push(onRender);
  langHooks.push(() => { buildRam(); buildMods(); $('#win-presets').dataset.lang = ''; sync(); if (diag && tab === 'diag') loadDiag(); if (usage && tab === 'data') loadUsage(); });

  // ---------- Thẻ trang trí ở trang Tài khoản ----------
  function deco() {
    const cur = S.accounts.find((a) => a.id === S.selected), st = $('.dc-stage'), img = $('#dc-body');
    $('#dc-name').textContent = cur ? cur.name : tr('acct.none');
    $('#dc-sub').textContent = S.accounts.length ? tr('d.acc.n', { n: S.accounts.length }) : tr('d.acc.none');
    if (cur) { const u = `https://minotar.net/armor/body/${encodeURIComponent(cur.name)}/100`; if (img.dataset.u !== u) { img.dataset.u = u; img.src = u; } }
    else { img.removeAttribute('src'); img.dataset.u = ''; st.classList.add('nobody'); }
  }
  $('#dc-body').addEventListener('load', () => $('.dc-stage').classList.remove('nobody'));
  $('#dc-body').addEventListener('error', () => $('.dc-stage').classList.add('nobody'));

  // ---------- Khởi tạo ----------
  buildAccents(); buildMods(); buildRam();
  I18N.apply(page);
  sync();
  if (S.versions.length) onRender();   // state có thể đã về trước khi file này nạp xong
})();
