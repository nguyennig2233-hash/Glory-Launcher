// Chữ cho thư viện phiên bản (chọn Fabric / Forge / Vanilla) và các thông báo liên quan. Dùng được cả ở giao diện lẫn main.js.
(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'p.javaN': 'Downloading Java {n}', 'm.javaN': 'Downloading Java {n} (first time only)...',
    'm.launching2': 'Launching Minecraft {v} ({l})...',
    'p.forge': 'Installing Forge (this can take a few minutes)...', 'p.forgeDl': 'Downloading Forge installer {v}', 'm.forge': 'Preparing Forge {v}...',
    'err.noForge': 'Forge is not available for Minecraft {v}', 'err.noFabric': 'Fabric is not available for Minecraft {v}',
    'err.forgeFail': "Forge was installed but its version wasn't found", 'err.badVersion': 'Unknown version: {v}',
    'ld.fabric': 'Fabric', 'ld.forge': 'Forge', 'ld.vanilla': 'Vanilla',
    'vl.title': 'Choose a version', 'vl.search': 'Search: 1.8.9, 1.21, 24w14a ...', 'vl.loader': 'Mod loader',
    'vl.f.release': 'Release', 'vl.f.snapshot': 'Snapshot', 'vl.f.old': 'Old (beta/alpha)', 'vl.f.installed': 'Installed', 'vl.f.glory': 'With Glory',
    'vl.installed': 'Installed', 'vl.latest': 'Latest', 'vl.glory': 'Glory', 'vl.current': 'Selected',
    'vl.t.release': 'Release', 'vl.t.snapshot': 'Snapshot', 'vl.t.old_beta': 'Beta', 'vl.t.old_alpha': 'Alpha',
    'vl.select': 'Select', 'vl.play': 'Play', 'vl.na.fabric': 'Not available for Fabric', 'vl.na.forge': 'Not available for Forge',
    'vl.forgeV': 'Forge {v}', 'vl.more': 'Show more ({n})', 'vl.empty': 'No versions match your search', 'vl.count': '{n} versions',
    'vl.refresh': 'Refresh list', 'vl.updated': 'Updated {t}', 'vl.offline': 'Offline: showing the saved list',
    'vl.loading': 'Loading versions...', 'vl.fail': "Couldn't load the version list. Check your connection.",
    'vl.hint': 'The first launch of a version downloads its game files, Java and mods.',
    'vl.old.warn': 'Very old versions may not run on modern systems.', 'vl.close': 'Close',
  });
  I.extend('vi', {
    'p.javaN': 'Đang tải Java {n}', 'm.javaN': 'Đang tải Java {n} (chỉ lần đầu)...',
    'm.launching2': 'Đang khởi động Minecraft {v} ({l})...',
    'p.forge': 'Đang cài Forge (có thể mất vài phút)...', 'p.forgeDl': 'Đang tải bộ cài Forge {v}', 'm.forge': 'Đang chuẩn bị Forge {v}...',
    'err.noForge': 'Forge chưa có cho Minecraft {v}', 'err.noFabric': 'Fabric chưa có cho Minecraft {v}',
    'err.forgeFail': 'Đã cài Forge nhưng không tìm thấy phiên bản vừa tạo', 'err.badVersion': 'Phiên bản không hợp lệ: {v}',
    'ld.fabric': 'Fabric', 'ld.forge': 'Forge', 'ld.vanilla': 'Vanilla',
    'vl.title': 'Chọn phiên bản', 'vl.search': 'Tìm: 1.8.9, 1.21, 24w14a ...', 'vl.loader': 'Bộ nạp mod',
    'vl.f.release': 'Chính thức', 'vl.f.snapshot': 'Snapshot', 'vl.f.old': 'Cũ (beta/alpha)', 'vl.f.installed': 'Đã cài', 'vl.f.glory': 'Có Glory',
    'vl.installed': 'Đã cài', 'vl.latest': 'Mới nhất', 'vl.glory': 'Glory', 'vl.current': 'Đang chọn',
    'vl.t.release': 'Chính thức', 'vl.t.snapshot': 'Snapshot', 'vl.t.old_beta': 'Beta', 'vl.t.old_alpha': 'Alpha',
    'vl.select': 'Chọn', 'vl.play': 'Chơi', 'vl.na.fabric': 'Fabric chưa hỗ trợ', 'vl.na.forge': 'Forge chưa hỗ trợ',
    'vl.forgeV': 'Forge {v}', 'vl.more': 'Hiện thêm ({n})', 'vl.empty': 'Không có phiên bản nào khớp', 'vl.count': '{n} phiên bản',
    'vl.refresh': 'Làm mới danh sách', 'vl.updated': 'Cập nhật {t}', 'vl.offline': 'Đang offline: hiện danh sách đã lưu',
    'vl.loading': 'Đang tải danh sách phiên bản...', 'vl.fail': 'Không tải được danh sách phiên bản. Kiểm tra kết nối.',
    'vl.hint': 'Lần chạy đầu của mỗi phiên bản sẽ tải file game, Java và mod.',
    'vl.old.warn': 'Phiên bản quá cũ có thể không chạy được trên hệ thống mới.', 'vl.close': 'Đóng',
  });
})();
