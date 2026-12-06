// Hướng dẫn lấy mã xác thực 6 ký tự: nút "?" trong thẻ Link Discord mở cửa sổ các bước (gõ /verify trong Discord)
(() => {
  'use strict';
  const btn = $('#dcl-help'); if (!btn) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  I18N.extend('en', {
    'dcl.help': 'How do I get the code?', 'dg.title': 'How to get your 6-character code', 'dg.intro': 'The code comes from the Glory Discord bot. It lasts 5 minutes and works only once, so do these steps in one go (about a minute).',
    'dg.1': 'Open the Glory PvP Client Discord server and go to a channel where you can use bot commands (for example the verify or bot channel).', 'dg.2': 'Type /verify and press Enter.',
    'dg.3': 'The Glory Maker bot replies with a box called “Glory Client verification code”. The code is 6 letters or digits, for example K7M2QX. Only you can use it.', 'dg.4': 'Copy the code (select it and press Ctrl+C).',
    'dg.5': 'Come back to the launcher, click the code box (or press the Paste button) and press Link Discord within 5 minutes.', 'dg.6': 'If the code expired or does not work, type /verify again to get a new one. Each new code replaces the old one.',
    'dg.note': 'Never share your Discord password or token. A verification code is only useful for linking your own Minecraft name, so do not post it publicly.', 'dg.close': 'Close', 'dg.zoom': '',
  });
  I18N.extend('vi', {
    'dcl.help': 'Lấy mã ở đâu?', 'dg.title': 'Cách lấy mã 6 ký tự', 'dg.intro': 'Mã do bot Discord của Glory tạo. Mã sống 5 phút và chỉ dùng được một lần, nên hãy làm liền một mạch các bước sau (khoảng một phút).',
    'dg.1': 'Mở server Discord Glory PvP Client và vào một kênh cho phép dùng lệnh bot (ví dụ kênh verify hoặc kênh bot).', 'dg.2': 'Gõ /verify rồi nhấn Enter.',
    'dg.3': 'Bot Glory Maker trả lời bằng khung “Mã xác thực Glory Client”. Mã gồm 6 chữ cái hoặc chữ số, ví dụ K7M2QX. Chỉ mình bạn dùng được mã này.', 'dg.4': 'Sao chép mã (bôi đen rồi nhấn Ctrl+C).',
    'dg.5': 'Quay lại launcher, bấm vào ô mã (hoặc bấm nút Dán) rồi bấm Link Discord trong vòng 5 phút.', 'dg.6': 'Nếu mã hết hạn hoặc không dùng được, gõ /verify lần nữa để lấy mã mới. Mã mới sẽ thay mã cũ.',
    'dg.note': 'Không bao giờ chia sẻ mật khẩu hoặc token Discord. Mã xác thực chỉ dùng để liên kết tên Minecraft của chính bạn, nên đừng đăng công khai.', 'dg.close': 'Đóng', 'dg.zoom': '',
  });
  I18N.apply($('#dcl-box'));
  const STEPS = [['dg.1', null], ['dg.2', null], ['dg.3', null], ['dg.4', null], ['dg.5', null], ['dg.6', null]];
  const modal = el('div', 'dg-modal'); modal.hidden = true; document.body.append(modal);
  const zoom = el('div', 'dg-zoom'); zoom.hidden = true; document.body.append(zoom);
  const keys = (e) => { if (e.key === 'Escape') { if (!zoom.hidden) zoom.hidden = true; else close(); } };
  function close() { modal.hidden = true; modal.replaceChildren(); document.removeEventListener('keydown', keys); const b = $('#dcl-help'); if (b) b.focus(); }
  function open() {
    modal.replaceChildren(); const dlg = el('div', 'dg-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    const head = el('div', 'dg-head'); const x = el('button', 'dg-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', tr('dg.close')); x.onclick = close;
    head.append(el('h3', '', tr('dg.title')), x); dlg.append(head, el('p', 'dg-intro', tr('dg.intro')));
    const list = el('ol', 'dg-steps');
    STEPS.forEach(([k, img], i) => {
      const li = el('li', 'dg-step'); li.append(el('span', 'dg-n', String(i + 1)));
      const box = el('div', 'dg-body'); box.append(el('p', '', tr(k)));
      if (img) { const im = el('img'); im.src = `img/discord-guide/${img}.jpg`; im.alt = tr(k); im.loading = 'lazy'; im.tabIndex = 0; const z = () => { zoom.replaceChildren(); const big = el('img'); big.src = im.src; big.alt = im.alt; zoom.append(big); zoom.hidden = false; }; im.onclick = z; im.onkeydown = (e) => { if (e.key === 'Enter') z(); }; box.append(im); }
      li.append(box); list.append(li);
    });
    dlg.append(list, el('p', 'dg-note', tr('dg.note')));
    const ok = el('button', 'solid', tr('dg.close')); ok.type = 'button'; ok.onclick = close; dlg.append(ok);
    modal.append(dlg); modal.hidden = false; document.addEventListener('keydown', keys); ok.focus();
  }
  zoom.onclick = () => (zoom.hidden = true); modal.onclick = (e) => { if (e.target === modal) close(); };
  btn.onclick = open;
})();
