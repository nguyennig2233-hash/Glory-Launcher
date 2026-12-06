// Chữ cho trang Nhân vật (skin / cape Premium)
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'nav.hub': 'Character', 'hub.title': 'Your character', 'hub.hint': 'Skin and capes pulled live from your Microsoft account.',
    'hub.refresh': 'Refresh', 'hub.loading': 'Loading your character...', 'hub.stale': 'Showing saved data (offline or session problem).',
    'hub.offline': 'This is an offline account. Sign in with Microsoft to see your real skin and capes.', 'hub.signin': 'Go to Accounts',
    'hub.relogin': 'Your Microsoft session expired. Open Accounts and sign in again.', 'hub.network': 'Could not reach Mojang. Check your connection.',
    'hub.nogame': 'This Microsoft account does not own Minecraft: Java Edition.', 'hub.fail': 'Could not change cape: {m}',
    'hub.uuid': 'UUID', 'hub.copy': 'Copy', 'hub.copied': 'Copied', 'hub.model': 'Model', 'hub.classic': 'Classic (Steve)', 'hub.slim': 'Slim (Alex)',
    'hub.capes': 'Capes', 'hub.nocapes': 'No capes on this account yet.', 'hub.nocape': 'No cape', 'hub.wearing': 'Wearing', 'hub.wear': 'Wear', 'hub.hide': 'Take off',
    'hub.view3d': 'Drag to rotate · scroll to zoom', 'hub.skins': 'Open skin editor', 'hub.updated': 'Updated {t}',
  });
  I.extend('vi', {
    'nav.hub': 'Nhân vật', 'hub.title': 'Nhân vật của bạn', 'hub.hint': 'Skin và cape lấy trực tiếp từ tài khoản Microsoft.',
    'hub.refresh': 'Làm mới', 'hub.loading': 'Đang tải nhân vật...', 'hub.stale': 'Đang hiện dữ liệu đã lưu (offline hoặc lỗi phiên).',
    'hub.offline': 'Đây là tài khoản offline. Đăng nhập Microsoft để xem skin và cape thật.', 'hub.signin': 'Vào Tài khoản',
    'hub.relogin': 'Phiên Microsoft đã hết hạn. Vào mục Tài khoản đăng nhập lại.', 'hub.network': 'Không kết nối được Mojang. Kiểm tra mạng nhé.',
    'hub.nogame': 'Tài khoản Microsoft này chưa sở hữu Minecraft: Java Edition.', 'hub.fail': 'Không đổi được cape: {m}',
    'hub.uuid': 'UUID', 'hub.copy': 'Chép', 'hub.copied': 'Đã chép', 'hub.model': 'Kiểu tay', 'hub.classic': 'Classic (Steve)', 'hub.slim': 'Slim (Alex)',
    'hub.capes': 'Cape', 'hub.nocapes': 'Tài khoản chưa có cape nào.', 'hub.nocape': 'Không cape', 'hub.wearing': 'Đang mặc', 'hub.wear': 'Mặc', 'hub.hide': 'Cởi ra',
    'hub.view3d': 'Kéo để xoay · cuộn để zoom', 'hub.skins': 'Mở trình chỉnh skin', 'hub.updated': 'Cập nhật {t}',
  });
})();
