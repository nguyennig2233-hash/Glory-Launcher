// Chữ cho phần Cape ở trang Skin
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'cp.title': 'Cape', 'cp.use': 'Use cape', 'cp.src.default': 'Glory cape', 'cp.src.custom': 'Custom cape', 'cp.vip': 'Glory Premium',
    'cp.upload': 'Upload cape…', 'cp.remove': 'Remove custom cape', 'cp.none': 'No cape',
    'cp.hint': 'Capes show on your screen only, through the CustomSkinLoader mod that Glory installs for you.',
    'cp.saved': 'Saved. The cape shows next time you start the game.',
    'cp.n.off': 'Cape is off.', 'cp.n.offms': 'Cape is off. Your Mojang cape is used (see the Character tab).',
    'cp.n.default': 'The Glory cape is on. It is the default for offline accounts.',
    'cp.n.default-locked': 'Custom capes need Glory Premium, so the Glory cape is used.',
    'cp.n.default-nocustom': 'No custom cape uploaded yet, so the Glory cape is used.',
    'cp.n.custom': 'Your custom cape is on.',
    'cp.n.mojang': 'Microsoft accounts keep their Mojang cape (Character tab). Pick Custom cape to replace it on your screen.',
    'cp.n.locked': 'Custom capes are a Glory Premium feature. Activate a key in Accounts first.',
    'cp.n.nocustom': 'Upload a cape image to use it.',
    'cp.lock': 'Custom capes are a Glory Premium feature. Activate a key in Accounts (it needs a Microsoft account).',
    'cp.e.vip': 'Custom capes need Glory Premium.', 'cp.e.size': 'The cape must be a PNG of 64×32 pixels (or 128×64, 256×128, 512×256, 22×17).',
    'cp.e.big': 'That image is too big (max 1 MB).', 'cp.drop': 'Drop a cape image here, click to browse, or press Ctrl+V', 'cp.drop.sub': 'PNG, WebP or JPG up to 1 MB. A 2:1 image (like 100×50) is resized to the nearest cape size for you.', 'cp.v.front': 'Front', 'cp.v.back': 'Back', 'cp.v.wing': 'Elytra', 'cp.info': 'Size {w}×{h}', 'cp.dl': 'Download PNG', 'cp.recent': 'Recently used', 'cp.recent.rm': 'Remove from list', 'cp.resized': 'Saved. Resized from {a}×{b} to {c}×{d}.', 'cp.e.size2': 'That image is {w}×{h}. A cape needs a 2:1 image such as 64×32 or 128×64.', 'cp.e.png': 'That file is not a valid image (PNG, WebP or JPG).', 'cp.e.other': 'Could not save the cape.',
  });
  I.extend('vi', {
    'cp.title': 'Cape', 'cp.use': 'Dùng cape', 'cp.src.default': 'Cape Glory', 'cp.src.custom': 'Cape tự chọn', 'cp.vip': 'Glory Premium',
    'cp.upload': 'Tải cape lên…', 'cp.remove': 'Xóa cape tự chọn', 'cp.none': 'Không cape',
    'cp.hint': 'Cape chỉ hiện trên màn hình của bạn, qua mod CustomSkinLoader mà Glory tự cài cho bạn.',
    'cp.saved': 'Đã lưu. Cape sẽ hiện ở lần vào game tiếp theo.',
    'cp.n.off': 'Cape đang tắt.', 'cp.n.offms': 'Cape đang tắt. Đang dùng cape Mojang của bạn (xem tab Nhân vật).',
    'cp.n.default': 'Đang bật cape Glory. Đây là cape mặc định cho tài khoản offline.',
    'cp.n.default-locked': 'Cape tự chọn cần Glory Premium nên đang dùng cape Glory.',
    'cp.n.default-nocustom': 'Chưa tải cape tự chọn lên nên đang dùng cape Glory.',
    'cp.n.custom': 'Đang bật cape tự chọn của bạn.',
    'cp.n.mojang': 'Tài khoản Microsoft giữ cape Mojang (tab Nhân vật). Chọn Cape tự chọn để thay nó trên màn hình của bạn.',
    'cp.n.locked': 'Cape tự chọn là tính năng của Glory Premium. Hãy kích hoạt key ở mục Tài khoản trước.',
    'cp.n.nocustom': 'Hãy tải một ảnh cape lên để dùng.',
    'cp.lock': 'Cape tự chọn là tính năng của Glory Premium. Kích hoạt key ở mục Tài khoản (cần tài khoản Microsoft).',
    'cp.e.vip': 'Cape tự chọn cần Glory Premium.', 'cp.e.size': 'Cape phải là ảnh PNG cỡ 64×32 điểm ảnh (hoặc 128×64, 256×128, 512×256, 22×17).',
    'cp.e.big': 'Ảnh quá lớn (tối đa 1 MB).', 'cp.drop': 'Kéo thả ảnh cape vào đây, bấm để chọn file, hoặc nhấn Ctrl+V', 'cp.drop.sub': 'PNG, WebP hoặc JPG tối đa 1 MB. Ảnh tỉ lệ 2:1 (vd. 100×50) sẽ được tự co về cỡ cape gần nhất.', 'cp.v.front': 'Trước', 'cp.v.back': 'Sau', 'cp.v.wing': 'Elytra', 'cp.info': 'Cỡ {w}×{h}', 'cp.dl': 'Tải PNG', 'cp.recent': 'Dùng gần đây', 'cp.recent.rm': 'Xóa khỏi danh sách', 'cp.resized': 'Đã lưu. Đã co ảnh từ {a}×{b} về {c}×{d}.', 'cp.e.size2': 'Ảnh này cỡ {w}×{h}. Cape cần ảnh tỉ lệ 2:1, ví dụ 64×32 hoặc 128×64.', 'cp.e.png': 'File này không phải ảnh hợp lệ (PNG, WebP hoặc JPG).', 'cp.e.other': 'Không lưu được cape.',
  });
})();
