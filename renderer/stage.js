// Giao diện "Stage": menu mở rộng trên đầu, khung hình nền + nhân vật ở giữa (hai dải bên là hình nền kế), nút Fight có mũi tên chọn phiên bản,
// hộp câu ngẫu nhiên / server / what's new bên trái, dải phiên bản ở dưới. Chọn trong Cài đặt → Bố cục. Legacy là bố cục cũ.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const tr = (k, v) => I18N.tr(k, v);
  const scene = $('#page-play'); if (!scene) return;
  const LKEY = 'glory.layout', WKEY = 'glory.stage.walls';
  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const url = (f) => (window.GLORY_BG_URL ? window.GLORY_BG_URL(f) : 'glorybg://f/' + encodeURIComponent(f));
  const chev = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const L = 'M15 5l-7 7 7 7', R = 'M9 5l7 7-7 7';
  const LL = 'M13 5l-7 7 7 7M20 5l-7 7 7 7', RR = 'M4 5l7 7-7 7M11 5l7 7-7 7';

  I18N.extend('en', {
    'stg.lt0': 'Show latest', 'stg.lt1': 'Full screen wallpaper', 'stg.lt2': 'Exit full screen', 'stg.menu': 'Menu', 'stg.pose': 'Pose', 'stg.hi': 'Welcome back, {n}',
    'stg.fight': 'FIGHT', 'stg.more': 'Watch more', 'stg.nextn': 'Next', 'stg.prev': 'Previous', 'stg.next': 'Next', 'stg.servers': 'Server', 'stg.news': 'Latest news', 'stg.tips': "Tip's", 'stg.players': '{n} online', 'stg.offline': 'Offline',
    'stg.cat.game': 'Play', 'stg.cat.account': 'Custom', 'stg.cat.system': 'System', 'stg.ver': 'Choose version', 'stg.folder': 'Game folder', 'stg.shop': 'Shop',
    'stg.cheat': 'THIS IS NOT A CHEAT CLIENT! ARGHHHH', 'stg.latest': 'Latest', 'stg.soon': 'Coming soon', 'stg.wall': 'Wallpaper', 'stg.default': 'Default', 'stg.nosv': 'No servers yet.', 'stg.join': 'Join', 'stg.save': 'Save', 'stg.chk': 'Checking…', 'stg.badaddr': 'Enter a server address like play.example.com',
    'stg.set.title': 'Layout', 'stg.set.hint': 'Modern has a side icon bar, your character on a wallpaper with a big Fight button, latest news, servers and tips. Legacy is the older layout with cards.',
    'stg.set.classic': 'Legacy', 'stg.set.stage': 'Modern', 'stg.set.walls': 'Wallpapers', 'stg.set.wallhint': 'Tick the wallpapers that the arrows on your character cycle through. None ticked = the default one only. Add pictures in the Background card.',
    'stg.set.none': 'No saved wallpapers yet. Add one in the Background card first.', 'stg.novid': 'Video wallpapers need Glory Premium.',
  });
  I18N.extend('vi', {
    'stg.lt0': 'Mở tin mới nhất', 'stg.lt1': 'Toàn màn hình hình nền', 'stg.lt2': 'Thoát toàn màn hình', 'stg.menu': 'Menu', 'stg.pose': 'Tư thế', 'stg.hi': 'Chào mừng trở lại, {n}',
    'stg.fight': 'CHƠI NGAY', 'stg.more': 'Xem thêm', 'stg.nextn': 'Kế tiếp', 'stg.prev': 'Trước', 'stg.next': 'Kế', 'stg.servers': 'Server', 'stg.news': 'Tin mới nhất', 'stg.tips': 'Mẹo', 'stg.players': '{n} online', 'stg.offline': 'Offline',
    'stg.cat.game': 'Chơi', 'stg.cat.account': 'Tùy chỉnh', 'stg.cat.system': 'Hệ thống', 'stg.ver': 'Chọn phiên bản', 'stg.folder': 'Thư mục game', 'stg.shop': 'Cửa hàng',
    'stg.cheat': 'THIS IS NOT A CHEAT CLIENT! ARGHHHH', 'stg.latest': 'Mới nhất', 'stg.soon': 'Sắp ra mắt', 'stg.wall': 'Hình nền', 'stg.default': 'Mặc định', 'stg.join': 'Vào', 'stg.save': 'Lưu', 'stg.chk': 'Đang kiểm tra…', 'stg.badaddr': 'Nhập địa chỉ server, ví dụ play.example.com', 'stg.nosv': 'Chưa có server.',
    'stg.set.title': 'Bố cục', 'stg.set.hint': 'Modern có thanh icon bên trái, nhân vật trên hình nền với nút Fight lớn, tin mới, server và mẹo. Legacy là bố cục cũ dạng thẻ.',
    'stg.set.classic': 'Legacy', 'stg.set.stage': 'Modern', 'stg.set.walls': 'Hình nền', 'stg.set.wallhint': 'Tick những hình nền mà mũi tên cạnh nhân vật sẽ chuyển qua lại. Không tick = chỉ dùng nền mặc định. Thêm ảnh ở thẻ Nền.',
    'stg.set.none': 'Chưa có hình nền nào đã lưu. Hãy thêm ở thẻ Nền trước.', 'stg.novid': 'Nền video cần Glory Premium.',
  });

  // ---------- Dựng khung ----------
  const ico = (d, w = 22, sw = 1.9) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const root = el('div', 'stg'); root.hidden = true; root.id = 'stg';
  root.innerHTML = `<div class="stg-wrap">
    <header class="stg-head"><h1 id="stg-hi"></h1><button type="button" class="stg-acc" id="stg-acc"><img alt="" width="28" height="28"><b></b></button></header>
    <section class="stg-hero" id="stg-frame"><canvas class="stg-cv" id="stg-cv"></canvas>
      <span class="stg-wname" id="stg-wname"></span><span class="stg-nm" id="stg-nm"></span>
      <div class="stg-tools"><button type="button" class="stg-lk" id="stg-lk"></button><button type="button" class="stg-ic2" id="stg-sv">${ico('M4 5h16v5H4zM4 14h16v5H4zM8 7.5h.01M8 16.5h.01')}</button><button type="button" class="stg-ic2" id="stg-fold">${ico('M3 7a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z')}</button><button type="button" class="stg-ic2" id="stg-cart">${ico('M3 4h2l2.5 11h10.5l2-8H6.2M9 20h.01M17 20h.01')}</button></div>
      <div class="stg-center"><div class="stg-play"><button type="button" class="stg-fight" id="stg-fight"><b></b><small></small></button><button type="button" class="stg-verbtn" id="stg-ver">${ico('M6 9l6 7 6-7', 22, 3)}</button></div>
        <div class="stg-pg" id="stg-pg" hidden><div class="stg-pgt"><span id="stg-pgl"></span><span id="stg-pgp"></span></div><div class="stg-pgb"><i id="stg-pgf"></i></div></div></div>
      <div class="stg-cheat"><button type="button" class="phrase stg-ph" id="stg-ph"></button><button type="button" class="stg-lt" id="stg-lt" data-s="0"></button></div>
            <aside class="stg-aside stg-pop" id="stg-pop" hidden>
        <section class="stg-card"><div class="stg-sh"><h2 id="stg-sh"></h2></div><form class="stg-jf" id="stg-jf" autocomplete="off"><div class="stg-jr"><input id="stg-ji" type="text" spellcheck="false" maxlength="106" placeholder="play.example.com:25565"><button type="submit" class="stg-jb" id="stg-jg"></button></div><div class="stg-jp" id="stg-jp" hidden><span class="stg-ic" id="stg-jic"></span><span class="stg-sn"><b id="stg-jn"></b><em id="stg-js"></em></span><button type="button" class="mini" id="stg-ja"></button></div></form><ul class="stg-sl" id="stg-svl"></ul></section>
        <section class="stg-card stg-note" id="stg-note"><div class="stg-nhd"><span class="stg-nt" id="stg-nt"></span><span class="dots" id="stg-dots"></span></div><div class="stg-nb" id="stg-nb"><div class="stg-ni" id="stg-ni"></div></div><div class="stg-nft"><button type="button" class="mini tip-next" id="stg-next"></button></div></section>
      </aside>
      <div class="stg-wp"><button type="button" class="stg-pk l" id="stg-pl">${ico(L, 16, 3)}</button><button type="button" class="stg-pk r" id="stg-nx">${ico(R, 16, 3)}</button></div>
    </section>
    <div class="stg-lw"><div class="stg-cols">
      <section class="stg-news"><div class="stg-sh"><h2 id="stg-nh"></h2><button type="button" class="stg-link" id="stg-more"></button></div><div class="stg-grid" id="stg-cr"></div></section>

    </div></div></div>`;
  scene.append(root);
  const frame = $('#stg-frame'), layer = $('.bg-layer', scene);

  // ---------- Thanh icon dọc bên trái (thay menu trên đầu) ----------
  const ICON = {
    modcfg: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
    servers: 'M4 5h16v5H4zM4 14h16v5H4zM7.5 7.5h.01M7.5 16.5h.01M11 7.5h6M11 16.5h6',
    play: 'M8 5l11 7-11 7z', hub: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 21a7.5 7.5 0 0115 0', stats: 'M5 20V11M12 20V4M19 20v-6', mods: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    tex: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', menu: 'M4 5h16v14H4zM4 10h16M10 10v9', shop: 'M3 4h2l2.5 11h10.5l2-8H6.2M9 20h.01M17 20h.01', cosm: 'M4 18h16l1-10-5 4-4-6-4 6-5-4z',
    pose: 'M12 5a1.6 1.6 0 100-3.2A1.6 1.6 0 0012 5zM5.5 9.5L12 11l6.5-1.5M12 11v5l-3.5 5M12 16l3.5 5', accounts: 'M3 6h18v12H3zM8.5 12.5a2 2 0 100-4 2 2 0 000 4zM13.5 10h4M13.5 14h4M5.5 16c.6-1.6 5.4-1.6 6 0',
    skins: 'M8 3L3 7l3 3 2-1v12h8V9l2 1 3-3-5-4a4 4 0 01-8 0z', friends: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16.5 5a3 3 0 010 6M18 14.5a6 6 0 013.5 5.5', profile: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 13a3 3 0 100-6 3 3 0 000 6zM6.5 18.2a6 6 0 0111 0',
    folders: 'M3 7a2 2 0 012-2h4l2 2.5h7a2 2 0 012 2V17a2 2 0 01-2 2H5a2 2 0 01-2-2z', shots: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6',
  };
  const rail = el('nav', 'stg-rail'); rail.hidden = true; rail.setAttribute('aria-label', 'Menu'); $('main').before(rail); if (rd('glory.stage.rail', '1') === '1') rail.classList.add('open');
  const curPage = () => { const p = $$('main > section').find((s) => !s.hidden); return p ? p.id.replace('page-', '') : 'play'; };
  let railKey = '';
  const gitems = (c) => $$(`.sub-grp[data-group="${c}"] [data-nav]`).filter((n) => !n.hidden);
  const LBL = { vi: { play: 'Chơi game', servers: 'Server', modcfg: 'Cài đặt mod', hub: 'Nhân vật 3D', stats: 'Thống kê', mods: 'Mod', tex: 'Texture pack', menu: 'Nền menu game', shop: 'Cửa hàng', cosm: 'Trang bị', pose: 'Tư thế', accounts: 'Tài khoản', skins: 'Skin & Cape', friends: 'Bạn bè', profile: 'Hồ sơ', folders: 'Thư mục game', shots: 'Ảnh chụp', settings: 'Cài đặt' }, en: { play: 'Play', servers: 'Servers', modcfg: 'Mod settings', hub: '3D Character', stats: 'Stats', mods: 'Mods', tex: 'Texture packs', menu: 'Game menu bg', shop: 'Shop', cosm: 'Cosmetics', pose: 'Poses', accounts: 'Accounts', skins: 'Skins & Capes', friends: 'Friends', profile: 'Profile', folders: 'Game folders', shots: 'Screenshots', settings: 'Settings' } };
  function buildRail() {
    const key = ['game', 'account', 'system'].map((c) => gitems(c).map((n) => n.dataset.nav + n.textContent.trim()).join(',')).join('|') + ((typeof S !== 'undefined' && S.settings && S.settings.language) || 'en');
    if (key === railKey) return; railKey = key; rail.replaceChildren();
    const mk = (c) => { const g = el('div', 'stg-rg'); g.append(Object.assign(el('div', 'stg-gh'), { textContent: tr('cat.' + c) })); for (const n of gitems(c)) { const k = n.dataset.nav, b = el('button', 'stg-rb'); b.type = 'button'; b.dataset.p = k; const lb = (LBL[(typeof S !== 'undefined' && S.settings && S.settings.language) === 'vi' ? 'vi' : 'en'][k]) || n.textContent.replace(/\s*\d+$/, '').trim(); b.dataset.l = lb; b.setAttribute('aria-label', lb); b.innerHTML = ico(ICON[k] || 'M12 12h.01', 22) + '<span class="stg-rl"></span>'; $('.stg-rl', b).textContent = lb; const bd = $('.badge', n); if (bd && !bd.hidden) b.classList.add('dot'); b.onclick = () => go(k); g.append(b); } return g; };
    const hb = el('button', 'stg-rb stg-hb'); hb.type = 'button'; hb.innerHTML = ico('M4 7h16M4 12h16M4 17h16', 22, 2.2) + '<span class="stg-rl"></span>'; $('.stg-rl', hb).textContent = tr('stg.menu'); hb.dataset.l = tr('stg.menu'); hb.setAttribute('aria-label', tr('stg.menu')); hb.onclick = () => { rail.classList.toggle('open'); wr('glory.stage.rail', rail.classList.contains('open') ? '1' : '0'); hb.setAttribute('aria-expanded', rail.classList.contains('open')); };
    const top = el('div', 'stg-rt'); top.append(hb, el('i', 'stg-sep'), mk('game'), el('i', 'stg-sep'), mk('account')); rail.append(top, mk('system')); syncRail();
  }
  function syncRail() {
    const p = curPage(); $$('.stg-rb:not(.stg-hb)', rail).forEach((b) => b.classList.toggle('on', b.dataset.p === p || (p === 'capes' && b.dataset.p === 'skins')));
    const fr = $('#fr-badge'); const f = $('.stg-rb[data-p=friends]', rail); if (f) f.classList.toggle('dot', !!fr && !fr.hidden);
  }
  new MutationObserver(() => { if (isStage()) { buildRail(); syncRail(); } }).observe($('main'), { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  { const fr = $('#fr-badge'); if (fr) new MutationObserver(() => { buildRail(); syncRail(); }).observe(fr, { attributes: true, attributeFilter: ['hidden'] }); }

  // ---------- Bật / tắt giao diện ----------
  const isStage = () => rd(LKEY, 'stage') === 'stage';
  function apply() {
    const on = isStage(); document.body.classList.toggle('stg-on', on);
    rail.hidden = !on; root.hidden = !on;
    if (layer) { if (on) frame.prepend(layer); else scene.prepend(layer); }   // hình nền nằm trong khung hero khi dùng giao diện này
    if (!on) { stopView(); if (lstate) setL(0); } else { buildRail(); paintAll(); wake(); }
    paintSettings();
  }
  window.stageSet = (m) => { wr(LKEY, m === 'stage' ? 'stage' : 'classic'); apply(); window.dispatchEvent(new Event('glory-layout')); };

  // ---------- Fight / phiên bản / lối tắt (điều khiển lại nút cũ) ----------
  $('#stg-fight').onclick = () => $('#play').click();
  $('#stg-ver').onclick = () => $('#ver-btn').click();
  $('#stg-acc').onclick = () => go('accounts'); $('#stg-fold').onclick = () => go('folders'); $('#stg-cart').onclick = () => go('shop');
  // ---------- Kéo nút Fight đi tự do trên hình nền (nhấn giữ thì nút to lên một chút; chuột phải để về giữa) ----------
  const ctr = $('.stg-center', root), playBox = $('.stg-play', root), FPK = 'glory.stage.fight';
  let fpos = null; try { const o = JSON.parse(rd(FPK, 'null')); if (o && Number.isFinite(o.x) && Number.isFinite(o.y)) fpos = { x: Math.max(0, Math.min(1, o.x)), y: Math.max(0, Math.min(1, o.y)) }; } catch {}
  function placeFight() {
    if (!fpos) { ctr.style.left = ''; ctr.style.top = ''; ctr.classList.remove('free'); return; }
    const W = frame.clientWidth, H = frame.clientHeight, w = ctr.offsetWidth, h = ctr.offsetHeight; if (!W || !H) return;
    const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, fpos.x * W)), y = Math.max(h / 2 + 8, Math.min(H - h / 2 - 8, fpos.y * H));
    ctr.classList.add('free'); ctr.style.left = x + 'px'; ctr.style.top = y + 'px';
  }
  if (window.ResizeObserver) new ResizeObserver(() => placeFight()).observe(frame);
  { let d = null, moved = false;
    playBox.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return; const r = ctr.getBoundingClientRect(), f = frame.getBoundingClientRect();
      d = { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: r.left - f.left + r.width / 2, cy: r.top - f.top + r.height / 2 }; moved = false;
      playBox.classList.add('grab');
    });
    playBox.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
      if (!moved && Math.hypot(dx, dy) < 5) return; if (!moved) { try { playBox.setPointerCapture(e.pointerId); } catch {} } moved = true; ctr.classList.add('drag');
      const W = frame.clientWidth, H = frame.clientHeight; fpos = { x: (d.cx + dx) / W, y: (d.cy + dy) / H }; placeFight();
    });
    const end = (e) => { if (!d || (e && e.pointerId !== d.id)) return; d = null; playBox.classList.remove('grab'); ctr.classList.remove('drag'); if (moved && fpos) wr(FPK, JSON.stringify(fpos)); setTimeout(() => (moved = false), 0); };
    playBox.addEventListener('pointerup', end); playBox.addEventListener('pointercancel', end);
    playBox.addEventListener('click', (e) => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    playBox.addEventListener('contextmenu', (e) => { e.preventDefault(); fpos = null; try { localStorage.removeItem(FPK); } catch {} placeFight(); });
  }
  placeFight();

  // ---------- Nút server: bảng Server + Mẹo bung ra dưới nút, bấm ra ngoài hoặc Esc để đóng ----------
  const pop = $('#stg-pop'), svb = $('#stg-sv');
  const popOpen = (v) => { pop.hidden = !v; svb.classList.toggle('on', v); svb.setAttribute('aria-expanded', v); if (v) { pingAll(); renderServers(); fillNote(true); } };
  svb.onclick = (e) => { e.stopPropagation(); popOpen(pop.hidden); };
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !pop.contains(e.target) && !svb.contains(e.target)) popOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) popOpen(false); });

  function paintAll() {
    const busyNow = $('#play').disabled, f = $('#stg-fight');
    $('b', f).textContent = busyNow ? tr('play.running') : tr('stg.fight'); $('small', f).textContent = $('#ver-label') ? $('#ver-label').textContent : ''; f.disabled = busyNow; f.classList.toggle('busy', busyNow);
    $('#stg-ver').title = tr('stg.ver'); $('#stg-ver').setAttribute('aria-label', tr('stg.ver')); $('#stg-fold').title = tr('stg.folder'); svb.title = tr('sv.title'); svb.setAttribute('aria-label', tr('sv.title')); $('#stg-cart').title = tr('stg.shop');
    const pg = $('#progress'), mine = $('#stg-pg'); mine.hidden = pg.hidden;
    $('#stg-pgl').textContent = $('#pg-label').textContent; $('#stg-pgp').textContent = $('#pg-pct').textContent; $('#stg-pgf').style.width = $('#pg-fill').style.width; mine.classList.toggle('ind', pg.classList.contains('ind'));
    $('#stg-pl').setAttribute('aria-label', tr('stg.prev')); $('#stg-nx').setAttribute('aria-label', tr('stg.next'));
    const h = $('#head'), a = $('#stg-acc'); if (h && h.getAttribute('src')) $('img', a).src = h.getAttribute('src'); else $('img', a).removeAttribute('src'); const who = $('#who').textContent; $('b', a).textContent = who;
    $('#stg-hi').textContent = tr('stg.hi', { n: who }); $('#stg-nm').textContent = who; paintLt(); $('#stg-nh').textContent = tr('stg.news'); $('#stg-sh').textContent = tr('sv.title'); $('#stg-more').textContent = tr('stg.more') + ' ›';
    $('#stg-lk').textContent = tr('stg.pose'); wallName();
  }
  new MutationObserver(() => isStage() && paintAll()).observe($('.launch'), { subtree: true, childList: true, characterData: true, attributes: true });
  if (typeof langHooks !== 'undefined') langHooks.push(() => { railKey = ''; if (isStage()) { paintJoinTxt(); buildRail(); paintAll(); fillNote(true); buildNews(); renderServers(); } paintSettings(); });
  if (typeof renderHooks !== 'undefined') renderHooks.push(() => { if (isStage()) { paintAll(); loadChar(); } });

  // ---------- Thẻ Mẹo (cao tự co giãn mượt) ----------
  let tipI = Math.floor(Math.random() * 8), noteT = 0;
  const nb = $('#stg-nb'), ni = $('#stg-ni');
  if (window.ResizeObserver) new ResizeObserver(() => { nb.style.height = ni.offsetHeight + 'px'; }).observe(ni);
  function renderNote() {
    ni.replaceChildren();
    const p = el('p', 'stg-tx');
    p.innerHTML = '<svg class="tip-ic" viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M9 21h6v-1H9zm3-19a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z"/></svg>';
    p.append(el('span', '', tr('tip.' + (tipI % 8 + 1)))); ni.append(p);
    $('#stg-nt').textContent = tr('tips.title');
    const dots = $('#stg-dots'); if (dots.children.length !== 8) { dots.replaceChildren(); for (let i = 0; i < 8; i++) dots.append(el('i')); }
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === tipI % 8)); $('#stg-next').textContent = tr('tips.next');
  }
  function fillNote(instant) {
    if (instant === true) { renderNote(); return; }
    ni.classList.add('out'); setTimeout(() => { renderNote(); ni.classList.remove('out'); }, 220);
  }
  function arm() { clearInterval(noteT); noteT = setInterval(() => { if (!isStage() || scene.hidden || document.hidden || hov) return; tipI++; fillNote(); }, 8000); }
  $('#stg-next').onclick = () => { tipI++; fillNote(); arm(); };
  $('#stg-more').onclick = () => window.whatsNewOpen && window.whatsNewOpen();
  let hov = false; $('#stg-note').addEventListener('pointerenter', () => (hov = true)); $('#stg-note').addEventListener('pointerleave', () => (hov = false));

  // ---------- Câu nói ngẫu nhiên (hiệu ứng xáo chữ như thẻ GLORY cũ), 10 giây đổi một lần ----------
  const ph = $('#stg-ph'), chBox = $('.stg-cheat', root); let phT = 0;
  const nextLine = () => window.gloryPhrase && window.gloryPhrase.set(window.gloryPhrase.next(), ph);
  function armLine() { clearInterval(phT); phT = setInterval(() => { if (isStage() && !scene.hidden && !document.hidden) nextLine(); }, 10000); }
  ph.onclick = () => { nextLine(); armLine(); };
  if (window.ResizeObserver) new ResizeObserver(() => { chBox.style.height = ph.offsetHeight + 'px'; }).observe(ph);

  // ---------- Lưới tin mới (các bản cập nhật gần nhất) ----------
  function buildNews() {
    const cr = $('#stg-cr'); cr.replaceChildren(); const d = window.whatsNewData ? window.whatsNewData() : null; if (!d) return;
    d.log.slice(0, 6).forEach((e, i) => {
      const c = el('button', 'stg-nc' + (i === 0 ? ' latest' : '')); c.type = 'button';
      const art = el('span', 'stg-na'); art.append(el('b', '', e.v)); if (i === 0) art.append(el('em', '', tr('stg.latest')));
      const body = el('span', 'stg-nbd'); body.append(el('strong', '', e.t[d.lang] || e.t.en));
      for (const t of (e.n[d.lang] || e.n.en || []).slice(0, 2)) body.append(el('span', 'stg-nl', t));
      c.append(art, body); c.onclick = () => window.whatsNewOpen && window.whatsNewOpen(); cr.append(c);
    });
  }

  // ---------- Nút cạnh câu quote: mũi tên lên = mở bảng tin mới nhất dưới hero; bấm nữa = hình nền toàn màn hình; bấm nữa = về ban đầu ----------
  let lstate = 0; const wrapEl = $('.stg-wrap', root), lt = $('#stg-lt');
  const fsOn = () => document.fullscreenElement === frame || frame.classList.contains('stg-fsx');
  function paintLt() {
    wrapEl.classList.toggle('open', lstate === 1); lt.dataset.s = lstate; const t = tr(lstate === 0 ? 'stg.lt0' : lstate === 1 ? 'stg.lt1' : 'stg.lt2'); lt.title = t; lt.setAttribute('aria-label', t);
    lt.innerHTML = ico(lstate === 2 ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M6 15l6-6 6 6', 18, 3);
  }
  function exitFs() { frame.classList.remove('stg-fsx'); if (document.fullscreenElement === frame) document.exitFullscreen().catch(() => {}); }
  function setL(n) {
    lstate = n; paintLt();
    if (n === 2) { try { const p = frame.requestFullscreen && frame.requestFullscreen(); if (p && p.catch) p.catch(() => frame.classList.add('stg-fsx')); else if (!p) frame.classList.add('stg-fsx'); } catch { frame.classList.add('stg-fsx'); } }
    else exitFs();
  }
  lt.onclick = () => setL((lstate + 1) % 3);
  document.addEventListener('fullscreenchange', () => { if (lstate === 2 && !fsOn()) { lstate = 0; paintLt(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lstate === 2 && !document.fullscreenElement) setL(0); });

  // ---------- Nhân vật 3D: skin + đồ đang đeo + dáng/giáp/vật cầm tay chọn ở Custom → Pose ----------
  let view = null; const cvEl = $('#stg-cv');
  const loadChar = () => (view && window.GloryLook ? window.GloryLook.sync(view) : null);
  async function ensureView() {
    if (view || !window.Cosm3D) return;
    try { view = Cosm3D.View($('#stg-cv'), { spin: false, idle: true, bg: [0, 0, 0, 0], noPed: true, pose: true, yaw: 0.42, pitch: 0.05 }); view.focusAt([0, 18.5, 0, 84]); view.onFrame(placeName); view.start(); await loadChar(); } catch { view = null; }
  }
  const nmEl = $('#stg-nm');
  function placeName() { const p = view && view.project([0, (window.GloryLook && window.GloryLook.headTop ? window.GloryLook.headTop(view) : 34.5), 0]); if (!p) { nmEl.style.visibility = 'hidden'; return; } nmEl.style.visibility = 'visible'; nmEl.style.left = (cvEl.offsetLeft + p[0]) + 'px'; nmEl.style.top = (cvEl.offsetTop + p[1]) + 'px'; }
  function stopView() { if (view) view.stop(); }
  window.addEventListener('glory-look', () => { if (isStage() && !scene.hidden) loadChar(); });
  $('#stg-lk').onclick = () => go('pose');
  function wake() { const show = isStage() && !scene.hidden && !document.hidden; if (show) { ensureView(); if (view) { view.start(); loadChar(); } pingAll(); if (!$('#stg-cr').children.length) buildNews(); fillNote(true); arm(); renderServers(); if (!ph.firstChild) nextLine(); armLine(); } else { clearInterval(phT); if (view) view.stop(); clearInterval(noteT); } }
  new MutationObserver(wake).observe(scene, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', wake);

  // ---------- Hình nền chọn sẵn + hai dải bên + mũi tên ----------
  let LIB = [], vip = false;
  const walls = () => { try { const a = JSON.parse(rd(WKEY, '[]')); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; } };
  const playlist = () => { const w = walls(); return [{ kind: 'default', file: '' }, ...LIB.filter((x) => w.includes(x.file) && (x.kind !== 'video' || vip)).map((x) => ({ kind: x.kind, file: x.file }))]; };
  const curIdx = (pl) => { const s = (typeof S !== 'undefined' && S.settings) || {}; const i = pl.findIndex((x) => x.file === (s.bgFile || '') && (x.file ? x.kind === s.bgKind : (!s.bgFile || s.bgKind === 'default'))); return i < 0 ? 0 : i; };
  const thumb = (e, it) => { e.classList.toggle('vid', !!it && it.kind === 'video'); e.style.backgroundImage = !it || !it.file ? 'url("bg.jpg")' : it.kind === 'video' ? '' : `url("${url(it.file)}")`; };
  function wallName() {
    const pl = playlist(), i = curIdx(pl), it = LIB.find((x) => x.file === pl[i].file), many = pl.length > 1;
    $('#stg-wname').textContent = many ? tr('stg.wall') + ' · ' + (pl[i].file ? (it && (it.name || it.title) ? (it.name || it.title) : i + '/' + (pl.length - 1)) : tr('stg.default')) + '  ' + (i + 1) + '/' + pl.length : '';
    for (const [id, d] of [['#stg-pl', -1], ['#stg-nx', 1]]) { const b = $(id), n = pl[(i + d + pl.length) % pl.length]; b.classList.toggle('off', !many); b.disabled = !many; thumb(b, many ? LIB.find((x) => x.file === n.file) || { file: n.file, kind: n.kind } : null); }
  }
  async function step(d) {
    await loadLib(); const pl = playlist(); if (pl.length < 2) return;
    const n = pl[(curIdx(pl) + d + pl.length) % pl.length];
    try { await saveSet({ bgKind: n.kind, bgFile: n.file }); } catch {}
    wallName();
  }
  $('#stg-pl').onclick = () => step(-1); $('#stg-nx').onclick = () => step(1);
  document.addEventListener('keydown', (e) => { if (!isStage() || scene.hidden || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return; if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); });
  async function loadLib() { try { LIB = await glory.bgList(); } catch { LIB = []; } if (!Array.isArray(LIB)) LIB = []; try { vip = !!(await glory.bgState()).vip; } catch { vip = false; } }

  // ---------- Server (icon riêng của từng server) ----------
  const status = new Map();
  function renderServers() {
    const ul = $('#stg-svl'); ul.replaceChildren(); const list = window.gloryServerList ? window.gloryServerList() : [];
    if (!list.length) { const li = el('li'); li.append(el('p', 'stg-tx', tr('stg.nosv'))); ul.append(li); return; }
    for (const s of list) {
      const st = status.get(s.addr), v = st && st.v; const li = el('li'), b = el('button', 'stg-sb'); b.type = 'button'; b.title = s.addr;
      const ic = el('span', 'stg-ic'); if (v && v.icon) { const im = new Image(); im.alt = ''; im.src = v.icon; ic.append(im); ic.classList.add('img'); } else ic.textContent = s.name.slice(0, 1).toUpperCase();
      const nm = el('span', 'stg-sn'); nm.append(el('b', '', s.name), el('em', '', !st ? '…' : !v ? '' : v.online ? tr('stg.players', { n: v.players }) : tr('stg.offline')));
      b.append(ic, nm, el('i', 'sdot ' + (!st || !v ? '' : v.online ? 'up' : 'down'))); b.onclick = () => startPlay(s.addr); li.append(b); ul.append(li);
    }
  }
  // Nhập IP: hiện icon + trạng thái thật của server đó (ping), Enter/Vào để join, Lưu để thêm vào danh sách
  const ji = $('#stg-ji'), jp = $('#stg-jp'), jic = $('#stg-jic'); let jt = 0, jseq = 0;
  function paintJoinTxt() { $('#stg-jg').textContent = tr('stg.join'); $('#stg-ja').textContent = tr('stg.save'); ji.title = tr('stg.badaddr'); }
  paintJoinTxt();
  ji.addEventListener('input', () => {
    clearTimeout(jt); const a = ji.value.trim(), ok = window.gloryAddrOk && window.gloryAddrOk(a); ji.classList.toggle('bad', !!a && !ok);
    if (!ok) { jp.hidden = true; return; }
    jp.hidden = false; jic.className = 'stg-ic'; jic.textContent = a.slice(0, 1).toUpperCase(); $('#stg-jn').textContent = a; $('#stg-js').textContent = tr('stg.chk');
    const my = ++jseq;
    jt = setTimeout(async () => {
      const v = await glory.serversPing(a).catch(() => null); if (my !== jseq) return;
      jic.replaceChildren(); jic.className = 'stg-ic'; if (v && v.icon) { const im = new Image(); im.alt = ''; im.src = v.icon; jic.append(im); jic.classList.add('img'); } else jic.textContent = a.slice(0, 1).toUpperCase();
      $('#stg-js').textContent = !v ? '' : v.online ? tr('stg.players', { n: v.players }) : tr('stg.offline');
    }, 450);
  });
  $('#stg-jf').addEventListener('submit', (e) => { e.preventDefault(); const a = ji.value.trim(); if (window.gloryAddrOk && window.gloryAddrOk(a)) { popOpen(false); startPlay(a); } else { ji.classList.add('bad'); setTimeout(() => ji.classList.remove('bad'), 700); } });
  $('#stg-ja').addEventListener('click', () => { if (window.gloryAddServer && window.gloryAddServer(ji.value)) { ji.value = ''; jp.hidden = true; } });
  async function pingAll() {
    const list = window.gloryServerList ? window.gloryServerList() : [];
    await Promise.all(list.map(async (s) => { const c = status.get(s.addr); if (c && Date.now() - c.at < 45000) return; const v = await glory.serversPing(s.addr).catch(() => null); status.set(s.addr, { v, at: Date.now() }); }));
    if (isStage()) renderServers();
  }
  window.addEventListener('glory-servers', () => { if (isStage()) { pingAll(); renderServers(); } });
  setInterval(() => { if (isStage() && !scene.hidden && !document.hidden) pingAll(); }, 60000);

  // ---------- Thẻ trong Cài đặt ----------
  const cards = [];
  function buildCard() {
    const c = el('div', 'sc stgs'); cards.push(c);
    c.innerHTML = `<div class="sc-h"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 20v-6a4 4 0 018 0v6"/></svg><h3></h3></div><p class="sc-d"></p>
      <div class="choice stgs-mode"><button type="button" data-m="stage"></button><button type="button" data-m="classic"></button></div>
      <div class="fld pt"><span class="stgs-wt"></span></div><p class="sc-d small stgs-wh"></p><div class="stgs-grid"></div><p class="sc-d small stgs-note"></p>`;
    $$('.stgs-mode button', c).forEach((b) => (b.onclick = () => window.stageSet(b.dataset.m)));
    return c;
  }
  function paintSettings() {
    for (const c of cards) {
      $('h3', c).textContent = tr('stg.set.title'); $('.sc-d', c).textContent = tr('stg.set.hint');
      $$('.stgs-mode button', c).forEach((b) => { b.textContent = tr('stg.set.' + b.dataset.m); b.classList.toggle('on', (b.dataset.m === 'stage') === isStage()); });
      $('.stgs-wt', c).textContent = tr('stg.set.walls'); $('.stgs-wh', c).textContent = tr('stg.set.wallhint');
      const g = $('.stgs-grid', c), w = walls(); g.replaceChildren();
      if (!LIB.length) g.append(el('p', 'sc-d small', tr('stg.set.none')));
      for (const it of LIB) {
        const b = el('button', 'stgs-t' + (w.includes(it.file) ? ' on' : '')); b.type = 'button'; b.title = it.name || it.title || it.file;
        if (it.kind === 'video') { b.classList.add('vid'); } else b.style.backgroundImage = `url("${url(it.file)}")`;
        b.append(el('i', '', '✓'));
        b.onclick = () => { const a = walls(), j = a.indexOf(it.file); if (j < 0) a.push(it.file); else a.splice(j, 1); wr(WKEY, JSON.stringify(a)); paintSettings(); wallName(); };
        g.append(b);
      }
      $('.stgs-note', c).textContent = !vip && LIB.some((x) => x.kind === 'video') ? tr('stg.novid') : '';
    }
  }
  function mount() {
    for (const host of $$('.bgc')) if (!host.nextElementSibling || !host.nextElementSibling.classList.contains('stgs')) host.after(buildCard());
    paintSettings();
  }
  loadLib().then(() => { paintSettings(); wallName(); });
  window.addEventListener('glory-draft', () => loadLib().then(() => { paintSettings(); wallName(); }));
  mount(); setTimeout(mount, 1200);
  I18N.apply(root);
  apply();
})();
