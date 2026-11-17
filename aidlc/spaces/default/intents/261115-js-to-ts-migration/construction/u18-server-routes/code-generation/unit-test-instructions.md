# Unit Test Instructions — U18 u18-server-routes

## Test Framework

- **Type check**: `npx --prefix server tsc -p server/tsconfig.json --noEmit`.
- **Suite**: `npm --prefix server test` — 67 pass (routes are the HTTP surface the suite drives).

## Lệnh chạy

```bash
npx --prefix server tsc -p server/tsconfig.json --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass (route paths + method bindings must be byte-identical)
3. `git ls-files server/src/routes -- '*.js'` → empty

## Coverage target

Routes are exercised end-to-end by U5/U6/U7 characterization. No new tests.

## Quy tắc test

- No new tests.
- 67 tests green.
- Duplicate `/api/users` route kept (BUG-5, TODO).
