// Bảng Credits: nút ♥ trên thanh tiêu đề. Có 4 tab (Đội ngũ / Công nghệ / Cảm ơn / Thông tin). Esc, bấm nền hoặc ✕ để đóng.
(() => {
  'use strict';
  const modal = $('#cr-modal'), open = $('#btn-credits'); if (!modal || !open) return;
  I18N.extend('en', {
    'cr.btn': 'Credits', 'cr.tag': 'Built for the new generation of Minecraft PvP. Cracked or premium, everyone gets to play.', 'cr.made': 'Made with love by Devan De Glory and Kamora',
    'cr.t.team': 'Team', 'cr.t.tech': 'Built with', 'cr.t.thanks': 'Thanks', 'cr.t.about': 'About',
    'cr.role.dev': 'Founder · Lead developer', 'cr.dev.d': 'Created the Glory launcher and the Glory PvP Client mod, and keeps both running.', 'cr.tag.launcher': 'Launcher', 'cr.tag.mod': 'PvP mod',
    'cr.role.sup': 'Support', 'cr.sup.d': 'Helps behind the scenes and stands with Devan De Glory in everything Glory does.', 'cr.tag.sup': 'Support', 'cr.team.note': 'Two people, one goal: a PvP client that is free for everyone.',
    'cr.g.core': 'Launcher core', 'cr.g.game': 'Inside the game', 'cr.g.net': 'Online services',
    'cr.l.electron': 'App framework of the launcher', 'cr.l.mclc': 'Starts and manages the game', 'cr.l.updater': 'Delivers launcher updates', 'cr.l.zip': 'Reads and writes zip files for mods and packs', 'cr.l.ws': 'Real-time connections',
    'cr.l.fabric': 'Mod loader for the game', 'cr.l.fapi': 'Core library for Fabric mods', 'cr.l.csl': 'Shows your skin and cape in game', 'cr.l.perf': 'Performance mods you can turn on in Settings',
    'cr.l.mr': 'Mod search and downloads', 'cr.l.cf': 'Mod search and downloads', 'cr.l.adopt': 'Java runtime downloads', 'cr.l.minotar': 'Player heads and avatars', 'cr.l.ms': 'Sign-in, skins and capes (official services)',
    'cr.th1': 'Everyone who tested early builds and reported bugs.', 'cr.th2': 'Friends and players who gave feedback and ideas.', 'cr.th3': 'The open-source authors listed here, whose work Glory stands on.', 'cr.th4': 'The Minecraft community, for keeping PvP alive.',
    'cr.a.launcher': 'Launcher', 'cr.a.engine': 'Engine', 'cr.a.os': 'System', 'cr.copy': 'Copy info for bug reports', 'cr.copied': 'Copied!',
    'cr.legal': 'Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft. Real Minecraft icons are read from your own installed game.',
  });
  I18N.extend('vi', {
    'cr.btn': 'Credit', 'cr.tag': 'Làm ra cho thế hệ PvP Minecraft mới. Crack hay premium, ai cũng được chơi.', 'cr.made': 'Làm bằng cả tấm lòng bởi Devan De Glory và Kamora',
    'cr.t.team': 'Đội ngũ', 'cr.t.tech': 'Công nghệ', 'cr.t.thanks': 'Cảm ơn', 'cr.t.about': 'Thông tin',
    'cr.role.dev': 'Người sáng lập · Dev chính', 'cr.dev.d': 'Tạo ra launcher Glory và mod Glory PvP Client, đồng thời duy trì cả hai.', 'cr.tag.launcher': 'Launcher', 'cr.tag.mod': 'Mod PvP',
    'cr.role.sup': 'Hỗ trợ', 'cr.sup.d': 'Hỗ trợ phía sau, luôn đồng hành cùng Devan De Glory trong mọi việc của Glory.', 'cr.tag.sup': 'Hỗ trợ', 'cr.team.note': 'Hai người, một mục tiêu: một client PvP miễn phí cho tất cả mọi người.',
    'cr.g.core': 'Lõi launcher', 'cr.g.game': 'Trong game', 'cr.g.net': 'Dịch vụ online',
    'cr.l.electron': 'Khung ứng dụng của launcher', 'cr.l.mclc': 'Khởi chạy và quản lý game', 'cr.l.updater': 'Gửi bản cập nhật cho launcher', 'cr.l.zip': 'Đọc và ghi file zip cho mod và gói tài nguyên', 'cr.l.ws': 'Kết nối thời gian thực',
    'cr.l.fabric': 'Trình nạp mod cho game', 'cr.l.fapi': 'Thư viện lõi cho mod Fabric', 'cr.l.csl': 'Hiện skin và cape trong game', 'cr.l.perf': 'Mod tăng hiệu năng, bật trong Cài đặt',
    'cr.l.mr': 'Tìm và tải mod', 'cr.l.cf': 'Tìm và tải mod', 'cr.l.adopt': 'Tải bản chạy Java', 'cr.l.minotar': 'Đầu và avatar người chơi', 'cr.l.ms': 'Đăng nhập, skin và cape (dịch vụ chính thức)',
    'cr.th1': 'Tất cả những ai test các bản đầu và báo lỗi.', 'cr.th2': 'Bạn bè và người chơi đã góp ý, đưa ý tưởng.', 'cr.th3': 'Các tác giả mã nguồn mở được nhắc ở đây, nền tảng để Glory đứng lên.', 'cr.th4': 'Cộng đồng Minecraft, vì đã giữ PvP luôn sống.',
    'cr.a.launcher': 'Launcher', 'cr.a.engine': 'Engine', 'cr.a.os': 'Hệ thống', 'cr.copy': 'Sao chép thông tin để báo lỗi', 'cr.copied': 'Đã sao chép!',
    'cr.legal': 'Không phải sản phẩm chính thức của Minecraft. Không được Mojang hay Microsoft phê duyệt hoặc liên kết. Icon Minecraft thật được đọc từ bản game bạn đã cài.',
  });

  const tabs = [...modal.querySelectorAll('#cr-tabs button')], panes = [...modal.querySelectorAll('.cr-pane')], ind = $('#cr-ind');
  const ua = navigator.userAgent, ver = (re) => ((ua.match(re) || [])[1] || '?'), electron = ver(/Electron\/([\d.]+)/), chrome = ver(/Chrome\/([\d.]+)/);
  let launcher = '', last = null, closing = 0;

  // hạt pixel bay lên: tạo một lần
  const px = modal.querySelector('.cr-bg .px');
  for (let i = 0; i < 16; i++) { const b = document.createElement('b'); b.style.cssText = `left:${(i * 6.4 + (i % 3) * 2) % 100}%;animation-duration:${7 + (i % 5) * 2.2}s;animation-delay:${-(i * 1.1)}s;width:${4 + (i % 3) * 2}px;height:${4 + (i % 3) * 2}px;opacity:0`; px.append(b); }

  function moveInd() { const on = tabs.find((t) => t.classList.contains('on')); if (!on) return; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
  function pick(t) {
    tabs.forEach((b) => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    panes.forEach((p) => { const on = p.dataset.p === t; p.hidden = !on; p.classList.toggle('on', on); });
    moveInd();
  }
  tabs.forEach((b) => (b.onclick = () => pick(b.dataset.t)));
  tabs.forEach((b, i) => (b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); pick(n.dataset.t); } }));

  // đèn pha theo con trỏ trên các thẻ
  modal.addEventListener('pointermove', (e) => { const c = e.target.closest && e.target.closest('.cr-card'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); });

  function info() {
    const rows = [[tr('cr.a.launcher'), launcher ? 'Glory PvP Client v' + launcher : '?'], [tr('cr.a.engine'), `Electron ${electron} · Chromium ${chrome}`], [tr('cr.a.os'), (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '?'], ['UI', (S.settings && S.settings.language) || '']];
    const dl = $('#cr-info'); dl.replaceChildren();
    rows.forEach(([k, v]) => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); });
    dl.dataset.text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
  }
  $('#cr-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#cr-info').dataset.text || ''); const c = $('#cr-copied'); c.textContent = tr('cr.copied'); setTimeout(() => (c.textContent = ''), 1800); } catch {} };

  const esc = (e) => { if (e.key === 'Escape') close(); };
  async function show() {
    clearTimeout(closing); modal.classList.remove('out'); last = document.activeElement; modal.hidden = false; open.classList.add('on'); document.addEventListener('keydown', esc);
    pick('team'); setTimeout(() => $('#cr-close').focus(), 30);
    if (!launcher && window.glory && glory.diag) { try { launcher = (await glory.diag()).launcher || ''; } catch {} }
    const v = $('#cr-ver'); if (v) v.textContent = launcher ? 'v' + launcher : ''; $('#cr-eng').textContent = `Electron ${electron}`; info(); moveInd();
  }
  function close() {
    if (modal.hidden) return; modal.classList.add('out'); open.classList.remove('on'); document.removeEventListener('keydown', esc);
    closing = setTimeout(() => { modal.hidden = true; modal.classList.remove('out'); if (last && last.focus) last.focus(); }, 170);
  }
  open.onclick = () => (modal.hidden || modal.classList.contains('out') ? show() : close());
  $('#cr-close').onclick = close;
  modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
  I18N.apply(modal); langHooks.push(() => { I18N.apply(modal); if (!modal.hidden) { info(); moveInd(); } });
  window.addEventListener('resize', () => { if (!modal.hidden) moveInd(); });
})();
