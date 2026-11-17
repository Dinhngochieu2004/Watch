# Unit Test Instructions — U22 u22-client-store

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo. Mỗi lệnh phải đạt kỳ vọng.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho `client/src/store/Context.ts`, `client/src/store/Provider.tsx`, `client/src/hooks/userStore.ts`, `client/src/hooks/useDebounce.ts`, `client/src/hooks/useFetch.ts` | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check client/src/store client/src/hooks client/src/types/store.ts` | exit 0 |
| 6 | Tìm `@ts-expect-error`, `@ts-ignore`, `any` trong 6 file của unit | không có |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C2 — Đăng nhập / đăng xuất**: đăng nhập, header hiện tên người dùng; đăng xuất. Giống bản JS, console không có lỗi mới.
- **C4 — Giỏ hàng**: thêm, sửa số lượng, xoá; số lượng và tổng tiền cập nhật. Giống bản JS, console không có lỗi mới.
- **C9 — Chat socket**: user gửi tin, admin nhận và trả lời. Giống bản JS, console không có lỗi mới.
