# Unit Test Instructions — U16 u16-server-ctrl-payments

## Test Framework

- **Type check**: `npx --prefix server tsc -p server/tsconfig.json --noEmit`.
- **Suite**: `npm --prefix server test` — 67 pass (U7 orders + VNPay mock cover this controller).

## Lệnh chạy

```bash
npx --prefix server tsc -p server/tsconfig.json --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass
3. `git ls-files server/src/controllers -- 'payments.controller.js'` → empty

## Coverage target

No new unit-level tests. U7 orders characterization + VNPay mock cover createPayment (COD + VNPay branches), checkPaymentVnpay, cancelOrder, getOrderUser.

## Quy tắc test

- No new tests (migration unit).
- 67 tests stay green.
- VNPay/MoMo mocks from U7 kept — no real API calls.
