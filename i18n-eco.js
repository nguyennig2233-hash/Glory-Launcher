// Glory Economy: chuỗi giao diện
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'q.daily': 'Daily quests', 'q.weekly': 'Weekly quests', 'q.mile': 'Milestones (one time)', 'q.min': 'min', 'q.claim': 'Claim +{n} ◈', 'q.claimed': 'Claimed', 'q.ok': '+{n} Glory Coin!',
    'q.d_play20': 'Play 20 minutes today', 'q.d_chat3': 'Send 3 messages to friends today', 'q.w_play300': 'Play 5 hours this week', 'q.w_chat30': 'Send 30 messages this week',
    'q.m_friend1': 'Make your first friend', 'q.m_friend10': 'Have 10 friends', 'q.m_play5h': 'Play 5 hours in total', 'q.m_play50h': 'Play 50 hours in total', 'q.m_pub1': 'Get a cosmetic approved', 'q.m_sale1': 'Make your first cosmetic get picked up',
    'q.e.fail': 'Something went wrong. Try again.', 'q.e.claimed': 'Already claimed.', 'q.e.not_done': 'Not finished yet.', 'q.e.no_quest': 'This quest no longer exists.', 'q.e.not_enough': 'Review more items first.', 'q.e.no_stipend': 'No stipend for your role.',
    'r.title': 'Currency rules',
    'r.coin': 'Glory Coin is earned by playing and doing quests. It cannot be bought, sold or traded. Maximum balance: {m}.',
    'r.shard': 'Glory Shard is topped up with a code only. It cannot be withdrawn, traded or turned back into money. Maximum balance: {m}.',
    'r.cosm': 'Paid cosmetics cost {a} to {b} Shards. Publishing a paid item costs {f} Shards. The author gets {p}% of each sale, Glory keeps {s}%.',
    'r.refund': 'The {f} Shard publishing fee is returned if staff reject the item or you delete it while it is waiting for review.',
    'r.final': 'Purchases are final. An item you bought stays yours even if the author removes it from the market.',
    'r.bonus': 'Free cosmetics pay their author a Coin bonus at these pickup counts: {t}.',
    'r.quest': 'Daily quests reset at midnight (Vietnam time, UTC+7), weekly quests on Monday. Milestones are paid once.',
    'r.staff': 'Staff earn {r} Shards for each cosmetic they review (up to {c} a day, never on their own items) and a weekly stipend after {n} reviews.',
    'r.abuse': 'Cheating, multiple accounts or exploiting bugs can lead to removed balances and a ban. Staff may correct balances; every change is logged.',
    'st.title': 'Staff income', 'st.hint': 'Earn {r} Shards for every cosmetic you review (max {c} per day). Reviewing your own items pays nothing.', 'st.today': 'Review pay today: {a} / {b} Shards', 'st.week': 'Reviews this week: {a} / {b} needed for the stipend',
    'st.claim': 'Claim weekly stipend (+{n} Shards)', 'st.claimed': 'Stipend claimed this week', 'st.ok': '+{n} Shards stipend received.',
    'sh.l.quest': 'Quest', 'sh.l.ms': 'Milestone', 'sh.l.cbonus': 'Creator bonus', 'w.l.wage': 'Review pay', 'w.l.stipend': 'Weekly stipend', 'dv.ecoMint': 'Shards paid to staff so far: {m}'
  });
  I.extend('vi', {
    'q.daily': 'Nhiệm vụ hằng ngày', 'q.weekly': 'Nhiệm vụ hằng tuần', 'q.mile': 'Cột mốc (nhận một lần)', 'q.min': 'phút', 'q.claim': 'Nhận +{n} ◈', 'q.claimed': 'Đã nhận', 'q.ok': '+{n} Glory Coin!',
    'q.d_play20': 'Chơi 20 phút hôm nay', 'q.d_chat3': 'Nhắn 3 tin cho bạn bè hôm nay', 'q.w_play300': 'Chơi 5 giờ trong tuần', 'q.w_chat30': 'Nhắn 30 tin trong tuần',
    'q.m_friend1': 'Kết bạn người đầu tiên', 'q.m_friend10': 'Có 10 người bạn', 'q.m_play5h': 'Chơi tổng cộng 5 giờ', 'q.m_play50h': 'Chơi tổng cộng 50 giờ', 'q.m_pub1': 'Có một cosmetic được duyệt', 'q.m_sale1': 'Có người đầu tiên lấy cosmetic của bạn',
    'q.e.fail': 'Có lỗi xảy ra. Thử lại.', 'q.e.claimed': 'Bạn đã nhận rồi.', 'q.e.not_done': 'Chưa hoàn thành.', 'q.e.no_quest': 'Nhiệm vụ này không còn nữa.', 'q.e.not_enough': 'Hãy duyệt thêm món trước.', 'q.e.no_stipend': 'Vai trò của bạn không có lương tuần.',
    'r.title': 'Luật tiền tệ',
    'r.coin': 'Glory Coin kiếm bằng cách chơi và làm nhiệm vụ. Không mua, bán hay chuyển cho nhau được. Số dư tối đa: {m}.',
    'r.shard': 'Glory Shard chỉ nạp bằng mã. Không rút, không chuyển, không đổi lại thành tiền. Số dư tối đa: {m}.',
    'r.cosm': 'Cosmetic thu phí có giá từ {a} đến {b} Shard. Đăng món thu phí tốn {f} Shard. Tác giả nhận {p}% mỗi lượt bán, Glory giữ {s}%.',
    'r.refund': 'Phí đăng {f} Shard được hoàn lại nếu nhân viên từ chối món, hoặc bạn xóa món khi còn chờ duyệt.',
    'r.final': 'Đã mua là không hoàn lại. Món đã mua vẫn là của bạn dù tác giả gỡ khỏi chợ.',
    'r.bonus': 'Cosmetic miễn phí được thưởng Coin cho tác giả khi đạt số lượt lấy (lượt → coin): {t}.',
    'r.quest': 'Nhiệm vụ ngày làm mới lúc 0 giờ (giờ Việt Nam, UTC+7), nhiệm vụ tuần làm mới vào thứ Hai. Cột mốc chỉ trả một lần.',
    'r.staff': 'Staff nhận {r} Shard cho mỗi cosmetic duyệt (tối đa {c} mỗi ngày, không tính món của chính mình) và lương tuần sau khi duyệt đủ {n} món.',
    'r.abuse': 'Gian lận, dùng nhiều tài khoản hoặc lợi dụng lỗi có thể bị trừ số dư và cấm tài khoản. Staff có thể chỉnh số dư; mọi thay đổi đều được ghi nhật ký.',
    'st.title': 'Thu nhập staff', 'st.hint': 'Nhận {r} Shard cho mỗi cosmetic bạn duyệt (tối đa {c} mỗi ngày). Duyệt món của chính mình không có tiền.', 'st.today': 'Tiền duyệt hôm nay: {a} / {b} Shard', 'st.week': 'Số món đã duyệt tuần này: {a} / {b} để nhận lương tuần',
    'st.claim': 'Nhận lương tuần (+{n} Shard)', 'st.claimed': 'Đã nhận lương tuần này', 'st.ok': 'Đã nhận +{n} Shard lương tuần.',
    'sh.l.quest': 'Nhiệm vụ', 'sh.l.ms': 'Cột mốc', 'sh.l.cbonus': 'Thưởng tác giả', 'w.l.wage': 'Tiền duyệt món', 'w.l.stipend': 'Lương tuần', 'dv.ecoMint': 'Shard đã trả cho staff: {m}'
  });
})();
