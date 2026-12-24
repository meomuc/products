# Design system: Products Showcase

Nguồn token duy nhất. CSS chỉ dùng biến khai báo ở đây (`src/styles/global.css`). Trang nào cần khác thì ghi phần khác
biệt vào `design-system/pages/<trang>.md`.

## Hướng

Trang biên tập yên tĩnh: giấy, mực, một màu nhấn. Người đọc đến để biết phần mềm làm gì rồi tải về. Ảnh chụp và chữ
là nội dung chính, không trang trí.

## Màu

| Token | Giá trị | Dùng cho | Tương phản |
|---|---|---|---|
| `--color-bg` | `#fbfaf7` | Nền trang | |
| `--color-surface` | `#ffffff` | Khối tải về, thẻ | |
| `--color-text` | `#1c1b19` | Chữ chính | trên 15:1 |
| `--color-muted` | `#55524c` | Chữ phụ | trên 7:1 |
| `--color-border` | `#dcd8cf` | Đường kẻ, viền | chỉ trang trí |
| `--color-accent` | `#0b5c4a` | Link, nút chính | trên 7:1, kể cả với chữ trắng |
| `--color-accent-strong` | `#08473a` | Hover, active | |
| `--color-on-accent` | `#ffffff` | Chữ trên nút chính | |
| `--color-focus` | `#b45309` | Viền focus bàn phím | trên 4,5:1 |

Chỉ có giao diện sáng (`color-scheme: light`).

## Chữ

| Vai trò | Font | Cỡ |
|---|---|---|
| Tiêu đề | Source Serif 4, 600 | h1 `clamp(2rem, 1.5rem + 2vw, 3rem)`, h2 `1.5rem`, h3 `1.125rem` |
| Nội dung | Be Vietnam Pro, 400 và 600 | `1rem`, dòng `1.6` |
| Mã | `ui-monospace, Consolas, monospace` | `0.875rem` |

Cả hai font tự phục vụ qua `@fontsource` (đủ dấu tiếng Việt, không gọi máy chủ bên thứ ba).

## Lưới và khoảng cách

Lưới 8pt: `--space-1` 4px, `--space-2` 8px, `--space-3` 16px, `--space-4` 24px, `--space-5` 32px, `--space-6` 48px,
`--space-7` 64px. Khung trang tối đa `68rem`, cột chữ tối đa `42rem`. Bo góc `6px`.

## Thành phần

- **Nút chính:** nền accent, cao tối thiểu 44px, mỗi khối chỉ một nút.
- **Nút phụ:** viền `--color-border`, chữ `--color-text`, cao tối thiểu 44px.
- **Thẻ sản phẩm:** ảnh trên, chữ dưới, viền 1px, không bóng đổ. Lưới `repeat(auto-fill, minmax(18rem, 1fr))`.
- **Icon:** Lucide, 20px, luôn đi kèm chữ; icon trang trí đặt `aria-hidden`.
- **Trạng thái:** rỗng ("Chưa có sản phẩm trong mục này"), chưa có số liệu ("Chưa có dữ liệu"), chưa phát hành
  ("Sắp phát hành"). Trang tĩnh nên không có trạng thái tải.

## Cấm

Gradient tím tràn lan, bóng phát sáng, chấm trạng thái trang trí, ba cột thẻ icon giống hệt nhau làm mặc định,
hiệu ứng cuộn và parallax, chữ xám nhạt trên nền trắng.
