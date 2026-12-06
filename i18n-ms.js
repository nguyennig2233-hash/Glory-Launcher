// Chữ cho đăng nhập Microsoft (dùng cả ở giao diện lẫn main.js)
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'acc.sec.ms': 'Microsoft account', 'acc.sec.msd': 'Real skin, capes and friends. Play on premium servers.', 'acc.sec.off': 'Offline account', 'acc.sec.offd': 'Just pick a name. Singleplayer and cracked servers.', 'acc.sec.list': 'Your accounts', 'acc.active': 'Active',
    'ms.btn': 'Sign in with Microsoft', 'ms.or': 'or add an offline account', 'ms.tag': 'Microsoft · Premium',
    'ms.title': 'Sign in with Microsoft', 'ms.step1': 'A browser tab opened at microsoft.com/link. Enter this code:', 'ms.copy': 'Copy code', 'ms.copied': 'Copied', 'ms.open': 'Open page again',
    'ms.wait': 'Waiting for you to approve...', 'ms.cancel': 'Cancel', 'ms.ok': 'Signed in as {n}', 'ms.nostore': 'Signed in, but this computer cannot encrypt the session, so you will need to sign in again next time.',
    'ms.noclient': 'Microsoft sign-in is not set up yet: paste your Application (client) ID into apikeys.js (MS_CLIENT_ID).',
    'ms.e.declined': 'You declined the sign-in.', 'ms.e.expired': 'The code expired. Try again.', 'ms.e.cancelled': 'Cancelled.',
    'ms.e.nogame': 'This Microsoft account does not own Minecraft: Java Edition.',
    'ms.e.noxbox': 'This Microsoft account has no Xbox profile. Create one at xbox.com first.',
    'ms.e.child': 'Child accounts must be added to a Microsoft Family before they can play online.',
    'ms.e.region': 'Xbox Live is not available in your country/region.', 'ms.e.adult': 'This account needs adult verification on xbox.com.',
    'ms.e.other': 'Sign-in failed: {m}',
    'ms.err.relogin': 'Your Microsoft session expired. Open Accounts and sign in again.', 'ms.err.network': 'Could not refresh your Microsoft session (network problem). Try again.',
  });
  I.extend('vi', {
    'acc.sec.ms': 'Tài khoản Microsoft', 'acc.sec.msd': 'Skin, cape và bạn bè thật. Vào được server premium.', 'acc.sec.off': 'Tài khoản offline', 'acc.sec.offd': 'Chỉ cần đặt tên. Dùng cho singleplayer và server crack.', 'acc.sec.list': 'Tài khoản của bạn', 'acc.active': 'Đang dùng',
    'ms.btn': 'Đăng nhập Microsoft', 'ms.or': 'hoặc thêm tài khoản offline', 'ms.tag': 'Microsoft · Premium',
    'ms.title': 'Đăng nhập Microsoft', 'ms.step1': 'Trình duyệt đã mở trang microsoft.com/link. Nhập mã này:', 'ms.copy': 'Chép mã', 'ms.copied': 'Đã chép', 'ms.open': 'Mở lại trang',
    'ms.wait': 'Đang chờ bạn xác nhận...', 'ms.cancel': 'Huỷ', 'ms.ok': 'Đã đăng nhập: {n}', 'ms.nostore': 'Đã đăng nhập, nhưng máy này không mã hoá được phiên nên lần sau phải đăng nhập lại.',
    'ms.noclient': 'Chưa cấu hình đăng nhập Microsoft: dán Application (client) ID vào apikeys.js (MS_CLIENT_ID).',
    'ms.e.declined': 'Bạn đã từ chối đăng nhập.', 'ms.e.expired': 'Mã đã hết hạn. Thử lại nhé.', 'ms.e.cancelled': 'Đã huỷ.',
    'ms.e.nogame': 'Tài khoản Microsoft này chưa sở hữu Minecraft: Java Edition.',
    'ms.e.noxbox': 'Tài khoản này chưa có hồ sơ Xbox. Hãy tạo ở xbox.com trước.',
    'ms.e.child': 'Tài khoản trẻ em cần được thêm vào Microsoft Family mới chơi online được.',
    'ms.e.region': 'Xbox Live chưa hỗ trợ quốc gia/khu vực của bạn.', 'ms.e.adult': 'Tài khoản này cần xác minh người lớn ở xbox.com.',
    'ms.e.other': 'Đăng nhập thất bại: {m}',
    'ms.err.relogin': 'Phiên Microsoft đã hết hạn. Vào mục Tài khoản đăng nhập lại.', 'ms.err.network': 'Không làm mới được phiên Microsoft (lỗi mạng). Thử lại nhé.',
  });
})();
