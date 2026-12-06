// Dev Tab: Owner (Google) và nhân viên (Admin / Mod: do Owner phân, hoặc nhận qua title có quyền). Máy chủ kiểm tra quyền từng thao tác; launcher chỉ ẩn bớt nút theo cấp.
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const globe = (n) => { const g = document.createElementNS(SVGNS, 'svg'); g.setAttribute('viewBox', '0 0 24 24'); g.setAttribute('width', n); g.setAttribute('height', n); g.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19M4.2 7h15.6M4.2 17h15.6"/></g>'; return g; };
  const NEWFORM = () => ({ id: null, name: '', color: '#e03131', img: undefined, preview: '', perm: '' });
  let L = 0, section = 'titles', titles = [], form = NEWFORM(), msg = '', bad = false, busyDev = false;
  let usersQ = '', users = [], newKeys = [], newKeysMeta = null, keyList = [], keyFilter = 'all', keyTotals = { total: 0, free: 0 }, stats = null, news = null, staffRes = [], grantRes = [];
  let cosmQ = [], cosmSel = null, cosmView = null, capes = [], capeTotal = 0, auditLog = [], auditQ = '', online = { players: [], total: 0 }, health = null, ping = null, fps = 0, lastSent = null;

  const nav = document.createElement('button'); nav.dataset.nav = 'dev'; nav.hidden = true; nav.className = 'nav-dev';
  nav.append(globe(14), el('span', '', ''));
  document.querySelector('[data-nav="folders"]').before(nav);   // Dev Tab nằm đầu mục System
  const page = document.createElement('section'); page.id = 'page-dev'; page.className = 'pad dv'; page.hidden = true;
  $('#page-profile').after(page);
  nav.onclick = () => go('dev');
  if (typeof pages !== 'undefined' && !pages.includes('dev')) pages.push('dev');

  const KNOWN = 'not_owner|bad_title|bad_color|bad_img|too_many|user_not_found|not_found|bad_order|bad_text|banned|key_used|maintenance';
  const errText = (e) => { const m = String((e && e.message) || e || ''); const k = (m.match(new RegExp('\\b(' + KNOWN + ')\\b')) || [])[1]; return k ? tr('dv.err.' + k) : tr('dv.err.x'); };
  const say = (t, b) => { msg = t; bad = !!b; paintMain(); clearTimeout(say.t); if (t) say.t = setTimeout(() => { msg = ''; paintMain(); }, 5000); };
  async function call(op, d, quiet) {
    if (busyDev && !quiet) return null; if (!quiet) busyDev = true;
    try { return (await glory.devApi(op, d)) || {}; }
    catch (e) { if (!quiet) say(errText(e), true); return null; }
    finally { if (!quiet) busyDev = false; }
  }
  const fmtD = (t) => { try { return new Date(t).toLocaleDateString(); } catch { return ''; } };
  const fmtT = (t) => { try { return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const copy = (t) => { try { navigator.clipboard.writeText(t); } catch {} };
  const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
  const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + text], { type: type + ';charset=utf-8' })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const csvCell = (v) => { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  const dur = (s) => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };

  async function toIcon(file) {
    const bmp = await createImageBitmap(file), S = 48, c = document.createElement('canvas'); c.width = c.height = S;
    const k = Math.min(S / bmp.width, S / bmp.height), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, (S - w) / 2, (S - h) / 2, w, h);
    return c.toDataURL('image/png');
  }
  const chip = (t) => {
    const b = el('span', 'tt-chip'); b.style.setProperty('--tc', t.color || '#e03131');
    if (t.img) { const i = el('img'); i.src = t.img; i.alt = ''; b.append(i); }
    b.append(el('b', '', t.name)); return b;
  };
  window.TitleChip = chip;
  const card = (title, hint, cls) => { const c = el('div', 'dv-card' + (cls ? ' ' + cls : '')); if (title) c.append(el('h3', '', title)); if (hint) c.append(el('p', 'hint small', hint)); return c; };
  const row = () => el('div', 'dv-row');
  const inp = (ph, val, max, on) => { const i = el('input'); i.type = 'text'; i.placeholder = ph; if (max) i.maxLength = max; i.value = val || ''; if (on) i.oninput = () => on(i.value); return i; };
  const btn = (t, cls, on) => { const b = el('button', cls || 'ghost', t); b.onclick = on; return b; };
  const sel = (opts, val) => { const s = el('select'); opts.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; s.append(o); }); if (val != null) s.value = val; return s; };
  // Ô chọn thời hạn + mục "Tùy chọn": gõ số ngày bất kỳ (1–3650)
  const daysPick = (val) => {
    const s = sel([...DAYS(), ['x', tr('dv.custom')]], val), n = el('input'); n.type = 'number'; n.min = 1; n.max = 3650; n.value = 14; n.placeholder = tr('dv.customDays'); n.hidden = true; n.style.maxWidth = '110px';
    s.onchange = () => { n.hidden = s.value !== 'x'; if (!n.hidden) n.focus(); };
    return { s, n, get value() { return s.value === 'x' ? Math.max(1, Math.min(3650, Math.floor(+n.value) || 1)) : +s.value; } };
  };
  const DAYS = () => [['7', tr('dv.d7')], ['30', tr('dv.d30')], ['90', tr('dv.d90')], ['365', tr('dv.d365')], ['0', tr('dv.forever')]];
  const myName = () => { try { return (S.accounts.find((a) => a.id === S.selected) || {}).name || 'Player'; } catch { return 'Player'; } };
  const kindTag = (u) => el('span', 'dv-tag k-' + u.kind, tr('dv.kind.' + u.kind));

  // ---------- Quick Actions ----------
  function quickActions() {
    const c = card(tr('dv.qa'), tr('dv.qaHint'), 'dv-qa');
    const bc = el('div', 'dv-qa-b'); bc.append(el('h4', '', tr('dv.qa.bc')));
    const ta = el('textarea'); ta.maxLength = 280; ta.rows = 2; ta.placeholder = tr('dv.newsPh'); const cn = el('span', 'hint small', '0/280'); ta.oninput = () => (cn.textContent = ta.value.length + '/280');
    const r = row();
    r.append(btn(tr('dv.qa.send'), 'solid', async () => { const v = ta.value.trim(); if (!v) return say(tr('dv.err.bad_text'), true); const z = await call('announce', { text: v }); if (z) { ta.value = ''; news = z.news; ta.value = ''; say(tr('dv.qa.sent', { n: z.sent || 0 })); loadSide(); } }),
      btn(tr('dv.qa.clear'), 'ghost danger', async () => { const z = await call('announce_clear', {}); if (z) { news = null; say(tr('dv.cleared')); } }), cn);
    bc.append(ta, r); c.append(bc);
    const rf = el('div', 'dv-qa-b'); rf.append(el('h4', '', tr('dv.qa.rf')), el('p', 'hint small', tr('dv.qa.rfHint')));
    rf.append(btn(tr('dv.qa.refresh'), 'ghost', async () => { const z = await call('broadcast', { kind: 'refresh' }); if (z) say(tr('dv.qa.refreshed', { n: z.sent || 0 })); }));
    c.append(rf);
    if (L >= 3) {
      const mt = el('div', 'dv-qa-b dv-maint' + (health && health.maint ? ' on' : '')); mt.append(el('h4', '', tr('dv.qa.mt')));
      const top = el('label', 'dv-switch'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!(health && health.maint);
      top.append(cb, el('i'), el('b', '', cb.checked ? tr('dv.qa.mtOn') : tr('dv.qa.mtOff')));
      const mm = inp(tr('dv.qa.mtMsg'), '', 160);
      cb.onchange = async () => {
        const on = cb.checked;
        if (on && !confirm(tr('dv.qa.mtAsk'))) { cb.checked = false; return; }
        const z = await call('maint', { on, msg: mm.value }); if (z) { say(tr(on ? 'dv.qa.mtNowOn' : 'dv.qa.mtNowOff')); await loadHealth(); paintMain(); } else cb.checked = !on;
      };
      mt.append(top, mm, el('p', 'hint small', tr('dv.qa.mtHint'))); c.append(mt);
    }
    return c;
  }

  // ---------- Titles (kèm xem trước trực tiếp) ----------
  function secTitles(root) {
    if (L >= 3) {
      const c = card(form.id ? tr('dv.edit') : tr('dv.new'));
      const r = row();
      const nm = inp(tr('dv.name'), form.name, 20, (v) => { form.name = v; pv(); });
      const col = el('input'); col.type = 'color'; col.value = form.color; col.title = tr('dv.color'); col.oninput = () => { form.color = col.value; pv(); };
      const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
      file.onchange = async () => { const f = file.files[0]; file.value = ''; if (!f) return; try { form.img = await toIcon(f); form.preview = form.img; pv(); } catch { say(tr('dv.err.bad_img'), true); } };
      r.append(nm, col, btn(tr('dv.img'), 'ghost', () => file.click()), btn(tr('dv.noimg'), 'ghost', () => { form.img = ''; form.preview = ''; pv(); }), file); c.append(r);
      const pr = row(), ps = sel([['', tr('dv.perm.none')], ['mod', tr('dv.perm.mod')], ['admin', tr('dv.perm.admin')]], form.perm || ''); ps.onchange = () => { form.perm = ps.value; pv(); };
      const pl = el('label', 'dv-perm'); pl.append(el('span', 'hint small', tr('dv.perm') + ' '), ps); pr.append(pl); c.append(pr, el('p', 'hint small', tr('dv.permHint')));
      const live = el('div', 'dv-live'); live.append(el('span', 'dv-live-h', tr('dv.preview')));
      const box = el('div', 'dv-live-card'); live.append(box); c.append(live);
      function pv() {          // thẻ hồ sơ thu nhỏ: thấy ngay tên, màu, hình biểu tượng đang nhập
        box.replaceChildren();
        const av = el('div', 'dv-live-av'); const im = el('img'); im.src = 'logo.png'; im.alt = ''; av.append(im);
        const who = el('div', 'dv-live-who'); const nrow = el('div', 'dv-live-n'); nrow.append(el('b', '', myName()));
        if (form.perm) nrow.append(el('span', 'bdg-staff ' + form.perm, form.perm === 'admin' ? 'ADMIN' : 'MOD'));
        nrow.append(chip({ name: form.name.trim() || tr('dv.yourTitle'), color: form.color, img: form.preview })); who.append(nrow, el('span', 'hint small', '@' + myName()));
        box.append(av, who);
        const lst = el('div', 'dv-live-list'); lst.append(el('span', 'hint small', tr('dv.inList') + ' '), chip({ name: form.name.trim() || tr('dv.yourTitle'), color: form.color, img: form.preview })); box.append(lst);
      }
      pv();
      const act = row();
      act.append(btn(tr('dv.save'), 'solid', async () => { if (!form.name.trim()) return say(tr('dv.err.bad_title'), true); const x = await call('save', { id: form.id, name: form.name, color: form.color, img: form.img, perm: form.perm || '' }); if (x) { titles = x.titles; form = NEWFORM(); say(tr('dv.saved')); } }));
      if (form.id) act.append(btn(tr('dv.cancel'), 'ghost', () => { form = NEWFORM(); paintMain(); }));
      c.append(act); root.append(c);
    }
    const lst = card(tr('dv.rank'), tr('dv.rankHint'));
    if (!titles.length) lst.append(el('p', 'hint', tr('dv.none')));
    titles.forEach((t, i) => {
      const r = el('div', 'dv-t'); r.append(el('span', 'dv-n', '#' + (i + 1)), chip(t)); if (t.perm) r.lastChild.title = tr('dv.perm.' + t.perm);
      const hold = el('div', 'dv-holders');
      (t.holders || []).forEach((h) => { const x = el('span', 'dv-h', h); const xb = el('button', 'dv-x', '×'); xb.title = tr('dv.revoke'); xb.onclick = async () => { const z = await call('grant', { title: t.id, name: h, on: false }); if (z) { titles = z.titles; say(tr('dv.revoked', { n: h })); } }; x.append(xb); hold.append(x); });
      const bt = el('div', 'dv-btns');
      if (L >= 3) {
        const mv = (d) => { const b = el('button', 'ghost sm', d < 0 ? '↑' : '↓'); b.disabled = i + d < 0 || i + d >= titles.length; b.title = tr(d < 0 ? 'dv.up' : 'dv.down'); b.onclick = async () => { const ids = titles.map((x) => x.id); [ids[i], ids[i + d]] = [ids[i + d], ids[i]]; const z = await call('order', { ids }); if (z) { titles = z.titles; paintMain(); } }; return b; };
        bt.append(mv(-1), mv(1), btn(tr('dv.editBtn'), 'ghost sm', () => { form = { id: t.id, name: t.name, color: t.color, img: undefined, preview: t.img || '', perm: t.perm || '' }; paintMain(); page.scrollTo(0, 0); }),
          btn(tr('dv.del'), 'ghost sm danger', async () => { if (confirm(tr('dv.delAsk', { n: t.name }))) { const z = await call('delete', { id: t.id }); if (z) { titles = z.titles; paintMain(); } } }));
      }
      r.append(bt, hold); lst.append(r);
    });
    root.append(lst);
    const g = card(tr('dv.grant'), tr('dv.grantHint')); const gr = row();
    const un = inp(tr('dv.user'), '', 24), s = sel(titles.map((t) => [t.id, t.name]));
    const give = btn(tr('dv.give'), 'solid', async () => { const n = un.value.trim(); if (!n) return; const z = await call('grant', { title: s.value, name: n, on: true }); if (z) { titles = z.titles; say(tr('dv.given', { n })); } }); give.disabled = !titles.length;
    gr.append(un, s, give); g.append(gr); root.append(g);
  }

  // ---------- Người dùng ----------
  function userRow(u, opts) {
    const r = el('div', 'dv-u');
    const info = el('div', 'dv-ui'); info.append(el('b', '', u.name), kindTag(u));
    if (u.online) info.append(el('span', 'dv-tag on', tr('dv.online')));
    if (u.premium) info.append(el('span', 'dv-tag pr', 'Premium'));
    if (u.role) info.append(el('span', 'dv-tag rl', u.role));
    if (u.banned) info.append(el('span', 'dv-tag bn', tr('dv.banned')));
    if (u.muted) info.append(el('span', 'dv-tag mt', tr('dv.muted')));
    (u.titles || []).forEach((t) => info.append(el('span', 'dv-tag', t)));
    r.append(info, el('span', 'hint small', fmtD(u.created)));
    const mine = (u.role === 'owner') || (u.role === 'admin' && L < 3) || (u.role === 'mod' && L < 2);
    if (!opts.noMod && !mine) {
      const b = el('div', 'dv-btns');
      b.append(btn(tr(u.muted ? 'dv.unmute' : 'dv.mute'), 'ghost sm', () => modOp('mute', u)), btn(tr(u.banned ? 'dv.unban' : 'dv.ban'), 'ghost sm danger', () => modOp('ban', u)));
      r.append(b);
    }
    return r;
  }
  async function modOp(op, u) {
    const on = !(op === 'ban' ? u.banned : u.muted);
    if (op === 'ban' && on && !confirm(tr('dv.banAsk', { n: u.name }))) return;
    const z = await call(op, { id: u.id, on, q: usersQ.toLowerCase() }); if (z && z.users) { users = z.users; say(tr('dv.done')); }
  }
  async function loadUsers() { const z = await call('users', { q: usersQ }, true); if (z && z.users) { users = z.users; const box = $('#dv-ulist'); if (box) fillUsers(box); } }
  function fillUsers(box) { box.replaceChildren(); if (!users.length) box.append(el('p', 'hint', tr('dv.noUsers'))); users.forEach((u) => box.append(userRow(u, {}))); }
  function secUsers(root) {
    const c = card(tr('dv.users'), tr('dv.usersHint')); const r = row();
    let t = 0; const q = inp(tr('dv.search'), usersQ, 24, (v) => { usersQ = v.trim(); clearTimeout(t); t = setTimeout(loadUsers, 350); }); r.append(q); c.append(r);
    const box = el('div', 'dv-ul'); box.id = 'dv-ulist'; fillUsers(box); c.append(box); root.append(c);
  }

  // ---------- Glory OG Key Manager ----------
  const keyStatus = (k) => (k.used ? 'used' : 'active');
  function secKeys(root) {
    // 1) Tạo hàng loạt
    const k = card(tr('dv.keys'), tr('dv.keysHint')); const kr = row();
    const cnt = inp(tr('dv.count'), '10', 3); cnt.type = 'number'; cnt.min = 1; cnt.max = 100; cnt.style.maxWidth = '90px';
    const dk = daysPick('30'), note = inp(tr('dv.note'), '', 40);
    const rkSel = sel([['', tr('dv.rankLegacy')], ...['coal', 'copper', 'iron', 'silver', 'gold', 'diamond', 'netherite'].map((r) => [r, tr('rk.n.' + r) + ' · ' + tr('dv.rankDefault')])], 'copper'); rkSel.title = tr('dv.rank');
    const syncRk = () => { dk.s.hidden = dk.n.hidden = !!rkSel.value; if (!rkSel.value) dk.n.hidden = dk.s.value !== 'x'; }; rkSel.onchange = syncRk; syncRk();
    kr.append(rkSel, cnt, btn('10', 'ghost sm', () => (cnt.value = 10)), btn('50', 'ghost sm', () => (cnt.value = 50)), btn('100', 'ghost sm', () => (cnt.value = 100)), dk.s, dk.n, note); k.append(kr);
    const mk = row();
    mk.append(btn(tr('dv.mkKeys'), 'solid', async () => {
      const z = await call('keys', { count: Math.max(1, Math.min(100, +cnt.value || 1)), rank: rkSel.value, days: rkSel.value ? '' : dk.value, note: note.value });
      if (z && z.keys) { newKeys = z.keys; newKeysMeta = { days: z.days, rank: z.rank || '', note: note.value.trim(), at: Date.now() }; await loadKeys(); say(tr('dv.keysMade', { n: z.keys.length })); }
    })); k.append(mk);
    if (newKeys.length) {
      const box = el('div', 'dv-newkeys'); box.append(el('p', 'hint small', tr('dv.keysOnce')));
      const ta = el('textarea'); ta.readOnly = true; ta.value = newKeys.join('\n'); ta.rows = Math.min(8, newKeys.length + 1);
      const ex = row();
      ex.append(btn(tr('dv.copy'), 'ghost sm', () => { copy(newKeys.join('\n')); say(tr('dv.copied')); }),
        btn('.txt', 'ghost sm', () => download(`glory-keys-${stamp()}.txt`, newKeys.join('\r\n') + '\r\n', 'text/plain')),
        btn('.csv', 'ghost sm', () => download(`glory-keys-${stamp()}.csv`, csv([['key', 'rank', 'days', 'note', 'created'], ...newKeys.map((x) => [x, newKeysMeta.rank || 'legacy', newKeysMeta.days || 'forever', newKeysMeta.note, new Date(newKeysMeta.at).toISOString()])]), 'text/csv')));
      box.append(ta, ex); k.append(box);
    }
    root.append(k);
    // 2) Tặng Premium
    const g = card(tr('dv.premium'), tr('dv.premiumHint')); const r = row();
    const un = inp(tr('dv.user'), '', 24), dd = daysPick('30');
    r.append(un, dd.s, dd.n, btn(tr('dv.giveP'), 'solid', async () => { const n = un.value.trim(); if (!n) return; const z = await call('premium', { name: n, days: dd.value }); if (z) { grantRes = z.users || []; say(tr('dv.givenP', { n })); } }),
      btn(tr('dv.revokeP'), 'ghost danger', async () => { const n = un.value.trim(); if (!n) return; const z = await call('premium', { name: n, on: false }); if (z) { grantRes = z.users || []; say(tr('dv.revokedP', { n })); } }));
    g.append(r); grantRes.forEach((u) => g.append(userRow(u, { noMod: true }))); root.append(g);
    // 2b) Tặng / thu Glory Coin (Owner; máy chủ ghi nhật ký)
    const gc = card(tr('dv.coin'), tr('dv.coinHint')); const rc = row();
    const cu = inp(tr('dv.user'), '', 24), ca = inp(tr('dv.coinAmt'), '', 7), cn = inp(tr('dv.coinNote'), '', 30); ca.type = 'number'; ca.min = '-100000'; ca.max = '100000';
    rc.append(cu, ca, cn, btn(tr('dv.coinGive'), 'solid', async () => { const n = cu.value.trim(), a = Math.round(Number(ca.value)); if (!n || !Number.isFinite(a) || !a) return; const z = await call('coins', { name: n, amount: a, note: cn.value.trim() }); if (z) say(tr('dv.coinDone', { n, a: (a > 0 ? '+' : '') + a, b: z.bal })); }));
    gc.append(rc); root.append(gc);
    // 2c) Glory Shard: tặng / thu và tạo mã nạp (Owner)
    const gs = card(tr('dv.shard'), tr('dv.shardHint')), rs = row();
    const su = inp(tr('dv.user'), '', 24), sa = inp(tr('dv.shardAmt'), '', 8), sn = inp(tr('dv.coinNote'), '', 30); sa.type = 'number'; sa.min = '-1000000'; sa.max = '1000000';
    rs.append(su, sa, sn, btn(tr('dv.shardGive'), 'solid', async () => { const n = su.value.trim(), a = Math.round(Number(sa.value)); if (!n || !Number.isFinite(a) || !a) return; const z = await call('shards', { name: n, amount: a, note: sn.value.trim() }); if (z) say(tr('dv.shardDone', { n, a: (a > 0 ? '+' : '') + a, b: z.bal })); }));
    const rk = row(), kv = inp(tr('dv.shardCodeVal'), '100', 6), kn = inp(tr('dv.shardCodeN'), '1', 3), ko = el('textarea', 'dv-shout'); ko.readOnly = true; ko.hidden = true;
    const kh = el('p', 'hint small'); kh.hidden = true; const kc = btn(tr('dv.shardCopy'), 'ghost', () => { try { navigator.clipboard.writeText(ko.value); } catch {} }); kc.hidden = true;
    rk.append(kv, kn, btn(tr('dv.shardCodeMake'), 'solid', async () => { const v = Math.round(Number(kv.value)), c = Math.round(Number(kn.value)) || 1; if (!Number.isFinite(v) || v < 1) return; const z = await call('shardcode', { value: v, count: c }); if (z && z.codes) { ko.value = z.codes.join('\n'); ko.hidden = kc.hidden = kh.hidden = false; kh.textContent = tr('dv.shardCodeOut', { n: z.codes.length, v: z.value }); } }), kc);
    gs.append(rs, rk, kh, ko); root.append(gs);
    // 2d) Kinh tế Shard: lưu hành, mã nạp chưa dùng (thu hồi được), phần hệ thống thu
    const ge = card(tr('dv.eco'), tr('dv.ecoHint')), eo = el('div', 'dv-eco');
    const eload = async () => {
      const z = await call('shardstats', {}); if (!z) return; eo.replaceChildren();
      eo.append(el('p', '', tr('dv.ecoCirc', { n: z.circ, h: z.holders })), el('p', '', tr('dv.ecoCodes', { u: z.codes.unused, uv: z.codes.unusedValue, d: z.codes.used, dv: z.codes.usedValue })), el('p', '', tr('dv.ecoSys', { n: z.econ.n, v: z.econ.sales, c: z.econ.cut, f: z.econ.fees })), el('p', '', tr('dv.ecoMint', { m: z.econ.minted || 0 })));
      if (!z.list.length) eo.append(el('p', 'hint small', tr('dv.ecoNone')));
      z.list.forEach((k) => { const r = el('div', 'dv-ecoRow'); r.append(el('span', '', k.value + ' Shard' + (k.note ? ' · ' + k.note : '') + ' · ' + new Date(k.created).toLocaleDateString()), btn(tr('dv.ecoRevoke'), 'ghost danger', async () => { const y = await call('shardrevoke', { id: k.id }); if (y) { say(tr('dv.ecoRevoked')); eload(); } })); eo.append(r); });
    };
    ge.append(btn(tr('dv.ecoLoad'), 'solid', eload), eo); root.append(ge);
    // 2e) Thu nhập staff: tiền duyệt cosmetic + lương tuần
    const gw = card(tr('st.title'), ''); root.append(gw); if (window.ecoStaffCard) window.ecoStaffCard(gw, say);
    // 2f) Gỡ title tùy chỉnh (người chơi thuê) vi phạm
    const gt = card(tr('dv.ct'), tr('dv.ctHint')), ti = el('input'); ti.placeholder = tr('dv.ctName'); gt.append(ti, btn(tr('dv.ctBtn'), 'ghost danger', async () => { const z = await call('ctitle', { name: ti.value.trim() }); if (z) { say(tr('dv.ctOk')); ti.value = ''; } })); root.append(gt);




    // 3) Quản lý trạng thái key
    const l = card(tr('dv.keyList'));
    const act = keyList.filter((x) => !x.used).length, usedN = keyList.length - act;
    const fl = el('div', 'dv-filter'); [['all', tr('dv.f.all') + ' ' + keyList.length], ['active', tr('dv.f.active') + ' ' + act], ['used', tr('dv.f.used') + ' ' + usedN]].forEach(([id, t]) => { const b = el('button', 'dv-chipf' + (keyFilter === id ? ' on' : ''), t); b.onclick = () => { keyFilter = id; paintMain(); }; fl.append(b); });
    fl.append(btn(tr('dv.exportList'), 'ghost sm', () => download(`glory-keys-status-${stamp()}.csv`, csv([['id', 'key_prefix', 'days', 'note', 'created', 'status', 'used_by', 'used_at'], ...keyList.map((x) => [x.id, x.hint, x.days || 'forever', x.note, new Date(x.created).toISOString(), keyStatus(x), x.used ? x.used.by : '', x.used ? new Date(x.used.at).toISOString() : ''])]), 'text/csv')),
      btn(tr('dv.refresh'), 'ghost sm', async () => { await loadKeys(); paintMain(); })); l.append(fl);
    const list = el('div', 'dv-kl'), shown = keyList.filter((x) => keyFilter === 'all' || keyStatus(x) === keyFilter);
    if (!shown.length) list.append(el('p', 'hint', tr('dv.noKeys')));
    shown.slice(0, 100).forEach((x) => {
      const r2 = el('div', 'dv-k'); r2.append(el('code', '', x.hint), el('span', 'hint small', x.rank ? tr('rk.n.' + x.rank) : tr('rk.legacy')), el('span', '', x.days ? tr('dv.nd', { n: x.days }) : tr('dv.forever')), el('span', 'hint small dv-kn', x.note || ''), el('span', 'hint small', fmtD(x.created)),
        el('span', 'dv-tag ' + (x.used ? 'bn' : 'on'), x.used ? tr('dv.usedBy', { n: x.used.by }) : tr('dv.active')));
      if (!x.used) r2.append(btn('×', 'dv-x', async () => { if (!confirm(tr('dv.keyDelAsk'))) return; const z = await call('keydel', { id: x.id }); if (z) { await loadKeys(); say(tr('dv.keyDeleted')); } }));
      list.append(r2);
    });
    l.append(list); if (shown.length > 100) l.append(el('p', 'hint small', tr('dv.showing100'))); root.append(l);
  }
  async function loadKeys() { const z = await call('keylist', {}, true); if (z) { keyList = z.keys || []; keyTotals = { total: z.total || 0, free: z.free || 0 }; } }

  // ---------- Cape moderation ----------
  function secCapes(root) {
    const c = card(tr('dv.capes'), tr('dv.capesHint'));
    if (!capes.length) c.append(el('p', 'hint', tr('dv.noCapes')));
    const grid = el('div', 'dv-capes');
    capes.forEach((x) => {
      const t = el('div', 'dv-cape' + (x.banned ? ' ban' : ''));
      const stage = el('div', 'dv-cape-img'); if (x.img) { const im = el('img'); im.src = x.img; im.alt = ''; stage.append(im); } else stage.append(el('span', 'hint small', tr('dv.capeGone')));
      t.append(stage, el('b', '', x.name), el('span', 'hint small', x.at ? fmtT(x.at) : ''));
      if (x.banned) t.append(el('span', 'dv-tag bn', tr('dv.capeBanned')));
      const b = el('div', 'dv-btns');
      if (x.img) b.append(btn(tr('dv.capeRm'), 'ghost sm', async () => { if (await call('capedel', { id: x.id })) { await loadCapes(); say(tr('dv.done')); } }), btn(tr('dv.capeRmBan'), 'ghost sm danger', async () => { if (!confirm(tr('dv.capeBanAsk', { n: x.name }))) return; if (await call('capedel', { id: x.id, ban: true })) { await loadCapes(); say(tr('dv.done')); } }));
      if (x.banned) b.append(btn(tr('dv.unban'), 'ghost sm', async () => { if (await call('capeunban', { id: x.id })) { await loadCapes(); say(tr('dv.done')); } }));
      t.append(b); grid.append(t);
    });
    c.append(grid);
    if (capes.length < capeTotal) c.append(btn(tr('dv.loadMore'), 'ghost sm', async () => { const z = await call('capes', { offset: capes.length }); if (z) { capes = capes.concat(z.capes || []); paintMain(); } }));
    root.append(c);
  }
  async function loadCapes() { const z = await call('capes', { offset: 0 }, true); if (z) { capes = z.capes || []; capeTotal = z.total || 0; paintMain(); } }

  // ---------- Duyệt cosmetic 3D ----------
  function secCosm(root) {
    const c = card(tr('dv.cm'), tr('dv.cmHint'));
    if (cosmView) { try { cosmView.destroy(); } catch {} cosmView = null; }
    if (!cosmQ.length) c.append(el('p', 'hint', tr('dv.cmEmpty')));
    else {
      const wrap = el('div', 'dv-cm'), cv = el('canvas', 'dv-cm-cv'), list = el('div', 'dv-cm-list'); wrap.append(cv, list);
      cosmQ.forEach((it) => {
        const r = el('div', 'dv-cm-row' + (cosmSel === it.id ? ' on' : '')), th = el('img', 'dv-cm-th'); th.alt = ''; const info = el('div');
        if (it.slot === 'foot') th.src = it.tex; else Cosm3D.snapshot(it.id, it.slot, it.model, it.tex).then((u) => { if (u) th.src = u; });
        info.append(el('b', '', it.name), el('small', '', `${it.by} · ${tr('cm.s.' + it.slot)} · ${it.price} ◈ · ${it.els}`)); if (it.desc) info.append(el('small', '', it.desc));
        const why = inp(tr('dv.cmWhy'), '', 90), act = el('div', 'dv-cm-act');
        act.append(btn(tr('dv.cmOk'), 'solid sm', async () => { const z = await call('cosmrev', { id: it.id, ok: true }); if (z) { cosmQ = z.items || []; cosmSel = null; say(tr('dv.cmDone')); } }), why,
          btn(tr('dv.cmNo'), 'ghost danger sm', async () => { const z = await call('cosmrev', { id: it.id, ok: false, why: why.value.trim() || '-' }); if (z) { cosmQ = z.items || []; cosmSel = null; say(tr('dv.cmDone')); } }));
        th.onclick = () => { cosmSel = it.id; if (cosmView) { cosmView.setFocus(it.slot); cosmView.set([{ slot: it.slot, model: it.model, tex: it.tex }]); } list.querySelectorAll('.dv-cm-row').forEach((n) => n.classList.remove('on')); r.classList.add('on'); };
        r.append(th, info, act); list.append(r);
      });
      c.append(wrap);
      setTimeout(() => { try { cosmView = Cosm3D.View(cv, { spin: true }); cosmView.start(); const it = cosmQ.find((x) => x.id === cosmSel) || cosmQ[0]; cosmSel = it.id; cosmView.setFocus(it.slot); cosmView.set([{ slot: it.slot, model: it.model, tex: it.tex }]); } catch {} }, 0);
    }
    c.append(btn(tr('dv.cmLoad'), 'ghost sm', loadCosm)); root.append(c);
  }
  async function loadCosm() { const z = await call('cosmq', {}, true); if (z) { cosmQ = z.items || []; paintMain(); } }

  // ---------- Nhật ký thao tác ----------
  const ACT_CLS = (a) => (/^maint/.test(a) ? 'am' : /^(ban|unban|mute|unmute|role|cape)/.test(a) ? 'ar' : /^(keys|key|premium)/.test(a) ? 'ag' : /^(announce|broadcast)/.test(a) ? 'ab' : 'ay');
  function secAudit(root) {
    const c = card(tr('dv.audit'), tr('dv.auditHint')); const r = row();
    const q = inp(tr('dv.auditSearch'), auditQ, 40, (v) => { auditQ = v.trim().toLowerCase(); fill(); });
    r.append(q, btn(tr('dv.refresh'), 'ghost sm', async () => { await loadAudit(); })); c.append(r);
    const box = el('div', 'dv-audit'); c.append(box);
    function fill() {
      box.replaceChildren();
      const rows = auditLog.filter((x) => !auditQ || `${x.by} ${x.action} ${x.detail}`.toLowerCase().includes(auditQ));
      if (!rows.length) box.append(el('p', 'hint', tr('dv.auditNone')));
      rows.forEach((x) => { const e = el('div', 'dv-au'); e.append(el('span', 'dv-au-t', fmtT(x.at)), el('span', 'dv-au-by', x.by), el('span', 'dv-au-a ' + ACT_CLS(x.action), tr('dv.a.' + x.action) === 'dv.a.' + x.action ? x.action : tr('dv.a.' + x.action)), el('span', 'dv-au-d', x.detail)); box.append(e); });
    }
    fill(); root.append(c);
  }
  async function loadAudit() { const z = await call('audit', {}, true); if (z) { auditLog = z.log || []; if (section === 'audit') paintMain(); } }

  // ---------- Nhân viên ----------
  function secStaff(root) {
    const c = card(tr('dv.staff'), tr('dv.staffHint')); const r = row();
    const un = inp(tr('dv.user'), '', 24), rl = sel([['mod', 'Mod'], ['admin', 'Admin'], ['', tr('dv.noRole')]], 'mod');
    r.append(un, rl, btn(tr('dv.apply'), 'solid', async () => { const n = un.value.trim(); if (!n) return; const z = await call('role', { name: n, role: rl.value }); if (z) { staffRes = z.users || []; say(tr('dv.roleSet', { n })); } }));
    c.append(r); staffRes.forEach((u) => c.append(userRow(u, { noMod: true })));
    c.append(el('p', 'hint small', tr('dv.roleInfo'))); root.append(c);
  }

  const SECTIONS = () => [['titles', 2, secTitles], ['users', 1, secUsers], ['keys', 3, secKeys], ['capes', 2, secCapes], ['cosm', 2, secCosm], ['audit', 2, secAudit], ['staff', 3, secStaff]].filter((x) => L >= x[1]);

  // ---------- Cột phải: người đang online + sức khỏe hệ thống ----------
  function sidePanel() {
    const side = el('aside', 'dv-side');
    const lp = card('', '', 'dv-live-players'); const h = el('div', 'dv-sh'); h.append(el('h3', '', tr('dv.liveP')), el('span', 'dv-count', String(online.total || 0))); lp.append(h);
    const list = el('div', 'dv-pl');
    if (!online.players.length) list.append(el('p', 'hint', tr('dv.noOnline')));
    online.players.forEach((p) => {
      const r = el('div', 'dv-p'); const av = el('span', 'dv-p-av', p.name.slice(0, 1).toUpperCase());
      const nm = el('div', 'dv-p-n'); nm.append(el('b', '', p.name), el('span', 'hint small', [p.version, ['idle', 'dnd'].includes(p.mode) ? tr('pf.mode.' + p.mode) : ''].filter(Boolean).join(' · ')));
      r.append(av, nm);
      if (p.role) r.append(el('span', 'dv-tag rl', p.role));
      r.append(el('span', 'dv-tag ' + (p.status === 'playing' ? 'pr' : 'on'), tr(p.status === 'playing' ? 'dv.playing' : 'dv.online'))); list.append(r);
    });
    lp.append(list); side.append(lp);
    const hc = card('', '', 'dv-health'); const hh = el('div', 'dv-sh'); hh.append(el('h3', '', tr('dv.health')), el('span', 'dv-pill ' + (health ? (health.maint ? 'warn' : 'ok') : ''), health ? (health.maint ? tr('dv.maintOn') : 'OK') : '…')); hc.append(hh);
    const grid = el('div', 'dv-stats');
    const heap = (performance && performance.memory) ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '—';
    const T = [[ping == null ? '…' : ping + ' ms', tr('dv.h.ping'), ping != null && ping > 400 ? 'bad' : ''], [health ? dur(health.uptime) : '…', tr('dv.h.uptime')], [health ? health.rssMb + ' MB' : '…', tr('dv.h.ram')], [health ? health.rooms : '…', tr('dv.h.rooms')],
      [fps ? fps + ' FPS' : '…', tr('dv.h.fps'), fps && fps < 30 ? 'bad' : ''], [heap, tr('dv.h.heap')]];
    T.forEach(([v, lbl, cls]) => { const t = el('div', 'dv-stat ' + (cls || '')); t.append(el('b', '', v), el('span', '', lbl)); grid.append(t); });
    hc.append(grid);
    if (stats) { const s2 = el('div', 'dv-mini'); [['users', 'dv.s.users'], ['verified', 'dv.s.verified'], ['premium', 'dv.s.premium'], ['keysFree', 'dv.s.keysFree'], ['keysUsed', 'dv.s.keysUsed'], ['banned', 'dv.s.banned']].forEach(([k, l]) => { const d = el('div'); d.append(el('b', '', stats[k]), el('span', '', tr(l))); s2.append(d); }); hc.append(s2); }
    hc.append(el('p', 'hint small', tr('dv.h.note'))); side.append(hc);
    return side;
  }
  async function loadSide() {
    if (!L || page.hidden) return;
    const t0 = performance.now(); const h = await call('health', {}, true); if (h) { ping = Math.round(performance.now() - t0); health = h; }
    const o = await call('online', {}, true); if (o) online = o;
    if (L >= 2) { const s = await call('stats', {}, true); if (s) stats = s; }
    paintSide();
  }
  async function loadHealth() { const t0 = performance.now(); const h = await call('health', {}, true); if (h) { ping = Math.round(performance.now() - t0); health = h; } }

  // ---------- Vẽ trang ----------
  let mainEl = null, sideEl = null;
  function paintSide() {
    if (!L || !sideEl) return;
    const old = sideEl.querySelector('.dv-pl'), top = old ? old.scrollTop : 0, n = sidePanel(); sideEl.replaceWith(n); sideEl = n;
    const nl = n.querySelector('.dv-pl'); if (nl) nl.scrollTop = top;
  }
  // Giữ nguyên chữ đang gõ, ô chọn, vị trí con trỏ và vị trí cuộn khi vẽ lại (vd. sau khi thông báo tự tắt sau 5 giây)
  const FIELDS = 'input, textarea, select';
  function formSnap(root) {
    const f = [...root.querySelectorAll(FIELDS)], a = document.activeElement, ai = f.indexOf(a);
    return { v: f.map((x) => (x.type === 'checkbox' ? x.checked : x.value)), ai, s: ai >= 0 && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null, y: page.scrollTop, lists: [...root.querySelectorAll('.dv-kl, .dv-audit')].map((x) => x.scrollTop) };
  }
  function formRestore(root, sn) {
    const f = [...root.querySelectorAll(FIELDS)];
    if (f.length === sn.v.length) {
      f.forEach((x, i) => { if (x.type === 'checkbox') x.checked = sn.v[i]; else if (x.type !== 'file' && !x.readOnly && x.value !== sn.v[i]) { try { x.value = sn.v[i]; if (x.tagName === 'TEXTAREA') x.dispatchEvent(new Event('input')); } catch {} } });
      if (sn.ai >= 0 && f[sn.ai]) { f[sn.ai].focus({ preventScroll: true }); if (sn.s) try { f[sn.ai].setSelectionRange(sn.s[0], sn.s[1]); } catch {} }
    }
    root.querySelectorAll('.dv-kl, .dv-audit').forEach((x, i) => { if (sn.lists[i]) x.scrollTop = sn.lists[i]; });
    page.scrollTop = sn.y;
  }
  let fresh = false;
  function flash() { page.classList.add('dv-fresh'); clearTimeout(flash.t); flash.t = setTimeout(() => page.classList.remove('dv-fresh'), 600); }
  function paintMain() {
    if (!L || !mainEl) return;
    const secs = SECTIONS(); if (!secs.some((x) => x[0] === section)) section = secs[0][0];
    const m = el('div', 'dv-main');
    if (L >= 2) m.append(quickActions());
    const tabs = el('div', 'dv-tabs'); secs.forEach(([k]) => { const b = el('button', 'dv-tab' + (k === section ? ' on' : ''), tr('dv.t.' + k)); b.onclick = () => { section = k; fresh = true; paintMain(); enter(); }; tabs.append(b); }); m.append(tabs);
    if (msg) { const e = el('p', bad ? 'error' : 'ok', msg); e.style.margin = '0 0 10px'; m.append(e); }
    secs.find((x) => x[0] === section)[2](m);
    const sn = fresh ? null : formSnap(mainEl);
    mainEl.replaceWith(m); mainEl = m;
    if (sn) formRestore(m, sn); else flash();
    fresh = false;
  }
  function paint() {
    if (!L) return;
    page.replaceChildren();
    const hd = el('div', 'dv-head'); const gl = el('span', 'dv-globe'); gl.append(globe(30));
    const tx = el('div'); tx.append(el('h2', '', tr('dv.title')), el('p', 'hint small', tr(L >= 3 ? 'dv.sub' : L === 2 ? 'dv.subAdmin' : 'dv.subMod'))); hd.append(gl, tx); page.append(hd);
    const grid = el('div', 'dv-grid'); mainEl = el('div', 'dv-main'); sideEl = el('aside', 'dv-side'); grid.append(mainEl, sideEl); page.append(grid);
    fresh = true; paintMain(); paintSide();
  }
  async function enter() {                                   // nạp dữ liệu của mục đang mở
    if (!L) return;
    if (section === 'titles' && L >= 2) { const z = await call('state', {}, true); if (z && z.titles) { titles = z.titles; paintMain(); } }
    else if (section === 'users') await loadUsers();
    else if (section === 'keys') { await loadKeys(); paintMain(); }
    else if (section === 'capes') await loadCapes();
    else if (section === 'cosm') await loadCosm();
    else if (section === 'audit') await loadAudit();
  }
  window.devOpen = () => { paint(); enter(); loadSide(); };
  // làm mới cột phải định kỳ khi đang xem trang; đo FPS thật của launcher trong lúc đó
  let frames = 0, t0f = 0;
  const raf = (t) => { if (!page.hidden && !document.hidden) { frames++; if (!t0f) t0f = t; if (t - t0f >= 1000) { fps = Math.round(frames * 1000 / (t - t0f)); frames = 0; t0f = t; } } else { frames = 0; t0f = 0; } requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  setInterval(() => { if (L && !page.hidden && !document.hidden) loadSide(); }, 8000);
  const setDev = (v) => { const lv = (v && v.me && v.me.lvl) | 0; if (lv !== L) { L = lv; nav.hidden = !L; if (!L && !page.hidden) go('play'); else if (L && !page.hidden) paint(); } };
  const label = () => { nav.lastChild.textContent = ' ' + tr('nav.dev'); paint(); };
  langHooks.push(label); label();
  glory.socialState().then(setDev).catch(() => {});
  glory.onSocial(setDev);
})();
