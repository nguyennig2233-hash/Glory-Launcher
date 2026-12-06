(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'soc.err.need_verified': 'Sign in with a Google or Microsoft account to upload capes.', 'soc.err.cape_banned': 'Staff removed your custom cape. You cannot upload or use custom capes.',
    'soc.err.bad_cape_name': 'Cape name: 2 to 24 characters (letters, numbers, space, _ - .).', 'soc.err.bad_img': 'The cape image must be a PNG of 64x32 or 128x64 pixels, under 60 KB.',
    'soc.err.cape_limit': 'You already have 8 capes in the gallery. Delete one first.', 'soc.err.cape_name_taken': 'You already have a cape with that name.',
    'soc.err.gallery_full': 'The gallery is full right now.', 'soc.err.cape_not_found': 'That cape no longer exists.', 'soc.err.forbidden': 'You cannot do that.',
    'cp.e.size': 'Cape size must be 64x32 or 128x64 pixels.',
  });
  I.extend('vi', {
    'soc.err.need_verified': 'Hãy đăng nhập bằng tài khoản Google hoặc Microsoft để đăng cape.', 'soc.err.cape_banned': 'Nhân viên đã gỡ cape tự chọn của bạn. Bạn không đăng hay dùng được cape tự chọn.',
    'soc.err.bad_cape_name': 'Tên cape: 2 đến 24 ký tự (chữ, số, dấu cách, _ - .).', 'soc.err.bad_img': 'Ảnh cape phải là PNG cỡ 64x32 hoặc 128x64 pixel, dưới 60 KB.',
    'soc.err.cape_limit': 'Bạn đã có 8 cape trong thư viện. Hãy xóa bớt một cái.', 'soc.err.cape_name_taken': 'Bạn đã có cape trùng tên này.',
    'soc.err.gallery_full': 'Thư viện cape đang đầy.', 'soc.err.cape_not_found': 'Cape này không còn nữa.', 'soc.err.forbidden': 'Bạn không làm được việc này.',
    'cp.e.size': 'Cape phải có cỡ 64x32 hoặc 128x64 pixel.',
  });
  const E = {
    en: { 'cg.title': 'Cape Gallery', 'cg.hint': 'Browse capes made by players, draw your own, and use one with a single click.', 'cg.back': '← Back to Skins', 'cg.open': 'Cape Gallery', 'cg.t.browse': 'Browse', 'cg.t.create': 'Create', 'cg.t.mine': 'My capes',
      'cg.search': 'Search by cape or player name', 'cg.sort.new': 'Newest', 'cg.sort.pop': 'Most downloaded', 'cg.n': '{n} cape(s)', 'cg.by': 'by {n}', 'cg.dl': '{n} downloads', 'cg.more': 'Load more', 'cg.empty': 'No capes found.', 'cg.emptyMine': 'You have not uploaded any cape yet. Use the Create tab.', 'cg.loading': 'Loading…',
      'cg.signin': 'Sign in with Google or Microsoft (Accounts page) to browse and upload capes.',
      'cg.cape': 'Cape', 'cg.elytra': 'Elytra', 'cg.use': 'Download and use', 'cg.using': 'Applied! It shows in game the next time you start it (or re-enter your world).', 'cg.close': 'Close', 'cg.delete': 'Delete', 'cg.delAsk': 'Delete the cape "{n}" from the gallery?', 'cg.deleted': 'Cape deleted.', 'cg.uploaded': 'Uploaded to the gallery.',
      'cg.tool.pen': 'Pen', 'cg.tool.eraser': 'Eraser', 'cg.tool.fill': 'Fill', 'cg.tool.pick': 'Pick color', 'cg.color': 'Color', 'cg.brush': 'Brush', 'cg.sym': 'Mirror inside cape and wing areas', 'cg.guides': 'Show guides', 'cg.undo': 'Undo', 'cg.redo': 'Redo', 'cg.clear': 'Reset', 'cg.import': 'Import PNG', 'cg.export': 'Export PNG', 'cg.res': 'Resolution',
      'cg.g.cape': 'CAPE', 'cg.g.inner': 'INSIDE', 'cg.g.wing': 'ELYTRA', 'cg.g.wing2': 'ELYTRA IN',
      'cg.name': 'Cape name', 'cg.upload': 'Upload to gallery', 'cg.useLocal': 'Use on my account', 'cg.noname': 'Give your cape a name first.', 'cg.saved': 'Saved. It shows in game the next time you start it.', 'cg.live': 'Live preview', 'cg.tip': 'Paint on the texture. The areas outlined are what the game shows: the big front part is the cape, the two wing areas are the elytra.', 'cg.needAcc': 'Pick an account first.',
      'cg.feat': 'Famous Minecraft capes', 'cg.feat.hint': 'The best-known capes in the game, ready to wear on your screen. Works offline, no sign-in needed.', 'cg.feat.note': 'Cape artwork belongs to Mojang Studios and Microsoft. Shown for preview and personal use.', 'cg.community': 'From the community',
      'cg.tag.minecon': 'MineCon', 'cg.tag.official': 'Official', 'cg.tag.staff': 'Staff', 'cg.tag.event': 'Event', 'cg.how': 'How it was obtained', 'cg.dlpng': 'Download PNG',
      'cg.desc': 'Description (optional)', 'cg.desc.ph': 'Tell people about your cape: the idea, the colors, who it fits…' },
    vi: { 'cg.title': 'Thư viện Cape', 'cg.hint': 'Xem cape do người chơi làm, tự vẽ cape của bạn và dùng ngay chỉ với một cú bấm.', 'cg.back': '← Về trang Skin', 'cg.open': 'Thư viện Cape', 'cg.t.browse': 'Khám phá', 'cg.t.create': 'Tự vẽ', 'cg.t.mine': 'Cape của tôi',
      'cg.search': 'Tìm theo tên cape hoặc tên người đăng', 'cg.sort.new': 'Mới nhất', 'cg.sort.pop': 'Tải nhiều nhất', 'cg.n': '{n} cape', 'cg.by': 'bởi {n}', 'cg.dl': '{n} lượt tải', 'cg.more': 'Xem thêm', 'cg.empty': 'Không tìm thấy cape nào.', 'cg.emptyMine': 'Bạn chưa đăng cape nào. Hãy dùng tab Tự vẽ.', 'cg.loading': 'Đang tải…',
      'cg.signin': 'Hãy đăng nhập Google hoặc Microsoft (trang Tài khoản) để xem và đăng cape.',
      'cg.cape': 'Cape', 'cg.elytra': 'Elytra', 'cg.use': 'Tải về và dùng', 'cg.using': 'Đã áp dụng! Cape hiện trong game ở lần mở game tiếp theo (hoặc vào lại thế giới).', 'cg.close': 'Đóng', 'cg.delete': 'Xóa', 'cg.delAsk': 'Xóa cape "{n}" khỏi thư viện?', 'cg.deleted': 'Đã xóa cape.', 'cg.uploaded': 'Đã đăng lên thư viện.',
      'cg.tool.pen': 'Bút', 'cg.tool.eraser': 'Tẩy', 'cg.tool.fill': 'Đổ màu', 'cg.tool.pick': 'Lấy màu', 'cg.color': 'Màu', 'cg.brush': 'Cỡ bút', 'cg.sym': 'Đối xứng trong vùng cape và cánh', 'cg.guides': 'Hiện đường chỉ dẫn', 'cg.undo': 'Hoàn tác', 'cg.redo': 'Làm lại', 'cg.clear': 'Đặt lại', 'cg.import': 'Nhập PNG', 'cg.export': 'Xuất PNG', 'cg.res': 'Độ phân giải',
      'cg.g.cape': 'CAPE', 'cg.g.inner': 'MẶT TRONG', 'cg.g.wing': 'ELYTRA', 'cg.g.wing2': 'ELYTRA TRONG',
      'cg.name': 'Tên cape', 'cg.upload': 'Đăng lên thư viện', 'cg.useLocal': 'Dùng cho tài khoản của tôi', 'cg.noname': 'Hãy đặt tên cho cape trước.', 'cg.saved': 'Đã lưu. Cape hiện trong game ở lần mở game tiếp theo.', 'cg.live': 'Xem trước trực tiếp', 'cg.tip': 'Vẽ lên tấm texture. Các vùng có viền là phần game hiển thị: vùng to phía trước là cape, hai vùng cánh là elytra.', 'cg.needAcc': 'Hãy chọn tài khoản trước.',
      'cg.feat': 'Cape Minecraft nổi tiếng', 'cg.feat.hint': 'Những cape nổi tiếng nhất của game, mặc được ngay trên màn hình của bạn. Dùng được khi offline, không cần đăng nhập.', 'cg.feat.note': 'Hình cape thuộc về Mojang Studios và Microsoft. Hiển thị để xem thử và dùng cá nhân.', 'cg.community': 'Từ cộng đồng',
      'cg.tag.minecon': 'MineCon', 'cg.tag.official': 'Chính thức', 'cg.tag.staff': 'Nhân viên', 'cg.tag.event': 'Sự kiện', 'cg.how': 'Cách có được', 'cg.dlpng': 'Tải PNG',
      'cg.desc': 'Mô tả (không bắt buộc)', 'cg.desc.ph': 'Giới thiệu cape của bạn: ý tưởng, màu sắc, hợp với ai…' },
  };
  I.extend('en', E.en); I.extend('vi', E.vi);
})();
