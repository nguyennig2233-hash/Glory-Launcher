// Hướng dẫn 3 bước cho người mới (hiện 1 lần, mở lại bằng nút ? trên thanh trên)
(() => {
  'use strict';
  const I = typeof I18N !== 'undefined' ? I18N : null; if (!I) return;
  I.extend('en', { 'ez.t': 'Welcome to Glory', 'ez.s1': 'Sign in', 'ez.d1': 'Open Accounts and add your Minecraft account (Microsoft or offline).', 'ez.s2': 'Pick a version', 'ez.d2': 'On Play, choose the Minecraft version in the list.', 'ez.s3': 'Press Play', 'ez.d3': 'Press the big Play button. First launch downloads files, please wait.', 'ez.go': 'Open Accounts', 'ez.ok': 'Got it', });
  I.extend('vi', { 'ez.t': 'Chào mừng đến Glory', 'ez.s1': 'Đăng nhập', 'ez.d1': 'Mở mục Tài khoản và thêm tài khoản Minecraft (Microsoft hoặc offline).', 'ez.s2': 'Chọn phiên bản', 'ez.d2': 'Ở trang Chơi, chọn phiên bản Minecraft trong danh sách.', 'ez.s3': 'Bấm Chơi', 'ez.d3': 'Bấm nút Chơi to. Lần đầu sẽ tải file, bạn chờ một chút.', 'ez.go': 'Mở Tài khoản', 'ez.ok': 'Đã hiểu' });
  const tr = (k) => I.tr(k), KEY = 'glory.easy.seen';
  const st = { get: () => { try { return localStorage.getItem(KEY); } catch { return '1'; } }, set: () => { try { localStorage.setItem(KEY, '1'); } catch {} } };
  if (!document.querySelector('link[href="easy.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'easy.css'; document.head.append(l); }
  function show() {
    if (document.querySelector('.ez-bg')) return;
    const bg = document.createElement('div'); bg.className = 'ez-bg'; bg.setAttribute('role', 'dialog');
    const rows = [1, 2, 3].map((n) => `<div class="ez-st"><div class="ez-n">${n}</div><div><b>${tr('ez.s' + n)}</b><span>${tr('ez.d' + n)}</span></div></div>`).join('');
    bg.innerHTML = `<div class="ez"><h2>${tr('ez.t')}</h2>${rows}<div class="ez-ft"><small></small><button class="go" type="button">${tr('ez.go')}</button><button class="pri ok" type="button">${tr('ez.ok')}</button></div></div>`;
    const close = () => { st.set(); bg.remove(); };
    bg.querySelector('.ok').onclick = close; bg.querySelector('.go').onclick = () => { close(); if (typeof go === 'function') go('accounts'); };
    bg.onclick = (e) => { if (e.target === bg) close(); };
    document.body.append(bg);
  }
  // Thẻ "Bắt đầu nhanh" ở trang Tài khoản: lấp khoảng trống cột trái bằng 3 bước
  function quick() {
    const host = document.getElementById('acc-sec-off'); if (!host || document.getElementById('acc-quick')) return;
    const d = document.createElement('div'); d.id = 'acc-quick'; d.className = 'ez-q';
    d.innerHTML = '<h4>' + tr('ez.t') + '</h4>' + [1, 2, 3].map((n) => `<div class="ez-st"><div class="ez-n">${n}</div><div><b>${tr('ez.s' + n)}</b><span>${tr('ez.d' + n)}</span></div></div>`).join('');
    host.after(d);
  }
  quick();
  window.gloryEasy = show;
  if (!st.get()) setTimeout(show, 1500);
})();
