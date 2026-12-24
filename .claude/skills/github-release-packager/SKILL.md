---
name: github-release-packager
description: Đóng gói artifact theo manifest và phát hành lên GitHub Releases của repo sản phẩm. Dùng khi cần ra phiên bản mới.
argument-hint: "[slug] [version]"
allowed-tools: Read, Grep, Glob
---

# Đóng gói và phát hành

Mọi kiểm tra nằm trong `scripts/package-release.ts` của repo website. Skill này chỉ điều phối.

`$SHOWCASE_DIR` là thư mục repo website. Đang đứng trong repo website thì dùng `.`.

## 1. Manifest

Dự án sản phẩm cần `showcase.release.json` ở gốc:

```json
{
  "slug": "lich-am-duong",
  "releaseRepo": "meomuc/lichamduong",
  "tagPrefix": "v",
  "version": { "file": "package.json", "pattern": "\"version\":\\s*\"([^\"]+)\"" },
  "artifacts": [
    { "type": "file", "path": "dist/LichAmDuong_{version}_x64-setup.exe" },
    { "type": "zip", "name": "Extras-{version}.zip", "include": ["README.md", "docs"] }
  ]
}
```

Chỉ những gì khai báo mới được đóng gói. Thiếu manifest thì soạn bản nháp, cho chủ repo duyệt rồi mới ghi.

## 2. Chạy thử (luôn làm trước)

```bash
node "$SHOWCASE_DIR/scripts/package-release.ts" --project <thư mục dự án> --version <version> [--notes-file <file>]
```

Script không phát hành gì. Trình bày nguyên văn cho chủ repo: danh sách file, dung lượng, SHA-256, repo đích, tag và
lệnh `gh release create`.

## 3. Phát hành

Dừng lại và hỏi. Chỉ khi chủ repo đồng ý rõ ràng cho đúng tag và repo đó mới chạy lệnh script đã in.

## Không được làm

- Không thêm `--clobber`, không xóa hay ghi đè release, tag, asset: số lượt tải sẽ mất.
- Không sửa lệnh script đã in để thêm file.
- Script báo lỗi thì sửa nguyên nhân, không đóng gói bằng tay.
- Không in giá trị secret khi báo lỗi.

MewBook đã có quy trình phát hành riêng: không cần skill này, dùng thẳng `auto-release-publisher`.
