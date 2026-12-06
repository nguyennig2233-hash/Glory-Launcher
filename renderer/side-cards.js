// Thẻ chức năng thật ở cột phải các trang Tài khoản / Bạn bè / Hồ sơ (thay cho chỗ trống)
(() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const L = (o) => { I18N.extend('en', o.en); I18N.extend('vi', o.vi); };
  L({
    en: { 'sc.acc.t': 'Account overview', 'sc.acc.n': 'Accounts', 'sc.acc.ms': 'Microsoft', 'sc.acc.gg': 'Google', 'sc.acc.of': 'Offline', 'sc.acc.cur': 'Selected', 'sc.acc.play': 'Playtime', 'sc.acc.mined': 'Blocks mined', 'sc.acc.deaths': 'Deaths', 'sc.acc.hint': 'Numbers come from the Minecraft stats files of the selected account.', 'sc.acc.none': 'No stats yet. Play a singleplayer world first.', 'sc.h': '{n} h', 'sc.m': '{n} min',
      'sc.fr.t': 'Online now', 'sc.fr.of': '{a} of {b} friends online', 'sc.fr.req': '{n} pending request(s)', 'sc.fr.none': 'None of your friends is online.', 'sc.fr.off': 'Sign in with Google to see friends.', 'sc.fr.join': 'Join', 'sc.fr.play': 'playing {v}', 'sc.fr.on': 'in the launcher', 'sc.fr.maint': 'Online features are under maintenance.', 'sc.fr.go': 'Review',
      'sc.pf.t': 'Profile strength', 'sc.pf.n': '{a} of {b} done', 'sc.pf.full': 'Your profile is complete!', 'sc.pf.avatar': 'Avatar', 'sc.pf.banner': 'Banner image', 'sc.pf.name': 'Display name', 'sc.pf.status': 'Status', 'sc.pf.bio': 'About me', 'sc.pf.tags': 'At least 2 tags', 'sc.pf.links': 'A link', 'sc.pf.theme': 'Custom style', 'sc.pf.pvp': 'PvP rank or kit' },
    vi: { 'sc.acc.t': 'Tổng quan tài khoản', 'sc.acc.n': 'Số tài khoản', 'sc.acc.ms': 'Microsoft', 'sc.acc.gg': 'Google', 'sc.acc.of': 'Offline', 'sc.acc.cur': 'Đang chọn', 'sc.acc.play': 'Thời gian chơi', 'sc.acc.mined': 'Khối đã đào', 'sc.acc.deaths': 'Số lần chết', 'sc.acc.hint': 'Số liệu lấy từ file thống kê Minecraft của tài khoản đang chọn.', 'sc.acc.none': 'Chưa có thống kê. Hãy chơi một thế giới đơn trước.', 'sc.h': '{n} giờ', 'sc.m': '{n} phút',
      'sc.fr.t': 'Đang online', 'sc.fr.of': '{a}/{b} bạn đang online', 'sc.fr.req': '{n} lời mời đang chờ', 'sc.fr.none': 'Chưa có bạn nào online.', 'sc.fr.off': 'Đăng nhập Google để xem bạn bè.', 'sc.fr.join': 'Tham gia', 'sc.fr.play': 'đang chơi {v}', 'sc.fr.on': 'trong launcher', 'sc.fr.maint': 'Tính năng online đang bảo trì.', 'sc.fr.go': 'Xem',
      'sc.pf.t': 'Độ hoàn thiện hồ sơ', 'sc.pf.n': 'Xong {a}/{b}', 'sc.pf.full': 'Hồ sơ của bạn đã hoàn chỉnh!', 'sc.pf.avatar': 'Ảnh đại diện', 'sc.pf.banner': 'Ảnh bìa', 'sc.pf.name': 'Tên hiển thị', 'sc.pf.status': 'Trạng thái', 'sc.pf.bio': 'Giới thiệu', 'sc.pf.tags': 'Ít nhất 2 thẻ', 'sc.pf.links': 'Một liên kết', 'sc.pf.theme': 'Kiểu riêng', 'sc.pf.pvp': 'Hạng hoặc kit PvP' },
  });
  const card = (cls, title) => { const c = el('div', 'card deco-card sc ' + cls); c.append(el('b', 'sc-t', title)); return c; };
  const row = (k, v) => { const r = el('div', 'sc-r'); r.append(el('span', '', k), el('b', '', v)); return r; };
  const dur = (min) => { const m = Math.max(0, Math.floor(+min || 0)); return m >= 60 ? tr('sc.h', { n: (m / 60).toFixed(1) }) : tr('sc.m', { n: m }); };
  const fmt = (n) => Number(n || 0).toLocaleString();
  const side = (page) => { const a = document.querySelector(`#page-${page} .deco-side`); if (a) a.removeAttribute('aria-hidden'); return a; };

  // ---- Tài khoản ----
  const accHost = el('div'); let accStats = null;
  const accSide = side('accounts'); if (accSide) accSide.append(accHost);
  async function accRender() {
    const c = card('sc-acc', tr('sc.acc.t')), ac = S.accounts || [];
    const ms = ac.filter((a) => a.type === 'microsoft').length, gg = ac.filter((a) => a.type !== 'microsoft' && a.social && a.social.google).length;
    const bar = el('div', 'sc-bar'); for (const [n, k] of [[ms, 'ms'], [gg, 'gg'], [ac.length - ms - gg, 'of']]) if (n) { const i = el('i', 'b-' + k); i.style.flex = n; bar.append(i); }
    const rows = el('div', 'sc-rows');
    rows.append(row(tr('sc.acc.n'), String(ac.length)), row(tr('sc.acc.ms'), String(ms)), row(tr('sc.acc.gg'), String(gg)), row(tr('sc.acc.of'), String(ac.length - ms - gg)));
    c.append(ac.length ? bar : el('span'), rows);
    const t = accStats && !accStats.error ? accStats : null;
    if (t && (t.playMinutes || t.blocksMined || t.deaths)) { const r2 = el('div', 'sc-rows sc-sep'); r2.append(row(tr('sc.acc.play'), dur(t.playMinutes)), row(tr('sc.acc.mined'), fmt(t.blocksMined)), row(tr('sc.acc.deaths'), fmt(t.deaths))); c.append(r2, el('p', 'dc-p', tr('sc.acc.hint'))); }
    else c.append(el('p', 'dc-p', tr('sc.acc.none')));
    accHost.replaceChildren(c);
  }
  async function accLoad() { try { accStats = await glory.statsGet(); } catch { accStats = null; } accRender(); }

  // ---- Bạn bè ----
  const frHost = el('div'); let SO = null;
  const frSide = side('friends'); if (frSide) frSide.append(frHost);
  function frRender() {
    const c = card('sc-fr', tr('sc.fr.t'));
    if (!SO || !SO.connected) { c.append(el('p', 'dc-p', SO && SO.maint && SO.maint.on ? tr('sc.fr.maint') : tr('sc.fr.off'))); frHost.replaceChildren(c); return; }
    const fl = SO.friends || [], on = fl.filter((f) => f.presence && f.presence.status !== 'offline').sort((a, b) => (b.presence.status === 'playing') - (a.presence.status === 'playing'));
    c.append(el('span', 'chip', tr('sc.fr.of', { a: on.length, b: fl.length })));
    const list = el('div', 'sc-fl');
    for (const f of on.slice(0, 6)) {
      const p = f.presence, r = el('div', 'sc-f'), dot = el('i', 'sc-dot ' + (p.status === 'playing' ? 'pl' : 'on'));
      const nm = el('div', 'sc-fn'); nm.append(el('b', '', (f.profile && f.profile.displayName) || f.name), el('span', '', p.status === 'playing' ? tr('sc.fr.play', { v: p.version || '' }) : tr('sc.fr.on')));
      r.append(dot, nm);
      if (p.server || p.lan) { const b = el('button', 'go sc-join', tr('sc.fr.join')); b.onclick = async () => { try { go('play'); await glory.socialJoin(f.id); } catch {} }; r.append(b); }
      list.append(r);
    }
    if (!on.length) list.append(el('p', 'dc-p', tr('sc.fr.none')));
    c.append(list);
    const inc = (SO.incoming || []).length;
    if (inc) { const b = el('button', 'ghost sc-req', tr('sc.fr.req', { n: inc })); b.onclick = () => { const x = document.querySelector('#fr-filter button[data-f="requests"]') || document.querySelector('#fr-filter button:last-child'); if (x) x.click(); }; c.append(b); }
    frHost.replaceChildren(c);
  }

  // ---- Hồ sơ ----
  const pfHost = el('div', 'pf2-aside'), pfParent = document.querySelector('#page-profile .pf2-grid'); if (pfParent) pfParent.append(pfHost);
  function pfRender() {
    const p = (window.pfLive && window.pfLive()) || (SO && SO.profile) || {};
    const items = [['avatar', !!p.avatar], ['banner', !!p.banner], ['name', !!(p.displayName || '').trim()], ['status', !!(p.status || '').trim()], ['bio', (p.bio || '').trim().length >= 10], ['tags', (p.tags || []).length >= 2], ['links', (p.links || []).some((l) => l && l.v)], ['pvp', !!(p.pvp && (p.pvp.rank || Object.keys(p.pvp.kits || {}).length))], ['theme', !!(p.theme && p.theme !== 'gold') || !!p.bannerPattern || !!p.frame || !!p.nameFx]];
    const done = items.filter((i) => i[1]).length, pct = Math.round(done / items.length * 100);
    const c = card('sc-pf', tr('sc.pf.t')), bar = el('div', 'sc-prog'), fill = el('i'); fill.style.width = pct + '%'; bar.append(fill);
    c.append(el('span', 'chip', pct + '% · ' + tr('sc.pf.n', { a: done, b: items.length })), bar);
    const ul = el('ul', 'sc-ck'); for (const [k, ok] of items) { const li = el('li', ok ? 'ok' : ''); li.append(el('i', '', ok ? '✓' : ''), el('span', '', tr('sc.pf.' + k))); ul.append(li); }
    c.append(ul); if (done === items.length) c.append(el('p', 'dc-p', tr('sc.pf.full')));
    pfHost.replaceChildren(c);
  }
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(pfRender, 250); };
  const pg = document.querySelector('#page-profile'); if (pg) for (const ev of ['input', 'click', 'change']) pg.addEventListener(ev, later);

  const all = () => { accRender(); frRender(); pfRender(); };
  renderHooks.push(accRender); langHooks.push(all);
  const upd = (v) => { SO = v; frRender(); pfRender(); };
  glory.socialState().then(upd).catch(() => {}); glory.onSocial(upd);
  const g = window.go; window.go = (p) => { g(p); if (p === 'accounts') accLoad(); else if (p === 'profile') later(); };
  accLoad();
})();
