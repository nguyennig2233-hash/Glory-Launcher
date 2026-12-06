// Chữ cho trang Cài đặt (Normal / Advanced) và các thẻ trang trí. Thêm ngôn ngữ: copy khối `en`.
I18N.extend('en', {
  's.mode.normal': 'Normal', 's.mode.advanced': 'Advanced',
  's.sub.normal': 'The essentials, nothing scary. Need more control? Switch to Advanced.',
  's.sub.advanced': 'Full control over memory, Java, mods, window and data. Changes apply on the next launch.',
  's.unsaved': 'You have unsaved changes', 's.discard': 'Discard', 's.saved': 'Settings saved',

  // Normal
  's.n.game': 'Game', 's.n.mem': 'Memory', 's.n.mem.d': 'How much RAM the game may use. More is not always faster, pick what fits your PC.',
  's.n.look': 'Look', 's.n.launcher': 'Launcher', 's.n.more': 'More options',
  's.ram.light': 'Light', 's.ram.rec': 'Recommended', 's.ram.heavy': 'Heavy',
  's.ram.custom': 'Custom value: {n} GB (change it in Advanced)', 's.ram.sys': 'Your PC has {n} GB of RAM.',
  's.accent': 'Accent colour', 's.fx': 'Fire particles', 's.fx.d': 'Floating sparks on the Play page.',

  // aside (normal)
  's.sa.ready': 'Ready to play', 's.sa.share': 'Activity sharing', 's.sa.java': 'Java', 's.sa.preset': 'JVM profile', 's.sa.mods': 'FPS mods',
  's.on': 'On', 's.off': 'Off', 's.auto': 'Automatic', 's.custom': 'Custom',
  's.sa.tip.1': 'Tip: 4 GB of RAM is plenty for PvP on most PCs.',
  's.sa.tip.2': 'Tip: Advanced has a Java test button and a live preview of the launch flags.',
  's.sa.tip.3': 'Tip: Export your settings in Advanced → Data to move them to another PC.',
  's.sa.tip.4': 'Tip: pick an accent colour to make the whole launcher yours.',

  // tabs
  's.t.general': 'General', 's.t.perf': 'Performance', 's.t.java': 'Java', 's.t.window': 'Game window', 's.t.mods': 'Mods',
  's.t.net': 'Network & Social', 's.t.look': 'Appearance', 's.t.data': 'Data & Storage', 's.t.diag': 'Diagnostics',

  // general
  's.g.basics': 'Basics', 's.g.launch': 'Launching',
  's.g.min.d': 'Brings the launcher back when the game closes.',
  's.g.autojoin': 'Auto-join server on Play (optional)',
  's.g.autojoin.d': 'Every time you press Play the game connects straight to this server. Needs Minecraft 1.20+. Leave empty to open the main menu.',
  's.g.loglines': 'Lines kept in the log panel:',

  // performance
  's.p.ram': 'Memory', 's.p.max': 'Maximum (Xmx):', 's.p.min': 'Starting (Xms):',
  's.p.ram.note': 'Uses {p}% of your {t} GB. {s}',
  's.p.ram.ok': 'Looks healthy.', 's.p.ram.warn': 'High: the system and other apps may start swapping.', 's.p.ram.bad': 'Too high: Windows needs some RAM too. Lower it.',
  's.p.ram.low': 'Low: Glory with shaders or many mods may stutter.',
  's.p.jvm': 'JVM profile',
  's.j.balanced': 'Balanced', 's.j.balanced.d': 'Glory default (G1, short pauses). Works everywhere.',
  's.j.latency': 'Low latency', 's.j.latency.d': 'Tuned G1 flags, smoother frames on 4 GB+.',
  's.j.zgc': 'ZGC', 's.j.zgc.d': 'Tiny pauses, needs Java 21+, uses a bit more RAM.',
  's.j.minimal': 'Minimal', 's.j.minimal.d': 'No extra flags. Java picks everything.',
  's.p.extra': 'Extra JVM arguments', 's.p.preview': 'Launch flags preview',
  's.p.extra.ok': '{n} extra flag(s) will be used.', 's.p.extra.none': 'No extra flags.',
  's.p.extra.drop': 'Ignored: {l} (memory, classpath and non-flag words are managed by the launcher).',
  's.p.misc': 'Downloads & compatibility', 's.p.threads': 'Parallel download connections:',
  's.p.threads.d': 'Higher is faster on good internet, lower is gentler on weak Wi-Fi.',

  // java
  's.j.title': 'Java runtime', 's.j.test': 'Test Java', 's.j.auto': 'Use automatic Java',
  's.j.note': 'Leave the path empty and the launcher downloads Java 21 for you (Windows). Minecraft 1.21 needs Java 21 or newer.',
  's.j.ok': 'Java {v} works.', 's.j.old': 'Java {v} found, but Minecraft 1.21 needs Java 21+.', 's.j.fail': 'Could not run Java: {e}', 's.j.testing': 'Testing…',

  // window
  's.w.title': 'Game window', 's.w.full': 'Start in fullscreen', 's.w.full.d': 'Overrides the size below.',
  's.w.width': 'Width (px)', 's.w.height': 'Height (px)', 's.w.auto': 'Auto',
  's.w.note': '0 or empty lets Minecraft choose. The size is only applied at launch.',

  // mods
  's.m.title': 'FPS mods', 's.m.d': 'Downloaded from Modrinth on first launch. Sodium, Lithium, Zoomify and YACL already ship inside the Glory jar.',
  's.m.count': '{n} of {t} on', 's.m.locked': 'required',
  's.m.fix': 'Mods folder', 's.m.fix.d': 'If the game crashes after a mod change, re-download the launcher mods. Mods you added yourself are never touched.',
  's.m.open': 'Open mods folder', 's.m.redl': 'Re-download launcher mods', 's.m.cleared': 'Removed {n} mod file(s). They download again on the next launch.',
  'mod.fabric-api': 'The library nearly every Fabric mod needs.', 'mod.ferrite-core': 'Cuts memory use.', 'mod.immediatelyfast': 'Faster HUD, text and GUI drawing.',
  'mod.entityculling': 'Skips drawing entities you cannot see.', 'mod.modernfix': 'Faster startup, fewer stutters and leaks.',

  // network
  's.n2.title': 'Online',

  // appearance
  's.a.accent': 'Accent colour', 's.a.custom': 'Custom colour', 's.a.fxs': 'Effects',
  's.a.glow': 'Glow & aurora', 's.a.glow.d': 'Cursor light on cards and the soft background glow.',
  's.a.reduce': 'Reduce motion', 's.a.reduce.d': 'Turns off almost all animation. Good for low-end PCs.', 's.a.scale': 'Interface size:',

  // data
  's.d.usage': 'Disk usage', 's.d.openroot': 'Open launcher folder', 's.d.calc': 'Calculating…',
  's.d.instances': 'Game instances', 's.d.assets': 'Assets', 's.d.libraries': 'Libraries', 's.d.runtime': 'Java', 's.d.versions': 'Versions', 's.d.skins': 'Skins', 's.d.shots': 'Screenshots', 's.d.logsU': 'Logs & crash reports',
  's.d.clean': 'Clean up', 's.d.clear': 'Clear', 's.d.logs': 'Logs & crash reports', 's.d.logs.d': 'Old game logs. Your worlds and screenshots stay.',
  's.d.cache': 'Launcher cache', 's.d.cache.d': 'Remembered update checks and half-finished downloads.', 's.d.freed': 'Freed {s}.',
  's.d.backup': 'Backup', 's.d.backup.d': 'Save your settings to a file or load them on another PC. Accounts and your social server address are not included.',
  's.d.export': 'Export settings', 's.d.import': 'Import settings',
  's.d.reset': 'Reset', 's.d.reset.d': 'Put every setting back to its default. Accounts, skins, worlds and your language stay.', 's.d.reset.btn': 'Reset settings',
  's.d.reset.ask': 'Reset all settings to default?',

  // diagnostics
  's.x.title': 'System & launcher', 's.x.copy': 'Copy report', 's.x.copied': 'Copied',
  's.x.launcher': 'Launcher', 's.x.electron': 'Electron', 's.x.os': 'System', 's.x.cpu': 'Processor', 's.x.ram': 'Memory', 's.x.root': 'Data folder', 's.x.version': 'Game version', 's.x.accounts': 'Accounts', 's.x.config': 'Launch config',
  's.x.ramv': '{f} GB free of {t} GB',

  // decor
  'd.acc': 'Your selected account, ready for the next fight.', 'd.acc.n': '{n} account(s)', 'd.acc.none': 'No account yet',
  'd.fr.t': 'Play together', 'd.fr.p': 'Add friends, see who is online and jump into their game with one click.',
  'd.fr.1': 'Live status: online or playing', 'd.fr.2': 'One-click join', 'd.fr.3': 'LAN worlds and servers',
  'd.fo.t': 'Your game folders', 'd.fo.p': 'Every Minecraft version keeps its own mods, packs and worlds, so nothing gets mixed.',
  'd.fo.1': 'Drop .jar files into Mods', 'd.fo.2': 'Shaders go in Shader packs', 'd.fo.3': 'Logs help when something breaks',
});

I18N.extend('vi', {
  's.mode.normal': 'Thường', 's.mode.advanced': 'Nâng cao',
  's.sub.normal': 'Chỉ những thứ cần thiết, gọn nhẹ. Muốn chỉnh sâu hơn? Chuyển sang Nâng cao.',
  's.sub.advanced': 'Toàn quyền chỉnh RAM, Java, mod, cửa sổ và dữ liệu. Thay đổi có hiệu lực ở lần chạy sau.',
  's.unsaved': 'Bạn có thay đổi chưa lưu', 's.discard': 'Hủy bỏ', 's.saved': 'Đã lưu cài đặt',

  's.n.game': 'Game', 's.n.mem': 'Bộ nhớ', 's.n.mem.d': 'Lượng RAM game được dùng. Nhiều hơn chưa chắc nhanh hơn, hãy chọn mức hợp với máy.',
  's.n.look': 'Giao diện', 's.n.launcher': 'Launcher', 's.n.more': 'Thêm tùy chọn',
  's.ram.light': 'Nhẹ', 's.ram.rec': 'Khuyên dùng', 's.ram.heavy': 'Nặng',
  's.ram.custom': 'Giá trị tùy chỉnh: {n} GB (đổi trong Nâng cao)', 's.ram.sys': 'Máy bạn có {n} GB RAM.',
  's.accent': 'Màu chủ đạo', 's.fx': 'Hạt lửa', 's.fx.d': 'Tia lửa bay lên ở trang Chơi.',

  's.sa.ready': 'Sẵn sàng chiến', 's.sa.share': 'Chia sẻ hoạt động', 's.sa.java': 'Java', 's.sa.preset': 'Cấu hình JVM', 's.sa.mods': 'Mod tăng FPS',
  's.on': 'Bật', 's.off': 'Tắt', 's.auto': 'Tự động', 's.custom': 'Tùy chỉnh',
  's.sa.tip.1': 'Mẹo: 4 GB RAM là đủ cho PvP trên hầu hết máy.',
  's.sa.tip.2': 'Mẹo: Nâng cao có nút thử Java và xem trước các cờ khởi động.',
  's.sa.tip.3': 'Mẹo: Xuất cài đặt ở Nâng cao → Dữ liệu để mang sang máy khác.',
  's.sa.tip.4': 'Mẹo: chọn màu chủ đạo để cả launcher mang dấu ấn của bạn.',

  's.t.general': 'Chung', 's.t.perf': 'Hiệu năng', 's.t.java': 'Java', 's.t.window': 'Cửa sổ game', 's.t.mods': 'Mod',
  's.t.net': 'Mạng & Bạn bè', 's.t.look': 'Giao diện', 's.t.data': 'Dữ liệu & Dung lượng', 's.t.diag': 'Chẩn đoán',

  's.g.basics': 'Cơ bản', 's.g.launch': 'Khởi động',
  's.g.min.d': 'Launcher hiện lại khi game đóng.',
  's.g.autojoin': 'Tự vào server khi bấm Chơi (tùy chọn)',
  's.g.autojoin.d': 'Mỗi lần bấm Chơi game sẽ kết nối thẳng vào server này. Cần Minecraft 1.20+. Để trống để vào menu chính.',
  's.g.loglines': 'Số dòng giữ trong khung log:',

  's.p.ram': 'Bộ nhớ', 's.p.max': 'Tối đa (Xmx):', 's.p.min': 'Khởi đầu (Xms):',
  's.p.ram.note': 'Dùng {p}% trong {t} GB của máy. {s}',
  's.p.ram.ok': 'Ổn.', 's.p.ram.warn': 'Khá cao: hệ thống và app khác có thể bị đẩy sang ổ cứng.', 's.p.ram.bad': 'Quá cao: Windows cũng cần RAM. Hãy giảm bớt.',
  's.p.ram.low': 'Thấp: bật shader hoặc nhiều mod có thể bị giật.',
  's.p.jvm': 'Cấu hình JVM',
  's.j.balanced': 'Cân bằng', 's.j.balanced.d': 'Mặc định của Glory (G1, ngắt ngắn). Chạy tốt mọi nơi.',
  's.j.latency': 'Độ trễ thấp', 's.j.latency.d': 'Cờ G1 tinh chỉnh, khung hình mượt hơn từ 4 GB.',
  's.j.zgc': 'ZGC', 's.j.zgc.d': 'Ngắt cực ngắn, cần Java 21+, tốn thêm chút RAM.',
  's.j.minimal': 'Tối giản', 's.j.minimal.d': 'Không thêm cờ nào, Java tự quyết.',
  's.p.extra': 'Tham số JVM thêm', 's.p.preview': 'Xem trước cờ khởi động',
  's.p.extra.ok': 'Sẽ dùng {n} cờ thêm.', 's.p.extra.none': 'Không có cờ thêm.',
  's.p.extra.drop': 'Bị bỏ qua: {l} (RAM, classpath và các từ không phải cờ do launcher tự quản).',
  's.p.misc': 'Tải về & tương thích', 's.p.threads': 'Số kết nối tải song song:',
  's.p.threads.d': 'Cao thì nhanh hơn khi mạng tốt, thấp thì nhẹ nhàng hơn với Wi-Fi yếu.',

  's.j.title': 'Môi trường Java', 's.j.test': 'Thử Java', 's.j.auto': 'Dùng Java tự động',
  's.j.note': 'Để trống đường dẫn thì launcher tự tải Java 21 (Windows). Minecraft 1.21 cần Java 21 trở lên.',
  's.j.ok': 'Java {v} chạy được.', 's.j.old': 'Tìm thấy Java {v} nhưng Minecraft 1.21 cần Java 21+.', 's.j.fail': 'Không chạy được Java: {e}', 's.j.testing': 'Đang thử…',

  's.w.title': 'Cửa sổ game', 's.w.full': 'Mở ở chế độ toàn màn hình', 's.w.full.d': 'Sẽ bỏ qua kích thước bên dưới.',
  's.w.width': 'Rộng (px)', 's.w.height': 'Cao (px)', 's.w.auto': 'Tự động',
  's.w.note': '0 hoặc để trống thì Minecraft tự chọn. Kích thước chỉ áp dụng lúc khởi động.',

  's.m.title': 'Mod tăng FPS', 's.m.d': 'Tải từ Modrinth ở lần chạy đầu. Sodium, Lithium, Zoomify và YACL đã nằm sẵn trong jar Glory.',
  's.m.count': 'Bật {n}/{t}', 's.m.locked': 'bắt buộc',
  's.m.fix': 'Thư mục mod', 's.m.fix.d': 'Nếu game lỗi sau khi đổi mod, hãy tải lại mod của launcher. Mod bạn tự thêm không bao giờ bị đụng tới.',
  's.m.open': 'Mở thư mục mod', 's.m.redl': 'Tải lại mod của launcher', 's.m.cleared': 'Đã xóa {n} file mod. Sẽ tải lại ở lần chạy sau.',
  'mod.fabric-api': 'Thư viện gần như mọi mod Fabric đều cần.', 'mod.ferrite-core': 'Giảm lượng RAM dùng.', 'mod.immediatelyfast': 'Vẽ HUD, chữ và GUI nhanh hơn.',
  'mod.entityculling': 'Bỏ vẽ các thực thể bạn không nhìn thấy.', 'mod.modernfix': 'Khởi động nhanh hơn, ít giật và rò rỉ bộ nhớ.',

  's.n2.title': 'Trực tuyến',

  's.a.accent': 'Màu chủ đạo', 's.a.custom': 'Màu tùy chỉnh', 's.a.fxs': 'Hiệu ứng',
  's.a.glow': 'Ánh sáng & aurora', 's.a.glow.d': 'Ánh sáng theo con trỏ trên thẻ và quầng sáng mờ ở nền.',
  's.a.reduce': 'Giảm chuyển động', 's.a.reduce.d': 'Tắt gần hết hoạt ảnh. Hợp với máy yếu.', 's.a.scale': 'Cỡ giao diện:',

  's.d.usage': 'Dung lượng đã dùng', 's.d.openroot': 'Mở thư mục launcher', 's.d.calc': 'Đang tính…',
  's.d.instances': 'Thư mục game', 's.d.assets': 'Assets', 's.d.libraries': 'Thư viện', 's.d.runtime': 'Java', 's.d.versions': 'Phiên bản', 's.d.skins': 'Skin', 's.d.shots': 'Ảnh chụp', 's.d.logsU': 'Log & báo cáo lỗi',
  's.d.clean': 'Dọn dẹp', 's.d.clear': 'Xóa', 's.d.logs': 'Log & báo cáo lỗi', 's.d.logs.d': 'Log game cũ. World và ảnh chụp vẫn giữ nguyên.',
  's.d.cache': 'Bộ nhớ đệm launcher', 's.d.cache.d': 'Các lần kiểm tra cập nhật đã nhớ và file tải dở.', 's.d.freed': 'Đã giải phóng {s}.',
  's.d.backup': 'Sao lưu', 's.d.backup.d': 'Lưu cài đặt ra file hoặc nạp lại trên máy khác. Không gồm tài khoản và địa chỉ server bạn bè.',
  's.d.export': 'Xuất cài đặt', 's.d.import': 'Nhập cài đặt',
  's.d.reset': 'Đặt lại', 's.d.reset.d': 'Đưa mọi cài đặt về mặc định. Tài khoản, skin, world và ngôn ngữ được giữ nguyên.', 's.d.reset.btn': 'Đặt lại cài đặt',
  's.d.reset.ask': 'Đặt lại toàn bộ cài đặt về mặc định?',

  's.x.title': 'Hệ thống & launcher', 's.x.copy': 'Sao chép báo cáo', 's.x.copied': 'Đã chép',
  's.x.launcher': 'Launcher', 's.x.electron': 'Electron', 's.x.os': 'Hệ thống', 's.x.cpu': 'Bộ xử lý', 's.x.ram': 'Bộ nhớ', 's.x.root': 'Thư mục dữ liệu', 's.x.version': 'Phiên bản game', 's.x.accounts': 'Tài khoản', 's.x.config': 'Cấu hình khởi động',
  's.x.ramv': 'Trống {f} GB / {t} GB',

  'd.acc': 'Tài khoản đang chọn, sẵn sàng cho trận tiếp theo.', 'd.acc.n': '{n} tài khoản', 'd.acc.none': 'Chưa có tài khoản',
  'd.fr.t': 'Chơi cùng nhau', 'd.fr.p': 'Thêm bạn, xem ai đang online và vào game của họ chỉ với một cú bấm.',
  'd.fr.1': 'Trạng thái trực tiếp: online hoặc đang chơi', 'd.fr.2': 'Vào chơi một chạm', 'd.fr.3': 'World LAN và server',
  'd.fo.t': 'Thư mục game của bạn', 'd.fo.p': 'Mỗi phiên bản Minecraft có mod, pack và world riêng nên không bị lẫn.',
  'd.fo.1': 'Thả file .jar vào Mod', 'd.fo.2': 'Shader bỏ vào Shader pack', 'd.fo.3': 'Log giúp ích khi có lỗi',
});
