# Code Summary — U14 u14-server-ctrl-catalog

> Retroactive. Code shipped in commit `671894b` (2026-11-17).

## Files created / modified

- `server/src/controllers/products.controller.js` → `products.controller.ts`
- `server/src/controllers/cartUser.controller.js` → `cartUser.controller.ts`

## Quyết định thực hiện

- Each method typed with `(req: Request, res: Response, next: NextFunction)`.
- `req.user!` non-null assertion on auth-required handlers; relies on `Express.Request` augmentation from U9.
- `module.exports = X` → `export = X` (routes still `.js`).
- `let query: any` in `getProductByCategory` deliberate for the `category === 'all'` branch (`query = {}`); tagged `TODO(ts): widen for all-category match; narrow when strict enabled`.
- `parseInt(discount as string)` for `req.query.discount` (string | undefined coerced per existing behavior).
- Unicode NFD preserved in Vietnamese strings.

## Trạng thái quality gate

- `npx --prefix server tsc --noEmit`: **3 errors** at `products.controller.ts:137, 142, 143` (pre-existing per u10 code-summary — tracked for follow-up; do not block U14 completion per unit-of-work).
- `npm --prefix server test`: 67/67 pass.
- `git ls-files server/src/controllers -- 'products.controller.js' 'cartUser.controller.js'`: empty.

## Báo cáo kỹ thuật nợ

- 1 `let query: any` with `TODO(ts)` in products.controller.
- 3 open `tsc` errors at products.controller.ts:137/142/143 — track and fix before U28 commit.
- 0 new `any` elsewhere, 0 `as any`.

## Tests written but not executed

None.

## Deviations from the plan

None — 3 tsc errors were expected pre-existing from u10 planning.
