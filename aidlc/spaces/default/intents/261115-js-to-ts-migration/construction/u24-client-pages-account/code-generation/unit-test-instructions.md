# Unit Test Instructions — U24 u24-client-pages-account

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho 5 file `.tsx` của unit | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check client/src/Pages/LoginUser client/src/Pages/Register client/src/Pages/ForgotPassword client/src/Pages/InfoUser client/src/types` | exit 0 |
| 6 | Tìm `@ts-ignore`, `any`, `@ts-expect-error` trong file của unit | không có `@ts-ignore`/`any`; mỗi `@ts-expect-error` có `// TODO(ts)` kèm lý do |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C1 — Đăng ký + quên mật khẩu bằng OTP**: đăng ký tài khoản mới; quên mật khẩu → nhận OTP → đặt lại mật khẩu → đăng nhập bằng mật khẩu mới. Giống bản JS, console không có lỗi mới.
- **C2 — Đăng nhập / đăng xuất**: đăng nhập email/mật khẩu và Google; trang thông tin user hiện đúng dữ liệu, sửa thông tin được; tab đơn hàng hiện danh sách, huỷ đơn và đánh giá sản phẩm được. Giống bản JS, console không có lỗi mới.
