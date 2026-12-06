// Thông báo cập nhật: hộp thoại giữa màn hình (dung lượng cần tải, đã tải, "Có gì mới", Remind me later / Update), tự cài sau khi tải xong,
// thẻ nhỏ ở góc khi cho tải nền, và nút kiểm tra trong Cài đặt.
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let U = null, manual = false, bg = false, closed = false;
  const MB = (n) => (n >= 1e9 ? (n / 1e9).toFixed(2) + ' GB' : (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + ' MB');            // cùng cách tính với trang GitHub (1 MB = 1.000.000 byte)
  const lang = () => (typeof S !== 'undefined' && S.settings && S.settings.language === 'vi' ? 'vi' : 'en');

  function sparkles(box) { for (let i = 0; i < 7; i++) { const s = el('i', 'up-sp'); s.style.left = 8 + i * 13 + '%'; s.style.animationDelay = -i * 0.55 + 's'; s.style.animationDuration = 2.6 + (i % 3) * 0.7 + 's'; box.append(s); } }
  const notesOf = (info) => { const nl = info && info.notesLang; return (nl && (nl[lang()] || nl.en || nl.vi)) || (info && info.notes) || []; };
  const timeLeft = () => { if (!U.speed || !U.total) return ''; const s = Math.max(1, Math.round((U.total - U.transferred) / U.speed)); return s >= 90 ? tr('up.min', { n: Math.ceil(s / 60) }) : tr('up.sec', { n: s }); };

  function bar(c, compact) {
    const total = U.total || (U.info && U.info.size) || 0, done = Math.min(U.transferred || 0, total || U.transferred || 0);
    const xp = el('div', 'up-xp'), fill = el('i'); fill.style.width = Math.max(3, U.pct || 0) + '%'; xp.append(fill, el('span', '', (U.pct || 0) + '%')); c.append(xp);
    const row = el('div', 'up-stats');
    row.append(el('span', '', total ? `${tr('up.dled')}: ${MB(done)} / ${MB(total)}` : `${tr('up.dled')}: ${MB(done)}`));
    if (U.speed) row.append(el('span', '', `${(U.speed / 1e6).toFixed(1)} MB/s${timeLeft() ? ' · ' + timeLeft() : ''}`));
    c.append(row);
  }

  function dialog() {
    const open = U && !closed && ((U.phase === 'available' && (!U.skipped || manual)) || (U.phase === 'downloading' && !bg) || U.phase === 'ready' || U.phase === 'installing' || (U.phase === 'error' && !!U.info && manual));
    const mini = U && U.phase === 'downloading' && bg && !closed;
    let back = $('#upd-modal'), card = $('#upd-card');
    if (!mini && card) { card.classList.add('out'); setTimeout(() => card.remove(), 280); }
    if (!open && !mini) { if (back) { back.classList.add('out'); setTimeout(() => back.remove(), 220); } return; }
    if (mini) {                                                              // tải nền: thẻ nhỏ ở góc
      if (back) back.remove();
      if (!card || card.classList.contains('out')) { if (card) card.remove(); card = el('aside', 'upd-card'); card.id = 'upd-card'; document.body.append(card); } else card.replaceChildren();
      const h = el('div', 'up-head'), t = el('div', 'up-ttl'); t.append(el('b', '', tr('up.dl'))); h.append(el('i', 'up-orb'), t); card.append(h); bar(card, true);
      const b = el('button', 'ghost up-open', tr('up.show')); b.onclick = () => { bg = false; dialog(); }; card.append(b);
      return;
    }
    if (back && !back.classList.contains('out')) back.firstChild.replaceChildren(); else { if (back) back.remove(); back = el('div', 'upd-back'); back.id = 'upd-modal'; back.append(el('div', 'upd-dlg')); back.firstChild.setAttribute('role', 'alertdialog'); back.firstChild.setAttribute('aria-modal', 'true'); document.body.append(back); }
    const c = back.firstChild, info = U.info || {};
    const title = U.phase === 'installing' ? 'up.installing' : U.phase === 'ready' ? 'up.ready' : U.phase === 'downloading' ? 'up.dl' : U.phase === 'error' ? 'up.errt' : 'up.title';
    const head = el('div', 'up-head'), ttl = el('div', 'up-ttl'); ttl.append(el('b', '', tr(title)));
    const ver = el('span', 'up-ver'); ver.append(el('em', '', 'v' + U.current), el('span', 'up-arrow', '➜'), el('em', 'new', 'v' + info.version)); ttl.append(ver);
    head.append(el('i', 'up-orb'), ttl); c.append(head); sparkles(head);

    if (U.phase === 'available') {
      c.append(el('p', 'up-size', `${tr('up.size')}: ${info.size ? MB(info.size) : tr('up.unknown')}`));
      const notes = notesOf(info);
      c.append(el('h5', '', tr('up.notes')));
      const ul = el('ul', 'up-notes'); (notes.length ? notes : [tr('up.nonotes')]).forEach((n) => ul.append(el('li', '', n))); c.append(ul);
      const act = el('div', 'up-act'), later = el('button', 'ghost', tr('up.later')), go = el('button', 'solid', tr(U.mode === 'auto' || U.mode === 'portable' ? 'up.update' : 'up.get'));
      later.onclick = async () => { closed = true; manual = false; U = await glory.updLater(); dialog(); status(); };
      go.onclick = async () => { manual = true; closed = false; bg = false; U = await glory.updDownload(); dialog(); status(); };
      act.append(later, go); c.append(act);
    } else if (U.phase === 'downloading') {
      bar(c); c.append(el('p', 'up-sub', tr('up.keep')));
      const act = el('div', 'up-act'), b = el('button', 'ghost', tr('up.hide')); b.onclick = () => { bg = true; dialog(); }; act.append(b); c.append(act);
    } else if (U.phase === 'installing') {
      const sp = el('div', 'up-wait'); sp.append(el('i', 'up-spin'), el('span', '', tr('up.installingd'))); c.append(sp);
    } else if (U.phase === 'ready') {
      c.append(el('p', 'up-sub', tr(U.note === 'ingame' ? 'up.ingame' : 'up.readyd')));
      const act = el('div', 'up-act'), later = el('button', 'ghost', tr('up.later')), go = el('button', 'solid', tr('up.restart'));
      later.onclick = () => { closed = true; dialog(); };
      go.onclick = async () => { const r = await glory.updInstall(); if (r && r.error === 'ingame') { U = { ...U, note: 'ingame' }; dialog(); } };
      act.append(later, go); c.append(act);
    } else if (U.phase === 'error') {
      c.append(el('p', 'up-sub bad', tr(U.error === 'install' ? 'up.errinst' : U.error === 'notwritable' ? 'up.errw' : 'up.err')));
      if (U.detail) c.append(el('p', 'up-detail', U.detail));
      const act = el('div', 'up-act'), cl = el('button', 'ghost', tr('up.close')), r = el('button', 'solid', tr('up.retry')), m = el('button', 'ghost', tr('up.manual'));
      cl.onclick = () => { closed = true; dialog(); }; r.onclick = async () => { closed = false; bg = false; U = U.error === 'install' ? (await glory.updInstall(), U) : await glory.updDownload(); dialog(); };
      m.onclick = () => glory.updPage && glory.updPage();
      act.append(cl, r, m); c.append(act);
    }
  }

  function status() {
    const s = $('#upd-status'), b = $('#upd-check'); if (!s || !b) return;
    b.disabled = !U || U.phase === 'checking' || U.phase === 'downloading' || U.phase === 'installing';
    const v = U && U.info ? U.info.version : '';
    s.textContent = !U ? '' : U.mode === 'off' ? tr('up.off') : U.phase === 'checking' ? tr('up.checking') : U.phase === 'downloading' ? tr('up.dl') + ' ' + U.pct + '%'
      : U.phase === 'installing' ? tr('up.installing') : U.phase === 'ready' ? tr('up.ready') : (U.phase === 'available' || (U.info && U.snoozed)) ? tr(U.skipped ? 'up.skipped' : 'up.has', { v }) : U.phase === 'error' ? tr('up.fail') : U.phase === 'none' ? tr('up.latest', { v: U.current }) : '';
    s.classList.toggle('has', !!U && (U.phase === 'available' || U.phase === 'ready'));
    s.onclick = () => { if (U && (U.phase === 'available' || U.info)) { closed = false; manual = true; if (U.phase === 'idle' && U.info && U.snoozed) U = { ...U, phase: 'available' }; dialog(); } };
    s.style.cursor = U && U.phase === 'available' ? 'pointer' : '';
  }
  const apply = (u) => { const was = U && U.info ? U.info.version : ''; U = u; if (u && u.info && u.info.version !== was) { closed = false; bg = false; } if (u && (u.phase === 'checking' || (u.phase === 'available' && !was))) closed = false; dialog(); status(); };

  const btn = $('#upd-check');
  if (btn) btn.onclick = async () => { manual = true; closed = false; btn.disabled = true; apply({ ...(U || {}), phase: 'checking' }); apply(await glory.updCheck()); };
  if (window.glory && glory.onUpd) { glory.onUpd(apply); glory.updState().then(apply).catch(() => {}); }
  if (typeof langHooks !== 'undefined') langHooks.push(() => { dialog(); status(); });
  // xem thử giao diện: updDemo('available'|'downloading'|'ready'|'installing'|'error')
  window.updDemo = (phase) => { closed = false; bg = false; manual = true; apply({ phase: phase || 'available', mode: 'auto', current: '1.0.8', pct: 42, speed: 3200000, transferred: 52e6, total: 124e6, note: '', error: 'download', detail: 'net::ERR_CONNECTION_RESET',
    info: { version: '1.0.9', size: 124e6, notes: ['Voice rooms for up to 5 friends'], notesLang: { en: ['Voice rooms for up to 5 friends', 'Overlay shows who is speaking in game', 'Faster friend list'], vi: ['Phòng voice nhóm tối đa 5 bạn', 'Bảng nổi hiện ai đang nói trong game', 'Danh sách bạn bè nhanh hơn'] } } }); };
})();
