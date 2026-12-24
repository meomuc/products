# Auto-Updating Product Showcase

Trang tĩnh giới thiệu sản phẩm trên GitHub Pages. Repo là **Public**: `meomuc/products`, chạy dưới base `/products/`.
Mỗi sản phẩm phát hành ở repo riêng. Mã nguồn Lịch Âm Dương là mã đóng, không đưa lên GitHub.
File QR quyên góp và mã băm ghim của nó chỉ người dùng được đổi.
Đặc tả: `.scratch/specs/LANDING_PAGE_SYSTEM_SPEC.md` (đã duyệt, chưa có mã nguồn). Kế hoạch: `MASTER_PLAN.md`.

## Quy chuẩn dự án

- Mọi thứ commit vào repo đều công khai: không secrets, không ghi chú nội bộ, không dữ liệu cá nhân.
- `status: hidden` chỉ ẩn khỏi website. Mã nguồn bài viết và file release vẫn công khai.
- Link tải và số lượt tải luôn lấy từ GitHub Releases API, không gõ tay.
- Release đã phát hành là bất biến: không ghi đè hay xóa asset, vì số lượt tải sẽ mất.
- `git push`, `gh release create` và mọi thao tác xóa cần người dùng xác nhận.
- Logic xác định (đóng gói, kiểm tra, thu thập số liệu) nằm trong script có test. Skill chỉ điều phối script.
- UI: đọc `design-system/MASTER.md` trước khi viết CSS, dùng Lucide Icons, kiểm tra ở 375px và 1440px.

## Agent skills

### Issue tracker

Spec và ticket lưu bằng file markdown trong `.scratch/`. Xem `docs/agents/issue-tracker.md`.

### Triage labels

Dùng 5 nhãn mặc định. Xem `docs/agents/triage-labels.md`.

### Domain docs

Single-context: một `GLOSSARY.md` và `docs/adr/` ở gốc dự án. Xem `docs/agents/domain.md`.
