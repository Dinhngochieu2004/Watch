# Unit Test Instructions — U15 u15-server-ctrl-users

## Test Framework

- **Type check server**: `npx --prefix server tsc --noEmit` — must exit 0 (U14 left 3 open errors to close here).
- **Suite server**: `npm --prefix server test` — 67 pass (U5 auth + U7 admin paths cover this controller via API endpoints).

## Lệnh chạy

```bash
npx --prefix server tsc --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0 (must close the 3 U14 errors or attach `@ts-expect-error` + `TODO(ts)`)
2. 67 tests pass (register, login, OTP, forgot/reset password, admin user ops)
3. `git ls-files server/src/controllers -- 'users.controller.js'` → empty (FR7.1 subset)

## Coverage target

No new unit-level tests. U5 (auth, OTP) + U7 (admin) cover this controller via `/api/register`, `/api/login`, `/api/forgot-password`, `/api/reset-password`, admin endpoints.

## Quy tắc test

- No new tests (migration unit).
- 67 server tests green.
- `BadRequestError` still returns HTTP 403 (characterization locks this in; do not change in this unit).
- No real Gmail call (`sendMailForgotPassword` already mocked in U5 setup).
