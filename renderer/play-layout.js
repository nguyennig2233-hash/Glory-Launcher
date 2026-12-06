// Tuỳ chỉnh trang Chơi: độ mờ các thẻ, ẩn/hiện, đổi thứ tự trong từng hàng, chiều cao hàng dưới. Lưu ngay vào localStorage (mỗi máy một kiểu).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const tr = (k) => (typeof I18N !== 'undefined' ? I18N.tr(k) : k);
  const KEY = 'glory.playlayout';
  const ROWS = { top: { sel: '.play-top', cards: { hero: '.hero-card', launch: '.launch' }, w: { hero: '1fr', launch: '330px' } },
                 bot: { sel: '.play-bottom', cards: { tips: '.tips', servers: '.servers', log: '.logcard' }, w: { tips: '1fr', servers: '1.25fr', log: '1fr' } } };
  const DEF = () => ({ a: 100, b: 16, h: 226, top: ['hero', 'launch'], bot: ['tips', 'servers', 'log'], hide: [] });
  const clamp = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  function load() {
    const d = DEF(); let p = {};
    try { p = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
    const o = { a: clamp(p.a, 0, 100, d.a), b: clamp(p.b, 0, 24, d.b), h: clamp(p.h, 140, 420, d.h), hide: Array.isArray(p.hide) ? p.hide.filter((x) => typeof x === 'string') : [] };
    for (const r of ['top', 'bot']) { const ids = d[r], got = Array.isArray(p[r]) ? p[r].filter((x) => ids.includes(x)) : []; o[r] = [...new Set([...got, ...ids])]; }
    return o;
  }
  let L = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (_) {} };
  function apply() {
    const page = $('#page-play'); if (!page) return;
    const root = document.documentElement.style;
    root.setProperty('--ca', (L.a / 100).toString());
    root.setProperty('--cb', L.b + 'px');
    page.classList.toggle('pl-custom', L.a < 100 || L.b !== 16);
    let visibleRows = 0;
    for (const [r, cfg] of Object.entries(ROWS)) {
      const row = $(cfg.sel, page); if (!row) continue;
      const vis = L[r].filter((id) => !L.hide.includes(id));
      L[r].forEach((id, i) => { const el = $(cfg.cards[id], row); if (el) { el.style.order = i; el.hidden = L.hide.includes(id); el.style.display = el.hidden ? 'none' : ''; } });
      row.style.gridTemplateColumns = vis.map((id) => cfg.w[id]).join(' ');
      row.style.display = vis.length ? '' : 'none';
      if (vis.length) visibleRows++;
    }
    const bot = $('.play-bottom', page); if (bot) bot.style.height = L.h + 'px';
    page.style.gridTemplateRows = visibleRows === 2 ? '' : '1fr';
    if (visibleRows === 1 && L.top.every((id) => L.hide.includes(id))) { /* chỉ còn hàng dưới: cho nó chiếm hết chiều cao */ if (bot) bot.style.height = '100%'; }
  }
  // ---- bảng chỉnh ----
  let panel, btn;
  function row(id) {
    const r = ROWS.top.cards[id] ? 'top' : 'bot', i = L[r].indexOf(id);
    const li = document.createElement('div'); li.className = 'pl-row';
    li.innerHTML = '<label class="pl-chk"><input type="checkbox"><span></span></label><span class="pl-mv"><button type="button" data-d="-1"></button><button type="button" data-d="1"></button></span>';
    const cb = $('input', li); cb.checked = !L.hide.includes(id); $('span', li).textContent = tr('pl.' + id);
    cb.onchange = () => { L.hide = cb.checked ? L.hide.filter((x) => x !== id) : [...L.hide, id]; save(); apply(); };
    const [bl, br] = li.querySelectorAll('.pl-mv button'); bl.textContent = '◀'; br.textContent = '▶'; bl.title = tr('pl.left'); br.title = tr('pl.right');
    bl.disabled = i === 0; br.disabled = i === L[r].length - 1;
    [bl, br].forEach((b) => (b.onclick = () => { const d = +b.dataset.d, a = L[r], j = a.indexOf(id) + d; if (j < 0 || j >= a.length) return; [a[j], a[j - d]] = [a[j - d], a[j]]; save(); apply(); paint(); }));
    return li;
  }
  function paint() {
    if (!panel) return;
    panel.innerHTML = '<div class="pl-h"><b></b><button type="button" class="pl-x"></button></div>' +
      '<label class="pl-f"><span><bdi data-k="op"></bdi> <b id="pl-av"></b>%</span><input type="range" id="pl-a" min="0" max="100" step="5"></label>' +
      '<label class="pl-f"><span><bdi data-k="bl"></bdi> <b id="pl-bv"></b>px</span><input type="range" id="pl-b" min="0" max="24" step="1"></label>' +
      '<label class="pl-f"><span><bdi data-k="ht"></bdi> <b id="pl-hv"></b>px</span><input type="range" id="pl-h" min="140" max="420" step="10"></label>' +
      '<div class="pl-sec"></div><div id="pl-list"></div><p class="pl-hint"></p><button type="button" class="ghost pl-reset"></button>';
    $('.pl-h b', panel).textContent = tr('pl.title'); $('.pl-x', panel).textContent = '✕'; $('.pl-x', panel).title = tr('pl.close'); $('.pl-x', panel).onclick = close;
    $('[data-k=op]', panel).textContent = tr('pl.opacity'); $('[data-k=ht]', panel).textContent = tr('pl.height'); $('[data-k=bl]', panel).textContent = tr('pl.blur');
    $('.pl-sec', panel).textContent = tr('pl.cards'); $('.pl-hint', panel).textContent = tr('pl.hint'); $('.pl-reset', panel).textContent = tr('pl.reset');
    const a = $('#pl-a', panel), h = $('#pl-h', panel); a.value = L.a; h.value = L.h; $('#pl-av', panel).textContent = L.a; $('#pl-hv', panel).textContent = L.h;
    a.oninput = () => { L.a = clamp(a.value, 0, 100, 100); $('#pl-av', panel).textContent = L.a; save(); apply(); };
    const bb = $('#pl-b', panel); bb.value = L.b; $('#pl-bv', panel).textContent = L.b;
    bb.oninput = () => { L.b = clamp(bb.value, 0, 24, 16); $('#pl-bv', panel).textContent = L.b; save(); apply(); };
    h.oninput = () => { L.h = clamp(h.value, 140, 420, 226); $('#pl-hv', panel).textContent = L.h; save(); apply(); };
    const list = $('#pl-list', panel); ['top', 'bot'].forEach((r) => { const g = document.createElement('div'); g.className = 'pl-grp'; L[r].forEach((id) => g.appendChild(row(id))); list.appendChild(g); });
    $('.pl-reset', panel).onclick = () => { L = DEF(); save(); apply(); paint(); };
  }
  function open() { if (!panel) { panel = document.createElement('div'); panel.className = 'pl-panel'; panel.setAttribute('role', 'dialog'); $('#page-play').appendChild(panel); } panel.hidden = false; paint(); btn.setAttribute('aria-expanded', 'true'); }
  function close() { if (panel) panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  function mount() {
    const page = $('#page-play'); if (!page || $('.pl-btn', page)) return;
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pl-btn'; btn.setAttribute('aria-expanded', 'false'); btn.textContent = '⚙ ' + tr('pl.btn');
    btn.onclick = () => (panel && !panel.hidden ? close() : open()); page.appendChild(btn);
    const pk = document.createElement('button'); pk.type = 'button'; pk.className = 'pl-peek'; pk.textContent = '👁'; pk.title = tr('pl.peek'); page.appendChild(pk);
    const on = () => page.classList.add('pl-peeking'), off = () => page.classList.remove('pl-peeking');
    pk.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((e) => pk.addEventListener(e, off));
    pk.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(); }); pk.addEventListener('keyup', off);
    apply();
    if (typeof langHooks !== 'undefined') langHooks.push(() => { btn.textContent = '⚙ ' + tr('pl.btn'); $('.pl-peek', $('#page-play')).title = tr('pl.peek'); if (panel && !panel.hidden) paint(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel && !panel.hidden) close(); });
  }
  mount();
})();
