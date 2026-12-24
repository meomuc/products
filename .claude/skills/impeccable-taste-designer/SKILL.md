---
name: impeccable-taste-designer
description: Quy chuẩn bố cục anti-slop cho bài viết, thẻ sản phẩm và lưới danh mục. Dùng khi tạo hoặc sửa giao diện hay nội dung hiển thị.
allowed-tools: Read, Grep, Glob
---

# Thiết kế không slop

Nguồn token duy nhất: `design-system/MASTER.md` của repo website. Đọc file đó trước khi viết CSS hay sắp bố cục. Không
thêm màu, font, khoảng cách ngoài file.

## Cấm

- Gradient tím tràn lan, bóng phát sáng.
- Chấm trạng thái trang trí.
- Ba cột thẻ icon giống hệt nhau làm bố cục mặc định.
- Chữ xám nhạt trên nền trắng; icon không kèm chữ cho thao tác quan trọng.
- Hiệu ứng cuộn, parallax, chuyển động không giúp hiểu nội dung.

## Bài viết

- Tagline một câu, tối đa 120 ký tự, nói phần mềm làm gì. Không tính từ quảng cáo.
- Điểm chính mỗi ý một câu, bắt đầu bằng thứ người dùng nhận được.
- Ảnh chụp thật, có `alt` mô tả nội dung ảnh.

## Kiểm tra trước khi báo xong

```bash
npm run test:e2e
```

Xem ảnh chụp ở `test-results/screenshots/` (375px và 1440px). Không xem được ảnh thì nói rõ là chưa kiểm tra bằng mắt.
