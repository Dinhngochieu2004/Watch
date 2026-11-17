# Edge-case test instructions (test-pro)

Scope: migration bugfix. No new edge cases introduced; preserving every original branch's behavior is the only obligation.

Existing edge-case coverage in the 67-test suite:

- Missing cookie / invalid JWT → 401 (`checkAuth` branch).
- `BadRequestError` 403 for malformed register / login / cart payloads (preserved per NEVER rule; post-migration cleanup flips to 400).
- Coupon reaching zero quantity decrement.
- Reset password with wrong OTP → 403; with right OTP → 200 and old password rejected.
- MoMo signature validates HMAC-SHA256 against env-provided `MOMO_SECRET_KEY`.
- VNPay callback branch with `vnp_ResponseCode === '00'` persists order; other codes do not.
- Cart "thêm lại cùng sản phẩm" accumulates quantity + recalculates totalPrice.
- Over-stock add-to-cart returns 403 but still creates the cart row.

No new edge-case test written this unit; see Testing Posture — migration keeps existing suite green.

Follow-ups for post-migration cleanup (write a regression test when fixing each):

- BUG-2 / BUG-3: new tests at the 400/409 boundary, old 403 tests rewritten.
- Null-deref paths in `payments.controller.ts` and `message.controller.ts`: add 404-shaped tests for `findCart` / `findOrder` / `findAdmin` not found.
- VNPay callback with a missing `vnp_ResponseCode`: currently silently returns; add assertion.
