# MASTER_PLAN

## 1. Metadata & Overview

- **Mã dự án:** PRODUCTS-2026
- **Tên:** Auto-Updating Product Showcase (`meomuc/products`)
- **Trạng thái:** Đang chạy tại <https://meomuc.github.io/products/> (24/12/2026)
- **Tầm nhìn:** Một website tự cập nhật link tải, changelog và số liệu cho mọi sản phẩm.
- **Nỗi đau:** Ra phiên bản mới phải sửa link và viết bài bằng tay; không biết sản phẩm nào được quan tâm.

## 2. Tech Stack & Architecture

- Astro + TypeScript strict, Zod, CSS với design tokens, Lucide.
- Vitest, Playwright, axe-core.
- GitHub Pages + Actions (base `/products/`). Release ở repo từng sản phẩm. GoatCounter.

| Thư mục | Vai trò |
|---|---|
| `src/content/` | Sản phẩm, bài cập nhật, cấu hình quyên góp |
| `src/` | Trang, component, logic (`lib/`) |
| `scripts/` | Số liệu, đóng gói, đăng bài, cài đặt, smoke (có test) |
| `.claude/` | Agent, 3 skill, luật quyền |
| `design-system/` | Nguồn token duy nhất |

Quyết định khác spec: [ADR 0001](docs/adr/0001-mot-bo-doc-noi-dung-va-packager-khong-phat-hanh.md).

## 3. Phased Roadmap

### Phase 1: MVP
- [x] 01 Trang MewBook lên GitHub Pages
- [ ] 02 Chặn nội dung lỗi và rò rỉ (CI xanh; `eslint.config.js` còn rỗng nên lint chưa kiểm gì)
- [x] 03 Nút tải MewBook
- [ ] 04 Design system và trang sản phẩm (đã lên site; chờ chủ repo xem ảnh chụp)
- [x] 05 Lưới sản phẩm, lọc, ẩn/hiện
- [ ] 06 Mời tác giả ly cà phê (mã xong; chờ ảnh QR, tên người nhận, quét xác nhận)
- [ ] 07 Lượt truy cập và bảng xếp hạng (mã xong; chờ tài khoản GoatCounter và thử API thật)

### Phase 2: Expansion
- [x] 08 Đóng gói và phát hành
- [ ] 09 Lịch Âm Dương lên site (chưa làm; cần xác nhận tạo repo và release)
- [ ] 10 Đăng bài kèm changelog và media (bài MewBook 1.4.0 đã lên site; chờ chủ repo đọc lại)
- [ ] 11 Agent điều phối, skill thiết kế, cài toàn cục (mã xong; chờ đồng ý ghi vào `~/.claude/`)

### Phase 3: Optimization
- [ ] 12 Kiểm tra sau deploy và nghiệm thu (smoke trên site thật xanh; chờ checklist `docs/nghiem-thu.md`)

## 4. Current Active Focus

Chờ chủ repo: sửa `eslint.config.js`, duyệt giao diện và bài viết, đặt QR và GoatCounter. Tiếp theo là ticket 09.

## 5. Progress Log

* [24/12/2026 - 22:07] | Phase: MVP | Status: Site đã deploy
  - Hoàn thành: push lần đầu, bật Pages; job build, deploy và smoke xanh.
  - Tiếp theo: ticket 09.

* [24/12/2026 - 21:59] | Phase: 1-3 | Status: Ticket 01-08 và 10-12 đã viết mã
  - Hoàn thành: site, số liệu, đóng gói, đăng bài, agent và smoke; 134 test và 11 test trình duyệt xanh trên máy.
  - Tiếp theo: push lần đầu, bật Pages, ticket 09.
* [24/12/2026 - 19:03] | Phase: Đặc tả | Status: Spec bản 2 được duyệt
  - Hoàn thành: chốt kiến trúc, schema, kế hoạch kiểm thử.
  - Tiếp theo: chia ticket.

## 6. Out of Scope (Non-Goals)

Cổng thanh toán, đăng nhập, bình luận, CMS giao diện web, đa ngôn ngữ, tìm kiếm toàn văn, ký mã, xếp hạng theo khoảng thời gian, sửa site `meomuc.github.io`, công khai mã nguồn Lịch Âm Dương.

## 7. Global Acceptance Criteria

- **Phase 1:** MewBook hiển thị ở `/products/` với link tải và số liệu tự cập nhật; bố cục đúng ở 375px và 1440px; axe-core không lỗi serious/critical; coverage ≥ 80% (≥ 85% cho số liệu và xếp hạng).
- **Phase 2:** Hai sản phẩm lên site; phát hành có dry-run và xác nhận; agent gọi được từ thư mục dự án khác.
- **Phase 3:** Smoke sau deploy xanh; checklist chấp nhận thủ công đạt.
