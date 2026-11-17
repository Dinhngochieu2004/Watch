# Unit Test Instructions — U13 u13-server-ctrl-small

> Retroactive. Code shipped in `5ef0af6`.

## Test Framework

- **Type check server**: `npx --prefix server tsc --noEmit` (exit 0).
- **Suite server**: `npm --prefix server test` — 67 pass.

## Lệnh chạy

```bash
npx --prefix server tsc --noEmit
npm --prefix server test
```

## Kiểm tra trước và sau unit

1. `tsc --noEmit` → exit 0
2. 67 tests pass (U6 catalog + coupon + blog paths)
3. `git ls-files server/src/controllers -- 'blog.controller.js' 'category.controller.js' 'coupon.controller.js' 'previewProduct.controller.js'` → empty

## Coverage target

No new unit-level tests. U6 characterization suite covers these controllers via their API endpoints.

## Quy tắc test

- No new tests (migration unit).
- 67 server tests green.
- No real Cloudinary / Gemini calls (mocks kept from U5–U7).
