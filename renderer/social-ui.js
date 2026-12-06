// Trang Bạn bè + Hồ sơ + thẻ hồ sơ (kiểu Discord)
(() => {
  let SO = { configured: false, connected: false, friends: [], incoming: [], outgoing: [], me: null, profile: {}, error: '', account: null };
  let filter = 'all', timer = 0, prof = {};
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const avatarOf = (u) => (u.profile && u.profile.avatar) || `https://minotar.net/helm/${encodeURIComponent(u.name)}/64`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;
  const visible = (id) => !$('#page-' + id).hidden;
  // Chuẩn hoá dữ liệu từ máy chủ: thiếu trường nào cũng không được làm vỡ giao diện
  const normList = (a) => (Array.isArray(a) ? a.filter((f) => f && f.id && f.name).map((f) => (f.presence && f.presence.status ? f : { ...f, presence: { status: 'offline' } })) : []);
  const norm = (v) => (v && typeof v === 'object' ? { ...v, friends: normList(v.friends), incoming: normList(v.incoming), outgoing: normList(v.outgoing), profile: v.profile || {} } : SO);
  const joinable = (p) => !!p && p.status !== 'offline' && !!(p.server || p.lan);
  function presenceText(p) {
    if (!p || p.status === 'offline') return tr('fr.offline');
    if (p.server) return tr('fr.playingOn', { s: p.server.address });
    if (p.lan) return tr('fr.lanOpen');
    if (p.status === 'playing') return tr('fr.inGame', { v: p.version });
    return tr('fr.online');
  }

  // ---- Thẻ hồ sơ dùng chung (xem bên profile-card.js) ----
  const card = (u, o) => ProfileCard.render(u, { interactive: true, ...(o || {}) });
  const closeModal = () => ($('#modal').hidden = true);
  function showProfile(f) {
    const body = $('#modal-body'); body.replaceChildren();
    const c = card(f); body.append(c);
    const live = el('div', 'pc-live', presenceText(f.presence)); c.querySelector('.pc-body').append(live);
    const act = el('div', 'pc-act');
    if (joinable(f.presence)) { const j = el('button', 'go', tr('fr.join')); j.onclick = () => { closeModal(); join(f); }; act.append(j); }
    const rm = el('button', '', tr('fr.remove')); rm.onclick = async () => { closeModal(); await run(() => glory.socialRemove(f.id)); };
    act.append(rm); body.append(act);
    $('#modal').hidden = false;
  }
  $('#modal').addEventListener('pointerdown', (e) => { if (e.target === $('#modal')) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); const lb = $('#lightbox'); if (lb) lb.hidden = true; } });

  // ---- Danh sách bạn bè ----
  const showErr = (m) => { const e = $('#fr-error'); e.textContent = m || ''; e.hidden = !m; };
  async function run(fn) {
    try { showErr(''); SO = norm(await fn()); renderFriends(); } catch (e) { showErr(clean(e)); }
  }
  async function join(f) {
    busy = true; render();
    try { addLog(tr('fr.joining', { a: dname(f) })); go('play'); await glory.socialJoin(f.id); }
    catch (e) { busy = false; addLog(tr('log.error', { m: clean(e) })); go('friends'); showErr(clean(e)); render(); }
  }
  function row(u, sub, buttons, status) {
    const r = el('li', 'fr-row');
    const av = el('div', 'fr-av'); const im = el('img'); im.src = avatarOf(u); im.alt = ''; av.append(im);
    if (status) av.append(el('i', status));
    const info = el('div', 'fr-info'); const nm = el('b', '', dname(u)); if (u.cos && u.cos.color) nm.style.color = u.cos.color; if (u.cos && u.cos.badge) nm.prepend(u.cos.badge + ' '); if (u.cos && u.cos.frame) av.style.boxShadow = '0 0 0 2px ' + u.cos.frame; if (u.premium) nm.append(' ', el('i', 'prem', '✔')); nm.title = u.premium ? tr('fr.premium') : ''; info.append(nm, el('span', '', sub));
    r.append(av, info, ...buttons);
    return r;
  }
  const btn = (txt, cls, fn) => { const b = el('button', cls, txt); b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };

  // ---- Đăng nhập Google (tài khoản offline) ----
  let gStage = 'browser', gStep = 'start', gBusy = false, gErr = '', gName = '', rnEdit = false, rnMsg = '';
  glory.onGoogleStage && glory.onGoogleStage((v) => { gStage = v; renderGoogle(); });
  function renderGoogle() {
    const box = $('#fr-google'), need = !!(SO.configured && SO.needGoogle);
    box.hidden = !need;
    if (!need) { gStep = 'start'; gBusy = false; gErr = ''; return; }
    const key = [gStage, gStep, gBusy, gErr, SO.googleReady, tr('fg.title')].join('|');
    if (box.dataset.k === key) return;
    box.dataset.k = key; box.replaceChildren();
    const c = el('div', 'fg-card');
    if (gStep === 'name') {
      const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.autocomplete = 'off'; inp.placeholder = tr('fg.name.ph'); inp.value = gName; inp.oninput = () => (gName = inp.value);
      const ok = el('button', 'solid', tr('fg.name.ok')); ok.disabled = gBusy;
      const go = async () => {
        gName = inp.value.trim(); if (!gName) return; gBusy = true; gErr = ''; renderGoogle();
        try { const r = await glory.googleName(gName); if (r && r.ok) { SO = norm(r); gStep = 'start'; gName = ''; } } catch (e) { gErr = clean(e); if (/google_expired|Đăng nhập lại|expired/i.test(gErr)) gStep = 'start'; }
        gBusy = false; renderGoogle(); renderFriends();
      };
      ok.onclick = go; inp.onkeydown = (e) => e.key === 'Enter' && go();
      const row = el('div', 'row'); row.append(inp, ok);
      c.append(el('h3', '', tr('fg.name.t')), el('p', 'hint', tr('fg.name.p')), row);
      if (gErr) c.append(el('p', 'error', gErr));
      box.append(c); setTimeout(() => inp.focus(), 30); return;
    }
    const b = el('button', 'solid', gBusy ? tr(gStage === 'server' ? 'fg.server' : 'fg.wait') : tr('fg.btn')); b.disabled = gBusy || !SO.googleReady;
    b.onclick = async () => {
      gBusy = true; gErr = ''; gStage = 'browser'; renderGoogle();
      try { const r = await glory.googleLogin(); if (r && r.needName) gStep = 'name'; else if (r && r.ok) SO = norm(r); } catch (e) { gErr = clean(e); }
      gBusy = false; renderGoogle(); renderFriends();
    };
    c.append(el('h3', '', tr('fg.title')), el('p', 'hint', tr('fg.p')), b);
    if (gBusy) { const x = el('button', 'ghost', tr('fg.cancel')); x.onclick = () => glory.googleCancel(); c.append(x); }
    if (!SO.googleReady) c.append(el('p', 'error', tr('fg.noid')));
    if (gErr) c.append(el('p', 'error', gErr));
    box.append(c);
  }
  // Tài khoản Google: hiện tên kết bạn và cho đổi tên
  function renderRename() {
    const box = $('#fr-rename'); box.hidden = !(SO.google && !SO.needGoogle);
    if (box.hidden || rnEdit) return;
    const nm = (SO.me && SO.me.name) || SO.gname || '';
    box.replaceChildren(el('span', '', tr('fg.your')), el('b', '', nm));
    const b = el('button', 'ghost', tr('fg.rename'));
    b.onclick = () => {
      rnEdit = true; const inp = el('input'); inp.type = 'text'; inp.maxLength = 16; inp.value = nm; inp.autocomplete = 'off';
      const ok = el('button', 'solid', tr('fg.rename.ok'));
      ok.onclick = async () => { try { showErr(''); SO = norm(await glory.googleRename(inp.value)); rnEdit = false; renderFriends(); } catch (e) { showErr(clean(e)); } };
      inp.onkeydown = (e) => { if (e.key === 'Enter') ok.click(); else if (e.key === 'Escape') { rnEdit = false; renderRename(); } };
      box.replaceChildren(inp, ok); inp.focus();
    };
    box.append(b);
  }
  function renderFriends() {
    const badge = $('#fr-badge'), n = SO.incoming.length;
    badge.hidden = !n; badge.textContent = n;
    $('#fr-setup').hidden = SO.configured; $('#fr-main').hidden = !SO.configured || !!SO.needGoogle;
    renderGoogle(); renderRename();
    if (SO.configured && SO.error) showErr(SO.error);
    try { if (window.zlRender) window.zlRender(SO); } catch (e) { console.error(e); }
    const fid = SO.me && SO.me.fid; $('#fr-myid').hidden = !fid;
    if (fid) $('#fr-myid-v').textContent = fid.replace(/(\d{4})(?=\d)/g, '$1-');
    const list = $('#fr-list'); list.replaceChildren();
    if (filter === 'pending') {
      if (SO.incoming.length) list.append(el('li', 'fr-sec', tr('fr.pendingIn')));
      for (const u of SO.incoming) list.append(row(u, tr('fr.rel.in'), [btn(tr('fr.accept'), 'go', () => run(() => glory.socialAccept(u.id))), btn(tr('fr.decline'), '', () => run(() => glory.socialDecline(u.id)))]));
      if (SO.outgoing.length) list.append(el('li', 'fr-sec', tr('fr.pendingOut')));
      for (const u of SO.outgoing) list.append(row(u, tr('fr.rel.out'), [btn(tr('fr.cancel'), '', () => run(() => glory.socialDecline(u.id)))]));
      $('#fr-empty').hidden = list.children.length > 0; return;
    }
    const rank = (f) => (f.presence.status === 'playing' ? 0 : f.presence.status === 'online' ? 1 : 2);
    const fl = SO.friends.filter((f) => filter === 'all' || (filter === 'online' && f.presence.status !== 'offline') || (filter === 'playing' && f.presence.status === 'playing'))
      .sort((a, b) => rank(a) - rank(b) || dname(a).localeCompare(dname(b)));
    for (const f of fl) {
      const b = [];
      if (joinable(f.presence)) b.push(btn(tr('fr.join'), 'go', () => join(f)));
      const r = row(f, (f.profile && f.profile.status && f.presence.status === 'offline') ? f.profile.status : presenceText(f.presence), b, f.presence.status === 'offline' ? '' : (['idle', 'dnd'].includes(f.presence.mode) ? f.presence.mode : f.presence.status));
      r.onclick = () => showProfile(f);
      list.append(r);
    }
    $('#fr-empty').hidden = list.children.length > 0;
  }
  document.querySelectorAll('#fr-filter button').forEach((b) => (b.onclick = () => {
    filter = b.dataset.f;
    document.querySelectorAll('#fr-filter button').forEach((x) => x.classList.toggle('on', x === b));
    renderFriends();
  }));

  // Tìm người chơi và kết bạn
  async function search() {
    const q = $('#fr-search').value.trim(), box = $('#fr-results'), ul = $('#fr-res-list');
    if (q.length < 2 || /^[\d\s-]+$/.test(q)) { box.hidden = true; return; }     // dãy số = ID kết bạn, không tìm theo tên
    try {
      const users = await glory.socialSearch(q); ul.replaceChildren();
      for (const u of users) {
        const b = u.rel === 'none' ? [btn(tr('fr.add'), 'go', async () => { await run(() => glory.socialRequest(u.id)); search(); })]
          : u.rel === 'in' ? [btn(tr('fr.accept'), 'go', async () => { await run(() => glory.socialAccept(u.id)); search(); })] : [];
        ul.append(row(u, tr('fr.rel.' + u.rel) === 'fr.rel.none' ? '@' + u.name : tr('fr.rel.' + u.rel), b));
      }
      if (!users.length) ul.append(el('li', 'fr-sec', tr('fr.noresult')));
      box.hidden = false; showErr('');
    } catch (e) { showErr(clean(e)); }
  }
  $('#fr-search').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 350); });
  $('#fr-search').addEventListener('keydown', (e) => e.key === 'Enter' && $('#fr-add').click());
  $('#fr-myid-copy').onclick = async () => { const b = $('#fr-myid-copy'), v = ($('#fr-myid-v').textContent || '').replace(/-/g, ''); try { await navigator.clipboard.writeText(v); b.textContent = tr('hub.copied'); setTimeout(() => (b.textContent = tr('hub.copy')), 1400); } catch {} };
  $('#fr-add').onclick = async () => {
    const n = $('#fr-search').value.trim(); if (!n) return;
    await run(() => glory.socialRequest(n)); $('#fr-search').value = ''; $('#fr-results').hidden = true;
  };
  $('#fr-connect').onclick = async () => {
    const url = $('#fr-url').value.trim(); if (!url) return;
    showErr(tr('fr.connecting'));
    await saveSet({ socialUrl: url });
    run(() => glory.socialSync());
  };
  $('#fr-url').addEventListener('keydown', (e) => e.key === 'Enter' && $('#fr-connect').click());

  const safeRender = () => { try { renderFriends(); } catch (e) { try { showErr(clean(e)); } catch {} } };
  window.frOpen = async () => { try { SO = norm(await glory.socialSync()); } catch (e) { showErr(clean(e)); } safeRender(); };
  window.frRefresh = () => glory.socialSync().then((v) => { SO = norm(v); safeRender(); }).catch(() => {});
  glory.onSocial((v) => { SO = norm(v); safeRender(); try { if (window.pfRefresh) pfRefresh(); } catch {} });
  glory.socialState().then((v) => { SO = norm(v); safeRender(); }).catch(() => {});
  langHooks.push(renderFriends);

  window.__soState = () => SO;
  window.frShowProfile = showProfile; window.frJoin = join; window.frJoinable = joinable; window.frPresenceText = presenceText;
})();
