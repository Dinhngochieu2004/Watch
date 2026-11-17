# Unit Test Instructions — U19 u19-server-entry

## Test Framework

- **Type check**: `npx --prefix server tsc -p server/tsconfig.json --noEmit`.
- **Build**: `npm --prefix server run build` — must produce `server/dist/server.js`.
- **Suite**: `npm --prefix server test` — 67 pass.

## Lệnh chạy

```bash
npx --prefix server tsc -p server/tsconfig.json --noEmit
npm --prefix server run build
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. `npm run build` → `server/dist/server.js` exists
3. 67 tests pass (test setup requires `server.ts` now)
4. `git ls-files server/src -- '*.js'` → empty (FR7.1 server-side done)

## Coverage target

No new unit-level tests. Build + existing 67 suite cover the entry.

## Quy tắc test

- No new tests.
- 67 tests green.
- Build output in `dist/` runnable by `node dist/server.js` (not tested here; Build and Test stage verifies it).
