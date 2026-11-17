# Unit Test Instructions — U12 u12-server-auth

> Retroactive. Code shipped in `59564ab`.

## Test Framework

- **Type check server**: `npx --prefix server tsc --noEmit` (exit 0).
- **Suite server**: `npm --prefix server test` — 67 pass (FR4.6; auth paths covered by U5).

## Lệnh chạy

```bash
npx --prefix server tsc --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass (login, OTP, protected routes return 401 on bad/absent token)
3. `git ls-files server/src/auth server/src/services -- '*.js'` → empty (FR7.1 subset)

## Coverage target

No new unit-level tests. U5 characterization suite covers auth paths (login, OTP, protected endpoints).

## Quy tắc test

- No new tests (migration unit).
- 67 server tests stay green.
- 401 behavior (bad / missing token) unchanged.
