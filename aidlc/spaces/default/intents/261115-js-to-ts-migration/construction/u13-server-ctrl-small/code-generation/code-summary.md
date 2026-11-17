# Code Summary — U13 u13-server-ctrl-small

> Retroactive. Code shipped in commit `5ef0af6` (2026-11-17).

## Files created / modified

- `server/src/controllers/blog.controller.js` → `blog.controller.ts`
- `server/src/controllers/category.controller.js` → `category.controller.ts`
- `server/src/controllers/coupon.controller.js` → `coupon.controller.ts`
- `server/src/controllers/previewProduct.controller.js` → `previewProduct.controller.ts`
- `server/package.json` + `server/package-lock.json`: added `@types/multer`

## Quyết định thực hiện

- Each controller method typed with `(req: Request, res: Response, next: NextFunction)`.
- Export shape: `module.exports = X` → `export = X` (callers are `.js` routes still using `require(...)`).
- `@ts-expect-error` placed at pre-existing bugs with explicit `// TODO(ts): …`:
  - Missing `NotFoundError` import (not fixed per NEVER-behavior-change rule).
  - `_doc` access on Mongoose docs without typed cast.
  - `totalCartBefore` reference in coupon.controller.
- Vietnamese Unicode NFD preserved in response strings.

## Trạng thái quality gate

- `npx --prefix server tsc --noEmit`: pass.
- `npm --prefix server test`: 67/67 pass.
- `git ls-files server/src/controllers -- 'blog.controller.js' 'category.controller.js' 'coupon.controller.js' 'previewProduct.controller.js'`: empty.

## Báo cáo kỹ thuật nợ

- 3 `@ts-expect-error` + `TODO(ts)` for pre-existing issues (NotFoundError, _doc, totalCartBefore).
- 0 `any` / `as any`.

## Tests written but not executed

None.

## Deviations from the plan

None.
