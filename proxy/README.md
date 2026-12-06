# Proxy CurseForge (Cloudflare Workers, miễn phí)

Mục đích: API key CurseForge nằm trên máy chủ của bạn, không còn nằm trong app (ai mở `app.asar` cũng không lấy được).

## Cài đặt (làm trên web, không cần cài gì)
1. Vào https://dash.cloudflare.com, đăng ký tài khoản miễn phí.
2. Menu **Workers & Pages** → **Create** → **Create Worker** → đặt tên `glory-proxy` → **Deploy**.
3. Bấm **Edit code**, xoá hết code mẫu, dán toàn bộ nội dung file `worker.js` vào, bấm **Deploy**.
4. Quay lại trang worker → **Settings** → **Variables and Secrets** → **Add** → loại **Secret**, tên `CF_KEY`, giá trị là API key CurseForge của bạn (lấy ở https://console.curseforge.com) → **Deploy**.
5. Copy địa chỉ worker, dạng `https://glory-proxy.<tên-bạn>.workers.dev`. Mở địa chỉ đó thêm `/health` trên trình duyệt, thấy `{"ok":true}` là chạy.
6. Mở `apikeys.js` trong launcher, dán địa chỉ đó vào `PROXY_URL`, **để trống `CURSEFORGE_KEY`**. Build lại và phát hành.

## Gói miễn phí đủ không?
Gói free của Cloudflare Workers cho 100.000 request/ngày, đủ cho hàng nghìn người chơi vì kết quả tìm kiếm được cache 60 giây.

## Lưu ý bảo mật
- Worker chỉ cho phép đúng các đường dẫn launcher cần và không bao giờ trả key về. Người ngoài vẫn có thể gọi proxy của bạn (địa chỉ nằm trong app), nhưng chỉ làm được những việc tìm/tải mod như launcher, có giới hạn tốc độ theo IP.
- Muốn chặt hơn: bật **Rate Limiting** hoặc **WAF** của Cloudflare cho worker.
- Modrinth không cần key (key chỉ là tuỳ chọn), nên app gọi thẳng Modrinth. Microsoft Client ID vốn công khai, không có "secret" nên không cần giấu.

## Modrinth (tùy chọn)
Thêm Secret `MR_KEY` = token Modrinth của bạn (Settings > Personal access tokens, không cần chọn quyền nào). Launcher sẽ gọi Modrinth qua `/mr/...` của worker nên token không nằm trong app. Không đặt MR_KEY thì worker gọi Modrinth không key, vẫn chạy.
