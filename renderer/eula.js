// Điều khoản sử dụng: hiện ở lần chạy đầu (phải bấm Đồng ý, bấm Từ chối sẽ đóng launcher). Mở lại từ Credit → "Điều khoản sử dụng".
(() => {
  'use strict';
  const VER = '1';   // đổi số này khi sửa điều khoản để bắt người dùng đồng ý lại
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const get = () => { try { return localStorage.getItem('glory.eula'); } catch { return null; } };
  const set = () => { try { localStorage.setItem('glory.eula', VER); } catch {} };
  const SEC = ['own', 'use', 'ban', 'mc', 'net', 'prem', 'warn'];
  I18N.extend('en', {
    'eu.title': 'Terms of use', 'eu.intro': 'Please read these terms before you use Glory PvP Client.', 'eu.agree': 'I agree', 'eu.decline': 'Decline and close', 'eu.back': 'Close', 'eu.open': 'Terms of use', 'eu.rights': '© 2026 Devan De Glory. All rights reserved.',
    'eu.own.h': 'Ownership', 'eu.own.p': 'Glory PvP Client, its name, logo, design and code are owned by Devan De Glory. Open-source components keep their own licenses (see THIRD_PARTY_NOTICES.txt).',
    'eu.use.h': 'What you may do', 'eu.use.p': 'Use the launcher for yourself, free of charge, for personal non-commercial play. A Premium key works for the account it was issued for.',
    'eu.ban.h': 'What you may not do', 'eu.ban.p': 'Copy, modify, decompile, re-upload, sell or rebrand the launcher. Sell, trade or share Premium keys or accounts. Bypass Premium checks. Spam, exploit or harass others through the online services.',
    'eu.mc.h': 'Minecraft', 'eu.mc.p': 'Minecraft is a trademark of Mojang AB and Microsoft. Glory is not an official product and is not approved by or associated with them. You are responsible for following the Minecraft terms yourself.',
    'eu.net.h': 'Online services and your content', 'eu.net.p': 'Friends, chat, files, skins, capes and cosmetics run on the Glory server, which can change or pause at any time. Uploaded files are deleted after 30 days. Only upload content you have the right to share. We may remove content or accounts that break these terms.',
    'eu.prem.h': 'Premium', 'eu.prem.p': 'Keys are delivered by Glory staff through a Discord ticket. A key is for one account. Refunds are handled through the ticket, or as the law requires.',
    'eu.warn.h': 'No warranty', 'eu.warn.p': 'The launcher is provided "as is". To the fullest extent the law allows, the owner is not liable for damage from using it.',
  });
  I18N.extend('vi', {
    'eu.title': 'Điều khoản sử dụng', 'eu.intro': 'Vui lòng đọc các điều khoản này trước khi dùng Glory PvP Client.', 'eu.agree': 'Tôi đồng ý', 'eu.decline': 'Từ chối và đóng', 'eu.back': 'Đóng', 'eu.open': 'Điều khoản sử dụng', 'eu.rights': '© 2026 Devan De Glory. Bảo lưu mọi quyền.',
    'eu.own.h': 'Quyền sở hữu', 'eu.own.p': 'Glory PvP Client, tên, logo, thiết kế và mã nguồn thuộc sở hữu của Devan De Glory. Các thành phần mã nguồn mở giữ giấy phép riêng của chúng (xem THIRD_PARTY_NOTICES.txt).',
    'eu.use.h': 'Bạn được phép', 'eu.use.p': 'Dùng launcher cho bản thân, miễn phí, để chơi cá nhân phi thương mại. Key Premium dùng cho tài khoản được cấp.',
    'eu.ban.h': 'Bạn không được', 'eu.ban.p': 'Sao chép, sửa, dịch ngược, đăng lại, bán hoặc đổi tên launcher. Bán, trao đổi hoặc chia sẻ key Premium hay tài khoản. Vượt kiểm tra Premium. Spam, khai thác lỗi hoặc quấy rối người khác qua dịch vụ online.',
    'eu.mc.h': 'Minecraft', 'eu.mc.p': 'Minecraft là nhãn hiệu của Mojang AB và Microsoft. Glory không phải sản phẩm chính thức và không được họ phê duyệt hay liên kết. Bạn tự chịu trách nhiệm tuân thủ điều khoản của Minecraft.',
    'eu.net.h': 'Dịch vụ online và nội dung của bạn', 'eu.net.p': 'Bạn bè, chat, file, skin, cape và cosmetic chạy trên máy chủ Glory, có thể thay đổi hoặc tạm dừng bất cứ lúc nào. File tải lên bị xóa sau 30 ngày. Chỉ tải lên nội dung bạn có quyền chia sẻ. Chúng tôi có thể gỡ nội dung hoặc tài khoản vi phạm.',
    'eu.prem.h': 'Premium', 'eu.prem.p': 'Key do nhân viên Glory gửi qua ticket Discord. Một key dùng cho một tài khoản. Hoàn tiền xử lý qua ticket hoặc theo quy định pháp luật.',
    'eu.warn.h': 'Không bảo đảm', 'eu.warn.p': 'Launcher được cung cấp "nguyên trạng". Trong phạm vi pháp luật cho phép, chủ sở hữu không chịu trách nhiệm cho thiệt hại khi sử dụng.',
  });
  const crm = document.getElementById('cr-modal'); if (crm) { I18N.apply(crm); langHooks.push(() => I18N.apply(crm)); }
  let modal = null, last = null;
  function show(force) {
    if (modal) return;
    last = document.activeElement; modal = el('div', 'eu-modal'); const dlg = el('div', 'eu-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'eu-h');
    const h = el('h2', '', tr('eu.title')); h.id = 'eu-h'; dlg.append(h, el('p', 'eu-in', tr('eu.intro')));
    const body = el('div', 'eu-body'); for (const k of SEC) { const s = el('section'); s.append(el('h3', '', tr('eu.' + k + '.h')), el('p', '', tr('eu.' + k + '.p'))); body.append(s); } dlg.append(body);
    const act = el('div', 'eu-act'), close = () => { modal.remove(); modal = null; if (last && last.focus) last.focus(); };
    if (force) {
      const no = el('button', 'ghost', tr('eu.decline')); no.type = 'button'; no.onclick = () => glory.close();
      const ok = el('button', 'solid', tr('eu.agree')); ok.type = 'button'; ok.onclick = () => { set(); close(); }; act.append(no, ok); setTimeout(() => ok.focus(), 30);
    } else { const b = el('button', 'solid', tr('eu.back')); b.type = 'button'; b.onclick = close; act.append(b); modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); }); document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && modal) { close(); document.removeEventListener('keydown', esc); } }); setTimeout(() => b.focus(), 30); }
    dlg.append(act); modal.append(dlg); document.body.append(modal);
  }
  window.gloryTerms = () => show(false);
  const btn = document.getElementById('cr-terms'); if (btn) btn.onclick = () => show(false);
  if (get() !== VER) show(true);
})();
