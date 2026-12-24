# products

Trang giới thiệu phần mềm của `meomuc`: <https://meomuc.github.io/products/>

Link tải, phiên bản và lượt tải lấy tự động từ GitHub Releases của repo từng sản phẩm.

## Chạy trên máy

Cần Node 24 trở lên.

```bash
npm ci
npm run dev            # xem khi đang sửa
npm run build          # thu thập số liệu rồi build ra dist/
npm run typecheck
npm run lint
npm run test:coverage
```

`npm run build` gọi GitHub API. Đặt `GITHUB_TOKEN` nếu bị giới hạn 60 lần/giờ.

## Nội dung

| Việc | File |
|---|---|
| Sản phẩm | `src/content/products/<slug>.md` |
| Bài cập nhật | `src/content/updates/<slug>/<version>.md` |
| Ảnh, video | `public/media/<slug>/` (ảnh ≤ 500 KB, video ≤ 10 MB) |
| Cấu hình site | `src/config/site.ts` |

Sai schema, có HTML thô, link không phải `https` hoặc thiếu `alt` thì build đỏ.

`status: hidden` chỉ ẩn khỏi website. File nội dung và release vẫn công khai.

## Đo lượt truy cập (GoatCounter)

1. Tạo tài khoản tại <https://www.goatcounter.com>, lấy mã site (phần trước `.goatcounter.com`).
2. Đặt `GOATCOUNTER_CODE` trong `src/config/site.ts`.
3. Tạo API token **chỉ có quyền đọc số liệu** (menu tên người dùng → API), rồi tự nhập vào GitHub:
   **Settings → Secrets and variables → Actions → `GOATCOUNTER_API_TOKEN`**.

Chưa cấu hình thì trang ghi "Chưa có dữ liệu". GoatCounter lỗi thì build dùng số của bản đang chạy.

## Mã QR quyên góp

Chỉ chủ repo làm bước này. Chép ảnh vào `public/donate/qr.png`, **tự quét để xác nhận đúng tài khoản**, rồi điền
`src/content/donate.json`:

```bash
node -e "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync('public/donate/qr.png')).digest('hex'))"
```

```json
{ "recipient": "Tên người nhận muốn hiển thị", "qrSha256": "<mã vừa in ra>" }
```

Ảnh đổi mà mã băm không đổi thì build đỏ.

## Deploy

GitHub Actions build và deploy khi push vào `main`, theo lịch 6 giờ một lần, hoặc khi chạy tay:

```bash
gh workflow run deploy.yml
```

Lần đầu: trong **Settings → Pages**, chọn **Source: GitHub Actions**.

GitHub tự tắt lịch của repo Public sau 60 ngày không có hoạt động. Bật lại ở tab **Actions**, chọn workflow rồi bấm
**Enable workflow**, hoặc:

```bash
gh workflow enable deploy.yml
```
