# Unit Test Instructions — U14 u14-server-ctrl-catalog

> Retroactive. Code shipped in `671894b`.

## Test Framework

- **Type check server**: `npx --prefix server tsc --noEmit` — 3 pre-existing errors at `products.controller.ts:137,142,143` (follow-up tracked).
- **Suite server**: `npm --prefix server test` — 67 pass.

## Lệnh chạy

```bash
npx --prefix server tsc --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. 67 tests pass (products, cart, order flows via U6/U7)
2. `git ls-files server/src/controllers -- 'products.controller.js' 'cartUser.controller.js'` → empty
3. 3 known `tsc` errors remain and are logged for follow-up before U28 ships

## Coverage target

No new unit-level tests. U6 products + U7 orders/cart characterization suites cover these controllers.

## Quy tắc test

- No new tests (migration unit).
- 67 server tests stay green.
- Mocks from U5–U7 kept (no real Cloudinary / VNPay / MoMo).
