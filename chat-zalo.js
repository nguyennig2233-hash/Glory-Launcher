// Trang Bạn bè kiểu Zalo: 3 cột (danh sách hội thoại · khung chat · thông tin hội thoại).
// Avatar = mặt skin của người chơi, gửi ảnh / file ≤100 MB, emoji + ký tự đặc biệt, ghim, thả emoji, nhãn, chuyển tiếp.
(() => {
  const page = $('#page-friends'); if (!page) return;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const jget = (k, d) => { try { return JSON.parse(store.get(k) || '') || d; } catch { return d; } };
  const MAXLEN = 2000, FMAX = 100 * 1024 * 1024, IMG_AUTO = 20 * 1024 * 1024;
  const minotar = (n) => `https://minotar.net/helm/${encodeURIComponent(n)}/64`;
  const dname = (u) => (u.profile && u.profile.displayName) || u.name;
  const ICON = {
    pin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M14.5 3l6.5 6.5-2 1-3 3 .5 4.5-1.5 1.5-4-4-5.5 5.5-1-1L10 14.5l-4-4L7.5 9l4.5.5 3-3z"/></svg>',
    img: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>',
    clip: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.5 17.3a1.7 1.7 0 01-2.4-2.4L14.5 7.5"/></svg>',
    smile: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.8"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 20.5v-6l9-2.5-9-2.5v-6l19 8.5z"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01" stroke-width="2.6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l7 7-7 7M21 12H8a5 5 0 00-5 5v2"/></svg>',
    dl: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
    tag: '<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z"/></svg>',
    mute: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 8a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7zM4 4l16 16"/></svg>',
  };
  const ico = (k, cls) => { const s = el('span', cls || 'zl-ic'); s.innerHTML = ICON[k]; return s; };

  // ---- Trạng thái ----
  let SO = { friends: [], me: null }, sel = null, q = '', tab = 'all', labelFilter = '', infoOpen = store.get('glory.zl.info') !== '0';
  const MSGS = {}, PEND = {}, DRAFT = {}, IMG = {}, SEEN = {};
  let MUTE = jget('glory.zl.mute', []), UNR = jget('glory.zl.unr', []), HIDE = jget('glory.zl.hide', {}), pollT = 0, lastRef = 0, busyPoll = false, searchQ = '', searchOn = false, searchAt = 0;
  const saveLocal = () => { store.set('glory.zl.mute', JSON.stringify(MUTE)); store.set('glory.zl.unr', JSON.stringify(UNR)); store.set('glory.zl.hide', JSON.stringify(HIDE)); };
  const friend = (id) => SO.friends.find((f) => f.id === id);
  const labels = () => (SO.me && SO.me.labels) || [];
  const labelOf = (f) => { const id = f.cm && f.cm.lb; return id ? labels().find((l) => l.id === id) : null; };

  // ---- Khung ----
  const zl = el('div', 'zl'); zl.hidden = true;
  const left = el('aside', 'zl-left'), mid = el('section', 'zl-mid'), right = el('aside', 'zl-right');
  zl.append(left, mid, right);
  const h2 = page.querySelector('h2'); (h2 || page.firstChild).after(zl);
  const manage = el('div', 'zl-manage'); manage.hidden = true;
  const mHead = el('div', 'zl-mhead'), mClose = el('button', 'zl-ib', '✕'); mHead.append(el('b', '', ''), mClose); mHead.firstChild.dataset.i18n = 'zl.manage';
  manage.append(mHead); zl.append(manage); let movedMain = false;                      // chỉ dời #fr-main vào khung quản lý khi giao diện chat thật sự được bật
  mClose.onclick = () => (manage.hidden = true);
  const toastBox = el('div', 'zl-toast'); toastBox.hidden = true; zl.append(toastBox);
  let toastT = 0;
  const toast = (m, bad) => { toastBox.textContent = m; toastBox.classList.toggle('bad', !!bad); toastBox.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (toastBox.hidden = true), bad ? 5200 : 2400); };
  const act = async (fn) => { try { return await fn(); } catch (e) { toast(clean(e), true); return null; } };

  // ---- Cột trái ----
  const lTop = el('div', 'zl-ltop'), sBox = el('label', 'zl-search'), sIn = el('input'), bAdd = el('button', 'zl-ib'), bMy = el('span', 'zl-me');
  sIn.type = 'text'; sIn.maxLength = 32; sIn.autocomplete = 'off'; sIn.dataset.i18nPh = 'zl.search'; sBox.append(ico('search'), sIn);
  bAdd.append(ico('plus')); bAdd.dataset.tip = 'zl.addfriend'; bAdd.title = tr('zl.addfriend');
  lTop.append(sBox, bAdd);
  const lTabs = el('div', 'zl-tabs'), tAll = el('button', 'on', ''), tUn = el('button', '', ''), tLab = el('button', 'zl-lab', '');
  tAll.dataset.i18n = 'zl.all'; tUn.dataset.i18n = 'zl.unread'; tLab.dataset.i18n = 'zl.classify'; lTabs.append(tAll, tUn, tLab);
  const pendBar = el('button', 'zl-pend'); pendBar.hidden = true;
  const list = el('ul', 'zl-list'), lEmpty = el('div', 'zl-lempty'); lEmpty.hidden = true;
  left.append(lTop, lTabs, pendBar, list, lEmpty);
  const setTab = (t) => { tab = t; tAll.classList.toggle('on', t === 'all' && !labelFilter); tUn.classList.toggle('on', t === 'unread'); tLab.classList.toggle('on', !!labelFilter); renderList(); };
  tAll.onclick = () => { labelFilter = ''; setTab('all'); }; tUn.onclick = () => { labelFilter = ''; setTab('unread'); };
  tLab.onclick = (e) => { e.stopPropagation(); const r = tLab.getBoundingClientRect(); const items = [{ t: tr('zl.all'), fn: () => { labelFilter = ''; setTab('all'); } }, ...labels().map((l) => ({ t: l.n, dot: l.c, fn: () => { labelFilter = l.id; setTab('all'); } })), { sep: 1 }, { t: tr('zl.labels.manage'), fn: () => labelDlg() }]; menu(items, r.left, r.bottom + 4); };
  bAdd.onclick = () => { manage.hidden = !manage.hidden; };
  pendBar.onclick = () => { manage.hidden = false; const b = document.querySelector('#fr-filter button[data-f="pending"]'); if (b) b.click(); };
  sIn.oninput = () => { q = sIn.value.trim().toLowerCase(); renderList(); };

  const timeLbl = (t) => {
    const d = new Date(t), n = new Date(), dk = (x) => x.getFullYear() * 400 + x.getMonth() * 32 + x.getDate();
    if (dk(d) === dk(n)) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (dk(d) === dk(new Date(Date.now() - 864e5))) return tr('zl.yday');
    if (Date.now() - t < 6 * 864e5) return d.toLocaleDateString([], { weekday: 'short' });
    return d.toLocaleDateString([], { day: '2-digit', month: '2-digit' });
  };
  const preview = (f) => {
    const l = f.last; if (!l) return (f.profile && f.profile.status) || window.frPresenceText(f.presence);
    const who = l.m ? tr('zl.you') : '';
    if (l.d) return who + tr('zl.recalled');
    if (l.a && !l.x) return who + (l.a === 1 ? '[' + tr('zl.k.img') + ']' : '[' + tr('zl.k.file') + ']');
    return who + (l.a ? (l.a === 1 ? '🖼 ' : '📎 ') : '') + (l.x || '').replace(/\s+/g, ' ');
  };
  const FACE = new Map();
  function faceOf(f) {                                                           // mặt từ skin tự chọn (offline/Google) của bạn bè
    const k = f.name + ':' + f.sk; if (FACE.has(k)) return FACE.get(k);
    const p = window.GloryGrab.skin(f.name, f.id, f.sk).then((s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(i, 8, 8, 8, 8, 0, 0, 64, 64); x.drawImage(i, 40, 8, 8, 8, 0, 0, 64, 64); ok(c.toDataURL()); }; i.onerror = no; i.src = s.url; }));
    FACE.set(k, p); if (FACE.size > 40) FACE.delete(FACE.keys().next().value); return p;
  }
  function avatar(f, cls) {
    const w = el('div', 'zl-av' + (cls ? ' ' + cls : '')), im = el('img'); im.alt = ''; im.className = 'px';
    im.src = (f.premium || !(f.profile && f.profile.avatar)) ? minotar(f.name) : f.profile.avatar;
    im.onerror = () => { im.onerror = null; im.src = minotar(f.name); };
    if (f.sk && window.GloryGrab) faceOf(f).then((u) => { im.onerror = null; im.src = u; }).catch(() => {});
    w.append(im); if (f.name && f.id && cls !== 'ghost') { if (f.sk) w.dataset.sk = f.sk; w.dataset.fname = f.name; w.dataset.fid = f.id; if (window.GloryGrab && GloryGrab.gone(f.id)) w.classList.add('zl-gone'); }
    if (f.presence && f.presence.status !== 'offline') w.append(el('i', 'st-' + (['idle', 'dnd'].includes(f.presence.mode) ? f.presence.mode : f.presence.status === 'playing' ? 'play' : 'on')));
    return w;
  }
  const unreadN = (f) => (UNR.includes(f.id) && sel !== f.id ? Math.max(1, f.unread || 0) : f.unread || 0);
  function order() {
    order.n = 0;
    const pin = (f) => (f.cm && f.cm.pin ? 1 : 0);
    return SO.friends.filter((f) => {
      if (HIDE[f.id] && !(f.last && f.last.t > HIDE[f.id])) return false;
      if (q && !dname(f).toLowerCase().includes(q) && !f.name.toLowerCase().includes(q)) return false;
      if (tab === 'unread' && !unreadN(f)) return false;
      if (labelFilter && !(f.cm && f.cm.lb === labelFilter)) return false;
      return true;
    }).sort((a, b) => pin(b) - pin(a) || ((b.last && b.last.t) || 0) - ((a.last && a.last.t) || 0) || dname(a).localeCompare(dname(b)));
  }
  let listAnim = true; const order2 = { n: 0 };
  function renderList() {
    order.n = 0;
    const n = (SO.incoming || []).length; pendBar.hidden = !n; pendBar.textContent = '🔔 ' + tr('zl.pending', { n });
    list.replaceChildren(); const arr = order(); order.n = 0;
    for (const f of arr) {
      const li = el('li', 'zl-row' + (sel === f.id ? ' cur' : '') + (unreadN(f) ? ' unr' : '') + (listAnim ? ' in' : '')); li.tabIndex = 0; li.dataset.id = f.id; li.style.setProperty('--i', Math.min(order.n++, 14));
      const info = el('div', 'zl-info'), top = el('div', 'zl-r1'), nm = el('b', '', dname(f));
      if (f.cos && f.cos.color) nm.style.color = f.cos.color;
      const lb = labelOf(f); top.append(nm); if (lb) { const t = ico('tag', 'zl-tag'); t.style.color = lb.c; t.title = lb.n; top.append(t); }
      top.append(el('span', 'zl-time', f.last ? timeLbl(f.last.t) : ''));
      const bot = el('div', 'zl-r2'), pv = el('span', 'zl-pv', preview(f)); bot.append(pv);
      if (MUTE.includes(f.id)) bot.append(ico('mute', 'zl-mu'));
      if (f.cm && f.cm.pin) bot.append(ico('pin', 'zl-pn'));
      const u = unreadN(f); if (u && !MUTE.includes(f.id)) bot.append(el('em', 'zl-badge', u > 99 ? '99+' : String(u))); else if (u) bot.append(el('em', 'zl-badge dim', ''));
      info.append(top, bot); li.append(avatar(f), info);
      li.onclick = () => open(f.id); li.onkeydown = (e) => { if (e.key === 'Enter') open(f.id); };
      li.oncontextmenu = (e) => { e.preventDefault(); rowMenu(f, e.clientX, e.clientY); };
      list.append(li);
    }
    listAnim = false;
    lEmpty.hidden = arr.length > 0 || !SO.friends.length ? true : false;
    if (!arr.length) { lEmpty.hidden = false; lEmpty.textContent = SO.friends.length ? tr('zl.nomatch') : tr('zl.nofriends'); }
  }

  // ---- Menu chuột phải / bấm ----
  const mnu = el('div', 'zl-menu'); mnu.hidden = true; document.body.append(mnu);
  function menu(items, x, y) {
    mnu.replaceChildren();
    for (const it of items) {
      if (it.sep) { mnu.append(el('hr')); continue; }
      if (it.row) { const r = el('div', 'zl-mrow'); for (const e of it.row) { const b = el('button', e.on ? 'on' : '', e.t); b.onclick = () => { mnu.hidden = true; e.fn(); }; r.append(b); } mnu.append(r); continue; }
      const b = el('button', 'zl-mi' + (it.bad ? ' bad' : ''));
      if (it.dot) { const d = el('i', 'zl-dot'); d.style.background = it.dot; b.append(d); }
      b.append(el('span', '', it.t)); if (it.on) b.append(el('em', '', '✓'));
      b.onclick = () => { if (it.keep) { it.fn(); return; } mnu.hidden = true; it.fn(); };
      mnu.append(b);
    }
    mnu.hidden = false; const w = mnu.offsetWidth, h = mnu.offsetHeight;
    mnu.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px'; mnu.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px';
  }
  document.addEventListener('pointerdown', (e) => { if (!mnu.hidden && !mnu.contains(e.target)) mnu.hidden = true; if (pickOn && !pick.contains(e.target) && !e.target.closest('.zl-emo-b, .zl-mre')) setPick(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { mnu.hidden = true; setPick(false); fwdDlg.hidden = true; labDlg.hidden = true; viewer.hidden = true; } });
  addEventListener('blur', () => (mnu.hidden = true));

  const setMeta = (id, m) => act(async () => { const v = await glory.socialCMeta(id, m); applySnap(v); });
  function rowMenu(f, x, y) {
    const pinned = !!(f.cm && f.cm.pin), muted = MUTE.includes(f.id), cur = f.cm && f.cm.lb;
    const items = [
      { t: tr(pinned ? 'zl.unpin.c' : 'zl.pin.c'), fn: () => setMeta(f.id, { pin: !pinned }) },
      { t: tr('zl.classify'), keep: 1, fn: () => menu([{ t: tr('zl.classify'), fn() {}, keep: 1 }, { sep: 1 }, ...labels().map((l) => ({ t: l.n, dot: l.c, on: cur === l.id, fn: () => setMeta(f.id, { label: cur === l.id ? '' : l.id }) })), ...(cur ? [{ t: tr('zl.label.none'), fn: () => setMeta(f.id, { label: '' }) }] : []), { sep: 1 }, { t: tr('zl.labels.manage'), fn: () => labelDlg() }], x, y) },
      { t: tr(UNR.includes(f.id) ? 'zl.markread' : 'zl.markunread'), fn: () => { UNR = UNR.includes(f.id) ? UNR.filter((i) => i !== f.id) : [...UNR, f.id]; saveLocal(); renderList(); } },
      { t: tr(muted ? 'zl.unmute' : 'zl.mute'), fn: () => { MUTE = muted ? MUTE.filter((i) => i !== f.id) : [...MUTE, f.id]; saveLocal(); renderList(); if (sel === f.id) renderRight(); } },
      { t: tr('zl.hide'), fn: () => { HIDE[f.id] = Date.now(); saveLocal(); if (sel === f.id) open(null); else renderList(); } },
      { sep: 1 },
      { t: tr('zl.deleteconv'), bad: 1, fn: () => clearConv(f.id) },
    ];
    menu(items, x, y);
  }
  async function clearConv(id) {
    if (!window.confirm(tr('zl.deleteq'))) return;
    const r = await act(() => glory.socialMsgClear(id)); if (!r) return;
    MSGS[id] = []; const f = friend(id); if (f) f.last = null; renderList(); if (sel === id) { renderMsgs(true); renderRight(); }
  }

  // ---- Cột giữa ----
  const empty = el('div', 'zl-none'); empty.innerHTML = '<div class="zl-none-card"><b></b><p></p></div>'; empty.querySelector('b').dataset.i18n = 'zl.welcome'; empty.querySelector('p').dataset.i18n = 'zl.welcome.p';
  const chat = el('div', 'zl-chat'); chat.hidden = true; mid.append(empty, chat);
  const cHead = el('header', 'zl-chead'), cWho = el('div', 'zl-cwho'), cName = el('b'), cSub = el('span');
  const cJoin = el('button', 'zl-go'), bSearch = el('button', 'zl-ib'), bInfo = el('button', 'zl-ib');
  bSearch.append(ico('search')); bInfo.append(ico('info')); bSearch.title = tr('zl.searchchat'); bInfo.title = tr('zl.info'); cJoin.dataset.i18n = 'fr.join';
  const cAvBox = el('div', 'zl-cav'); cWho.append(cName, cSub); cHead.append(cAvBox, cWho, cJoin, bSearch, bInfo);
  const sBar = el('div', 'zl-sbar'); sBar.hidden = true;
  const sbIn = el('input'), sbCnt = el('span'), sbUp = el('button', 'zl-ib', '▲'), sbDn = el('button', 'zl-ib', '▼'), sbX = el('button', 'zl-ib', '✕');
  sbIn.type = 'text'; sbIn.dataset.i18nPh = 'zl.searchchat'; sBar.append(sbIn, sbCnt, sbUp, sbDn, sbX);
  const pinBar = el('div', 'zl-pinbar'); pinBar.hidden = true;
  const body = el('div', 'zl-body'), msgs = el('div', 'zl-msgs'); body.append(msgs);
  const drop = el('div', 'zl-drop'); drop.hidden = true; drop.append(el('b', '', '')); drop.firstChild.dataset.i18n = 'zl.drop'; body.append(drop);
  const down = el('button', 'zl-down', '↓'); down.hidden = true; body.append(down);
  const att = el('div', 'zl-att'); att.hidden = true;
  const comp = el('div', 'zl-comp'), tools = el('div', 'zl-tools'), bEmo = el('button', 'zl-ib zl-emo-b'), bImg = el('button', 'zl-ib'), bFile = el('button', 'zl-ib');
  const box = el('textarea', 'zl-input'), foot = el('div', 'zl-cfoot'), cnt = el('span', 'zl-cnt'), bSend = el('button', 'zl-send');
  bEmo.append(ico('smile')); bImg.append(ico('img')); bFile.append(ico('clip')); bSend.append(ico('send'));
  bEmo.title = tr('zl.emoji'); bImg.title = tr('zl.sendimg'); bFile.title = tr('zl.sendfile') ; bSend.title = tr('zl.send');
  box.rows = 1; box.autocomplete = 'off'; box.spellcheck = false; box.dataset.i18nPh = 'zl.type';
  tools.append(bEmo, bImg, bFile); foot.append(cnt, bSend); comp.append(tools, box, foot);
  const pickBox = el('div', 'zl-pick'); pickBox.hidden = true;
  chat.append(cHead, sBar, pinBar, body, att, comp, pickBox);
  const pick = pickBox; let pickOn = false, pickMode = null, pickTab = 'recent';

  // ---- Bảng emoji + ký tự đặc biệt ----
  const SYM = {
    sym: '★☆✦✧✩✪✫✬✭✮✯✰❖❂☀☁☂☃☄☾☽♠♣♥♦♤♧♡♢♩♪♫♬♭♮♯✓✔✗✘✕✖✚✛✜❝❞❛❜❣❤❥❦❧☮☯☸☹☺☻☼♀♂⚐⚑⚔⚖⚙⚛⚜⚠⚡⚽⚾✂✈✉✎✏✐✑✒',
    arrow: '←↑→↓↔↕↖↗↘↙↚↛↜↝↞↟↠↡↢↣↤↥↦↧↨↩↪↫↬↭↮↯↰↱↲↳↴↵↶↷↸↹↺↻⇄⇅⇆⇇⇈⇉⇊⇐⇑⇒⇓⇔⇕⇖⇗⇘⇙➔➘➙➚➛➜➝➞➟➠➡➢➣➤➥➦➧➨➩➪➫➬➭➮➯➱➲➳➴➵➶➷➸➹➺➻➼➽➾',
    math: '±×÷≠≈≡≤≥∞∑∏√∛∜∫∂∆∇∈∉∋∩∪⊂⊃⊆⊇⊕⊗∧∨¬∀∃∴∵∝∠∥⊥°′″‰‱№℃℉ªº¹²³⁴⁵⁶⁷⁸⁹⁰½⅓⅔¼¾⅛αβγδεζηθικλμνξοπρστυφχψωΑΒΓΔΘΛΞΠΣΦΨΩ',
    box: '─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬▀▁▂▃▄▅▆▇█▉▊▋▌▍▎▏▐░▒▓▔▕■□▢▣▤▥▦▧▨▩▪▫▬▭▮▯▰▱▲△▴▵▶▷▸▹►▻▼▽▾▿◀◁◂◃◄◅◆◇◈◉◊○◌◍◎●◐◑◒◓◔◕◖◗◘◙◚◛◜◝◞◟◠◡◢◣◤◥◦◧◨◩◪◫◬◭◮◯',
    money: '$€£¥¢₫₩₹₽₿₪₱₴₺฿₦₡₲₵₸₼₾¤©®™§¶†‡•‣⁂※‼⁇⁈⁉…‥·«»‹›„“”‘’‚¡¿',
    face: 'ツ ッ シ ヅ ๏̯͡๏ ಠ_ಠ ಥ_ಥ ⊙﹏⊙ ◕‿◕ ◔_◔ (づ｡◕‿‿◕｡)づ (╯°□°)╯︵┻━┻ ┬─┬ノ(ಠ_ಠノ) ¯\\_(ツ)_/¯ ʕ•ᴥ•ʔ (≧◡≦) ♡(˘▽˘>ԅ(ˆ⌣ˆԅ) (ง •̀_•́)ง ᕕ( ᐛ )ᕗ ( ͡° ͜ʖ ͡°) ٩(◕‿◕)۶ (¬‿¬) (︶︹︺) ヽ(´▽`)/ ✿◕‿◕✿',
  };
  const symList = (k) => (k === 'face' ? SYM.face.split(' ') : window.GloryEmoji ? window.GloryEmoji.seg(SYM[k]) : [...SYM[k]]);
  const PTABS = [['recent', '🕘'], ['smile', '😀'], ['hand', '👍'], ['heart', '❤️'], ['game', '⚔️'], ['animal', '🐱'], ['sym', '★'], ['arrow', '→'], ['math', '∑'], ['box', '▦'], ['money', '€'], ['face', 'ツ']];
  const recent = () => jget('glory.emoji.recent', []).slice(0, 32);
  const pushRecent = (e) => store.set('glory.emoji.recent', JSON.stringify([e, ...recent().filter((x) => x !== e)].slice(0, 32)));
  function drawPick() {
    pickBox.replaceChildren();
    const grid = el('div', 'zl-pg');
    const EM = window.GloryEmoji;
    const items = pickTab === 'recent' ? recent() : (SYM[pickTab] ? symList(pickTab) : EM ? EM.seg(EM.EMO[pickTab] || '') : []);
    if (!items.length) grid.append(el('p', 'zl-pnone', tr('dk.nomatch')));
    for (const e of items) { const b = el('button', pickTab === 'face' ? 'wide' : '', e); b.type = 'button'; b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => choose(e); grid.append(b); }
    const tabs = el('div', 'zl-ptabs');
    for (const [k, ic] of PTABS) { const b = el('button', k === pickTab ? 'on' : '', ic); b.type = 'button'; b.onclick = () => { pickTab = k; drawPick(); }; tabs.append(b); }
    pickBox.append(tabs, grid);
  }
  function setPick(on, mode) {
    pickOn = on; pickBox.hidden = !on; bEmo.classList.toggle('on', on && !mode); pickMode = on ? mode || null : null;
    if (on) { if (pickTab === 'recent' && !recent().length) pickTab = 'smile'; drawPick(); }
  }
  function choose(e) {
    pushRecent(e);
    if (pickMode && pickMode.react) { const x = pickMode.react; setPick(false); react(x, e); return; }
    const a = box.selectionStart ?? box.value.length, b = box.selectionEnd ?? a;
    box.value = box.value.slice(0, a) + e + box.value.slice(b); box.selectionStart = box.selectionEnd = a + e.length; box.focus(); grow();
  }
  bEmo.onclick = () => setPick(!(pickOn && !pickMode));

  // ---- Tin nhắn ----
  const fmtSize = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB');
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  const dayLbl = (t) => { const k = dayKey(t), n = Date.now(); return k === dayKey(n) ? tr('dk.today') : k === dayKey(n - 864e5) ? tr('dk.yday') : new Date(t).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }); };
  const clock = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const BIG = /^(?:\p{Extended_Pictographic}|️|‍|\s)+$/u;
  const segs = (s) => (window.GloryEmoji ? window.GloryEmoji.seg(s) : [...s]);
  const extOf = (n) => (String(n).split('.').pop() || '').toLowerCase().slice(0, 4);
  const KIND = { zip: '🗜️', rar: '🗜️', '7z': '🗜️', pdf: '📕', doc: '📘', docx: '📘', xls: '📗', xlsx: '📗', ppt: '📙', pptx: '📙', txt: '📄', mp3: '🎵', wav: '🎵', ogg: '🎵', mp4: '🎬', mkv: '🎬', mov: '🎬', jar: '☕', json: '🧾', exe: '⚙️' };
  const URL_RE = /\bhttps?:\/\/[^\s<>"']+/gi;
  function applyMsg(id, got) {
    const arr = MSGS[id] || (MSGS[id] = []), i = arr.findIndex((y) => y.t === got.t && !y.p && !y.fail);
    if (got.h) { if (i >= 0) arr.splice(i, 1); return; }
    const n = { t: got.t, v: got.v || got.t, m: got.m, x: got.x || '' };
    if (got.d) n.d = 1; if (got.rm) n.rm = got.rm; if (got.rt) n.rt = got.rt; if (got.a) n.a = got.a; if (got.pn) n.pn = 1; if (got.fw) n.fw = 1;
    if (i >= 0) arr[i] = n; else arr.push(n);
  }
  const visibleMsgs = (id) => (MSGS[id] || []).concat(PEND[id] || []).sort((a, b) => (a.p ? 1e18 + (a.t | 0) : a.t) - (b.p ? 1e18 + (b.t | 0) : b.t));
  function imgUrl(a) {
    if (a.local) return Promise.resolve(a.local);
    if (IMG[a.f]) return IMG[a.f];
    return (IMG[a.f] = glory.socialFileImg(a.f).then((r) => URL.createObjectURL(new Blob([r.data], { type: r.type }))).catch((e) => { delete IMG[a.f]; throw e; }));
  }
  function fitBox(a, max, maxH) {
    let w = a.w || 240, h = a.h || 180; const k = Math.min(1, max / w, maxH / h); return [Math.max(60, Math.round(w * k)), Math.max(48, Math.round(h * k))];
  }
  function imgEl(a, max, maxH, cls) {
    const wrap = el('div', 'zl-im ' + (cls || '')), [w, h] = fitBox(a, max, maxH);
    wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
    const im = el('img'); im.alt = a.n || ''; im.draggable = false; wrap.append(im);
    imgUrl(a).then((u) => { im.src = u; wrap.classList.add('ok'); }).catch(() => wrap.classList.add('bad'));
    wrap.onclick = (e) => { e.stopPropagation(); showImage(a); };
    return wrap;
  }
  function fileCard(a) {
    const c = el('div', 'zl-file'), ic = el('div', 'zl-fic', KIND[extOf(a.n)] || '📄'), inf = el('div', 'zl-finf');
    inf.append(el('b', '', a.n || 'file'), el('span', '', fmtSize(a.s || 0) + (a.local ? ' · ' + tr('zl.sending') : '')));
    c.append(ic, inf);
    if (!a.local) { const d = el('button', 'zl-ib'); d.append(ico('dl')); d.title = tr('zl.save'); d.onclick = (e) => { e.stopPropagation(); saveFile(a); }; c.append(d); c.onclick = () => saveFile(a); }
    return c;
  }
  async function saveFile(a) { const r = await act(() => glory.socialFileSave(a.f, a.n)); if (r) toast(tr('zl.saved')); }
  const attBlock = (a) => (a.k === 'img' && (a.s || 0) <= IMG_AUTO ? imgEl(a, 320, 340) : fileCard(a));

  function bubble(x, grp) {
    const b = el('div', 'zl-b' + (x.m ? ' me' : '') + (x.p ? ' pend' : '') + (x.fail ? ' fail' : '') + (x.d ? ' rec' : ''));
    b.dataset.t = x.t;
    if (x.d) { b.append(el('i', '', tr('zl.recalled.full'))); return b; }
    if (x.fw) b.append(el('div', 'zl-fw', '↪ ' + tr('zl.forwarded')));
    if (x.a) b.append(attBlock(x.a));
    if (x.x) {
      const t = el('div', 'zl-t' + (BIG.test(x.x) && segs(x.x.replace(/\s/g, '')).length <= 3 && !x.a ? ' big' : ''));
      if (searchQ && x.x.toLowerCase().includes(searchQ)) { const re = new RegExp('(' + searchQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'); x.x.split(re).forEach((p, i) => t.append(i % 2 ? Object.assign(el('mark'), { textContent: p }) : document.createTextNode(p))); }
      else linkify(t, x.x);
      b.append(t);
    }
    if (x.pn) b.append(el('span', 'zl-pinned', '📌'));
    const rs = [...new Set([x.rt, x.rm].filter(Boolean))];
    if (rs.length) { const r = el('button', 'zl-react'); r.textContent = rs.join('') + ((x.rt && x.rm && x.rt !== x.rm) || (x.rt === x.rm && x.rm) ? (x.rt && x.rm ? ' ' + (x.rt === x.rm ? 2 : 2) : '') : ''); r.onclick = (e) => { e.stopPropagation(); if (x.rm) react(x, x.rm); }; r.title = x.rm ? tr('zl.unreact') : ''; b.append(r); }
    return b;
  }
  function linkify(node, text) {
    let last = 0; text.replace(URL_RE, (u, i) => { if (i > last) node.append(document.createTextNode(text.slice(last, i))); const a = el('a', '', u); a.href = '#'; a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); try { window.open(u); } catch {} }; node.append(a); last = i + u.length; return u; });
    if (last < text.length) node.append(document.createTextNode(text.slice(last)));
  }
  function hoverBar(x) {
    const bar = el('div', 'zl-hb');
    if (x.p || x.fail) return bar;
    const re = el('button', 'zl-mre', '☺'); re.title = tr('zl.react');
    const fw = el('button'); fw.append(ico('fwd')); fw.title = tr('zl.forward');
    const mo = el('button', '', '⋯'); mo.title = tr('zl.more');
    const quick = el('div', 'zl-quick');
    for (const e of ['👍', '❤️', '😂', '😮', '😢', '🔥']) { const b = el('button', x.rm === e ? 'on' : '', e); b.onclick = (ev) => { ev.stopPropagation(); react(x, e); }; quick.append(b); }
    const more = el('button', 'zl-mre', '＋'); more.onclick = (ev) => { ev.stopPropagation(); pickTab = 'smile'; setPick(true, { react: x }); };
    quick.append(more); re.append(quick);
    fw.onclick = (e) => { e.stopPropagation(); forwardDlg(x); };
    mo.onclick = (e) => { e.stopPropagation(); const r = mo.getBoundingClientRect(); msgMenu(x, r.left, r.bottom + 4); };
    if (!x.d) bar.append(re, fw);
    bar.append(mo); return bar;
  }
  function msgMenu(x, px, py) {
    const items = [];
    if (!x.d) {
      if (x.x) items.push({ t: tr('zl.copy'), fn: () => { try { navigator.clipboard.writeText(x.x); } catch {} } });
      if (x.a && x.a.k === 'file') items.push({ t: tr('zl.save'), fn: () => saveFile(x.a) });
      items.push({ t: tr(x.pn ? 'zl.unpin' : 'zl.pin'), fn: () => pinMsg(x) }, { t: tr('zl.forward'), fn: () => forwardDlg(x) });
      if (x.m) items.push({ t: tr('zl.recall'), bad: 1, fn: () => recall(x) });
    }
    items.push({ t: tr('zl.delme'), bad: 1, fn: () => delMine(x) });
    menu(items, px, py);
  }
  const near = () => msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 90;
  function renderMsgs(stick) {
    if (!sel) return;
    const keep = msgs.scrollTop, was = near(); msgs.replaceChildren();
    const f = friend(sel), arr = visibleMsgs(sel), hits = [], sn = SEEN[sel], fresh = !sn; const nsn = new Set();
    if (!arr.length) msgs.append(Object.assign(el('div', 'zl-hello'), { textContent: tr('zl.hello', { n: f ? dname(f) : '' }) }));
    let prev = null;
    arr.forEach((x, i) => {
      if (!prev || dayKey(prev.t) !== dayKey(x.t)) msgs.append(el('div', 'zl-day', dayLbl(x.t)));
      const nx = arr[i + 1], first = !prev || prev.m !== x.m || dayKey(prev.t) !== dayKey(x.t) || x.t - prev.t > 300000, last = !nx || nx.m !== x.m || dayKey(nx.t) !== dayKey(x.t) || nx.t - x.t > 300000;
      const key = x.p ? 'p' + x.id : x.t, isNew = !fresh && !sn.has(key); nsn.add(key);
      const row = el('div', 'zl-mrowm' + (isNew ? ' pop' : '') + (x.m ? ' me' : '') + (first ? ' first' : '') + (last ? ' last' : '') + (x.a && !x.x ? ' media' : ''));
      if (!x.m) { const av = f ? avatar({ ...f, presence: null }, 'sm') : el('div'); if (!last) av.classList.add('ghost'); row.append(av); }
      const col = el('div', 'zl-col'), b = bubble(x);
      const wrap = el('div', 'zl-bw'); wrap.append(b, hoverBar(x)); col.append(wrap);
      if (last) col.append(el('div', 'zl-meta', clock(x.t) + (x.p ? ' · ' + tr('zl.sending') : x.fail ? ' · ' + tr('zl.failed') : '')));
      row.append(col); row.oncontextmenu = (e) => { e.preventDefault(); if (!x.p) msgMenu(x, e.clientX, e.clientY); };
      msgs.append(row);
      if (searchQ && x.x && !x.d && x.x.toLowerCase().includes(searchQ)) hits.push(b);
      prev = x;
    });
    SEEN[sel] = nsn;
    if (stick || was) msgs.scrollTop = msgs.scrollHeight; else msgs.scrollTop = keep;
    down.hidden = near();
    if (searchOn) { sbCnt.textContent = searchQ ? (hits.length ? Math.min(searchAt, hits.length - 1) + 1 + '/' + hits.length : '0') : ''; msgs._hits = hits; }
    renderPinBar();
  }
  msgs.addEventListener('scroll', () => { down.hidden = near(); }, { passive: true });
  down.onclick = () => { msgs.scrollTop = msgs.scrollHeight; };

  // Tìm trong cuộc trò chuyện
  const stepSearch = (d) => { const h = msgs._hits || []; if (!h.length) return; searchAt = (searchAt + d + h.length) % h.length; renderMsgs(false); const t = (msgs._hits || [])[searchAt]; if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('flash'); } };
  bSearch.onclick = () => { searchOn = !searchOn; sBar.hidden = !searchOn; if (searchOn) sbIn.focus(); else { searchQ = ''; sbIn.value = ''; renderMsgs(false); } };
  sbX.onclick = () => { searchOn = true; bSearch.click(); };
  sbIn.oninput = () => { searchQ = sbIn.value.trim().toLowerCase(); searchAt = 0; renderMsgs(false); if (searchQ) stepSearch(0); };
  sbIn.onkeydown = (e) => { if (e.key === 'Enter') stepSearch(e.shiftKey ? -1 : 1); };
  sbUp.onclick = () => stepSearch(-1); sbDn.onclick = () => stepSearch(1);

  // Tin đã ghim
  let pinIdx = 0;
  function renderPinBar() {
    const pins = (MSGS[sel] || []).filter((x) => x.pn && !x.d); pinBar.hidden = !pins.length; if (!pins.length) return;
    pinIdx = Math.min(pinIdx, pins.length - 1); const x = pins[pinIdx]; pinBar.replaceChildren();
    const t = el('div', 'zl-pt'); t.append(el('b', '', tr('zl.pinned') + (pins.length > 1 ? ` (${pinIdx + 1}/${pins.length})` : '')), el('span', '', x.x ? x.x.replace(/\s+/g, ' ') : x.a ? (x.a.k === 'img' ? '[' + tr('zl.k.img') + '] ' : '[' + tr('zl.k.file') + '] ') + x.a.n : ''));
    const un = el('button', 'zl-ib', '✕'); un.title = tr('zl.unpin'); un.onclick = (e) => { e.stopPropagation(); pinMsg(x); };
    pinBar.append(el('span', 'zl-pi', '📌'), t, un);
    pinBar.onclick = () => { const n = msgs.querySelector(`.zl-b[data-t="${x.t}"]`); if (n) { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash'); } pinIdx = (pinIdx + 1) % pins.length; };
  }

  // ---- Thao tác tin ----
  const mergeBack = (id, r) => { if (r && r.msg) { applyMsg(id, r.msg); if (sel === id) { renderMsgs(false); renderRight(); } } };
  async function react(x, e) { const id = sel, r = await act(() => glory.socialReact(id, x.t, e)); mergeBack(id, r); }
  async function pinMsg(x) { const id = sel, r = await act(() => glory.socialPin(id, x.t)); mergeBack(id, r); if (r) toast(tr(r.msg.pn ? 'zl.pinok' : 'zl.unpinok')); }
  async function recall(x) { const id = sel, r = await act(() => glory.socialRecall(id, x.t)); mergeBack(id, r); const f = friend(id); if (r && f && f.last && f.last.t === x.t) { f.last = { ...f.last, x: '', d: 1, a: 0 }; renderList(); } }
  async function delMine(x) { const id = sel, r = await act(() => glory.socialMsgDel(id, x.t)); if (r) { applyMsg(id, { t: x.t, h: 1 }); if (sel === id) { renderMsgs(false); renderRight(); } } }

  // ---- Chuyển tiếp ----
  const fwdDlg = el('div', 'zl-dlg'); fwdDlg.hidden = true; zl.append(fwdDlg);
  function forwardDlg(x) {
    const picked = new Set(); fwdDlg.replaceChildren(); fwdDlg.hidden = false;
    const card = el('div', 'zl-dcard'), ul = el('ul', 'zl-fl'), s = el('input'), go = el('button', 'zl-go', ''), no = el('button', 'zl-ghost', tr('zl.cancel'));
    s.type = 'text'; s.placeholder = tr('zl.search'); s.maxLength = 32;
    const pv = el('div', 'zl-fpv'); pv.textContent = x.x ? x.x.slice(0, 120) : x.a ? (x.a.k === 'img' ? '🖼 ' : '📎 ') + x.a.n : '';
    const upd = () => { go.textContent = tr('zl.forward.go', { n: picked.size }); go.disabled = !picked.size; };
    const draw = () => {
      ul.replaceChildren(); const nd = s.value.trim().toLowerCase();
      for (const f of SO.friends.filter((f) => !nd || dname(f).toLowerCase().includes(nd) || f.name.toLowerCase().includes(nd))) {
        const li = el('li', picked.has(f.id) ? 'on' : ''), cb = el('i', 'zl-cb', picked.has(f.id) ? '✓' : ''); li.append(cb, avatar({ ...f, presence: null }, 'sm'), el('b', '', dname(f)));
        li.onclick = () => { if (picked.has(f.id)) picked.delete(f.id); else if (picked.size < 5) picked.add(f.id); else toast(tr('zl.forward.max'), true); draw(); upd(); };
        ul.append(li);
      }
    };
    s.oninput = draw; draw(); upd();
    no.onclick = () => (fwdDlg.hidden = true);
    go.onclick = async () => { go.disabled = true; const r = await act(() => glory.socialForward(sel, x.t, [...picked])); fwdDlg.hidden = true; if (r) { toast(tr('zl.forward.ok', { n: r.n })); } };
    const row = el('div', 'zl-drow'); row.append(no, go);
    card.append(el('h4', '', tr('zl.forward')), pv, s, ul, row); fwdDlg.append(card); s.focus();
  }
  fwdDlg.onpointerdown = (e) => { if (e.target === fwdDlg) fwdDlg.hidden = true; };

  // ---- Nhãn ----
  const labDlg = el('div', 'zl-dlg'); labDlg.hidden = true; zl.append(labDlg);
  const PAL = ['#ffbe2e', '#ff6b5e', '#5ee08a', '#4cc2ff', '#b58cff', '#ff8bd0'];
  function labelDlg() {
    let ls = labels().map((l) => ({ ...l })); labDlg.replaceChildren(); labDlg.hidden = false; mnu.hidden = true;
    const card = el('div', 'zl-dcard'), ul = el('ul', 'zl-ll'), add = el('button', 'zl-ghost', '+ ' + tr('zl.label.add')), ok = el('button', 'zl-go', tr('zl.save.btn')), no = el('button', 'zl-ghost', tr('zl.cancel'));
    const draw = () => {
      ul.replaceChildren();
      ls.forEach((l, i) => {
        const li = el('li'), c = el('button', 'zl-sw'), inp = el('input'), del = el('button', 'zl-ib', '🗑');
        c.style.background = l.c; c.onclick = () => { l.c = PAL[(PAL.indexOf(l.c) + 1) % PAL.length]; draw(); };
        inp.value = l.n; inp.maxLength = 16; inp.oninput = () => (l.n = inp.value); del.onclick = () => { ls.splice(i, 1); draw(); };
        li.append(c, inp, del); ul.append(li);
      });
      add.hidden = ls.length >= 6;
    };
    add.onclick = () => { ls.push({ n: '', c: PAL[ls.length % PAL.length] }); draw(); };
    no.onclick = () => (labDlg.hidden = true);
    ok.onclick = async () => { const v = await act(() => glory.socialLabels(ls)); if (v) { applySnap(v); labDlg.hidden = true; } };
    const row = el('div', 'zl-drow'); row.append(no, ok); card.append(el('h4', '', tr('zl.labels.manage')), ul, add, row); labDlg.append(card); draw();
  }
  labDlg.onpointerdown = (e) => { if (e.target === labDlg) labDlg.hidden = true; };

  // ---- Xem ảnh ----
  const viewer = el('div', 'zl-view'); viewer.hidden = true; zl.append(viewer);
  function showImage(a) {
    viewer.replaceChildren(); viewer.hidden = false;
    const im = el('img'), bar = el('div', 'zl-vbar'), sv = el('button', 'zl-go', tr('zl.save')), x = el('button', 'zl-ghost', '✕');
    bar.append(el('span', '', a.n || ''), sv, x); viewer.append(im, bar); imgUrl(a).then((u) => (im.src = u)).catch(() => toast(tr('zl.imgfail'), true));
    sv.onclick = () => (a.f ? saveFile(a) : 0); x.onclick = () => (viewer.hidden = true); viewer.onclick = (e) => { if (e.target === viewer) viewer.hidden = true; };
  }

  // ---- Tệp đính kèm khi soạn tin ----
  const PICKED = () => (DRAFT[sel] ||= { items: [] });
  function addItems(arr) {
    const d = PICKED();
    for (const it of arr) {
      if (it.size > FMAX) { toast(tr('zl.toobig', { n: it.name }), true); continue; }
      if (!it.size) continue;
      if (d.items.length >= 10) { toast(tr('zl.max10'), true); break; }
      d.items.push(it);
    }
    drawAtt();
  }
  let drawAtt = function () {
    const d = DRAFT[sel]; att.replaceChildren(); att.hidden = !d || !d.items.length; if (att.hidden) return;
    d.items.forEach((it, i) => {
      const c = el('div', 'zl-chip');
      if (it.preview) { const im = el('img'); im.src = it.preview; c.append(im); } else c.append(el('span', 'zl-ci', KIND[extOf(it.name)] || '📄'));
      const t = el('div'); t.append(el('b', '', it.name), el('span', '', fmtSize(it.size))); c.append(t);
      const x = el('button', 'zl-ib', '✕'); x.onclick = () => { if (it.preview) URL.revokeObjectURL(it.preview); d.items.splice(i, 1); drawAtt(); }; c.append(x); att.append(c);
    });
  };
  async function fromFiles(files) {
    const out = [];
    for (const f of [...files]) {
      if (f.size > FMAX) { toast(tr('zl.toobig', { n: f.name }), true); continue; }
      const p = glory.filePath ? glory.filePath(f) : '';
      const isImg = /^image\/(png|jpe?g|gif|webp)$/.test(f.type);
      out.push({ name: f.name || 'file', size: f.size, ...(p ? { path: p } : { file: f }), type: f.type, ...(isImg ? { preview: URL.createObjectURL(f) } : {}) });
    }
    addItems(out);
  }
  bImg.onclick = async () => { const r = await act(() => glory.socialPick(true)); if (r && r.length) addItems(r); };
  bFile.onclick = async () => { const r = await act(() => glory.socialPick(false)); if (r && r.length) addItems(r); };
  box.addEventListener('paste', (e) => { const fl = [...((e.clipboardData && e.clipboardData.files) || [])]; if (fl.length) { e.preventDefault(); fromFiles(fl.map((f) => (f.name && f.name !== 'image.png' ? f : new File([f], 'image-' + Date.now() + '.' + ((f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')), { type: f.type })))); } });
  let dragN = 0;
  chat.addEventListener('dragenter', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dragN++; drop.hidden = false; } });
  chat.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  chat.addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; drop.hidden = true; } });
  chat.addEventListener('drop', (e) => { e.preventDefault(); dragN = 0; drop.hidden = true; if (e.dataTransfer.files.length) fromFiles(e.dataTransfer.files); });

  // ---- Gửi ----
  const grow = () => { box.style.height = 'auto'; box.style.height = Math.min(140, box.scrollHeight) + 'px'; const n = segs(box.value).length; cnt.textContent = n > MAXLEN * .8 ? n + '/' + MAXLEN : ''; cnt.classList.toggle('over', n > MAXLEN); };
  box.addEventListener('input', () => { grow(); (DRAFT[sel] ||= { items: [] }).text = box.value; });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
  bSend.onclick = () => { bSend.classList.remove('fly'); void bSend.offsetWidth; bSend.classList.add('fly'); send(); };
  let tmpN = 0;
  async function readItem(it) { return it.file ? { data: await it.file.arrayBuffer(), name: it.name, type: it.type } : { path: it.path }; }
  async function send() {
    const id = sel; if (!id) return; const d = PICKED(), text = box.value.replace(/\r\n?/g, '\n').trim(), items = d.items.splice(0);
    if (!text && !items.length) return;
    if (segs(text).length > MAXLEN) { toast(tr('zl.toolong', { n: MAXLEN }), true); d.items.push(...items); return; }
    box.value = ''; d.text = ''; grow(); drawAtt(); setPick(false);
    const jobs = [];
    items.forEach((it, i) => jobs.push({ it, text: items.length === 1 && text ? text : '', tmp: { t: Date.now() + i, m: 1, x: items.length === 1 ? text : '', p: 1, a: { n: it.name, s: it.size, k: it.preview ? 'img' : 'file', local: it.preview || '1', w: 0, h: 0 }, id: ++tmpN } }));
    if (text && items.length !== 1) jobs.push({ text, tmp: { t: Date.now() + items.length, m: 1, x: text, p: 1, id: ++tmpN } });
    (PEND[id] ||= []).push(...jobs.map((j) => j.tmp)); renderMsgs(true);
    for (const j of jobs) {
      try {
        let file = null;
        if (j.it) { const up = await glory.socialUpload(id, await readItem(j.it)); file = { f: up.f, w: up.w, h: up.h }; }
        const got = await glory.socialSend(id, j.text, file);
        PEND[id] = (PEND[id] || []).filter((x) => x !== j.tmp); applyMsg(id, got);
        const f = friend(id); if (f) { f.last = { t: got.t, m: 1, x: (got.x || '').slice(0, 80), d: 0, a: got.a ? (got.a.k === 'img' ? 1 : 2) : 0 }; f.unread = 0; }
        if (j.it && j.it.preview) { if (got.a) IMG[got.a.f] = Promise.resolve(j.it.preview); }
      } catch (e) {
        PEND[id] = (PEND[id] || []).filter((x) => x !== j.tmp); toast(clean(e), true);
        if (!j.it) { box.value = j.text; grow(); } else if (j.it.preview) URL.revokeObjectURL(j.it.preview);
      }
      if (sel === id) renderMsgs(true);
    }
    renderList();
  }

  // ---- Thu thập tin mới ----
  async function poll(id, first) {
    if (busyPoll) return; busyPoll = true;
    try {
      const arr = MSGS[id] || (MSGS[id] = []), after = first ? 0 : arr.reduce((n, x) => Math.max(n, x.v || x.t), 0);
      const got = await glory.socialMsgs(id, after, document.hasFocus() && !UNR.includes(id) ? 1 : 0);
      let ch = !!first; for (const x of got) { applyMsg(id, x); ch = true; }
      if (first) { MSGS[id].sort((a, b) => a.t - b.t); }
      arr.sort((a, b) => a.t - b.t);
      const f = friend(id); if (f && got.length) { const l = arr.filter((x) => !x.d || true).slice(-1)[0]; if (l) f.last = { t: l.t, m: l.m ? 1 : 0, x: (l.x || '').slice(0, 80), d: l.d ? 1 : 0, a: l.a && !l.d ? (l.a.k === 'img' ? 1 : 2) : 0 }; }
      if (f && document.hasFocus() && !UNR.includes(id)) f.unread = 0;
      if (sel === id && ch) { renderMsgs(!!first); renderRight(); renderList(); }
    } catch (e) { if (first && sel === id) toast(clean(e), true); } finally { busyPoll = false; }
  }
  function tick() {
    if (zl.hidden || page.hidden || document.hidden || !sel) return;
    poll(sel, false);
    if (Date.now() - lastRef > 9000) { lastRef = Date.now(); if (window.frRefresh) window.frRefresh(); }
  }
  setInterval(tick, 2500);

  // ---- Mở một cuộc trò chuyện ----
  function open(id) {
    if (sel && DRAFT[sel]) DRAFT[sel].text = box.value;
    sel = id; searchOn = false; sBar.hidden = true; searchQ = ''; sbIn.value = ''; setPick(false); pinIdx = 0;
    if (id) { UNR = UNR.filter((i) => i !== id); delete HIDE[id]; saveLocal(); store.set('glory.zl.last', id); }
    chat.classList.remove('swap'); void chat.offsetWidth; chat.classList.add('swap'); right.classList.remove('swap'); void right.offsetWidth; right.classList.add('swap');
    renderAll(); if (id) { box.value = (DRAFT[id] && DRAFT[id].text) || ''; grow(); drawAtt(); poll(id, true); setTimeout(() => box.focus(), 40); }
  }
  function renderHead() {
    const f = friend(sel); if (!f) return;
    cAvBox.replaceChildren(avatar(f)); cName.textContent = dname(f); if (f.cos && f.cos.color) cName.style.color = f.cos.color; else cName.style.color = '';
    cSub.textContent = (f.name !== dname(f) ? '@' + f.name + ' · ' : '') + window.frPresenceText(f.presence);
    cJoin.hidden = !window.frJoinable(f.presence); cJoin.onclick = () => window.frJoin(f);
  }
  const pageAvatarOf = (f) => f;
  // ---- Cột phải: thông tin hội thoại ----
  const sec = (title, node, key) => { const s = el('section', 'zl-sec'), h = el('button', 'zl-sh'); h.append(el('b', '', title), el('i', '', '▾')); const o = store.get('glory.zl.sec.' + key) !== '0'; s.classList.toggle('closed', !o); h.onclick = () => { s.classList.toggle('closed'); store.set('glory.zl.sec.' + key, s.classList.contains('closed') ? '0' : '1'); }; s.append(h, node); return s; };
  let allImgs = false;
  function renderRight() {
    right.hidden = !infoOpen || !sel; zl.classList.toggle('no-right', !infoOpen || !sel);
    if (right.hidden) return;
    const f = friend(sel); if (!f) return; right.replaceChildren();
    const arr = (MSGS[sel] || []).filter((x) => !x.d);
    const hd = el('div', 'zl-rh'); hd.append(el('b', '', tr('zl.info')));
    const top = el('div', 'zl-rtop'), av = avatar(f, 'xl'); top.append(av, el('b', '', dname(f)), el('span', '', '@' + f.name));
    const lb = labelOf(f); if (lb) { const t = el('span', 'zl-chiplb', lb.n); t.style.setProperty('--c', lb.c); top.append(t); }
    const qa = el('div', 'zl-qa'); const qb = (ic, t, fn, on) => { const w = el('div', 'zl-q' + (on ? ' on' : '')), b = el('button'); b.append(typeof ic === 'string' ? Object.assign(el('span'), { textContent: ic }) : ic); b.onclick = fn; w.append(b, el('span', '', t)); return w; };
    const pinned = !!(f.cm && f.cm.pin), muted = MUTE.includes(f.id);
    qa.append(qb(muted ? '🔕' : '🔔', tr(muted ? 'zl.unmute' : 'zl.mute'), () => { MUTE = muted ? MUTE.filter((i) => i !== f.id) : [...MUTE, f.id]; saveLocal(); renderList(); renderRight(); }, muted),
      qb(ico('pin'), tr(pinned ? 'zl.unpin.c' : 'zl.pin.c'), () => setMeta(f.id, { pin: !pinned }), pinned),
      qb('🏷️', tr('zl.classify'), (e) => { const r = e.currentTarget.getBoundingClientRect(); const cur = f.cm && f.cm.lb; menu([...labels().map((l) => ({ t: l.n, dot: l.c, on: cur === l.id, fn: () => setMeta(f.id, { label: cur === l.id ? '' : l.id }) })), ...(labels().length ? [{ sep: 1 }] : []), { t: tr('zl.labels.manage'), fn: () => labelDlg() }], r.left, r.bottom + 6); }, !!lb),
      qb('👤', tr('zl.profile'), () => window.frShowProfile && window.frShowProfile(f)));
    top.append(qa); right.append(hd, top);
    // Tin đã ghim
    const pins = arr.filter((x) => x.pn); if (pins.length) { const ul = el('ul', 'zl-plist'); for (const x of pins) { const li = el('li'); li.append(el('span', '', x.x ? x.x.replace(/\s+/g, ' ') : '[' + (x.a && x.a.k === 'img' ? tr('zl.k.img') : tr('zl.k.file')) + '] ' + (x.a ? x.a.n : '')), (() => { const b = el('button', 'zl-ib', '✕'); b.onclick = () => pinMsg(x); return b; })()); li.onclick = () => { const n = msgs.querySelector(`.zl-b[data-t="${x.t}"]`); if (n) { n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.classList.add('flash'); } }; ul.append(li); } right.append(sec(tr('zl.pinned') + ` (${pins.length})`, ul, 'pins')); }
    // Ảnh
    const imgs = arr.filter((x) => x.a && x.a.k === 'img').reverse(), g = el('div', 'zl-grid');
    for (const x of imgs.slice(0, allImgs ? 60 : 9)) { const w = imgEl({ ...x.a, w: 1, h: 1 }, 88, 88, 'sq'); w.style.width = w.style.height = ''; g.append(w); }
    if (!imgs.length) g.append(el('p', 'zl-empty', tr('zl.noimg')));
    const wrapI = el('div'); wrapI.append(g); if (imgs.length > 9) { const m = el('button', 'zl-ghost', tr(allImgs ? 'zl.less' : 'zl.more.all')); m.onclick = () => { allImgs = !allImgs; renderRight(); }; wrapI.append(m); }
    right.append(sec(tr('zl.images'), wrapI, 'img'));
    // File
    const files = arr.filter((x) => x.a && x.a.k === 'file').reverse(), fl = el('div', 'zl-flist');
    for (const x of files.slice(0, 20)) { const c = fileCard(x.a); c.classList.add('sm'); fl.append(c); }
    if (!files.length) fl.append(el('p', 'zl-empty', tr('zl.nofile')));
    right.append(sec(tr('zl.files'), fl, 'files'));
    // Liên kết
    const links = []; for (const x of arr.slice().reverse()) { for (const u of (x.x || '').match(URL_RE) || []) if (!links.includes(u)) links.push(u); }
    const ll = el('div', 'zl-links'); for (const u of links.slice(0, 15)) { const a = el('a', '', u); a.href = '#'; a.onclick = (e) => { e.preventDefault(); try { window.open(u); } catch {} }; ll.append(a); }
    if (!links.length) ll.append(el('p', 'zl-empty', tr('zl.nolink')));
    right.append(sec(tr('zl.links'), ll, 'links'));
    // Thiết lập
    const st = el('div', 'zl-set'); const sb = (t, fn, bad) => { const b = el('button', bad ? 'bad' : '', t); b.onclick = fn; return b; };
    st.append(sb(tr('zl.hide'), () => { HIDE[f.id] = Date.now(); saveLocal(); open(null); }), sb(tr('zl.deleteconv'), () => clearConv(f.id), 1), sb(tr('fr.remove'), async () => { if (!window.confirm(tr('zl.removeq', { n: dname(f) }))) return; const v = await act(() => glory.socialRemove(f.id)); if (v) { sel = null; applySnap(v); } }, 1));
    right.append(sec(tr('zl.privacy'), st, 'set'));
  }
  bInfo.onclick = () => { infoOpen = !infoOpen; store.set('glory.zl.info', infoOpen ? '1' : '0'); bInfo.classList.toggle('on', infoOpen); renderRight(); };

  function renderAll() {
    renderList(); chat.hidden = !sel; empty.hidden = !!sel;
    zl.classList.toggle('has-chat', !!sel);
    if (sel) { renderHead(); renderMsgs(true); } renderRight(); bInfo.classList.toggle('on', infoOpen);
  }
  function applySnap(v) { if (v && Array.isArray(v.friends)) { SO = v; window.zlRender(v, true); } }

  // Gợn sóng khi bấm nút
  zl.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button, .zl-row, .zl-fl li'); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = el('i', 'zl-rip'), sz = Math.max(r.width, r.height) * 2;
    d.style.width = d.style.height = sz + 'px'; d.style.left = e.clientX - r.left - sz / 2 + 'px'; d.style.top = e.clientY - r.top - sz / 2 + 'px';
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.classList.add('zl-rp'); b.append(d); setTimeout(() => d.remove(), 650);
  });
  // Ô nhập: đổi nút gửi sang trạng thái sẵn sàng khi có nội dung
  const ready = () => bSend.classList.toggle('ready', !!box.value.trim() || !!((DRAFT[sel] || {}).items || []).length);
  box.addEventListener('input', ready); const _drawAtt = drawAtt; drawAtt = function () { _drawAtt(); ready(); };

  // ---- Điểm vào từ social-ui.js ----
  window.zlRender = (v, quiet) => {
    SO = v || SO; const on = !!(SO.configured && !SO.needGoogle); zl.hidden = !on;
    if (on && !movedMain) { const fm = $('#fr-main'); if (fm) { manage.append(fm); movedMain = true; } } page.classList.toggle('zl-on', on);
    if (!on) return;
    if (sel && !friend(sel)) sel = null;
    if (!sel && !window.__zlInit) { window.__zlInit = 1; const last = store.get('glory.zl.last'); if (last && friend(last)) { sel = last; renderAll(); box.value = (DRAFT[sel] && DRAFT[sel].text) || ''; poll(sel, true); return; } }
    if (!quiet || true) { renderList(); if (sel) { renderHead(); renderRight(); } else renderAll(); }
  };
  window.zlOpen = (id) => { if (friend(id)) open(id); };
  window.zlManage = () => (manage.hidden = false);
  new MutationObserver(() => document.body.classList.toggle('zl-open', !page.hidden && page.classList.contains('zl-on'))).observe(page, { attributes: true, attributeFilter: ['hidden', 'class'] });
  I18N && I18N.apply && I18N.apply(zl);
  langHooks && langHooks.push(() => { try { I18N.apply && I18N.apply(zl); bAdd.title = tr('zl.addfriend'); bSearch.title = tr('zl.searchchat'); bInfo.title = tr('zl.info'); bEmo.title = tr('zl.emoji'); bImg.title = tr('zl.sendimg'); bFile.title = tr('zl.sendfile'); bSend.title = tr('zl.send'); renderList(); if (sel) { renderHead(); renderMsgs(false); renderRight(); } } catch {} });
})();
