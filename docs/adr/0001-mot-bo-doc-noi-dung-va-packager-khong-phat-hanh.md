# 0001: Một bộ đọc nội dung dùng chung, và packager không tự phát hành

- Trạng thái: đã áp dụng, chờ chủ repo duyệt
- Ngày: 24/12/2026

## Bối cảnh

Spec mục 5.1 chọn Astro Content Collections để kiểm tra schema. Nhưng script thu thập số liệu, đăng bài và đóng gói chạy
ngoài Astro mà vẫn cần đúng nội dung đã kiểm tra. Ticket 08 yêu cầu việc phát hành chỉ xảy ra sau khi được xác nhận.

## Quyết định

1. `src/lib/content.ts` đọc và kiểm tra Markdown bằng schema Zod, dùng chung cho site và mọi script. Không dùng Content
   Collections.
2. Thân bài Markdown được kiểm tra bằng `mdast` và render bằng `micromark` (mặc định thoát HTML thô, bỏ giao thức nguy
   hiểm), không qua bộ render của Astro.
3. `scripts/package-release.ts` chỉ đọc GitHub và in lệnh `gh release create`. Lệnh đó chạy thành một bước riêng, nên
   luật "phải hỏi" trong `.claude/settings.json` bắt được.

## Hệ quả

- Chỉ có một nơi định nghĩa nội dung hợp lệ; lỗi báo đúng file và trường.
- Mất các tiện ích của Content Collections (kiểu sinh tự động, cache nội dung).
- Người phát hành phải chạy thêm một lệnh.
