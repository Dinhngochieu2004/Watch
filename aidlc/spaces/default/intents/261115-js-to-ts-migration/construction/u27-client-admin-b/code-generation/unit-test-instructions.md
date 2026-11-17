# Unit Test Instructions — U27 u27-client-admin-b

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho 6 file `.tsx` của unit | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check "client/src/Pages/Admin/Components/{ManagerBlog,ManagerStatistical,ManagerUser,Messager}/**/*.tsx" client/src/types` | exit 0 |
| 6 | Tìm `@ts-ignore`, `any`, `@ts-expect-error` trong file của unit | không có `@ts-ignore`/`any`; mỗi `@ts-expect-error` có `// TODO(ts)` kèm lý do |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C8 — Trang Admin (phần còn lại)**: thêm/sửa/xoá blog (kể cả upload ảnh, editor); trang thống kê hiện biểu đồ/số liệu; danh sách user, sửa user. Giống bản JS, console không có lỗi mới.
- **C9 — Chat socket**: admin mở Messager, thấy danh sách user, chọn user, gửi/nhận tin với user ở tab khác. Giống bản JS, console không có lỗi mới.
