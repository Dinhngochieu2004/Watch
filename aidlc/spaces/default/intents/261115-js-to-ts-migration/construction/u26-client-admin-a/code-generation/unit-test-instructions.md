# Unit Test Instructions — U26 u26-client-admin-a

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho 5 file `.tsx` của unit | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check client/src/Pages/Admin/index.tsx "client/src/Pages/Admin/Components/{ManagerCategory,ManagerProduct,ManagerCoupon,ManagerOrder}/**/*.tsx" client/src/types` | exit 0 |
| 6 | Tìm `@ts-ignore`, `any`, `@ts-expect-error` trong file của unit | không có `@ts-ignore`/`any`; mỗi `@ts-expect-error` có `// TODO(ts)` kèm lý do |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C8 — Trang Admin**: đăng nhập admin; menu chuyển được giữa các mục; thêm/sửa/xoá danh mục; thêm/sửa/xoá sản phẩm (kể cả upload ảnh, editor mô tả); thêm/sửa/xoá coupon; xem đơn hàng và đổi trạng thái. Giống bản JS, console không có lỗi mới.
