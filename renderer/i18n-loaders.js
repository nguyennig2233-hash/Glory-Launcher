// Chuỗi ngôn ngữ cho Iris / OptiFine / Modpack (dùng ở giao diện và main.js)
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
I.extend('en', {
  'ld.iris': 'Iris', 'ld.optifine': 'OptiFine', 'ld.modpack': 'Modpack',
  'vl.h.fabric': 'Fabric: light mods, best for PvP.', 'vl.h.forge': 'Forge: for Forge mods.',
  'vl.h.iris': 'Iris: Fabric + Sodium + Iris, shader packs. Mods are downloaded on first launch.',
  'vl.h.optifine': 'OptiFine: shaders and zoom without Fabric. Downloaded and patched on first launch.',
  'vl.h.vanilla': 'Vanilla: no mods at all.', 'vl.h.modpack': 'Modpacks you installed from the Mods page. Each one has its own game folder.',
  'vl.irisV': 'Iris + Sodium', 'vl.of.none': 'Could not load the OptiFine list. Check your connection or import an OptiFine .jar.',
  'vl.of.import': 'Import OptiFine .jar', 'vl.of.ok': 'OptiFine added for Minecraft {v}', 'vl.of.bad': 'This file is not a valid OptiFine jar.',
  'vl.pk.empty': 'No modpacks yet. Open Mods, then Modpacks, and install one: it will appear here as its own version.',
  'vl.pk.count': '{n} modpacks', 'vl.pk.remove': 'Delete this modpack and its game folder',
  'vl.pk.removeAsk': 'Delete "{n}" and everything in its game folder (worlds, mods, settings)? This cannot be undone.',
  'vl.pk.created': 'Modpack "{n}" was added as its own version.', 'vl.pk.use': 'Select it', 'vl.pk.open': 'Open Modpacks',
  'err.noIris': 'Iris is not available for Minecraft {v}. Pick another version.', 'err.noMod': 'Could not download required mod: {m}',
  'err.noOptifine': 'OptiFine has no build for Minecraft {v}.', 'err.optifineDl': 'Could not download OptiFine for {v}: {e}. You can put the OptiFine jar in the cache/optifine folder yourself.',
  'err.optifineBad': 'The OptiFine file for {v} is not usable.', 'err.optifineBase': 'Minecraft {v} must be downloaded before OptiFine can be installed.',
  'err.optifinePatch': 'OptiFine install failed: {e}', 'err.noPack': 'This modpack no longer exists. Pick another version.',
  'm.optifine': 'Downloading OptiFine {v}', 'p.optifineDl': 'OptiFine {v}', 'p.optifine': 'Installing OptiFine',
});
I.extend('vi', {
  'ld.iris': 'Iris', 'ld.optifine': 'OptiFine', 'ld.modpack': 'Modpack',
  'vl.h.fabric': 'Fabric: mod nhẹ, hợp PvP nhất.', 'vl.h.forge': 'Forge: dùng cho mod Forge.',
  'vl.h.iris': 'Iris: Fabric + Sodium + Iris, dùng shader. Mod tự tải ở lần chạy đầu.',
  'vl.h.optifine': 'OptiFine: shader và zoom, không cần Fabric. Tự tải và cài ở lần chạy đầu.',
  'vl.h.vanilla': 'Vanilla: hoàn toàn không mod.', 'vl.h.modpack': 'Các modpack bạn đã cài ở trang Mod. Mỗi modpack có thư mục game riêng.',
  'vl.irisV': 'Iris + Sodium', 'vl.of.none': 'Không tải được danh sách OptiFine. Kiểm tra mạng hoặc nhập file OptiFine .jar.',
  'vl.of.import': 'Nhập file OptiFine .jar', 'vl.of.ok': 'Đã thêm OptiFine cho Minecraft {v}', 'vl.of.bad': 'File này không phải OptiFine hợp lệ.',
  'vl.pk.empty': 'Chưa có modpack nào. Vào Mod → Modpacks rồi cài một cái: nó sẽ hiện ở đây thành một bản riêng.',
  'vl.pk.count': '{n} modpack', 'vl.pk.remove': 'Xóa modpack này và thư mục game của nó',
  'vl.pk.removeAsk': 'Xóa "{n}" cùng toàn bộ thư mục game của nó (thế giới, mod, cài đặt)? Không thể hoàn tác.',
  'vl.pk.created': 'Đã thêm modpack "{n}" thành một bản riêng.', 'vl.pk.use': 'Chọn bản này', 'vl.pk.open': 'Mở Modpack',
  'err.noIris': 'Iris chưa có bản cho Minecraft {v}. Hãy chọn phiên bản khác.', 'err.noMod': 'Không tải được mod bắt buộc: {m}',
  'err.noOptifine': 'OptiFine chưa có bản cho Minecraft {v}.', 'err.optifineDl': 'Không tải được OptiFine cho {v}: {e}. Bạn có thể tự đặt file OptiFine vào thư mục cache/optifine.',
  'err.optifineBad': 'File OptiFine của {v} không dùng được.', 'err.optifineBase': 'Cần tải Minecraft {v} trước khi cài OptiFine.',
  'err.optifinePatch': 'Cài OptiFine thất bại: {e}', 'err.noPack': 'Modpack này không còn nữa. Hãy chọn bản khác.',
  'm.optifine': 'Đang tải OptiFine {v}', 'p.optifineDl': 'OptiFine {v}', 'p.optifine': 'Đang cài OptiFine',
});
})();
