# MASTER_PLAN

## 1. Metadata & Overview

- **Mã dự án:** PRODUCTS-2026
- **Tên:** Auto-Updating Product Showcase (`meomuc/products`)
- **Trạng thái:** Spec đã duyệt (24/12/2026), chưa có mã nguồn
- **Tầm nhìn:** Một website tự cập nhật link tải, changelog và số liệu cho mọi sản phẩm.
- **Nỗi đau:** Ra phiên bản mới phải sửa link và viết bài bằng tay; không biết sản phẩm nào được quan tâm.

## 2. Tech Stack & Architecture

- Astro + TypeScript strict, Zod, CSS với design tokens, Lucide.
- Vitest, Playwright, axe-core.
- GitHub Pages + Actions (base `/products/`). Release ở repo từng sản phẩm. GoatCounter.

Cấu trúc dự kiến:

| Thư mục | Vai trò |
|---|---|
| `src/content/` | Sản phẩm và bài cập nhật |
| `src/` | Trang và component |
| `scripts/` | Số liệu, đóng gói, đăng bài, cài đặt (có test) |
| `.claude/` | Agent và 3 skill |
| `design-system/` | Nguồn token duy nhất |

## 3. Phased Roadmap

### Phase 1: MVP
- [ ] 01 Trang MewBook lên GitHub Pages
- [ ] 02 Chặn nội dung lỗi và rò rỉ
- [ ] 03 Nút tải MewBook
- [ ] 04 Design system và trang sản phẩm
- [ ] 05 Lưới sản phẩm, lọc, ẩn/hiện
- [ ] 06 Mời tác giả ly cà phê
- [ ] 07 Lượt truy cập và bảng xếp hạng

### Phase 2: Expansion
- [ ] 08 Đóng gói và phát hành
- [ ] 09 Lịch Âm Dương lên site
- [ ] 10 Đăng bài kèm changelog và media
- [ ] 11 Agent điều phối, skill thiết kế, cài toàn cục

### Phase 3: Optimization
- [ ] 12 Kiểm tra sau deploy và nghiệm thu

## 4. Current Active Focus

Phase 1, ticket 01 (chưa bắt đầu). Ticket nằm ở thư mục `.scratch/` cục bộ.

## 5. Progress Log

* [24/12/2026 - 19:03] | Phase: Đặc tả | Status: Spec bản 2 được duyệt
  - Hoàn thành: chốt kiến trúc, schema, kế hoạch kiểm thử.
  - Tiếp theo: chia ticket.

## 6. Out of Scope (Non-Goals)

Cổng thanh toán, đăng nhập, bình luận, CMS giao diện web, đa ngôn ngữ, tìm kiếm toàn văn, ký mã, xếp hạng theo khoảng thời gian, sửa site `meomuc.github.io`, công khai mã nguồn Lịch Âm Dương.

## 7. Global Acceptance Criteria

- **Phase 1:** MewBook hiển thị ở `/products/` với link tải và số liệu tự cập nhật; bố cục đúng ở 375px và 1440px; axe-core không lỗi serious/critical; coverage ≥ 80% (≥ 85% cho số liệu và xếp hạng).
- **Phase 2:** Hai sản phẩm lên site; phát hành có dry-run và xác nhận; agent gọi được từ thư mục dự án khác.
- **Phase 3:** Smoke sau deploy xanh; checklist chấp nhận thủ công đạt.
