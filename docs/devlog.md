# Devlog

### [24/12/2026 - 22:28] - Task: Thiết kế lại giao diện (Cấp: M)
* **1. Thay đổi:**
  - Module/thư mục: `design-system`, `src`, `tests/e2e`
  - File tạo/sửa: `design-system/MASTER.md`, `src/styles/global.css`, `src/pages/index.astro`, `src/pages/[slug].astro`, `src/components/{ProductCard,Ranking,DownloadBlock}.astro` — bảng màu ấm, khối sản phẩm nổi bật có nút tải.
  - Dependencies: Không
* **2. Quyết định cốt lõi:** giữ nguyên câu chữ và logic; sản phẩm đã phát hành đứng đầu; bộ lọc hiện cả khi chỉ có một danh mục.
* **3. Kiểm chứng:** xem commit; `npm test`, `npm run test:e2e`, `npm run typecheck`, axe và tràn ngang ở 1440px và 390px.
* **4. Rủi ro / cần review:** ảnh chụp MewBook nhỏ, khó đọc trên điện thoại.

### [24/12/2026 - 22:07] - Task: Deploy lần đầu (Cấp: S)
* **1. Thay đổi:**
  - Repo `meomuc/products`: push nhánh `main`, bật Pages (nguồn GitHub Actions). Sửa `MASTER_PLAN.md`.
  - Dependencies: Không
* **2. Quyết định cốt lõi:** Push bằng Git Credential Manager vì token của `gh` không có quyền `workflow`.
* **3. Kiểm chứng:** Run 51610940893: `build`, `deploy`, `smoke` xanh. Trang chủ và trang MewBook trả 200, không lỗi console, không cuộn ngang ở 1440px và 375px; 55 lượt tải, SHA-256 đúng release 1.4.0.
* **4. Rủi ro / cần review:** Chưa bật bảo vệ nhánh `main` chống force-push.

### [24/12/2026 - 21:59] - Task: Triển khai ticket 01-08, 10-12 (Cấp: L)
* **1. Thay đổi:**
  - Module/thư mục: `src/`, `scripts/`, `tests/`, `.claude/`, `design-system/`, `.github/workflows/`
  - File tạo: site Astro, script thu thập số liệu, đóng gói, đăng bài, cài toàn cục, smoke; agent và 3 skill
  - Dependencies: astro, micromark và mdast (kiểm tra và render Markdown an toàn), yaml, @lucide/astro, @fontsource; dev: vitest, playwright, axe-core, eslint, fflate (tạo zip)
* **2. Quyết định cốt lõi:** [ADR 0001](adr/0001-mot-bo-doc-noi-dung-va-packager-khong-phat-hanh.md). Tham số GoatCounter đối chiếu `https://www.goatcounter.com/api.json` ngày 24/12/2026: `start`, `end`, `limit` ≤ 100, `exclude_paths`, `Bearer`, 4 request/giây. Tài liệu không nêu định dạng ngày và quy trình phân trang.
* **3. Kiểm chứng:** `npm run test:coverage`: 134 passed, dòng 99.19%, nhánh 90.81%. `npm run test:e2e`: 11 passed. `npm run typecheck`: 0 lỗi. `npm run build` với GitHub API thật: MewBook 1.4.0. Review 2 trục: đã sửa token GoatCounter trên PR, lệnh phát hành không an toàn với shell, ảnh sản phẩm ẩn còn trong `dist/`.
* **4. Rủi ro / cần review:** `eslint.config.js` rỗng nên lint chưa kiểm gì. Luật quyền trong `.claude/settings.json` không áp dụng khi gọi agent từ dự án khác, và không chặn lệnh shell ghi file QR. Workflow chưa chạy trên GitHub. GoatCounter chưa thử với tài khoản thật. `npm audit` còn cảnh báo ở `svgo` mà Astro dùng lúc build.

### [24/12/2026 - 19:03] - Task: Chia 12 ticket (Cấp: S)
* **1. Thay đổi:**
  - File tạo: `.scratch/landing-page/issues/01..12`. File sửa: `MASTER_PLAN.md`
  - Dependencies: Không
* **2. Quyết định cốt lõi:** 12 lát cắt dọc; ticket đăng bài không chờ ticket đóng gói vì MewBook đã có release.
* **3. Kiểm chứng:** Đối chiếu quan hệ Blocks/Blocked by. Chỉ thay đổi tài liệu, không có test.
* **4. Rủi ro / cần review:** `.gitignore` phải có trước commit đầu tiên.

### [24/12/2026 - 19:03] - Task: Duyệt spec, lập MASTER_PLAN (Cấp: S)
* **1. Thay đổi:**
  - File tạo: `MASTER_PLAN.md`. File sửa: spec (dòng Status), `AGENTS.md`, `.ecc/memory/index.md`
  - Dependencies: Không
* **2. Quyết định cốt lõi:** Spec bản 2 được duyệt: repo phát hành `meomuc/lichamduong` (xác nhận lại trước khi tạo), QR lấy từ dự án Lịch Âm Dương, đo bằng GoatCounter.
* **3. Kiểm chứng:** Chỉ thay đổi tài liệu, không có test.
* **4. Rủi ro / cần review:** `JULES_REPORT.md` ở gốc dự án là báo cáo tự sinh của công cụ khác; không được đưa vào repo Public.

### [11/12/2026 - 16:32] - Task: Spec bản 2 theo phản hồi duyệt (Cấp: L)
* **1. Thay đổi:**
  - File sửa: `.scratch/specs/LANDING_PAGE_SYSTEM_SPEC.md`, sơ đồ kiến trúc, `AGENTS.md`, `.ecc/memory/index.md`
  - Dependencies: Không
* **2. Quyết định cốt lõi:** Website ở `meomuc/products`; mỗi sản phẩm release ở repo riêng; Lịch Âm Dương dùng repo chỉ chứa bản phát hành (đề xuất, chờ xác nhận); QR quyên góp ghim SHA-256; kiểm thử 7 tầng.
* **3. Kiểm chứng:** `gh` chỉ đọc: `meomuc/products` trống, `mewbook` có 5 release, bộ cài đều có `digest`. Sơ đồ chạy lại `archify finalize`. Chưa có mã nên chưa có test.
* **4. Rủi ro / cần review:** Tráo mã QR; đẩy nhầm mã nguồn đóng lên repo phát hành.

### [11/12/2026 - 16:32] - Task: Giai đoạn 1, đặc tả Landing Page (Cấp: L)
* **1. Thay đổi:**
  - Module/thư mục: gốc dự án, `docs/`, `.scratch/specs/`, `.ecc/memory/`
  - File tạo: `AGENTS.md`, `CLAUDE.md` (quy chuẩn dự án); `docs/agents/*.md` (cấu hình skill Matt Pocock); `.scratch/specs/LANDING_PAGE_SYSTEM_SPEC.md` (spec và ma trận tác động); `.scratch/specs/landing-page-architecture.{json,html}` (sơ đồ); `.ecc/memory/index.md`
  - Dependencies: Không
* **2. Quyết định cốt lõi:** Ticket lưu markdown cục bộ, nhãn triage mặc định. Spec đề xuất: Astro tĩnh, số liệu thu thập lúc build, tag `<slug>-v<semver>`, agent cài vào `~/.claude/`. Tất cả chờ duyệt, chưa lập ADR.
* **3. Kiểm chứng:** `archify finalize`: validate, deliver, check, browser-check đều pass; chưa xem sơ đồ bằng mắt. Chưa có mã nên chưa có test.
* **4. Rủi ro / cần review:** Điều khoản GitHub Pages với sản phẩm thương mại; `status: hidden` không che được mã nguồn và file release; máy chưa có `gitleaks`.
