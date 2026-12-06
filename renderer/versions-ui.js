// Thư viện phiên bản: tìm, lọc, chọn Fabric / Forge / Vanilla rồi bấm Chọn hoặc Chơi
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const box = $('#vlib'), list = $('#vl-list'), qin = $('#vl-q');
  const PAGE = 100;
  let C = null, loader = 'fabric', q = '', shown = PAGE, state = 'idle';   // idle | loading | fail
  const on = new Set(['release']);                                          // bộ lọc đang bật

  const forgeOk = (v) => !!(C.forge[v] && (!/^\d+(\.\d+)*$/.test(v) || cmpV(v, '1.7.2') >= 0));
  function cmpV(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; }
  const supports = (l, id) => (l === 'vanilla' ? true : l === 'fabric' ? C.fabricSet.has(id) : forgeOk(id));
  const kind = (t) => (t === 'release' ? 'release' : t === 'snapshot' ? 'snapshot' : 'old');

  function match(v, l) {
    if (!supports(l, v.id)) return false;
    if (q && !v.id.toLowerCase().includes(q)) return false;
    const k = kind(v.type), typeOn = ['release', 'snapshot', 'old'].filter((x) => on.has(x));
    if (typeOn.length && !typeOn.includes(k)) return false;
    if (on.has('installed') && !C.inst[l].has(v.id)) return false;
    if (on.has('glory') && !(l === 'fabric' && C.glorySet.has(v.id))) return false;
    return true;
  }
  const dateOf = (t) => { try { return new Date(t).toLocaleDateString(I18N.getLang() === 'vi' ? 'vi-VN' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return ''; } };

  function row(v) {
    const cur = S.settings.version === v.id && (S.settings.loader || 'fabric') === loader;
    const li = el('li', 'vl-row' + (cur ? ' cur' : ''));
    const main = el('div', 'vl-main');
    const top = el('div', 'vl-top'); top.append(el('b', '', v.id), el('span', 'vl-tag t-' + kind(v.type), tr('vl.t.' + v.type)));
    if (v.id === C.latest.release || v.id === C.latest.snapshot) top.append(el('span', 'vl-tag t-new', tr('vl.latest')));
    if (C.inst[loader].has(v.id)) top.append(el('span', 'vl-tag t-ok', tr('vl.installed')));
    if (loader === 'fabric' && C.glorySet.has(v.id)) top.append(el('span', 'vl-tag t-glory', tr('vl.glory')));
    if (cur) top.append(el('span', 'vl-tag t-cur', tr('vl.current')));
    const sub = [dateOf(v.time)]; if (loader === 'forge' && C.forge[v.id]) sub.push(tr('vl.forgeV', { v: C.forge[v.id].recommended || C.forge[v.id].latest }));
    main.append(top, el('span', 'vl-sub', sub.filter(Boolean).join(' · ')));
    const sel = el('button', 'vl-btn', tr('vl.select')), play = el('button', 'vl-btn go', tr('vl.play'));
    play.disabled = busy;
    sel.onclick = (e) => { e.stopPropagation(); choose(v.id, false); };
    play.onclick = (e) => { e.stopPropagation(); choose(v.id, true); };
    li.onclick = () => choose(v.id, false);
    li.append(main, sel, play);
    return li;
  }
  async function choose(id, thenPlay) {
    if (thenPlay && busy) return;
    close();
    await saveSet({ version: id, loader });
    if (thenPlay) setTimeout(() => $('#play').click(), 60);
  }

  function render() {
    list.replaceChildren();
    if (state === 'loading') { list.append(el('li', 'vl-msg', tr('vl.loading'))); $('#vl-info').textContent = ''; return; }
    if (!C) { list.append(el('li', 'vl-msg bad', tr('vl.fail'))); $('#vl-info').textContent = ''; return; }
    const all = C.versions.filter((v) => match(v, loader));
    for (const v of all.slice(0, shown)) list.append(row(v));
    if (all.length > shown) {
      const more = el('button', 'vl-more', tr('vl.more', { n: all.length - shown })); more.onclick = () => { shown += PAGE; render(); };
      const li = el('li', 'vl-moreli'); li.append(more); list.append(li);
    }
    if (!all.length) {
      const li = el('li', 'vl-msg', tr('vl.empty'));
      const others = ['fabric', 'forge', 'vanilla'].filter((l) => l !== loader && q && C.versions.some((v) => match(v, l)));
      if (others.length) {                                       // gợi ý bộ nạp khác có phiên bản này
        const wrap = el('div', 'vl-alt');
        for (const l of others) { const b = el('button', 'vl-btn', tr('ld.' + l)); b.onclick = () => { loader = l; syncUi(); render(); }; wrap.append(b); }
        li.append(el('br'), wrap);
      }
      list.append(li);
    }
    const hidden = C.versions.filter((v) => !supports(loader, v.id)).length;
    $('#vl-info').textContent = tr('vl.count', { n: all.length }) + (C.offline ? ' · ' + tr('vl.offline') : ' · ' + tr('vl.updated', { t: new Date(C.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }));
    if (loader !== 'vanilla' && hidden) $('#vl-info').title = `${hidden} / ${C.versions.length}`;
  }
  function syncUi() {
    document.querySelectorAll('#vl-loader button').forEach((b) => b.classList.toggle('on', b.dataset.l === loader));
    document.querySelectorAll('#vl-chips button').forEach((b) => b.classList.toggle('on', on.has(b.dataset.f)));
    $('#vl-chips [data-f="glory"]').hidden = loader !== 'fabric';
  }
  function prep(raw) {                                           // đổi dữ liệu thô thành các Set để tra nhanh
    if (!raw) return null;
    return { ...raw, fabricSet: new Set(raw.fabric), glorySet: new Set(raw.glory || []), inst: { fabric: new Set(raw.installed.fabric), forge: new Set(raw.installed.forge), vanilla: new Set(raw.installed.vanilla) } };
  }
  async function load(force) {
    state = 'loading'; render();
    try { C = prep(await glory.versionsCatalog(force)); state = C ? 'idle' : 'fail'; } catch { C = null; state = 'fail'; }
    render();
  }

  function open() {
    loader = S.settings.loader || 'fabric'; q = ''; qin.value = ''; shown = PAGE; syncUi();
    box.hidden = false; qin.focus();
    if (!C) load(false); else { render(); load(false); }
  }
  function close() { box.hidden = true; }
  $('#ver-btn').onclick = open;
  $('#vl-x').onclick = close;
  $('#vl-refresh').onclick = () => load(true);
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { e.stopPropagation(); close(); } }, true);
  let t = 0;
  qin.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { q = qin.value.trim().toLowerCase(); shown = PAGE; render(); }, 120); });
  document.querySelectorAll('#vl-loader button').forEach((b) => (b.onclick = () => { loader = b.dataset.l; shown = PAGE; syncUi(); render(); }));
  document.querySelectorAll('#vl-chips button').forEach((b) => (b.onclick = () => { const f = b.dataset.f; on.has(f) ? on.delete(f) : on.add(f); shown = PAGE; syncUi(); render(); }));
  langHooks.push(() => { if (!box.hidden) { syncUi(); render(); } });
})();
