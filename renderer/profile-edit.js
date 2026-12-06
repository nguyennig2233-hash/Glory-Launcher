// Trang Hồ sơ kiểu Discord: 3 tab chỉnh sửa + thẻ xem trước trực tiếp
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const PC = ProfileCard;
  let prof = {}, base = '{}', SO = null, tab = 'general';
  const me = () => S.accounts.find((a) => a.id === S.selected) || {};
  const vip = () => !!(SO && SO.me && SO.me.plan);
  const flash = (t, bad) => { const m = $('#pf-msg'); m.textContent = t; m.className = bad ? 'error' : 'ok'; m.hidden = false; };
  const dirty = () => JSON.stringify(prof) !== base;
  window.pfLive = () => prof;   // cho thẻ 'Độ hoàn thiện hồ sơ' đọc bản đang chỉnh

  function preview() {
    const m = (SO && SO.me) || {}, u = { name: me().name || '?', profile: prof, premium: !!(SO && SO.premium), vip: !!(m.plan), owner: !!m.owner, staff: m.staff || null, title: m.title || null, since: m.since };
    $('#pf-card').replaceChildren(PC.render(u, { interactive: false }));
    // Dòng trong danh sách bạn bè
    const r = $('#pf-row'); r.replaceChildren();
    const av = el('div', 'fr-av'), im = el('img'); im.src = PC.avatarOf(u); im.alt = ''; av.append(im, el('i', ['idle', 'dnd'].includes(prof.mode) ? prof.mode : 'online'));
    const info = el('div', 'fr-info'), nm = el('b', '', PC.dname(u)); if (u.premium) nm.append(' ', el('i', 'prem', '✔'));
    info.append(nm, el('span', '', (prof.statusEmoji ? prof.statusEmoji + ' ' : '') + (prof.status || tr('fr.online'))));
    r.append(av, info);
    $('#pf-cnt').textContent = `${(prof.bio || '').length}/300`;
    $('#pf-tagcnt').textContent = `${(prof.tags || []).length}/${PC.MAX_TAGS}`; $('#pf-linkcnt').textContent = `${(prof.links || []).length}/${PC.MAX_LINKS}`;
    const m2 = $('#pf-msg'); if (dirty()) { m2.textContent = tr('pf.unsaved'); m2.className = 'dirty'; m2.hidden = false; } else if (m2.className === 'dirty') m2.hidden = true;
  }
  let raf = 0; const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; preview(); }); };
  const set = (patch) => { Object.assign(prof, patch); queue(); syncControls(); };

  // ---- Bộ chọn dạng chip ----
  function chips(box, list, key, label, deco) {
    box.replaceChildren();
    for (const id of list) {
      const b = el('button', 'chip-opt' + ((prof[key] || list[0]) === id ? ' on' : ''), label(id)); b.type = 'button'; b.dataset.v = id;
      if (deco) deco(b, id);
      if ((PC.PREMIUM[key] || []).includes(id) && !vip()) { b.classList.add('lock'); b.title = tr('pf.vipOnly'); b.onclick = () => flash(tr('pf.vipOnly'), true); box.append(b); continue; }
      b.onclick = () => set({ [key]: id });
      box.append(b);
    }
  }
  function renderModes() {
    const box = $('#pf-modes'); box.replaceChildren();
    for (const [id, col] of PC.MODES) {
      const b = el('button', 'chip-opt mode' + ((prof.mode || 'online') === id ? ' on' : '')); b.type = 'button';
      const d = el('i', 'dotc'); d.style.background = col; b.append(d, el('span', '', tr('pf.mode.' + id))); b.onclick = () => set({ mode: id }); box.append(b);
    }
  }
  function renderThemes() {
    const box = $('#pf-themes'); box.replaceChildren();
    for (const [id, t] of Object.entries(PC.THEMES)) {
      const b = el('button', 'theme'); b.type = 'button'; b.title = tr('pf.theme.' + id);
      b.style.background = `linear-gradient(120deg, ${t.bannerColor}, ${t.bannerColor2})`; b.style.setProperty('--a', t.accent);
      b.append(el('i'), el('span', '', tr('pf.theme.' + id)));
      b.onclick = () => set({ ...t, banner: '' });
      box.append(b);
    }
  }
  function renderTags() {
    const box = $('#pf-tags'); box.replaceChildren(); const on = prof.tags || [];
    for (const t of PC.TAGS) {
      const b = el('button', 'chip-opt' + (on.includes(t) ? ' on' : ''), tr('pf.tag.' + t)); b.type = 'button';
      b.onclick = () => { const cur = (prof.tags || []).slice(); const i = cur.indexOf(t); if (i >= 0) cur.splice(i, 1); else if (cur.length < PC.MAX_TAGS) cur.push(t); set({ tags: cur }); };
      box.append(b);
    }
  }
  function renderLinks() {
    const box = $('#pf-links'); box.replaceChildren(); const ls = prof.links || [];
    ls.forEach((l, i) => {
      const row = el('div', 'lrow'), sel = el('select'), ico = el('span', 'lic'); ico.append(PC.icon(l.t)); Object.keys(PC.LINKS).forEach((k) => { const o = el('option', '', tr('pf.link.' + k)); o.value = k; if (k === l.t) o.selected = true; sel.append(o); });
      const inp = el('input'); inp.type = 'text'; inp.maxLength = 40; inp.value = l.v; inp.placeholder = PC.LINKS[l.t].ph; inp.className = PC.HANDLE_RE.test(l.v || '') || !l.v ? '' : 'bad';
      const x = el('button', 'ghost', '✕'); x.type = 'button';
      sel.onchange = () => { const c = (prof.links || []).map((q) => ({ ...q })); c[i].t = sel.value; ico.replaceChildren(PC.icon(sel.value)); inp.placeholder = PC.LINKS[sel.value].ph; set({ links: c }); };
      inp.oninput = () => { const c = (prof.links || []).map((q) => ({ ...q })); c[i].v = inp.value.trim(); inp.className = !c[i].v || PC.HANDLE_RE.test(c[i].v) ? '' : 'bad'; prof.links = c; queue(); };
      x.onclick = () => { const c = (prof.links || []).filter((_, j) => j !== i); set({ links: c }); renderLinks(); };
      row.append(ico, sel, inp, x); box.append(row);
    });
    $('#pf-addlink').disabled = ls.length >= PC.MAX_LINKS;
  }
  function renderEmojis() {
    const box = $('#pf-emojis'); box.replaceChildren();
    const none = el('button', 'em-opt', '∅'); none.type = 'button'; none.onclick = () => { set({ statusEmoji: '' }); box.hidden = true; }; box.append(none);
    for (const e of PC.EMOJIS) { const b = el('button', 'em-opt', e); b.type = 'button'; b.onclick = () => { set({ statusEmoji: e }); box.hidden = true; }; box.append(b); }
  }

  // ---- PvP: danh hiệu, kit chính, bậc từng kit ----
  const pvp = () => PC.cleanPvp(prof.pvp);
  const setPvp = (patch) => { const c = pvp(); const n = { ...c, ...patch }; if (!n.kits[n.main]) n.main = ''; set({ pvp: n }); renderPvp(); };
  function renderPvp() {
    const cur = pvp();
    const rb = $('#pvp-rank'); rb.replaceChildren();
    [['', '#666'], ...PC.RANKS].forEach(([id, col]) => { const b = el('button', 'chip-opt mode' + (cur.rank === id ? ' on' : ''), ''); b.type = 'button'; const d = el('i', 'dotc'); d.style.background = col; b.append(d, el('span', '', id ? tr('pvp.rank.' + id) : tr('pvp.none'))); b.onclick = () => setPvp({ rank: id }); rb.append(b); });
    const mb = $('#pvp-main'); mb.replaceChildren();
    const have = PC.KITS.filter((k) => cur.kits[k[0]]);
    [['', ''], ...have].forEach(([id, em]) => { const b = el('button', 'chip-opt' + (cur.main === id ? ' on' : ''), id ? `${em} ${tr('pvp.kit.' + id)}` : tr('pvp.none')); b.type = 'button'; b.onclick = () => setPvp({ main: id }); mb.append(b); });
    if (!have.length) mb.append(el('span', 'hint small', tr('pvp.mainEmpty')));
    const box = $('#pvp-kits'); box.replaceChildren();
    PC.KITS.forEach(([id, em]) => {
      const row = el('div', 'pvp-er' + (cur.kits[id] ? ' on' : '')), sel = el('select');
      row.append(el('span', 'ke', em), el('span', 'kn', tr('pvp.kit.' + id)));
      const o0 = el('option', '', tr('pvp.unranked')); o0.value = ''; sel.append(o0);
      PC.TIERS.forEach((t) => { const o = el('option', '', t); o.value = t; sel.append(o); });
      sel.value = cur.kits[id] || '';
      if (cur.kits[id]) sel.style.setProperty('--tc', PC.tierCol(cur.kits[id]));
      sel.onchange = () => { const k = { ...pvp().kits }; if (sel.value) k[id] = sel.value; else delete k[id]; setPvp({ kits: k }); };
      row.append(sel); box.append(row);
    });
    $('#pvp-cnt').textContent = `${Object.keys(cur.kits).length}/${PC.KITS.length}`;
  }
  function syncControls() {
    renderModes();
    chips($('#pf-patterns'), PC.PATTERNS, 'bannerPattern', (id) => tr('pf.pat.' + id), (b, id) => b.classList.add('pat-' + id));
    chips($('#pf-frames'), PC.FRAMES, 'frame', (id) => tr('pf.frm.' + id));
    chips($('#pf-fx'), PC.FX, 'nameFx', (id) => tr('pf.fx.' + id), (b, id) => { b.dataset.fx = id; });
    renderTags(); renderPvp();
    $('#pf-emoji-btn').textContent = prof.statusEmoji || '😀';
    $('#pf-accent').value = prof.accent || '#ffbe2e'; $('#pf-bcolor').value = prof.bannerColor || '#2a1b06'; $('#pf-bcolor2').value = prof.bannerColor2 || '#8a5a0c';
  }
  function fill() {
    $('#pf-display').value = prof.displayName || ''; $('#pf-pronouns').value = prof.pronouns || ''; $('#pf-status').value = prof.status || ''; $('#pf-bio').value = prof.bio || '';
    syncControls(); renderThemes(); renderLinks(); renderEmojis(); preview();
  }

  // ---- Sự kiện ----
  for (const [sel, key] of [['#pf-display', 'displayName'], ['#pf-pronouns', 'pronouns'], ['#pf-status', 'status'], ['#pf-bio', 'bio']]) $(sel).addEventListener('input', (e) => { prof[key] = e.target.value; queue(); });
  for (const [sel, key] of [['#pf-accent', 'accent'], ['#pf-bcolor', 'bannerColor'], ['#pf-bcolor2', 'bannerColor2']]) $(sel).addEventListener('input', (e) => { prof[key] = e.target.value; queue(); });
  $('#pf-b2-x').onclick = () => set({ bannerColor2: '' });
  $('#pf-emoji-btn').onclick = () => ($('#pf-emojis').hidden = !$('#pf-emojis').hidden);
  $('#pf-addlink').onclick = () => { if ((prof.links || []).length >= PC.MAX_LINKS) return; set({ links: [...(prof.links || []), { t: 'discord', v: '' }] }); renderLinks(); };
  document.querySelectorAll('#pf-tabs button').forEach((b) => (b.onclick = () => {
    tab = b.dataset.tab; document.querySelectorAll('#pf-tabs button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.pf2-pane').forEach((p) => (p.hidden = p.dataset.pane !== tab));
  }));
  $('#pf-rand').onclick = () => {
    const r = (a) => a[(Math.random() * a.length) | 0], t = r(Object.values(PC.THEMES));
    set({ ...t, banner: '', frame: r(PC.FRAMES), nameFx: r(PC.FX), bannerPattern: r(PC.PATTERNS) });
  };
  $('#pf-reset').onclick = () => { prof = JSON.parse(base); fill(); };

  function shrink(file, w, h, q) {
    return new Promise((ok, no) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
        c.getContext('2d').drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, w, h);
        URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', q));
      };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error('img')); };
      im.src = u;
    });
  }
  const pick = (input, key, w, h, q) => ($(input).onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { set({ [key]: await shrink(f, w, h, q) }); } catch { const m = $('#pf-msg'); m.textContent = tr('pf.bigimg'); m.className = 'error'; m.hidden = false; }
  });
  pick('#pf-avatar', 'avatar', 128, 128, 0.85); pick('#pf-banner', 'banner', 600, 200, 0.8);
  $('#pf-avatar-x').onclick = () => set({ avatar: '' }); $('#pf-banner-x').onclick = () => set({ banner: '' });
  $('#pf-save').onclick = async () => {
    const m = $('#pf-msg');
    try { const r = await glory.saveProfile(prof); base = JSON.stringify(prof); m.textContent = r.synced ? tr('pf.saved') : tr('pf.savedLocal'); m.className = 'ok'; }
    catch (e) { m.textContent = clean(e); m.className = 'error'; }
    m.hidden = false;
  };

  window.pfOpen = async () => {
    try { SO = await glory.socialState(); } catch { SO = null; }
    prof = { ...((SO && SO.profile) || {}) }; base = JSON.stringify(prof); $('#pf-msg').hidden = true; fill();
  };
  window.pfRefresh = () => { if (!$('#page-profile').hidden) glory.socialState().then((v) => { SO = v; preview(); }); };
  langHooks.push(() => { if (!$('#page-profile').hidden) fill(); });
})();
