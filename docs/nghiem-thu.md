# Nghiệm thu trước khi công bố

Chủ repo tự làm và đánh dấu (spec mục 8.5).

- [ ] Quét mã QR bằng điện thoại, đúng người nhận và đúng thông tin chấp nhận công khai.
- [ ] Tải và cài thật MewBook, so SHA-256 với trang.
- [ ] Tải và cài thật Lịch Âm Dương, so SHA-256 với trang.
- [ ] Xem site trên một điện thoại thật.
- [ ] Duyệt từng ảnh chụp màn hình trong `public/media/`.
- [ ] Đọc từng bài trong `src/content/updates/`.
- [ ] Từ thư mục dự án Lịch Âm Dương, gọi `global-content-orchestrator` và chạy hết một lượt dry-run.
- [ ] Bật bảo vệ nhánh `main` chống force-push và bật 2FA cho tài khoản GitHub.

Kiểm tra site thật bằng máy (chạy tự động sau mỗi lần deploy):

```bash
node scripts/smoke.ts
```
