// Glory Shard (phần hoàn thiện): thẻ Shard ở Shop, chip hai loại tiền, thống kê kinh tế trong Dev Tab
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'sh2.title': 'Glory Shard', 'sh2.sub': 'Topped up with a code. Spend on 3D cosmetics, or earn it by selling your own.', 'sh2.wallet': 'Open wallet', 'sh2.market': 'Browse cosmetics',
    'sh2.stat': 'Topped up: {t} · Earned: {e} · Spent: {s}', 'sh2.chip': '{c} Glory Coin · {s} Glory Shard',
    'dv.eco': 'Shard economy', 'dv.ecoHint': 'Shards in circulation, redeem codes and what the system has earned.', 'dv.ecoLoad': 'Refresh',
    'dv.ecoCirc': 'In circulation: {n} Shards across {h} players', 'dv.ecoCodes': 'Codes: {u} unused ({uv} Shards), {d} redeemed ({dv} Shards)',
    'dv.ecoSys': 'Sales: {n} · Volume: {v} Shards · System cut (30%): {c} · Publishing fees kept: {f}', 'dv.ecoNone': 'No unused codes.', 'dv.ecoRevoke': 'Revoke', 'dv.ecoRevoked': 'Code revoked.',
    'dv.err.no_code': 'That code was already redeemed or no longer exists.'
  });
  I.extend('vi', {
    'sh2.title': 'Glory Shard', 'sh2.sub': 'Nạp bằng mã. Dùng để mua cosmetic 3D, hoặc kiếm thêm khi bán món của bạn.', 'sh2.wallet': 'Mở ví', 'sh2.market': 'Xem cosmetic',
    'sh2.stat': 'Đã nạp: {t} · Kiếm được: {e} · Đã tiêu: {s}', 'sh2.chip': '{c} Glory Coin · {s} Glory Shard',
    'dv.eco': 'Kinh tế Shard', 'dv.ecoHint': 'Lượng Shard đang lưu hành, mã nạp và phần hệ thống thu được.', 'dv.ecoLoad': 'Làm mới',
    'dv.ecoCirc': 'Đang lưu hành: {n} Shard ở {h} người chơi', 'dv.ecoCodes': 'Mã nạp: {u} chưa dùng ({uv} Shard), {d} đã dùng ({dv} Shard)',
    'dv.ecoSys': 'Lượt bán: {n} · Doanh số: {v} Shard · Hệ thống nhận (30%): {c} · Phí đăng giữ lại: {f}', 'dv.ecoNone': 'Không còn mã chưa dùng.', 'dv.ecoRevoke': 'Thu hồi', 'dv.ecoRevoked': 'Đã thu hồi mã.',
    'dv.err.no_code': 'Mã này đã được dùng hoặc không còn tồn tại.'
  });
})();
