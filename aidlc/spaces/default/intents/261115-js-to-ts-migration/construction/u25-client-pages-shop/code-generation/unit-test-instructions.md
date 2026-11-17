# Unit Test Instructions — U25 u25-client-pages-shop

Client không có test runner (dự án không cho thêm thư viện test client). Kiểm unit này bằng các lệnh sau, chạy từ thư mục gốc repo.

| # | Lệnh | Kỳ vọng |
|---|---|---|
| 1 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | exit 0 |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | exit 0 |
| 3 | `npm --prefix client run build` | exit 0 |
| 4 | `git log --follow --oneline -- <file>` cho 7 file `.tsx` của unit | mỗi file có commit cũ của bản `.jsx` |
| 5 | `npx --prefix client prettier --check "client/src/Pages/{Category,DetailProduct,Cart,CheckOut,PaymentSuccess,Blogs,DetailBlog}/**/*.tsx" client/src/types` (chỉ file `.tsx`/`.ts` của unit; 2 file `.module.scss` lệch định dạng có sẵn từ `b2a0691` không thuộc unit, để đợt dọn dẹp sau migrate) | exit 0 |
| 6 | Tìm `@ts-ignore`, `any`, `@ts-expect-error` trong file của unit | không có `@ts-ignore`/`any`; mỗi `@ts-expect-error` có `// TODO(ts)` kèm lý do |
| 7 | Lệnh Docker đã duyệt của intent | exit 0 (chạy ở checkpoint) |

## Checklist thủ công

- **C3 — Danh sách + chi tiết sản phẩm**: trang danh mục (lọc giá/giảm giá), chi tiết sản phẩm, sản phẩm liên quan, đánh giá. Giống bản JS, console không có lỗi mới.
- **C4 — Giỏ hàng**: thêm, sửa số lượng, xoá; tổng tiền đúng. Giống bản JS.
- **C5 — Áp coupon**: chọn coupon ở trang thanh toán, tổng tiền đổi đúng. Giống bản JS.
- **C6 — Đặt hàng COD (gồm gợi ý địa chỉ Goong)**: nhập địa chỉ có gợi ý, đặt COD, sang trang đặt hàng thành công hiện đúng đơn. Giống bản JS.
- **C7 — Chuyển hướng sang VNPay**: chọn VNPay, được chuyển sang trang sandbox. Giống bản JS.
- Blog: danh sách và chi tiết blog hiển thị đúng. Giống bản JS.
