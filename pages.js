// Trang Thư mục + Ảnh chụp màn hình
(() => {
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const fmt = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB');
  const visible = (id) => !$('#page-' + id).hidden;

  // ---- Thư mục ----
  let FO = null;
  function renderFolders() {
    if (!FO) return;
    $('#fo-hint').textContent = tr('fo.hint', { v: FO.version });
    const game = FO.items.find((i) => i.key === 'game'), total = (game && game.size) || 0;
    // Dải tổng quan: dung lượng thư mục game + phần của từng thư mục con
    const sum = $('#fo-sum'); sum.replaceChildren();
    const stat = (k, v) => { const d = el('div', 'fo-stat'); d.append(el('b', '', v), el('span', '', tr(k))); return d; };
    sum.append(stat('fo.size', fmt(total)), stat('fo.count', String(game ? game.count : 0)), stat('fo.ver', FO.version));
    const bar = el('div', 'fo-share'); bar.setAttribute('aria-hidden', 'true');
    for (const it of FO.items) if (it.key !== 'game' && it.size > 0 && total > 0) { const seg = el('i'); seg.dataset.k = it.key; seg.title = `${tr('fo.' + it.key)} · ${fmt(it.size)}`; seg.style.flexGrow = it.size; bar.append(seg); }
    sum.append(bar);
    const ul = $('#fo-list'); ul.replaceChildren();
    FO.items.forEach((it, i) => {
      const li = el('li', 'fo-card' + (it.exists ? '' : ' none')); li.style.animationDelay = i * 40 + 'ms';
      const ico = el('div', 'fo-ico'); ico.dataset.k = it.key;
      const nm = el('div', 'nm');
      nm.append(el('b', '', tr('fo.' + it.key)), el('em', '', tr('fo.d.' + it.key)), el('span', '', it.exists ? tr('fo.items', { n: it.count, s: fmt(it.size) }) : tr('fo.missing')));
      if (it.key !== 'game' && it.exists && total > 0) { const g = el('div', 'fo-gauge'), f = el('i'); f.dataset.k = it.key; g.append(f); nm.append(g); requestAnimationFrame(() => requestAnimationFrame(() => (f.style.width = Math.max(3, Math.round((it.size / total) * 100)) + '%'))); }
      const acts = el('div', 'acts');
      if (it.addable) {
        const a = el('button', 'add', tr('fo.add'));
        a.onclick = async () => {
          const n = await glory.foldersAdd(it.key); if (!n) return;
          const m = $('#fo-msg'); m.textContent = tr('fo.added', { n }); m.hidden = false; setTimeout(() => (m.hidden = true), 2200); window.foOpen();
        };
        acts.append(a);
      }
      const o = el('button', 'go', tr('fo.open')); o.onclick = () => glory.foldersOpen(it.key); acts.append(o);
      li.append(ico, nm, acts); ul.append(li);
    });
    if (window.McIcon) McIcon.fetchMany('folder', FO.items.map((i) => i.key)).then((m) => ul.querySelectorAll('.fo-ico').forEach((n) => { if (m.has(n.dataset.k)) { n.style.backgroundImage = `url(${m.get(n.dataset.k)})`; n.classList.add('real'); } }));
  }
  window.foOpen = async () => { FO = await glory.foldersList(); renderFolders(); };
  langHooks.push(renderFolders);

  // ---- Ảnh chụp ----
  let SH = [], cur = null, obs = null;
  const when = (t) => new Date(t).toLocaleString(I18N.getLang() === 'vi' ? 'vi-VN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
  function fillVersions() {
    const sel = $('#sh-ver'), keep = sel.value || 'all'; sel.replaceChildren();
    const all = el('option', '', tr('sh.all')); all.value = 'all'; sel.append(all);
    for (const v of [...new Set(SH.map((x) => x.ver))]) { const o = el('option', '', v); o.value = v; sel.append(o); }
    sel.value = [...sel.options].some((o) => o.value === keep) ? keep : 'all';
  }
  function renderShots() {
    const list = SH.filter((x) => $('#sh-ver').value === 'all' || x.ver === $('#sh-ver').value), grid = $('#sh-grid');
    grid.replaceChildren(); if (obs) obs.disconnect();
    obs = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target); const im = e.target;
      glory.shotThumb(im.dataset.id, 360).then((u) => { if (u) im.src = u; });
    }), { rootMargin: '200px' });
    for (const x of list) {
      const it = el('div', 'sh-item'), ph = el('div', 'ph'), im = el('img'); im.alt = ''; im.dataset.id = x.id; ph.append(im);
      it.append(ph, el('div', 'cap', `${x.ver} · ${new Date(x.mtime).toLocaleDateString(I18N.getLang() === 'vi' ? 'vi-VN' : 'en-US')}`));
      it.onclick = () => openShot(x);
      grid.append(it); obs.observe(im);
    }
    $('#sh-count').textContent = tr('sh.count', { n: list.length });
    $('#sh-empty').hidden = list.length > 0;
  }
  async function openShot(x) {
    cur = x; $('#lb-name').textContent = `${x.ver} · ${when(x.mtime)}`; $('#lb-img').removeAttribute('src'); $('#lightbox').hidden = false;
    const u = await glory.shotThumb(x.id, 1400); if (cur === x && u) $('#lb-img').src = u;
  }
  $('#sh-ver').onchange = renderShots;
  $('#sh-refresh').onclick = () => window.shOpen();
  $('#sh-folder').onclick = () => glory.foldersOpen('screenshots');
  $('#lb-close').onclick = () => ($('#lightbox').hidden = true);
  $('#lightbox').addEventListener('pointerdown', (e) => { if (e.target === $('#lightbox')) $('#lightbox').hidden = true; });
  $('#lb-reveal').onclick = () => cur && glory.shotReveal(cur.id);
  $('#lb-copy').onclick = async () => {
    if (!cur) return; const b = $('#lb-copy'); await glory.shotCopy(cur.id);
    b.textContent = tr('sh.copied'); setTimeout(() => (b.textContent = tr('sh.copy')), 1400);
  };
  $('#lb-del').onclick = async () => {
    if (!cur || !confirm(tr('sh.confirm'))) return;
    if (await glory.shotDelete(cur.id)) { $('#lightbox').hidden = true; window.shOpen(); }
  };
  window.shOpen = async () => { SH = await glory.shotsList(); fillVersions(); renderShots(); };
  langHooks.push(() => { if (SH.length || visible('shots')) { fillVersions(); renderShots(); } });
})();
