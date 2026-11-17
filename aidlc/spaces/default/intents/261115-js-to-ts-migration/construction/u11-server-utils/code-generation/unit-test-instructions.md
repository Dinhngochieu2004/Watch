# Unit Test Instructions — U11 u11-server-utils

> Retroactive. Code already shipped in `50ade27`.

## Test Framework

- **Type check server**: `npx --prefix server tsc --noEmit` (exit 0).
- **Suite server**: `npm --prefix server test` — 67 pass (FR4.6).

## Lệnh chạy

```bash
npx --prefix server tsc --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass
3. `git ls-files server/src/utils -- '*.js'` → empty (FR7.1 subset)

## Coverage target

U11 ships no new runtime behavior; coverage is unchanged. No new unit-level tests written (`vitest` characterization suite from U5–U7 covers the paths that call these utils through `/auth/forgot-password` and `/api/chatbot`).

## Quy tắc test

- No new tests (migration unit).
- 67 server tests stay green.
- No real Gemini / Gmail calls (`vi.mock` kept).
