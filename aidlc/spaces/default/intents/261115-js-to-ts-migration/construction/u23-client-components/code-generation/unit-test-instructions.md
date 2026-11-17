# Unit Test Instructions — U23 u23-client-components

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho 10 file `client/src/Components/**/*.tsx` (thêm `-M20%` nếu file quá nhỏ) | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check client/src/Components client/src/types` | exit 0 |
| 6 | Tìm `@ts-ignore`, `any`, `@ts-expect-error` trong file của unit | không có `@ts-ignore`/`any`; mỗi `@ts-expect-error` có `// TODO(ts)` kèm lý do |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C2 — Đăng nhập / đăng xuất**: header hiện đúng tên/nút theo trạng thái đăng nhập; tìm kiếm trên header gợi ý sản phẩm. Giống bản JS, console không có lỗi mới.
- **C3 — Danh sách + chi tiết sản phẩm**: trang chủ hiện slide, sản phẩm mới, sản phẩm theo danh mục (đổi danh mục được), blog; bấm thẻ sản phẩm vào trang chi tiết. Giống bản JS, console không có lỗi mới.
- **C9 — Chat socket**: mở widget chat, gửi/nhận tin. Giống bản JS, console không có lỗi mới.
