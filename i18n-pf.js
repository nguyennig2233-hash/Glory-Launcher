// Chữ cho trang Hồ sơ kiểu Discord
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  const pack = {
    en: {
      'pf.vipOnly': 'Glory Premium option. Activate a key in Accounts to unlock.',
      'pf.tab.general': 'General', 'pf.tab.style': 'Style', 'pf.tab.more': 'Interests & links', 'pf.presence': 'Presence', 'pf.themes': 'Theme presets',
      'pf.mode.online': 'Online', 'pf.mode.idle': 'Idle', 'pf.mode.dnd': 'Do Not Disturb', 'pf.mode.invisible': 'Invisible',
      'pf.bioHelp': '**bold**  *italic*  `code` and new lines work here.', 'pf.bannerColor2': 'Banner color 2', 'pf.noGrad': 'No gradient',
      'pf.pattern': 'Banner pattern', 'pf.frame': 'Avatar frame', 'pf.nameFx': 'Name effect', 'pf.random': '🎲 Surprise me',
      'pf.tags': 'Playstyle tags (max 5)', 'pf.links': 'Connections', 'pf.addLink': '+ Add connection', 'pf.reset': 'Reset', 'pf.rowPreview': 'In your friends\' list',
      'pf.since': 'Member since {d}', 'pf.unsaved': 'Unsaved changes', 'pf.handle': 'username', 'pf.copyNote': 'Click to copy',
      'pf.theme.gold': 'Gold', 'pf.theme.diamond': 'Diamond', 'pf.theme.emerald': 'Emerald', 'pf.theme.nether': 'Nether', 'pf.theme.amethyst': 'Amethyst', 'pf.theme.ocean': 'Ocean', 'pf.theme.sakura': 'Sakura', 'pf.theme.mono': 'Mono',
      'pf.pat.none': 'None', 'pf.pat.stripes': 'Stripes', 'pf.pat.dots': 'Dots', 'pf.pat.grid': 'Grid', 'pf.pat.blocks': 'Blocks', 'pf.pat.stars': 'Stars',
      'pf.frm.none': 'None', 'pf.frm.gold': 'Gold', 'pf.frm.diamond': 'Diamond', 'pf.frm.emerald': 'Emerald', 'pf.frm.flame': 'Flame', 'pf.frm.rainbow': 'Rainbow', 'pf.frm.pixel': 'Pixel',
      'pf.fx.none': 'Plain', 'pf.fx.gradient': 'Gradient', 'pf.fx.glow': 'Glow', 'pf.fx.rainbow': 'Rainbow', 'pf.fx.pixel': 'Pixel shadow',
      'pf.tag.pvp': 'PvP', 'pf.tag.survival': 'Survival', 'pf.tag.builder': 'Builder', 'pf.tag.redstone': 'Redstone', 'pf.tag.speedrun': 'Speedrun', 'pf.tag.modded': 'Modded', 'pf.tag.creative': 'Creative', 'pf.tag.hardcore': 'Hardcore', 'pf.tag.skyblock': 'Skyblock', 'pf.tag.bedwars': 'Bedwars', 'pf.tag.minigames': 'Minigames', 'pf.tag.explorer': 'Explorer', 'pf.tag.roleplay': 'Roleplay', 'pf.tag.trader': 'Trader',
      'pf.link.discord': 'Discord', 'pf.link.youtube': 'YouTube', 'pf.link.twitch': 'Twitch', 'pf.link.github': 'GitHub', 'pf.link.x': 'X', 'pf.link.tiktok': 'TikTok', 'pf.link.instagram': 'Instagram', 'pf.link.kofi': 'Ko-fi',
    },
    vi: {
      'pf.vipOnly': 'Tuỳ chọn của Glory Premium. Kích hoạt key ở mục Tài khoản để mở khoá.',
      'pf.tab.general': 'Chung', 'pf.tab.style': 'Phong cách', 'pf.tab.more': 'Sở thích & liên kết', 'pf.presence': 'Trạng thái', 'pf.themes': 'Giao diện mẫu',
      'pf.mode.online': 'Trực tuyến', 'pf.mode.idle': 'Vắng mặt', 'pf.mode.dnd': 'Đừng làm phiền', 'pf.mode.invisible': 'Ẩn',
      'pf.bioHelp': 'Dùng được **đậm**  *nghiêng*  `mã` và xuống dòng.', 'pf.bannerColor2': 'Màu banner 2', 'pf.noGrad': 'Bỏ chuyển màu',
      'pf.pattern': 'Hoạ tiết banner', 'pf.frame': 'Khung avatar', 'pf.nameFx': 'Hiệu ứng tên', 'pf.random': '🎲 Ngẫu nhiên',
      'pf.tags': 'Lối chơi (tối đa 5)', 'pf.links': 'Liên kết', 'pf.addLink': '+ Thêm liên kết', 'pf.reset': 'Đặt lại', 'pf.rowPreview': 'Trong danh sách bạn bè',
      'pf.since': 'Tham gia từ {d}', 'pf.unsaved': 'Chưa lưu thay đổi', 'pf.handle': 'tên người dùng', 'pf.copyNote': 'Bấm để chép',
      'pf.theme.gold': 'Vàng', 'pf.theme.diamond': 'Kim cương', 'pf.theme.emerald': 'Ngọc lục bảo', 'pf.theme.nether': 'Nether', 'pf.theme.amethyst': 'Thạch anh tím', 'pf.theme.ocean': 'Đại dương', 'pf.theme.sakura': 'Hoa anh đào', 'pf.theme.mono': 'Đơn sắc',
      'pf.pat.none': 'Không', 'pf.pat.stripes': 'Sọc', 'pf.pat.dots': 'Chấm', 'pf.pat.grid': 'Lưới', 'pf.pat.blocks': 'Khối', 'pf.pat.stars': 'Sao',
      'pf.frm.none': 'Không', 'pf.frm.gold': 'Vàng', 'pf.frm.diamond': 'Kim cương', 'pf.frm.emerald': 'Lục bảo', 'pf.frm.flame': 'Lửa', 'pf.frm.rainbow': 'Cầu vồng', 'pf.frm.pixel': 'Pixel',
      'pf.fx.none': 'Thường', 'pf.fx.gradient': 'Chuyển màu', 'pf.fx.glow': 'Phát sáng', 'pf.fx.rainbow': 'Cầu vồng', 'pf.fx.pixel': 'Bóng pixel',
      'pf.tag.pvp': 'PvP', 'pf.tag.survival': 'Sinh tồn', 'pf.tag.builder': 'Xây dựng', 'pf.tag.redstone': 'Redstone', 'pf.tag.speedrun': 'Speedrun', 'pf.tag.modded': 'Chơi mod', 'pf.tag.creative': 'Sáng tạo', 'pf.tag.hardcore': 'Hardcore', 'pf.tag.skyblock': 'Skyblock', 'pf.tag.bedwars': 'Bedwars', 'pf.tag.minigames': 'Minigame', 'pf.tag.explorer': 'Khám phá', 'pf.tag.roleplay': 'Nhập vai', 'pf.tag.trader': 'Buôn bán',
      'pf.link.discord': 'Discord', 'pf.link.youtube': 'YouTube', 'pf.link.twitch': 'Twitch', 'pf.link.github': 'GitHub', 'pf.link.x': 'X', 'pf.link.tiktok': 'TikTok', 'pf.link.instagram': 'Instagram', 'pf.link.kofi': 'Ko-fi',
    },
  };
  I.extend('en', pack.en); I.extend('vi', pack.vi);
})();
