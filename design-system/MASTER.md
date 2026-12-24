# Design system: Products Showcase

Nguồn token duy nhất. CSS chỉ dùng biến khai báo ở đây (`src/styles/global.css`). Trang nào cần khác thì ghi phần khác
biệt vào `design-system/pages/<trang>.md`.

## Hướng

Ấm, như một hiệu sách: giấy, mực, một khối màu mật cho sản phẩm chính, một màu nhấn đất nung. Người đọc là người dùng
phổ thông đến để tải phần mềm về dùng, nên tên sản phẩm và nút tải phải thấy ngay ở màn hình đầu.

## Màu

| Token | Giá trị | Dùng cho | Tương phản |
|---|---|---|---|
| `--color-bg` | `#fdfaf4` | Nền trang | |
| `--color-surface` | `#fffdf8` | Nút phụ, khối quyên góp | |
| `--color-honey` | `#f4e4bd` | Khối sản phẩm nổi bật | |
| `--color-text` | `#221d16` | Chữ chính, nền chân trang | trên 13:1 |
| `--color-muted` | `#574c3d` | Chữ phụ | trên 6:1, kể cả trên màu mật |
| `--color-border` | `#e2d6bd` | Đường kẻ, viền | chỉ trang trí |
| `--color-accent` | `#9c3a12` | Link, nút chính, nút lọc đang chọn | trên 5:1 |
| `--color-accent-strong` | `#7a2c0c` | Hover, active | |
| `--color-on-accent` | `#fffdf8` | Chữ trên nút chính | |
| `--color-focus` | `#221d16` | Viền focus bàn phím | trên 13:1 |

Chỉ có giao diện sáng (`color-scheme: light`). Một màu nhấn duy nhất.

## Chữ

| Vai trò | Font | Cỡ |
|---|---|---|
| Tiêu đề | Source Serif 4, 600 | h1 `clamp(2rem, 1.4rem + 2.6vw, 3.5rem)`, tên sản phẩm nổi bật `clamp(2.5rem, 1.5rem + 4vw, 5rem)`, h2 `1.75rem`, h3 `1.125rem` |
| Nội dung | Be Vietnam Pro, 400 và 600 | `1rem`, dòng `1.65`; dẫn đề `1.1875rem` |
| Mã | `ui-monospace, Consolas, monospace` | `0.8125rem` |

Cả hai font tự phục vụ qua `@fontsource` (đủ dấu tiếng Việt, không gọi máy chủ bên thứ ba).

## Lưới và khoảng cách

Lưới 8pt: `--space-1` 4px, `--space-2` 8px, `--space-3` 16px, `--space-4` 24px, `--space-5` 32px, `--space-6` 48px,
`--space-7` 64px, `--space-8` 96px (giữa các mục lớn). Khung trang tối đa `72rem`, cột chữ tối đa `42rem`.
Bo góc `8px` cho nút, `16px` cho khối nổi bật.

## Thành phần

- **Nút chính:** nền accent, cao tối thiểu 52px, mỗi khối chỉ một nút. Trên điện thoại rộng hết khối.
- **Nút phụ:** viền `--color-border`, chữ `--color-text`, cao tối thiểu 44px.
- **Sản phẩm đầu danh sách:** khối màu mật, chữ và nút bên trái, ảnh lớn bên phải; trên điện thoại chữ và nút đứng trên ảnh.
- **Sản phẩm còn lại:** hàng ngang ngăn bằng đường kẻ, ảnh nhỏ, không đóng khung.
- **Sản phẩm đã phát hành** đứng trước sản phẩm chưa phát hành.
- **Icon:** Lucide, 20px, luôn đi kèm chữ; icon trang trí đặt `aria-hidden`.
- **Trạng thái:** rỗng ("Chưa có sản phẩm nào"), chưa có số liệu ("Chưa có dữ liệu"), chưa phát hành
  ("Sắp phát hành"). Trang tĩnh nên không có trạng thái tải.

## Cấm

Gradient tím xanh, bóng phát sáng, chấm trạng thái trang trí, ba cột thẻ icon giống hệt nhau, hiệu ứng cuộn và
parallax, chữ xám nhạt, chữ in hoa nhỏ làm nhãn mục.
