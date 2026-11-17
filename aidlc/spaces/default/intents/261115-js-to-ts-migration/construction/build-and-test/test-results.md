# Test Results

Last run: 2026-11-18 01:00 ICT (post u19 commit).

## Automated — server

`npm --prefix server test` — 67/67 pass, 21.43s.

```
Test Files  5 passed (5)
     Tests  67 passed (67)
  Start at  01:00:13
  Duration  21.43s
```

Per-suite:

- `tests/auth.test.ts`: 20 pass (POST /api/register, /api/login, /api/login-google, /api/auth, /api/refresh-token, /api/logout, /api/forgot-password, /api/reset-password).
- `tests/catalog.test.ts`: 24 pass (products, cart, coupon paths).
- `tests/orders.test.ts`: 17 pass (payments, orders, cancel, VNPay mock).
- `tests/env.test.ts`: 3 pass (env wiring + MoMo HMAC-SHA256 signature).
- `tests/upload.test.ts`: 3 pass (multer upload handler).

External services mocked: Gemini, Cloudinary, Gmail, VNPay, MoMo.

## Automated — client

`npx --prefix client tsc --noEmit` — exit 0 (last run at u28).
`npm --prefix client run build` — exit 0, Vite 6, 6715 modules transformed, 49.15s (last run at u28).

## Manual — client C1–C10 checklist

**Pending human execution.** Items collected from prior unit test-instructions:

| Id | Flow | Status |
|---|---|---|
| C1 | Đăng ký, đăng nhập, OTP quên mật khẩu, đăng xuất | pending |
| C2 | Google OAuth login | pending |
| C3 | Danh mục (lọc giá, giảm giá), chi tiết sản phẩm, sản phẩm liên quan, đánh giá | pending |
| C4 | Giỏ hàng: thêm/sửa/xoá, tổng tiền | pending |
| C5 | Áp coupon ở checkout, tổng đổi | pending |
| C6 | Đặt hàng COD (gồm Goong gợi ý địa chỉ) | pending |
| C7 | Chuyển hướng VNPay sandbox | pending |
| C8 | Chatbot Gemini | pending |
| C9 | InfoUser: lịch sử đơn, huỷ, cập nhật profile | pending |
| C10 | Admin: CRUD product/blog/coupon/user, upload Cloudinary, dashboard | pending |

Blocks the u28 client-side commit (3 `.tsx` renames + `index.html` edit staged in working tree).

## Regressions

None. 67 tests ran green before U11 and still 67 green after U19.

## Known failures / skips

None in the automated suite. 3 pre-existing `tsc` errors noted in U14 code-summary (`products.controller.ts:137,142,143`) no longer reported after U15 landed; the stale note is called out in `stage-review.md`.
