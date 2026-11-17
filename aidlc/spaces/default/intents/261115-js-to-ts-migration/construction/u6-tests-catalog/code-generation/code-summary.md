# Code Summary — U6 u6-tests-catalog

> **Trạng thái: xong Step 1–6.** 24/24 test U6 pass; toàn suite server 44/44 (20 U5 + 24 U6), 0 skip. Đã commit `46e9f45`. Lệnh Docker chạy ở checkpoint.

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, Node local v26, 2026-11-17:

- `npm --prefix server test`: exit 0, 1 file, 20 pass (U5), 0 skip.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `git status --porcelain server/src`: rỗng.

## Test runner (Step 2)

Runner có sẵn từ U5 (`server/vitest.config.mjs`, include `tests/**/*.test.ts`). Không đổi.

- Lệnh của unit: `npm --prefix server test -- tests/catalog.test.ts`
- Lệnh toàn suite: `npm --prefix server test`

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `server/tests/helpers.ts` | Thêm `loginCookies()` (dùng `createUser` của U5, trả header `Cookie`), `defaultProduct` (đủ trường bắt buộc), `createProduct(overrides)` gọi `POST /api/create-product`. |
| `server/tests/catalog.test.ts` (mới) | 24 test theo Step 4 (test 1–24 của plan, cùng thứ tự): Sản phẩm 10, Giỏ hàng 9, Coupon 5. |

Không file nào trong `server/src` bị đổi; không thêm dependency; không đổi `vitest.config.mjs` hay setup U5. Danh mục và coupon cho test lọc (`get-cart`) được chèn thẳng qua `mongoose.connection.collection(...)`, giống cách U5 đọc DB.

## Kết quả kiểm tra (Step 5)

Chạy từ thư mục gốc repo, Node local v26, 2026-11-17.

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npm --prefix server test -- tests/catalog.test.ts` | 0 | PASS: 24 pass, 0 skip |
| 2 | `npm --prefix server test` | 0 | PASS: 2 file, **44 pass, 0 skip** (20 U5 + 24 U6; mốc FR4.6) |
| 3 | Chạy lại lệnh 2 | 0 | PASS: 44/44, không `EADDRINUSE` |
| 4 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 5 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 6 | `git status --porcelain server/src` | 0 | PASS (rỗng) |
| 7 | `npx --prefix client prettier --check "server/tests/**/*.ts"` | 0 | PASS |
| — | FR4.3 (không gọi dịch vụ ngoài) | — | PASS: các endpoint sản phẩm/giỏ hàng/coupon không dùng Gmail/Gemini/VNPay/MoMo/Cloudinary; mock U5 vẫn nạp |
| 8 | Lệnh Docker đã duyệt | — | Chạy ở checkpoint |

## Bug có sẵn khoá bằng test (đã xác minh khi chạy)

- **BUG-2** (`GET /api/coupon` không có `authUser`, đọc `req.user` → 500): test 21, kể cả khi gửi cookie.
- **BUG-3** (`getCart` đọc `findCartUser.totalPrice` trước khi kiểm tra null → 500): test 16.
- **BUG-9** (`updateProduct` ghi `name`, `size` không có trong schema → bị bỏ): test 9.
- **BUG-12** (create/update/delete product và coupon không có auth): test 1, 9, 10, 20, 23, 24.
- **BUG-15** (`BadRequestError` → 403): test 2, 10, 14, 18, 19.
- **BUG-23** (mới, xem dưới): test 14.

Với 500 do `TypeError` (BUG-2, BUG-3) chỉ khoá `status` và `success: false`, không khoá message.

## BUG-23 (mới, không sửa)

**BUG-23 — `addToCart` tạo giỏ trước khi kiểm tra tồn kho.** Trong `server/src/controllers/cartUser.controller.js`, nhánh user chưa có giỏ gọi `modelCart.create(...)` rồi mới gọi `quantityProduct(productId, quantity)`. Khi `quantity > stock`, request trả 403 `'Số lượng sản phẩm không đủ'` nhưng giỏ đã được lưu với sản phẩm đó (số lượng vượt tồn kho, `totalPrice` tương ứng); `stock` không đổi. Số 23 là số tiếp theo sau 22 bug trong `inception/reverse-engineering/developer-scan.md`. Test 14 khoá hành vi này bằng `// BUG: 23 — addToCart tạo giỏ trước khi kiểm tra tồn kho`.

## Lệch so với kế hoạch

- **Unicode NFD trong `createCoupon`:** hai message `'Tạo mã giảm giá thành công'` và `'Vui lòng nhập đầy đủ thông tin'` trong `coupon.controller.js` được lưu dạng NFD (chữ cái + dấu tổ hợp), khác NFC của các message còn lại. So sánh nguyên văn với chuỗi NFC thì fail. Test 20 so với `'...'.normalize('NFD')` để khoá đúng byte hiện có (có comment giải thích). Không sửa `server/src`. Khi migrate `coupon.controller` sang TS, giữ nguyên dạng NFD của hai chuỗi này, nếu không test 20 sẽ fail (đổi sang NFC là thay đổi response API).
- Comment `// BUG: 15` được thêm ở mọi khẳng định 403 từ `BadRequestError` (test 14, 18, 19 ngoài 2 và 10), theo cách làm của U5 và FR4.4.
- Comment `// BUG: 12` được thêm ở test 23, 24 (update/delete coupon không có auth) và test 9, 10 (update/delete product), ngoài test 1 và 20 của plan.
- Test 15 thêm coupon `NOT_STARTED` (ngày bắt đầu ở tương lai) ngoài ba loại plan nêu, để khoá điều kiện `startDate <= now`.

## Step 6 — Commit

`46e9f45` `test(server): U6 test đặc tả sản phẩm, giỏ hàng, coupon trên code JS` — 2 file: `server/tests/catalog.test.ts`, `server/tests/helpers.ts` (kiểm bằng `git show --stat HEAD`: 2 files changed, 423 insertions).
