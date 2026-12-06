// Thanh bạn bè kiểu Discord ở màn hình chính: danh sách bạn (đang chơi / online / offline), nhắn tin, bảng emoji, thông báo tin mới.
(() => {
  const dock = $('#fdock');
  if (!dock) return;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const avatarOf = (u) => (u.profile && u.profile.avatar) || `https://minotar.net/helm/${encodeURIComponent(u.name)}/64`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;
  const MAXLEN = 500;
  let SO = { configured: false, connected: false, friends: [], incoming: [], error: '' };
  let open = null, q = '', primed = false, pollT = 0, emojiOpen = false, emojiTab = 'recent';
  const pref = store.get('glory.dock.collapsed');
  let collapsed = pref == null ? window.innerWidth < 1180 : pref === '1';
  const MSGS = {}, lastSeen = {};
  const friend = (id) => SO.friends.find((f) => f.id === id);

  const toasts = el('div', 'dk-toasts'); toasts.setAttribute('aria-live', 'polite'); document.body.append(toasts);

  // ---- Bộ khung ----
  const head = el('div', 'dk-head'), title = el('b', 'dk-title'), count = el('span', 'dk-count');
  const bAdd = el('button', 'dk-ib'), bCol = el('button', 'dk-ib dk-col');
  bAdd.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  bCol.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 6l6 6-6 6M5 6l6 6-6 6"/></svg>';
  head.append(title, count, bAdd, bCol);
  const search = el('input', 'dk-search'); search.type = 'text'; search.maxLength = 32; search.autocomplete = 'off';
  const pend = el('button', 'dk-pend'); pend.hidden = true;
  const list = el('ul', 'dk-list');
  const state = el('div', 'dk-state'); state.hidden = true;
  const listView = el('div', 'dk-view'); listView.append(head, search, pend, state, list);

  const chat = el('div', 'dk-chat'); chat.hidden = true;
  const cHead = el('div', 'dk-chead'), cBack = el('button', 'dk-ib'), cAv = el('div', 'dk-av'), cAvImg = el('img'), cDot = el('i');
  cBack.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  cAvImg.alt = ''; cAv.append(cAvImg, cDot);
  const cInfo = el('div', 'dk-cinfo'), cName = el('b'), cSub = el('span'); cInfo.append(cName, cSub);
  const cJoin = el('button', 'dk-go'), cProf = el('button', 'dk-ib'), cCall = el('button', 'dk-ib dk-call');
  cCall.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>';
  cProf.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
  const cMore = el('button', 'dk-ib'); cMore.textContent = '⋯'; cHead.append(cBack, cAv, cInfo, cJoin, cCall, cProf, cMore);
  const msgs = el('div', 'dk-msgs'), err = el('div', 'dk-err'); err.hidden = true;
  const comp = el('div', 'dk-comp'), box = el('textarea', 'dk-input'), bEmo = el('button', 'dk-ib dk-emo'), bSend = el('button', 'dk-send'), cnt = el('span', 'dk-cnt');
  box.rows = 1; box.autocomplete = 'off'; box.spellcheck = false;
  bEmo.textContent = '😊'; bSend.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 20.5v-6l9-2.5-9-2.5v-6l19 8.5z"/></svg>';
  comp.append(bEmo, box, cnt, bSend);
  const pop = el('div', 'dk-pop'); pop.hidden = true;
  const menu = el('div', 'dk-menu'); menu.hidden = true;
  chat.append(cHead, msgs, err, pop, menu, comp);
  dock.append(listView, chat);

  // ---- Emoji ----
  const EMO = {
    smile: '😀😃😄😁😆😅😂🤣😊😇🙂😉😍🥰😘😋😛😜🤪😎🤓🥳🤩😏😒🙄😬🤔🤨😐😶😴🤤😪😷🤒🤯🥵🥶😱😨😰😢😭😤😡🤬😈💀☠️👻🤖🤡💩',
    hand: '👍👎👌✌️🤞🤟🤘🤙👈👉👆👇☝️👋🤚✋🖖👏🙌🤝🙏💪🫡🫶👀🧠🦾🫵🤷🙋🤦🙇💃🕺🏃🚶',
    heart: '❤️🧡💛💚💙💜🖤🤍🤎💔❣️💕💞💓💗💖💘💝💯💢💥💫💦💨🔥⭐🌟✨⚡🌈☀️🌙❄️🎉🎊🎁✅❌❓❗‼️⚠️🔔🔒',
    game: '⚔️🛡️⛏️🪓🏹🗡️🔱💎👑🏆🥇🎮🕹️🎯🎲🧱🪵🌲🌳💣🧨🪄🧪🍎🥕🍖🍞🐷🐮🐔🐺🦇🐉🕷️🧟🧌🏰🗺️🧭🔦🪙📦🛠️',
    animal: '🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦉🐺🐗🐴🦄🐝🦋🐢🐍🐙🦑🦀🐬🐳🍎🍌🍉🍇🍓🍑🥭🍍🥝🍅🥑🥕🌽🍞🧀🍖🍗🍔🍟🍕🌮🍣🍜🍰🍪🍩🍫☕🍺',
  };
  const seg = (s) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]);
  window.GloryEmoji = { EMO, seg };
  const TABS = [['recent', '🕘'], ['smile', '😀'], ['hand', '👍'], ['heart', '❤️'], ['game', '⚔️'], ['animal', '🐱']];
  const recent = () => { try { return JSON.parse(store.get('glory.emoji.recent') || '[]').slice(0, 24); } catch { return []; } };
  function drawPop() {
    pop.replaceChildren();
    const tabs = el('div', 'dk-tabs');
    for (const [k, ic] of TABS) { const b = el('button', k === emojiTab ? 'on' : '', ic); b.type = 'button'; b.title = k === 'recent' ? tr('dk.recent') : tr('dk.c.' + k); b.onclick = () => { emojiTab = k; drawPop(); }; tabs.append(b); }
    const grid = el('div', 'dk-grid');
    const items = emojiTab === 'recent' ? recent() : seg(EMO[emojiTab]);
    if (!items.length) grid.append(el('p', 'dk-none', tr('dk.nomatch')));
    for (const e of items) { const b = el('button', '', e); b.type = 'button'; b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => insertEmoji(e); grid.append(b); }
    pop.append(el('div', 'dk-pt', emojiTab === 'recent' ? tr('dk.recent') : tr('dk.c.' + emojiTab)), grid, tabs);
  }
  function insertEmoji(e) {
    const a = box.selectionStart ?? box.value.length, b = box.selectionEnd ?? a;
    box.value = box.value.slice(0, a) + e + box.value.slice(b); box.selectionStart = box.selectionEnd = a + e.length;
    store.set('glory.emoji.recent', JSON.stringify([e, ...recent().filter((x) => x !== e)].slice(0, 24)));
    box.focus(); grow();
  }
  const setEmoji = (v) => { emojiOpen = v; pop.hidden = !v; bEmo.classList.toggle('on', v); if (v) { if (emojiTab === 'recent' && !recent().length) emojiTab = 'smile'; drawPop(); } };
  bEmo.onclick = () => setEmoji(!emojiOpen);
  document.addEventListener('pointerdown', (e) => { if (emojiOpen && !pop.contains(e.target) && !bEmo.contains(e.target)) setEmoji(false); });

  // ---- Danh sách bạn ----
  const sub = (f) => {
    if (f.last && f.last.d) return (f.last.m ? tr('dk.you') : '') + tr('dk.recalledShort');
    if (f.last && f.last.a && !f.last.x) return (f.last.m ? tr('dk.you') : '') + (f.last.a === 1 ? '🖼 ' : '📎 ') + tr(f.last.a === 1 ? 'zl.k.img' : 'zl.k.file');
    if (f.last && f.last.x) return (f.last.m ? tr('dk.you') : '') + f.last.x.replace(/\s+/g, ' ');
    return (f.profile && f.profile.status && f.presence.status === 'offline') ? f.profile.status : window.frPresenceText(f.presence);
  };
  const dotCls = (f) => 'st-' + (f.presence.status === 'offline' ? 'off' : ['idle', 'dnd'].includes(f.presence.mode) ? f.presence.mode : f.presence.status === 'playing' ? 'play' : 'on');
  function row(f) {
    const li = el('li', 'dk-row' + (f.unread ? ' unread' : '') + (open === f.id ? ' cur' : '') + (f.presence.status === 'offline' ? ' offl' : ''));
    li.tabIndex = 0; li.setAttribute('role', 'button'); li.title = dname(f);
    const av = el('div', 'dk-av'), im = el('img'); im.src = avatarOf(f); im.alt = ''; av.append(im, el('i', dotCls(f)));
    const info = el('div', 'dk-info'), nm = el('b', '', dname(f)); if (f.premium) nm.append(' ', el('i', 'prem', '✔'));
    info.append(nm, el('span', '', sub(f)));
    li.append(av, info);
    if (f.unread) li.append(el('em', 'dk-badge', f.unread > 99 ? '99+' : String(f.unread)));
    const go1 = () => openChat(f.id);
    li.onclick = go1; li.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go1(); } };
    return li;
  }
  function renderList() {
    const ok = SO.configured;
    state.hidden = true; list.replaceChildren();
    const onl = SO.friends.filter((f) => f.presence.status !== 'offline').length;
    count.textContent = ok ? String(onl) : ''; count.hidden = !ok || !SO.friends.length;
    const n = SO.incoming.length; pend.hidden = !n; pend.textContent = '🔔 ' + tr('dk.pending', { n });
    search.hidden = !(ok && SO.friends.length > 4);
    if (ok && SO.needGoogle) { state.hidden = false; state.replaceChildren(el('p', '', tr('dk.needg'))); const b = el('button', 'dk-go', tr('dk.needgb')); b.onclick = () => go('friends'); state.append(b); return; }
    if (!ok || (!SO.connected && !SO.friends.length)) {
      state.hidden = false; state.replaceChildren(el('p', '', !ok ? tr('dk.nosrv') : (SO.error || tr('dk.err'))));
      const b = el('button', 'dk-go', tr('dk.setup')); b.onclick = () => go('friends'); state.append(b); return;
    }
    if (!SO.friends.length) { state.hidden = false; state.replaceChildren(el('p', '', tr('dk.empty'))); const b = el('button', 'dk-go', tr('dk.add')); b.onclick = () => go('friends'); state.append(b); return; }
    const needle = q.trim().toLowerCase();
    const fl = SO.friends.filter((f) => !needle || dname(f).toLowerCase().includes(needle) || f.name.toLowerCase().includes(needle));
    const by = (a, b) => (b.unread ? 1 : 0) - (a.unread ? 1 : 0) || dname(a).localeCompare(dname(b));
    const groups = [['dk.playing', fl.filter((f) => f.presence.status === 'playing')], ['dk.online', fl.filter((f) => f.presence.status === 'online')], ['dk.offline', fl.filter((f) => f.presence.status === 'offline')]];
    for (const [k, arr] of groups) { if (!arr.length) continue; list.append(el('li', 'dk-sec', tr(k, { n: arr.length }))); arr.sort(by).forEach((f) => list.append(row(f))); }
    if (!fl.length) list.append(el('li', 'dk-sec', tr('dk.nomatch')));
  }
  search.addEventListener('input', () => { q = search.value; renderList(); });

  // ---- Khung chat ----
  const BIG = /^(?:\p{Extended_Pictographic}|️|‍|\s)+$/u;
  const fmtT = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  const dayLbl = (t) => { const k = dayKey(t), n = Date.now(); return k === dayKey(n) ? tr('dk.today') : k === dayKey(n - 864e5) ? tr('dk.yday') : new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }); };
  // Ẩn tin chỉ trên máy này (bấm vào dòng "Tin đã ẩn" để hiện lại)
  const HIDK = 'glory.dock.hid'; let HID = {}; try { HID = JSON.parse(store.get(HIDK) || '{}') || {}; } catch { HID = {}; }
  const isHid = (id, t) => !!(HID[id] && HID[id].includes(t));
  function setHid(id, t, on) {
    const a = (HID[id] ||= []), i = a.indexOf(t);
    if (on && i < 0) a.push(t); else if (!on && i >= 0) a.splice(i, 1);
    if (a.length > 300) a.splice(0, a.length - 300); if (!a.length) delete HID[id];
    try { store.set(HIDK, JSON.stringify(HID)); } catch {}
  }
  const REACTS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '👎'];
  function applyMsg(id, got) {                       // trộn bản tin mới nhất từ máy chủ vào danh sách
    const arr = MSGS[id] || (MSGS[id] = []), i = arr.findIndex((y) => y.t === got.t && !y.p && !y.fail);
    if (got.h) { if (i >= 0) arr.splice(i, 1); return; }
    const n = { t: got.t, v: got.v || got.t, m: got.m, x: got.x || '' }; if (got.d) n.d = 1; if (got.rm) n.rm = got.rm; if (got.rt) n.rt = got.rt;
    if (got.a && !got.d) { n.a = got.a; if (!n.x) n.x = (got.a.k === 'img' ? '🖼 ' : '📎 ') + got.a.n; }
    if (i >= 0) arr[i] = n; else arr.push(n);
  }
  const act = async (fn) => { showErr(''); try { return await fn(); } catch (e) { showErr(clean(e)); return null; } };
  async function react(x, e) { const id = open, r = await act(() => glory.socialReact(id, x.t, e)); if (r && r.msg) { applyMsg(id, r.msg); if (open === id) renderMsgs(false); } }
  async function recall(x) { const id = open, r = await act(() => glory.socialRecall(id, x.t)); if (r && r.msg) { applyMsg(id, r.msg); const f = friend(id); if (f && f.last && f.last.t === x.t) f.last = { ...f.last, x: '', d: 1 }; renderList(); if (open === id) renderMsgs(false); } }
  async function delMine(x) { const id = open, r = await act(() => glory.socialMsgDel(id, x.t)); if (r) { applyMsg(id, { t: x.t, h: 1 }); if (open === id) renderMsgs(false); } }
  async function clearChat() {
    const id = open; if (!id || !window.confirm(tr('dk.clearq'))) return;
    const r = await act(() => glory.socialMsgClear(id)); if (r) { MSGS[id] = []; const f = friend(id); if (f) f.last = null; renderList(); if (open === id) renderMsgs(true); }
  }
  function closeMenu() { menu.hidden = true; menu.replaceChildren(); }
  function openMenu(x, anchor) {
    menu.replaceChildren();
    const item = (txt, fn, cls) => { const b = el('button', 'dk-mi' + (cls ? ' ' + cls : ''), txt); b.onclick = () => { closeMenu(); fn(); }; menu.append(b); };
    if (x) {
      if (!x.d) {
        const row = el('div', 'dk-mr');
        for (const e of REACTS) { const b = el('button', x.rm === e ? 'on' : '', e); b.onclick = () => { closeMenu(); react(x, e); }; row.append(b); }
        menu.append(row);
        item(tr('dk.copy'), () => { try { navigator.clipboard.writeText(x.x); } catch {} });
        if (x.m) item(tr('dk.recall'), () => recall(x), 'warn');
        item(tr('dk.hide'), () => { setHid(open, x.t, true); renderMsgs(false); });
      }
      item(tr('dk.delme'), () => delMine(x), 'warn');
    } else item(tr('dk.clear'), clearChat, 'warn');
    menu.hidden = false;
    const cr = chat.getBoundingClientRect(), ar = anchor.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
    let left = ar.left - cr.left + (x && x.m ? ar.width - mw : 0), top = ar.bottom - cr.top + 4;
    if (top + mh > cr.height - 8) top = Math.max(8, ar.top - cr.top - mh - 4);
    menu.style.left = Math.max(6, Math.min(left, cr.width - mw - 6)) + 'px'; menu.style.top = top + 'px';
  }
  cMore.onclick = (e) => { e.stopPropagation(); if (!menu.hidden) closeMenu(); else openMenu(null, cMore); };
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.dk-more') && e.target !== cMore) closeMenu(); });
  msgs.addEventListener('scroll', closeMenu, { passive: true });

  function renderMsgs(stick) {
    const f = friend(open); if (!f) return; closeMenu();
    const near = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80, prev = msgs.scrollTop;
    msgs.replaceChildren();
    const arr = MSGS[open] || [];
    if (!arr.length) { msgs.append(el('div', 'dk-hello', tr('dk.nomsg', { n: dname(f) }))); return; }
    let lastDay = -1, lastM = null, lastT = 0, grp = null;
    for (const x of arr) {
      if (x.h) continue;
      if (dayKey(x.t) !== lastDay) { lastDay = dayKey(x.t); msgs.append(el('div', 'dk-day', dayLbl(x.t))); lastM = null; }
      const same = lastM === x.m && x.t - lastT < 5 * 60e3 && grp;
      if (!same) { grp = el('div', 'dk-g ' + (x.m ? 'me' : 'them')); msgs.append(grp); }
      const w = el('div', 'dk-w'); let b;
      if (x.d) b = el('div', 'dk-b gone', tr(x.m ? 'dk.recalledMe' : 'dk.recalled'));
      else if (isHid(open, x.t)) { b = el('div', 'dk-b hid', tr('dk.hidden')); b.title = tr('dk.unhide'); b.onclick = () => { setHid(open, x.t, false); renderMsgs(false); }; }
      else {
        b = el('div', 'dk-b' + (BIG.test(x.x) && seg(x.x.replace(/\s/g, '')).length <= 3 ? ' big' : '') + (x.p ? ' pend' : '') + (x.fail ? ' fail' : ''), x.x);
        b.title = x.fail ? tr('dk.failed') : new Date(x.t).toLocaleString();
        if (x.fail) b.onclick = () => retry(x);
      }
      w.append(b);
      if (!x.p && !x.fail) { const mb = el('button', 'dk-more', '⋯'); mb.title = tr('dk.more'); mb.onclick = (e) => { e.stopPropagation(); openMenu(x, mb); }; w.append(mb); w.oncontextmenu = (e) => { e.preventDefault(); openMenu(x, w); }; }
      grp.append(w);
      if ((x.rm || x.rt) && !x.d) {
        const rx = el('div', 'dk-rx');
        for (const [e, mine] of [[x.rt, false], [x.rm, true]]) if (e) { const c = el('button', 'dk-rc' + (mine ? ' mine' : ''), e); c.title = tr(mine ? 'dk.rxMine' : 'dk.rxTheirs'); if (mine) c.onclick = () => react(x, e); rx.append(c); }
        grp.append(rx);
      }
      lastM = x.m; lastT = x.t;
    }
    if (stick || near) msgs.scrollTop = msgs.scrollHeight; else msgs.scrollTop = prev;
  }
  function paintChatHead() {
    const f = friend(open); if (!f) return;
    cAvImg.src = avatarOf(f); cDot.className = dotCls(f); cName.textContent = dname(f);
    cSub.textContent = window.frPresenceText(f.presence);
    cJoin.hidden = !window.frJoinable(f.presence); cJoin.textContent = '▶'; cJoin.title = tr('dk.join');
    box.placeholder = tr('dk.msgph', { n: dname(f) });
    const busyCall = !!(window.CallUI && CallUI.active());
    cCall.hidden = f.presence.status === 'offline'; cCall.disabled = busyCall; cCall.title = tr('cl.call');
  }
  document.addEventListener('callstate', () => { if (open) paintChatHead(); });
  window.dkOpenId = () => open;
  const grow = () => { box.style.height = 'auto'; box.style.height = Math.min(box.scrollHeight, 110) + 'px'; const n = seg(box.value.trim()).length; cnt.textContent = n > MAXLEN - 60 ? `${n}/${MAXLEN}` : ''; cnt.classList.toggle('bad', n > MAXLEN); bSend.disabled = !n || n > MAXLEN; };
  box.addEventListener('input', grow);
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } else if (e.key === 'Escape') { if (!menu.hidden) closeMenu(); else if (emojiOpen) setEmoji(false); else closeChat(); } });
  bSend.onclick = () => send();
  const showErr = (m) => { err.textContent = m || ''; err.hidden = !m; };

  async function send() {
    const text = box.value.trim(), id = open; if (!text || !id || seg(text).length > MAXLEN) return;
    box.value = ''; grow(); showErr(''); box.focus();
    const m = { t: Date.now(), m: 1, x: text, p: true };
    (MSGS[id] ||= []).push(m); renderMsgs(true);
    await deliver(id, m);
  }
  async function deliver(id, m) {
    try {
      const got = await glory.socialSend(id, m.x);
      const arr = MSGS[id] || [], i = arr.indexOf(m); if (i >= 0) arr.splice(i, 1);
      if (!arr.some((x) => x.t === got.t && !x.p)) arr.push({ t: got.t, v: got.v || got.t, m: 1, x: got.x });
      arr.sort((a, b) => a.t - b.t); const f = friend(id); if (f) { f.last = { t: got.t, m: 1, x: got.x.slice(0, 80) }; f.unread = 0; lastSeen[id] = Math.max(lastSeen[id] || 0, got.t); }
      renderList();
    } catch (e) { delete m.p; m.fail = true; showErr(clean(e)); }
    if (open === id) renderMsgs(true);
  }
  function retry(m) { delete m.fail; m.p = true; m.t = Date.now(); showErr(''); renderMsgs(true); deliver(open, m); }

  async function poll(first) {
    const id = open; if (!id) return;
    const arr = MSGS[id] || (MSGS[id] = []);
    const after = first ? 0 : arr.reduce((n, x) => (x.p || x.fail ? n : Math.max(n, x.v || x.t)), 0);
    try {
      const got = await glory.socialMsgs(id, after, true);
      if (open !== id) return;
      let changed = first;
      for (const x of got) {
        const known = arr.some((y) => y.t === x.t && !y.p && !y.fail);
        if (!known) { const pi = x.m && !x.d && !x.h ? arr.findIndex((y) => y.p && y.x === x.x) : -1; if (pi >= 0) arr.splice(pi, 1); }
        applyMsg(id, x); changed = true;
        if (!x.m && !known && !x.h && !x.d) lastSeen[id] = Math.max(lastSeen[id] || 0, x.t);
      }
      arr.sort((a, b) => a.t - b.t);
      const f = friend(id); if (f && f.unread) { f.unread = 0; renderList(); }
      if (changed) renderMsgs(first);
    } catch (e) { if (first) showErr(clean(e)); }
  }
  const tick = () => { clearInterval(pollT); pollT = 0; if (open && !dock.hidden) pollT = setInterval(() => { if (!document.hidden) poll(false); }, 3000); };

  function openChat(id) {
    const f = friend(id); if (!f) return;
    if (collapsed) setCollapsed(false);
    open = id; listView.hidden = true; chat.hidden = false; showErr(''); setEmoji(false);
    paintChatHead(); renderMsgs(true); poll(true); tick(); renderList();
    setTimeout(() => box.focus(), 30);
  }
  function closeChat() { closeMenu(); open = null; setEmoji(false); chat.hidden = true; listView.hidden = false; tick(); renderList(); }
  cBack.onclick = closeChat;
  cProf.onclick = () => { const f = friend(open); if (f) window.frShowProfile(f); };
  cCall.onclick = () => { if (open && window.CallUI) CallUI.start(open); };
  cJoin.onclick = () => { const f = friend(open); if (f) window.frJoin(f); };
  bAdd.onclick = () => go('friends');
  pend.onclick = () => go('friends');

  function setCollapsed(v) { collapsed = v; store.set('glory.dock.collapsed', v ? '1' : '0'); dock.classList.toggle('rail', v); bCol.title = tr(v ? 'dk.expand' : 'dk.collapse'); bCol.classList.toggle('flip', v); if (v && open) closeChat(); }
  bCol.onclick = () => setCollapsed(!collapsed);

  // ---- Thông báo tin mới ----
  function toast(f) {
    const t = el('button', 'dk-toast');
    const im = el('img'); im.src = avatarOf(f); im.alt = '';
    const tx = el('div'); tx.append(el('b', '', dname(f)), el('span', '', (f.last.x || '').replace(/\s+/g, ' ')));
    t.append(im, tx);
    const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
    t.onclick = () => { close(); go('play'); setTimeout(() => openChat(f.id), 60); };
    toasts.append(t); while (toasts.children.length > 3) toasts.firstChild.remove();
    setTimeout(close, 6500);
  }
  function onSnap(v) {
    if (!v || typeof v !== 'object') return;
    const ok = (a) => (Array.isArray(a) ? a.filter((f) => f && f.id && f.name).map((f) => (f.presence && f.presence.status ? f : { ...f, presence: { status: 'offline' } })) : []);
    v = { ...v, friends: ok(v.friends), incoming: ok(v.incoming) };
    SO = v;
    if (open && !friend(open)) closeChat();
    if (v.connected) {
      for (const f of v.friends) {
        const t = f.last && !f.last.m ? f.last.t : 0;
        if (primed && t > (lastSeen[f.id] || 0) && f.unread) {
          lastSeen[f.id] = t;
          if (open === f.id && !dock.hidden && !document.hidden) poll(false); else toast(f);
        } else if (!primed) lastSeen[f.id] = Math.max(lastSeen[f.id] || 0, t);
      }
      primed = true;
    }
    try { if (open) paintChatHead(); renderList(); } catch (e) { console.error('dock', e); }
  }

  // Chỉ hiện ở màn hình chính
  const page = $('#page-play');
  const vis = () => { dock.hidden = page.hidden; tick(); if (!dock.hidden && open) poll(false); };
  new MutationObserver(vis).observe(page, { attributes: true, attributeFilter: ['hidden'] });

  const labels = () => {
    title.textContent = tr('dk.title'); search.placeholder = tr('dk.search'); bAdd.title = tr('dk.add'); bCol.title = tr(collapsed ? 'dk.expand' : 'dk.collapse');
    cMore.title = tr('dk.more'); cBack.title = tr('dk.back'); cProf.title = tr('dk.profile'); bEmo.title = tr('dk.emoji'); bSend.title = tr('dk.send'); cJoin.title = tr('dk.join');
    if (open) { paintChatHead(); renderMsgs(false); } if (emojiOpen) drawPop(); renderList();
  };
  langHooks.push(labels);
  dock.classList.toggle('rail', collapsed); labels(); vis();
  glory.onSocial(onSnap);
  if (window.__soState) onSnap(window.__soState());
  glory.socialState().then(onSnap).catch(() => {});
  window.dockOpenChat = openChat;
})();
