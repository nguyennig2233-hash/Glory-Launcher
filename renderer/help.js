// Trang Trợ giúp: nút ? cạnh Credit trên thanh trên. Liệt kê mọi tính năng: tác dụng, cách dùng, phím tắt. Có ô tìm kiếm; Esc hoặc bấm nền để đóng.
(() => {
  'use strict';
  const open = document.getElementById('btn-help'); if (!open) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const L = () => (I18N.getLang() === 'vi' ? 'vi' : 'en');
  const B = (en, vi) => ({ en, vi });
  const GROUPS = { start: B('Getting started', 'Bắt đầu'), game: B('Game', 'Game'), account: B('Account', 'Tài khoản'), social: B('Friends and shop', 'Bạn bè và cửa hàng'), system: B('System', 'Hệ thống') };
  // page: trang để nhảy tới; k: phím tắt [phím, tác dụng]
  const T = [
    { id: 'first', g: 'start', ico: '★', n: B('First launch in 3 steps', 'Chạy lần đầu trong 3 bước'),
      d: B('The shortest path from install to playing.', 'Đường ngắn nhất từ lúc cài tới lúc chơi.'),
      s: B(['Open Accounts and sign in with Microsoft, or add an offline name.', 'On Play, pick a game version and a loader (Fabric is the default).', 'Press Fight. The launcher downloads Java and the game once, then starts it.'],
           ['Vào Tài khoản và đăng nhập Microsoft, hoặc thêm tên offline.', 'Ở trang Chơi, chọn phiên bản game và loader (mặc định là Fabric).', 'Bấm Fight. Launcher tải Java và game một lần rồi mở game.']), page: 'play' },
    { id: 'play', g: 'game', ico: '▶', n: B('Play', 'Chơi'),
      d: B('Starts the game and shows your servers with live player counts.', 'Khởi chạy game và hiện danh sách server kèm số người đang chơi.'),
      s: B(['Choose the version and loader in the selector.', 'Press Fight to launch. Press a server card to launch and join it straight away.', 'The RAM chip shows how much memory the game gets. Change it in Settings.'],
           ['Chọn phiên bản và loader ở bộ chọn.', 'Bấm Fight để chơi. Bấm thẻ server để vào thẳng server đó.', 'Chip RAM cho biết game được cấp bao nhiêu bộ nhớ. Đổi trong Cài đặt.']), page: 'play' },
    { id: 'hub', g: 'game', ico: '☻', n: B('Character', 'Nhân vật'),
      d: B('Shows your skin and cape in 3D, pulled from your account.', 'Hiện skin và cape 3D của bạn, lấy từ tài khoản.'),
      s: B(['Pick an account on the Accounts page.', 'Drag the character to rotate it, scroll to zoom.'], ['Chọn tài khoản ở trang Tài khoản.', 'Kéo nhân vật để xoay, lăn chuột để phóng to.']), page: 'hub' },
    { id: 'mods', g: 'game', ico: '⬢', n: B('Mods, modpacks, shaders, resource packs', 'Mod, modpack, shader, resource pack'),
      d: B('Search and install from Modrinth or CurseForge in one click, and manage what you installed.', 'Tìm và cài từ Modrinth hoặc CurseForge chỉ một cú bấm, và quản lý những gì đã cài.'),
      s: B(['Pick a type: Mods, Modpacks, Shaders or Resource Packs. Modpacks are Modrinth only.', 'Search, press Install. Needed dependencies are added for you.', 'Modpacks must match your selected Minecraft version and loader. Use "Import .mrpack file" for a file you already have.', 'The Installed tab lets you turn mods on and off or remove them. Removing a modpack deletes only its own files.'],
           ['Chọn loại: Mod, Modpack, Shader hoặc Resource Pack. Modpack chỉ có trên Modrinth.', 'Tìm kiếm rồi bấm Cài. Mod phụ thuộc cần thiết được thêm tự động.', 'Modpack phải khớp phiên bản Minecraft và loader bạn đang chọn. Dùng "Nhập file .mrpack" nếu đã có file.', 'Tab Đã cài cho bạn bật, tắt hoặc gỡ. Gỡ modpack chỉ xóa file của chính nó.']), page: 'mods' },
    { id: 'tex', g: 'game', ico: '▦', n: B('Texture Studio', 'Xưởng Texture'),
      d: B('Redraw any texture in the game pixel by pixel, or turn a picture into a texture. Changes save automatically.', 'Vẽ lại mọi texture trong game từng pixel, hoặc biến một bức ảnh thành texture. Thay đổi tự lưu.'),
      s: B(['Pick a texture (sword, block, hotbar, menu, logo and more).', 'Draw with the tools on the left. The 3D preview updates as you paint.', 'Export a file to use on another machine.'],
           ['Chọn texture (kiếm, khối, hotbar, menu, logo và nhiều hơn).', 'Vẽ bằng công cụ bên trái. Bản xem trước 3D cập nhật khi bạn vẽ.', 'Xuất ra file để dùng trên máy khác.']),
      k: [['B / E / G / I', B('Pen / Eraser / Fill / Pick color', 'Bút / Tẩy / Đổ màu / Lấy màu')], ['L / R / O', B('Line, rectangle, ellipse (Shift = filled)', 'Đường thẳng, chữ nhật, elip (Shift = tô đầy)')], ['X', B('Swap colors', 'Đổi hai màu')], ['[ ]', B('Brush size', 'Cỡ cọ')], ['Ctrl+Z', B('Undo', 'Hoàn tác')], ['Ctrl+Y / Ctrl+Shift+Z', B('Redo', 'Làm lại')], ['Ctrl + wheel', B('Zoom', 'Phóng to')]], page: 'tex' },
    { id: 'menu', g: 'game', ico: '▭', n: B('Menu designer', 'Thiết kế Menu'),
      d: B('Design your own main menu with real game textures: buttons, text, pictures and animations.', 'Tự thiết kế menu chính bằng texture thật của game: nút, chữ, hình ảnh và hiệu ứng.'),
      s: B(['Add a button, text, image or animation from the top bar.', 'Drag to place it. Pick it to change its look in the side panel.', 'Presets keep several designs. Pick one to use it in game.'],
           ['Thêm nút, chữ, ảnh hoặc hiệu ứng từ thanh trên.', 'Kéo để đặt. Chọn một phần tử để chỉnh ở bảng bên.', 'Preset lưu nhiều thiết kế. Chọn một cái để dùng trong game.']),
      k: [['Arrows', B('Move 1 px (Shift = 10)', 'Dời 1 px (Shift = 10)')], ['Delete', B('Remove', 'Xóa')], ['Ctrl+Z / Ctrl+Y', B('Undo / redo', 'Hoàn tác / làm lại')], ['Ctrl+C / V / D', B('Copy / paste / duplicate', 'Sao chép / dán / nhân đôi')]], page: 'menu' },
    { id: 'stats', g: 'game', ico: '▤', n: B('Stats', 'Chỉ số'),
      d: B('Totals counted from the statistics Minecraft saves: playtime, blocks, kills and more.', 'Tổng hợp từ thống kê Minecraft lưu: thời gian chơi, khối đã đào, số lần hạ gục và hơn thế nữa.'),
      s: B(['Open Stats. It reads your singleplayer and LAN worlds.'], ['Mở Chỉ số. Nó đọc các thế giới singleplayer và LAN của bạn.']), page: 'stats' },
    { id: 'acc', g: 'account', ico: '◎', n: B('Accounts and sign-in', 'Tài khoản và đăng nhập'),
      d: B('Sign in with Microsoft (real skin and cape), Google (Glory online features), an offline name, Discord, or activate a Premium key.', 'Đăng nhập Microsoft (skin và cape thật), Google (tính năng online của Glory), tên offline, Discord, hoặc kích hoạt key Premium.'),
      s: B(['Pick a sign-in option in the right column and follow the steps.', 'Add as many accounts as you like and switch between them.', 'To use a Premium key: paste it into the Premium key box. It needs a Microsoft account.'],
           ['Chọn một cách đăng nhập ở cột bên phải và làm theo hướng dẫn.', 'Thêm bao nhiêu tài khoản tùy ý và chuyển qua lại.', 'Muốn dùng key Premium: dán vào ô Key Premium. Cần tài khoản Microsoft.']), page: 'accounts' },
    { id: 'skins', g: 'account', ico: '▣', n: B('Skins and capes', 'Skin và cape'),
      d: B('Draw or import a skin, edit a cape with layers and pictures, and browse famous capes.', 'Vẽ hoặc nhập skin, chỉnh cape bằng các lớp và hình ảnh, và xem các cape nổi tiếng.'),
      s: B(['Skins: paint on the 3D model or the flat sheet. Import or export a PNG at any time.', 'Capes: add pictures as layers, drag to move, scroll to resize.', 'Custom capes in game need Glory Premium.', 'An offline account can use a custom skin too. Friends see it in chat.'],
           ['Skin: vẽ trên mô hình 3D hoặc tấm phẳng. Nhập hoặc xuất PNG bất cứ lúc nào.', 'Cape: thêm hình làm các lớp, kéo để dời, lăn chuột để đổi cỡ.', 'Cape tự chọn trong game cần Glory Premium.', 'Tài khoản offline cũng dùng được skin tự chọn. Bạn bè thấy nó trong chat.']),
      k: [['Ctrl+Z', B('Undo', 'Hoàn tác')], ['Ctrl+Y / Ctrl+Shift+Z', B('Redo', 'Làm lại')], ['B / E / G / I', B('Pen / Eraser / Fill / Pick', 'Bút / Tẩy / Đổ màu / Lấy màu')]], page: 'skins' },
    { id: 'pose', g: 'account', ico: '✋', n: B('Pose', 'Tạo dáng'),
      d: B('Pose your character and take a picture from any angle.', 'Tạo dáng cho nhân vật và chụp hình ở mọi góc.'),
      s: B(['Drag to rotate, scroll to zoom. Use Front, 3/4, Side or Back for quick views.', 'Move each part on its own to build the pose.'], ['Kéo để xoay, lăn chuột để phóng. Dùng Trước, 3/4, Bên hoặc Sau để xem nhanh.', 'Chỉnh riêng từng bộ phận để tạo dáng.']), page: 'pose' },
    { id: 'cosm', g: 'account', ico: '✦', n: B('Cosmetics', 'Cosmetic'),
      d: B('Wearable 3D items for your character. Make your own, move, rotate and scale them, then share or sell them.', 'Món 3D mặc lên nhân vật. Tự làm, dời, xoay, phóng to rồi chia sẻ hoặc bán.'),
      s: B(['Open Make, pick a model file and a texture.', 'Choose Move, Rotate or Scale, then drag on the figure.', 'Publish it, or wear items from the market.'], ['Mở Tạo mới, chọn file model và texture.', 'Chọn Dời, Xoay hoặc Phóng rồi kéo trên nhân vật.', 'Đăng món đó, hoặc mặc món từ chợ.']),
      k: [['Ctrl+Z', B('Undo a move, rotate or scale', 'Hoàn tác dời, xoay, phóng')], ['Ctrl+Y / Ctrl+Shift+Z', B('Redo', 'Làm lại')], ['Esc', B('Back to the camera', 'Về chế độ camera')]], page: 'cosm' },
    { id: 'friends', g: 'social', ico: '☺', n: B('Friends and chat', 'Bạn bè và chat'),
      d: B('Add friends, chat in a three-column window and join each other. Send pictures and files up to 100 MB.', 'Kết bạn, chat trong khung ba cột và vào chơi cùng nhau. Gửi ảnh và file tới 100 MB.'),
      s: B(['Use the + button to add a friend or answer a request.', 'Pick a friend, type, or drag and drop a file or picture into the chat.', 'Right-click a message to pin, react with any emoji, forward or label it.', 'For fun: press and hold a friend\'s avatar and pull up to grab their character by the collar.'],
           ['Dùng nút + để kết bạn hoặc trả lời lời mời.', 'Chọn một người bạn, gõ chữ, hoặc kéo thả file và ảnh vào khung chat.', 'Bấm chuột phải vào tin nhắn để ghim, thả cảm xúc bất kỳ, chuyển tiếp hoặc gắn nhãn.', 'Cho vui: giữ chuột vào avatar bạn bè rồi kéo lên để túm cổ áo nhân vật của họ.']), page: 'friends' },
    { id: 'shop', g: 'social', ico: '◈', n: B('Shop, Premium and Glory Coin', 'Cửa hàng, Premium và Glory Coin'),
      d: B('Buy a Premium key, or spend Glory Coins on badges, colors and frames. You earn coins by playing and signing in each day.', 'Mua key Premium, hoặc dùng Glory Coin mua huy hiệu, màu và khung. Bạn kiếm coin bằng cách chơi và đăng nhập mỗi ngày.'),
      s: B(['Premium tab: pick a plan, open a ticket in the Glory Discord and pay. You get a key to activate in Accounts.', 'Cosmetics tab: claim your daily coins, then buy and equip items.', 'History tab: every coin you earned or spent.'],
           ['Tab Premium: chọn gói, tạo ticket trong Discord Glory và thanh toán. Bạn nhận key để kích hoạt ở trang Tài khoản.', 'Tab Cosmetic: nhận coin hằng ngày rồi mua và mặc món.', 'Tab Lịch sử: mọi coin bạn đã kiếm hoặc tiêu.']), page: 'shop' },
    { id: 'profile', g: 'social', ico: '☰', n: B('Profile', 'Hồ sơ'),
      d: B('How your friends see you: display name, pronouns, status, bio, accent color, banner and avatar.', 'Cách bạn bè thấy bạn: tên hiển thị, đại từ, trạng thái, giới thiệu, màu nhấn, banner và avatar.'),
      s: B(['Fill in the fields you like.', 'Press Save profile. It is shared through your Glory Social server.'], ['Điền các mục bạn muốn.', 'Bấm Lưu hồ sơ. Hồ sơ được chia sẻ qua máy chủ Glory Social.']), page: 'profile' },
    { id: 'shots', g: 'system', ico: '▨', n: B('Screenshots and folders', 'Ảnh chụp và thư mục'),
      d: B('Browse the screenshots you took in game and open any game folder.', 'Xem ảnh bạn chụp trong game và mở bất kỳ thư mục game nào.'),
      s: B(['Press F2 in game to take a screenshot.', 'Screenshots: pick a picture to copy it, show it in its folder or delete it.', 'Folders: each version keeps its own mods, worlds and screenshots. Open any of them in one click.'], ['Bấm F2 trong game để chụp ảnh.', 'Ảnh chụp: chọn ảnh để sao chép, mở trong thư mục hoặc xóa.', 'Thư mục: mỗi phiên bản có mod, thế giới và ảnh chụp riêng. Mở bất kỳ thư mục nào chỉ một cú bấm.']), page: 'shots' },
    { id: 'settings', g: 'system', ico: '⚙', n: B('Settings', 'Cài đặt'),
      d: B('Memory, Java flags, language, layout, wallpaper (picture or video) and optional performance mods.', 'Bộ nhớ, tham số Java, ngôn ngữ, bố cục, hình nền (ảnh hoặc video) và các mod tăng hiệu năng tùy chọn.'),
      s: B(['RAM: leave at least 2 GB free for Windows. The bar turns red when it is too high.', 'Layout: switch between the layouts. Wallpaper: pick a picture or video for the background.', 'Weak PC? Turn on the performance mods and choose a lighter Java preset.'],
           ['RAM: chừa ít nhất 2 GB cho Windows. Thanh chuyển đỏ khi cấp quá nhiều.', 'Bố cục: đổi giữa các bố cục. Hình nền: chọn ảnh hoặc video làm nền.', 'Máy yếu? Bật các mod tăng hiệu năng và chọn preset Java nhẹ hơn.']), page: 'settings' },
    { id: 'lite', g: 'system', ico: '☾', n: B('Light mode', 'Chế độ nhẹ'),
      d: B('Glory goes quiet by itself when it is hidden or another Java game is running.', 'Glory tự "nằm im" khi bị che hoặc khi có game Java khác đang chạy.'),
      s: B(['Nothing to set up. Video, music and animations pause and come back on their own.'], ['Không cần cài đặt. Video, nhạc và hiệu ứng tự dừng rồi tự chạy lại.']) },
    { id: 'keys', g: 'system', ico: '⌨', n: B('All keyboard shortcuts', 'Tất cả phím tắt'),
      d: B('Quick keys used in the drawing tabs.', 'Các phím tắt dùng trong những tab vẽ.'),
      s: B(['Press Ctrl+Z in Skins, Capes, Texture, Menu or Cosmetics to undo, and Ctrl+Y or Ctrl+Shift+Z to redo.', 'Keys do not fire while you are typing in a text box.'], ['Bấm Ctrl+Z trong Skin, Cape, Texture, Menu hay Cosmetic để hoàn tác, Ctrl+Y hoặc Ctrl+Shift+Z để làm lại.', 'Phím tắt không chạy khi bạn đang gõ trong ô nhập.']),
      k: [['Ctrl+Z', B('Undo', 'Hoàn tác')], ['Ctrl+Y', B('Redo', 'Làm lại')], ['Ctrl+Shift+Z', B('Redo', 'Làm lại')], ['Esc', B('Close a window or leave a tool', 'Đóng cửa sổ hoặc thoát công cụ')]] },
    { id: 'studio', g: 'system', ico: '✧', n: B('Studio', 'Studio'),
      d: B('Design the launcher your way: move the layout, add pictures, text, shapes with a label, clocks and countdowns, set wallpapers, and make the colours follow the wallpaper or the time of day.', 'Tự thiết kế launcher theo ý bạn: dời bố cục, thêm hình, chữ, shape có chữ, đồng hồ và đếm ngược, đặt hình nền, và cho màu đổi theo hình nền hoặc theo giờ.'),
      s: B(['Open System > Studio (the sparkle icon on the left bar).', 'Pick a tab: Layout, Decorations, Wallpaper, Effects, Colors or Presets. Press Edit on screen to drag things directly.', 'Decorations can be clickable (open a page, a link, copy text or press Play) and can show only at certain hours.', 'Save your look under a name in Presets, or pick the Lunar preset for a quick start.', 'Quick switches (colour follows the wallpaper, colour by time of day, effects, sounds) are also in Settings > Studio.'],
           ['Mở Hệ thống > Studio (icon lấp lánh ở thanh bên trái).', 'Chọn tab: Bố cục, Trang trí, Hình nền, Hiệu ứng, Màu sắc hoặc Mẫu có sẵn. Bấm Chỉnh trên màn hình để kéo thả trực tiếp.', 'Trang trí có thể bấm được (mở trang, mở link, sao chép chữ hoặc bấm Chơi) và chỉ hiện trong khung giờ bạn đặt.', 'Lưu giao diện theo tên ở Mẫu có sẵn, hoặc chọn mẫu Lunar để bắt đầu nhanh.', 'Các công tắc nhanh (màu theo hình nền, màu theo giờ, hiệu ứng, âm thanh) cũng có ở Cài đặt > Studio.']), page: 'studio' },
    { id: 'tools', g: 'system', ico: '⌕', n: B('Quick search, shortcuts and backup', 'Tìm nhanh, phím tắt và sao lưu'),
      d: B('Ctrl+K opens a search for any page or action. Settings > Tools also has a break reminder, usage stats and settings backup.', 'Ctrl+K mở ô tìm mọi trang và hành động. Cài đặt > Tiện ích còn có nhắc nghỉ, thống kê sử dụng và sao lưu cài đặt.'),
      s: B(['Press Ctrl+K, type a page or action (accents are optional), then Enter.', 'Alt+1 to Alt+9 jump to menu items, Alt+P starts the game, Alt+S opens Studio, F1 lists shortcuts.', 'Settings > Tools: turn on the break reminder, see your time in the launcher, export or import a backup file. Account logins are not included.'],
           ['Bấm Ctrl+K, gõ tên trang hoặc hành động (không dấu cũng được) rồi Enter.', 'Alt+1 đến Alt+9 nhảy tới mục menu, Alt+P bắt đầu chơi, Alt+S mở Studio, F1 xem danh sách phím tắt.', 'Cài đặt > Tiện ích: bật nhắc nghỉ, xem thời gian dùng launcher, xuất hoặc nhập file sao lưu. Đăng nhập tài khoản không nằm trong bản sao lưu.']),
      k: [['Ctrl + K', B('Quick search', 'Tìm nhanh')], ['Alt + 1 … 9', B('Jump to menu item', 'Nhảy tới mục menu')], ['Alt + P', B('Start the game', 'Bắt đầu chơi')], ['Alt + S', B('Open Studio', 'Mở Studio')], ['F1', B('Shortcut list', 'Danh sách phím tắt')]] },
    { id: 'support', g: 'start', ico: '☎', n: B('Support and Discord', 'Hỗ trợ và Discord'),
      d: B('Found a bug, need a Premium key, or want to suggest something? Everything goes through the Glory Discord.', 'Gặp lỗi, cần key Premium hoặc muốn góp ý? Mọi thứ đều qua Discord Glory.'),
      s: B(['Press the Discord button below to join.', 'Bug: post in the support channel with your launcher version and game log. Credits > About has a button to copy this info.', 'Premium key: open a ticket in #support, pay, and you get a key to activate in Accounts.'],
           ['Bấm nút Discord bên dưới để vào.', 'Báo lỗi: đăng ở kênh hỗ trợ kèm phiên bản launcher và log game. Credit > Thông tin có nút sao chép thông tin này.', 'Key Premium: tạo ticket ở #support, thanh toán, bạn nhận key để kích hoạt ở trang Tài khoản.']), dc: true },
  ];
  I18N.extend('en', { 'hp.btn': 'Help', 'hp.title': 'Help', 'hp.sub': 'What every feature does and how to use it.', 'hp.search': 'Search features…', 'hp.what': 'What it does', 'hp.how': 'How to use it', 'hp.keys': 'Shortcuts', 'hp.go': 'Open this page', 'hp.none': 'Nothing matches "{q}".' });
  I18N.extend('vi', { 'hp.btn': 'Trợ giúp', 'hp.title': 'Trợ giúp', 'hp.sub': 'Mọi tính năng làm được gì và dùng ra sao.', 'hp.search': 'Tìm tính năng…', 'hp.what': 'Tác dụng', 'hp.how': 'Cách dùng', 'hp.keys': 'Phím tắt', 'hp.go': 'Mở trang này', 'hp.none': 'Không có kết quả cho "{q}".' });

  const DISCORD = 'https://discord.gg/cvyqQnkPuJ';
  I18N.extend('en', { 'hp.dc': 'Join the Glory Discord', 'hp.dcc': 'Copy invite link', 'hp.dcok': 'Link copied!' });
  I18N.extend('vi', { 'hp.dc': 'Vào Discord Glory', 'hp.dcc': 'Sao chép link mời', 'hp.dcok': 'Đã sao chép link!' });
  const openDiscord = () => { let ok = false; try { ok = window.glory && glory.extOpen ? glory.extOpen(DISCORD) : false; } catch (e) { ok = false; } Promise.resolve(ok).then((r) => { if (r === false || r == null) { try { window.open(DISCORD); } catch (e) { /* blocked */ } } }); };
  const copyDiscord = (b) => { try { navigator.clipboard.writeText(DISCORD); const o = b.textContent; b.textContent = tr('hp.dcok'); setTimeout(() => { b.textContent = tr('hp.dcc'); }, 1400); } catch (e) { /* no clipboard */ } };
  const modal = el('div', 'hp-modal'); modal.hidden = true;
  const dlg = el('div', 'hp-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'hp-h');
  const x = el('button', 'hp-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
  const side = el('nav', 'hp-side'), head = el('div', 'hp-sh'), h = el('h2', '', ''); h.id = 'hp-h'; const sub = el('p'); head.append(h, sub);
  const q = el('input', 'hp-q'); q.type = 'search'; q.autocomplete = 'off'; const list = el('div', 'hp-list'); const dcw = el('div', 'hp-dcw'), dcb = el('button', 'solid hp-dc'), dcc = el('button', 'hp-dcc'); dcb.type = dcc.type = 'button'; dcb.onclick = openDiscord; dcc.onclick = () => copyDiscord(dcc); dcw.append(dcb, dcc); side.append(head, q, list, dcw);
  const body = el('div', 'hp-body'); dlg.append(x, side, body); modal.append(dlg); document.body.append(modal);
  let cur = 'first', last = null, closing = 0;

  const match = (t, s) => !s || (t.n.en + ' ' + t.n.vi + ' ' + t.d.en + ' ' + t.d.vi + ' ' + t.s.en.join(' ') + ' ' + t.s.vi.join(' ')).toLowerCase().includes(s);
  function paintList() {
    const lg = L(), s = q.value.trim().toLowerCase(); list.replaceChildren(); let n = 0, first = null;
    for (const g of Object.keys(GROUPS)) {
      const items = T.filter((t) => t.g === g && match(t, s)); if (!items.length) continue;
      list.append(el('div', 'hp-g', GROUPS[g][lg]));
      for (const t of items) { n++; first = first || t; const b = el('button', 'hp-i' + (t.id === cur ? ' on' : '')); b.type = 'button'; b.append(el('i', '', t.ico), el('span', '', t.n[lg])); b.onclick = () => { cur = t.id; paintList(); paintBody(); }; list.append(b); }
    }
    if (!n) list.append(el('p', 'hp-none', tr('hp.none', { q: q.value.trim() })));
    if (first && !T.find((t) => t.id === cur && match(t, s))) { cur = first.id; paintList(); paintBody(); }
  }
  function paintBody() {
    const t = T.find((z) => z.id === cur); body.replaceChildren(); if (!t) return; const lg = L();
    const art = el('article', 'hp-art');
    const hd = el('header'); hd.append(el('i', 'hp-ico', t.ico)); const tt = el('div'); tt.append(el('small', '', GROUPS[t.g][lg]), el('h3', '', t.n[lg])); hd.append(tt); art.append(hd);
    const w = el('section'); w.append(el('h4', '', tr('hp.what')), el('p', '', t.d[lg])); art.append(w);
    const hw = el('section'); hw.append(el('h4', '', tr('hp.how'))); const ol = el('ol'); t.s[lg].forEach((s) => ol.append(el('li', '', s))); hw.append(ol); art.append(hw);
    if (t.k) { const ks = el('section'); ks.append(el('h4', '', tr('hp.keys'))); const dl = el('dl', 'hp-keys'); t.k.forEach(([k, d]) => { const dt = el('dt'); k.split(' ').forEach((p) => (p === '/' || p === '+' || p === ',' ? dt.append(el('span', 'hp-sep', p)) : dt.append(el('kbd', '', p)))); dl.append(dt, el('dd', '', d[lg])); }); ks.append(dl); art.append(ks); }
    if (t.dc) { const d1 = el('button', 'solid hp-go', tr('hp.dc')); d1.type = 'button'; d1.onclick = openDiscord; art.append(d1); }
    if (t.page) { const go1 = el('button', 'solid hp-go', tr('hp.go')); go1.type = 'button'; go1.onclick = () => { close(); go(t.page); }; art.append(go1); }
    body.append(art); body.scrollTop = 0;
  }
  const labels = () => { h.textContent = tr('hp.title'); sub.textContent = tr('hp.sub'); q.placeholder = tr('hp.search'); dcb.textContent = tr('hp.dc'); dcc.textContent = tr('hp.dcc'); q.setAttribute('aria-label', tr('hp.search')); open.title = tr('hp.btn'); open.setAttribute('aria-label', tr('hp.btn')); };
  const esc = (e) => { if (e.key === 'Escape') close(); };
  function show(id) {
    clearTimeout(closing); modal.classList.remove('out'); last = document.activeElement; modal.hidden = false; open.classList.add('on'); document.addEventListener('keydown', esc);
    if (id) cur = id; q.value = ''; labels(); paintList(); paintBody(); setTimeout(() => q.focus(), 30);
  }
  function close() {
    if (modal.hidden) return; modal.classList.add('out'); open.classList.remove('on'); document.removeEventListener('keydown', esc);
    closing = setTimeout(() => { modal.hidden = true; modal.classList.remove('out'); if (last && last.focus) last.focus(); }, 170);
  }
  open.onclick = () => (modal.hidden || modal.classList.contains('out') ? show() : close());
  x.onclick = close; modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
  q.oninput = paintList; labels();
  langHooks.push(() => { labels(); if (!modal.hidden) { paintList(); paintBody(); } });
  window.gloryHelp = show;
})();
