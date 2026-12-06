(() => {
  const I = typeof I18N !== 'undefined' ? I18N : require('./i18n.js');
  I.extend('en', {
    'mw.title': 'Menu wallpaper',
    'mw.videoClip': 'Saved. Video wallpapers use the first {s} seconds, about 10 pictures per second, without sound. For a full-length video with sound and 4K, use Background in the in-game Glory menu.',
    'mw.e.video': 'This video could not be read. Try an H.264 mp4.',
    'mw.hint': 'A picture, an animated GIF / WebP or a short video (mp4) drawn over the panorama behind your menu in the game. Works on Fabric 1.20 to 1.21.5 (the Glory Menu mod is added for you).',
    'mw.upload': 'Upload wallpaper', 'mw.change': 'Change wallpaper', 'mw.remove': 'Remove', 'mw.on': 'Use it in the game',
    'mw.none': 'No wallpaper', 'mw.fit': 'Fit', 'mw.fit.cover': 'Fill screen', 'mw.fit.contain': 'Show all', 'mw.fit.stretch': 'Stretch',
    'mw.dim': 'Darken', 'mw.speed': 'Speed',
    'mw.info': '{w}×{h} · {n} frame(s) · {s} s · about {mb} MB of video memory',
    'mw.reading': 'Reading the picture…', 'mw.saving': 'Saving frame {i} of {n}…',
    'mw.saved': 'Wallpaper saved. It shows the next time you press Play.', 'mw.removed': 'Wallpaper removed.',
    'mw.trimmed': 'Saved. The animation had {a} frames, so {b} were kept and the timing is the same.',
    'mw.noAnim': 'This computer cannot read animations here, so only the first picture was used.',
    'mw.e.fail': 'The wallpaper could not be saved. Try another picture.', 'mw.e.png': 'That picture could not be used.',
    'mw.e.bgbig': 'This animation is too big. Use a shorter or smaller one.', 'mw.e.bgseq': 'The upload was interrupted. Try again.', 'mw.e.nobg': 'There is no wallpaper yet.', 'mw.e.file': 'Invalid picture.'
  });
  I.extend('vi', {
    'mw.title': 'Hình nền menu',
    'mw.videoClip': 'Đã lưu. Video làm hình nền dùng {s} giây đầu, khoảng 10 hình mỗi giây, không có tiếng. Muốn video đủ độ dài, có tiếng và 4K thì dùng mục Background trong menu Glory ở trong game.',
    'mw.e.video': 'Không đọc được video này. Thử file mp4 H.264.',
    'mw.hint': 'Một bức ảnh, ảnh động GIF / WebP hoặc video ngắn (mp4) đè lên panorama phía sau menu trong game. Chạy trên Fabric 1.20 đến 1.21.5 (mod Glory Menu được thêm tự động).',
    'mw.upload': 'Tải hình nền lên', 'mw.change': 'Đổi hình nền', 'mw.remove': 'Xóa', 'mw.on': 'Dùng trong game',
    'mw.none': 'Chưa có hình nền', 'mw.fit': 'Cách lấp', 'mw.fit.cover': 'Phủ kín màn hình', 'mw.fit.contain': 'Hiện cả ảnh', 'mw.fit.stretch': 'Kéo giãn',
    'mw.dim': 'Làm tối', 'mw.speed': 'Tốc độ',
    'mw.info': '{w}×{h} · {n} khung · {s} giây · khoảng {mb} MB bộ nhớ đồ họa',
    'mw.reading': 'Đang đọc ảnh…', 'mw.saving': 'Đang lưu khung {i}/{n}…',
    'mw.saved': 'Đã lưu hình nền. Lần bấm Chơi tới sẽ thấy.', 'mw.removed': 'Đã xóa hình nền.',
    'mw.trimmed': 'Đã lưu. Ảnh động có {a} khung nên giữ {b} khung, thời lượng vẫn như cũ.',
    'mw.noAnim': 'Máy này chưa đọc được ảnh động ở đây nên chỉ dùng ảnh đầu tiên.',
    'mw.e.fail': 'Không lưu được hình nền. Hãy thử ảnh khác.', 'mw.e.png': 'Không dùng được ảnh này.',
    'mw.e.bgbig': 'Ảnh động này quá nặng. Hãy dùng ảnh ngắn hơn hoặc nhỏ hơn.', 'mw.e.bgseq': 'Quá trình tải bị gián đoạn. Hãy thử lại.', 'mw.e.nobg': 'Chưa có hình nền.', 'mw.e.file': 'Ảnh không hợp lệ.'
  });
})();
