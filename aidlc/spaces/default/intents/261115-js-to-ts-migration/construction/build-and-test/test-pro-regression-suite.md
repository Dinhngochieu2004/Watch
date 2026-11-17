# Regression suite (test-pro)

The 67-test characterization suite from U5–U7 is the regression suite. It is green before and after every unit in the migration.

Location: `server/tests/`.
Runner: `vitest`. Harness: `supertest` + `mongodb-memory-server`. Entrypoint: tests import `src/server.ts` once per suite via tsx's CJS register hook.

Core assertions (not exhaustive; see each test file for all):

- Register persists bcrypt hash; sets 3 cookies; token present in metadata.
- Login returns 200 + 3 cookies; wrong password → 403.
- OTP → forgotPassword → resetPassword: wrong OTP 403; right OTP 200 + old password rejected.
- Logout returns 200, clears 3 cookies, invalidates api-key.
- Google login with existing email does not create a duplicate.
- Products CRUD + category filter + pagination; getAllProduct, getProductById, getProductByCategory.
- Cart: add, update quantity, delete, info update, coupon apply.
- Coupon: create, decrement on order, expire date.
- Order: COD creates payment row + decrements coupon + deletes cart; cancelOrder increments coupon back.
- Payments: VNPay callback with ResponseCode `00` persists; mocked VNPay URL built.
- Upload: multer multi-image returns `/uploads/products/<filename>` URLs.

Scope-floor obligations met:

- Regression for pre-existing bugs preserved: `BadRequestError` 403 test is the characterization for BUG-3 (flip when fixing).
- Existing suite stays green: 67/67 at every commit boundary this session.

No fresh regression test written for the migration itself (scope `bugfix`, test-after).
