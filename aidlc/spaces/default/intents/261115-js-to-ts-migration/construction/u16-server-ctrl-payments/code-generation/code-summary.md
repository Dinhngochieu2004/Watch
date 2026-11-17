# Code Summary — U16 u16-server-ctrl-payments

> Shipped in commit `815f7d4` (2026-11-18).

## Files created / modified

- `server/src/controllers/payments.controller.js` → `payments.controller.ts` (362 → 376 lines; 8 methods + 1 helper typed; 81 insertions / 67 deletions)

## Quyết định thực hiện

- `import * as crypto from 'crypto'` dùng namespace import để tránh xung đột với Web Crypto global của Node 20 (nếu dùng `import crypto from 'crypto'` TS báo `Cannot redeclare block-scoped variable 'crypto'`).
- `hashAlgorithm: 'SHA512' as any` để giữ exact runtime string thay vì enum của vnpay mới.
- `req.user!` ở 6 method auth.
- `req.query as Record<string, string>` cho VNPay/MoMo callback query parsing.
- `_doc` giữ bằng `@ts-expect-error` + `TODO(ts)` (Mongoose internal).
- Null-check bỏ qua bằng `!` + `TODO(ts)` để giữ hành vi gốc (ném TypeError khi coupon/cart/product null; không fix bug này trong migration).
- Typo `caclulateTotalPrice` giữ nguyên (NEVER rename trong migration).
- `export = new controllerPayments()`.

## Trạng thái quality gate

- `npx --prefix server tsc -p server/tsconfig.json --noEmit`: exit 0.
- `npm --prefix server test`: 67/67 pass (20.34s).
- `git ls-files server/src/controllers -- 'payments.controller.js'`: empty.

## Báo cáo kỹ thuật nợ

- 11 `TODO(ts)` notes.
- 10 `: any` / `as any` occurrences, mỗi chỗ kèm `TODO(ts)`:
  - `cart: any` trong `caclulateTotalPrice` helper.
  - `item: any` cho `findPayment.product.map` ở 4 method.
  - `(order as any).createdAt` cho timestamps Mongoose sinh runtime.
  - `_id as any` cho VNPay `vnp_TxnRef`/`vnp_OrderInfo`.
  - `'SHA512' as any` cho vnpay HashAlgorithm.
  - `product as any` cho `.soldCount` không có trong IProduct.
- 1 `@ts-expect-error` cho `_doc`.
- Null-dereference bugs (findCoupon, findCart, findOrder, product) đã đánh dấu `TODO(ts)`; sẽ fix ở post-migration-cleanup.

## Tests written but not executed

None.

## Deviations from the plan

- Plan dự định `import crypto from 'crypto'`; Node 20's global `Crypto` type đánh nhau → chuyển sang `import * as crypto`. Chạy runtime vẫn lấy module `crypto`; không đổi hành vi.
