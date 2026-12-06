(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'soc.err.banned': 'Your account has been banned.', 'soc.err.muted': 'You have been muted and cannot send messages.',
    'dv.subAdmin': 'Admin tools: titles, announcements, users and stats.', 'dv.subMod': 'Moderator tools: search users, mute and ban.',
    'dv.t.titles': 'Titles', 'dv.t.users': 'Users', 'dv.t.premium': 'Premium & keys', 'dv.t.news': 'Announcement', 'dv.t.stats': 'Stats', 'dv.t.staff': 'Staff',
    'dv.kind.google': 'Google', 'dv.kind.microsoft': 'Microsoft', 'dv.kind.offline': 'Offline', 'dv.online': 'online', 'dv.banned': 'banned', 'dv.muted': 'muted',
    'dv.mute': 'Mute chat', 'dv.unmute': 'Unmute', 'dv.ban': 'Ban', 'dv.unban': 'Unban', 'dv.banAsk': 'Ban {n}? They will be locked out of all Glory online features.', 'dv.done': 'Done.',
    'dv.users': 'Users', 'dv.usersHint': 'Newest first. Type a name to search.', 'dv.search': 'Search by name', 'dv.noUsers': 'No users found.',
    'dv.premium': 'Give Premium', 'dv.premiumHint': 'Give or take away Glory Premium by player name (signed-in players only). Extra days add to the time they already have.',
    'dv.giveP': 'Give Premium', 'dv.revokeP': 'Remove Premium', 'dv.givenP': 'Premium given to {n}.', 'dv.revokedP': 'Premium removed from {n}.',
    'dv.d7': '7 days', 'dv.d30': '30 days', 'dv.d90': '90 days', 'dv.d365': '1 year', 'dv.forever': 'Forever', 'dv.nd': '{n} days',
    'dv.keys': 'Premium keys', 'dv.keysHint': 'Create one-time keys that players redeem in Accounts.', 'dv.count': 'How many', 'dv.mkKeys': 'Create keys', 'dv.keysMade': '{n} key(s) created.',
    'dv.keysOnce': 'Copy these now: keys are shown in full only once.', 'dv.copy': 'Copy all', 'dv.copied': 'Copied.', 'dv.keyList': 'Recent keys', 'dv.noKeys': 'No keys yet.', 'dv.free': 'unused', 'dv.usedBy': 'used by {n}', 'dv.refresh': 'Refresh',
    'dv.news': 'Announcement', 'dv.newsHint': 'Shown to everyone as a bar at the top of the launcher until they close it.', 'dv.current': 'Now showing:', 'dv.newsPh': 'Write a short message (max 280 characters)…', 'dv.publish': 'Publish', 'dv.published': 'Announcement published.', 'dv.clearNews': 'Remove announcement', 'dv.cleared': 'Announcement removed.',
    'dv.stats': 'Server stats', 'dv.s.users': 'Accounts', 'dv.s.verified': 'Signed in', 'dv.s.online': 'Online now', 'dv.s.premium': 'Premium', 'dv.s.rooms': 'Voice rooms', 'dv.s.titles': 'Titles', 'dv.s.keysFree': 'Keys unused', 'dv.s.keysUsed': 'Keys used', 'dv.s.banned': 'Banned',
    'dv.staff': 'Staff roles', 'dv.staffHint': 'Make a signed-in player a Mod or an Admin. They get a badge and access to the matching tools.', 'dv.noRole': 'Remove role', 'dv.apply': 'Apply', 'dv.roleSet': 'Role updated for {n}.',
    'dv.roleInfo': 'Mod: search users, mute and ban. Admin: also titles, announcements and stats. Only the Owner can create keys, give Premium and set roles.',
    'dv.err.bad_text': 'Write a message first.', 'dv.err.banned': 'This account is banned.', 'nb.close': 'Close', 'dv.perm': 'Permission:', 'dv.perm.none': 'None (just a title)', 'dv.perm.mod': 'Moderator (opens Dev Tab: users)', 'dv.perm.admin': 'Admin (Dev Tab: users, titles, news, stats)', 'dv.permHint': 'Anyone who holds a title with a permission gets that Dev Tab access. Only the Owner can give or remove such titles.',
  });
  I.extend('vi', {
    'soc.err.banned': 'Tài khoản của bạn đã bị cấm.', 'soc.err.muted': 'Bạn đang bị tắt chat nên không gửi được tin nhắn.',
    'dv.subAdmin': 'Công cụ Admin: title, thông báo, người dùng và thống kê.', 'dv.subMod': 'Công cụ Mod: tìm người dùng, tắt chat và cấm.',
    'dv.t.titles': 'Title', 'dv.t.users': 'Người dùng', 'dv.t.premium': 'Premium & key', 'dv.t.news': 'Thông báo', 'dv.t.stats': 'Thống kê', 'dv.t.staff': 'Nhân viên',
    'dv.kind.google': 'Google', 'dv.kind.microsoft': 'Microsoft', 'dv.kind.offline': 'Offline', 'dv.online': 'đang online', 'dv.banned': 'bị cấm', 'dv.muted': 'tắt chat',
    'dv.mute': 'Tắt chat', 'dv.unmute': 'Bật chat', 'dv.ban': 'Cấm', 'dv.unban': 'Bỏ cấm', 'dv.banAsk': 'Cấm {n}? Họ sẽ không dùng được các tính năng online của Glory.', 'dv.done': 'Xong.',
    'dv.users': 'Người dùng', 'dv.usersHint': 'Mới nhất lên đầu. Gõ tên để tìm.', 'dv.search': 'Tìm theo tên', 'dv.noUsers': 'Không có người dùng nào.',
    'dv.premium': 'Tặng Premium', 'dv.premiumHint': 'Tặng hoặc thu hồi Glory Premium theo tên người chơi (chỉ người đã đăng nhập). Số ngày tặng thêm sẽ cộng vào thời gian họ đang có.',
    'dv.giveP': 'Tặng Premium', 'dv.revokeP': 'Thu hồi Premium', 'dv.givenP': 'Đã tặng Premium cho {n}.', 'dv.revokedP': 'Đã thu hồi Premium của {n}.',
    'dv.d7': '7 ngày', 'dv.d30': '30 ngày', 'dv.d90': '90 ngày', 'dv.d365': '1 năm', 'dv.forever': 'Vĩnh viễn', 'dv.nd': '{n} ngày',
    'dv.keys': 'Key Premium', 'dv.keysHint': 'Tạo key dùng một lần để người chơi nhập ở trang Tài khoản.', 'dv.count': 'Số lượng', 'dv.mkKeys': 'Tạo key', 'dv.keysMade': 'Đã tạo {n} key.',
    'dv.keysOnce': 'Hãy sao chép ngay: key chỉ hiện đầy đủ một lần.', 'dv.copy': 'Chép tất cả', 'dv.copied': 'Đã chép.', 'dv.keyList': 'Key gần đây', 'dv.noKeys': 'Chưa có key nào.', 'dv.free': 'chưa dùng', 'dv.usedBy': 'đã dùng bởi {n}', 'dv.refresh': 'Làm mới',
    'dv.news': 'Thông báo', 'dv.newsHint': 'Hiện cho mọi người thành một thanh trên đầu launcher cho tới khi họ tắt đi.', 'dv.current': 'Đang hiện:', 'dv.newsPh': 'Viết thông báo ngắn (tối đa 280 ký tự)…', 'dv.publish': 'Đăng', 'dv.published': 'Đã đăng thông báo.', 'dv.clearNews': 'Gỡ thông báo', 'dv.cleared': 'Đã gỡ thông báo.',
    'dv.stats': 'Thống kê máy chủ', 'dv.s.users': 'Tài khoản', 'dv.s.verified': 'Đã đăng nhập', 'dv.s.online': 'Đang online', 'dv.s.premium': 'Premium', 'dv.s.rooms': 'Phòng voice', 'dv.s.titles': 'Title', 'dv.s.keysFree': 'Key chưa dùng', 'dv.s.keysUsed': 'Key đã dùng', 'dv.s.banned': 'Bị cấm',
    'dv.staff': 'Vai trò nhân viên', 'dv.staffHint': 'Cho người chơi đã đăng nhập làm Mod hoặc Admin. Họ có huy hiệu và dùng được các công cụ tương ứng.', 'dv.noRole': 'Gỡ vai trò', 'dv.apply': 'Áp dụng', 'dv.roleSet': 'Đã đổi vai trò của {n}.',
    'dv.roleInfo': 'Mod: tìm người dùng, tắt chat, cấm. Admin: thêm title, thông báo, thống kê. Chỉ Owner tạo được key, tặng Premium và đặt vai trò.',
    'dv.err.bad_text': 'Hãy viết nội dung trước.', 'dv.err.banned': 'Tài khoản này đã bị cấm.', 'nb.close': 'Đóng', 'dv.perm': 'Quyền:', 'dv.perm.none': 'Không (chỉ là title)', 'dv.perm.mod': 'Moderator (mở Dev Tab: người dùng)', 'dv.perm.admin': 'Admin (Dev Tab: người dùng, title, thông báo, thống kê)', 'dv.permHint': 'Ai đang giữ title có quyền sẽ được mở Dev Tab theo quyền đó. Chỉ Owner tặng hoặc thu hồi được các title này.',
  });
})();
