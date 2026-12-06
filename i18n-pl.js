(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'pl.btn': 'Layout', 'pl.title': 'Play page layout', 'pl.opacity': 'Card opacity', 'pl.blur': 'Card blur', 'pl.peek': 'Hold to see the background', 'pl.height': 'Bottom row height', 'pl.cards': 'Cards (show / order)',
    'pl.hero': 'Glory banner', 'pl.launch': 'Launch settings', 'pl.tips': 'Tips', 'pl.servers': 'Servers', 'pl.log': 'Log',
    'pl.left': 'Move left', 'pl.right': 'Move right', 'pl.reset': 'Reset to default', 'pl.close': 'Close', 'pl.hint': 'Changes save automatically. Cards only move inside their own row.',
  });
  I.extend('vi', {
    'pl.btn': 'Bố cục', 'pl.title': 'Bố cục trang Chơi', 'pl.opacity': 'Độ mờ của thẻ', 'pl.blur': 'Làm nhoè nền sau thẻ', 'pl.peek': 'Giữ để xem rõ nền', 'pl.height': 'Chiều cao hàng dưới', 'pl.cards': 'Các thẻ (hiện / thứ tự)',
    'pl.hero': 'Banner Glory', 'pl.launch': 'Cài đặt khởi chạy', 'pl.tips': 'Mẹo', 'pl.servers': 'Máy chủ', 'pl.log': 'Nhật ký',
    'pl.left': 'Dời sang trái', 'pl.right': 'Dời sang phải', 'pl.reset': 'Về mặc định', 'pl.close': 'Đóng', 'pl.hint': 'Thay đổi được lưu tự động. Thẻ chỉ dời trong hàng của nó.',
  });
})();
