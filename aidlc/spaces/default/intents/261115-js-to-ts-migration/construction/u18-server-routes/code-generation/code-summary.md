# Code Summary — U18 u18-server-routes

> Shipped in commit (see traceability.json for sha; latest HEAD).

## Files created / modified

- 10 route files `server/src/routes/*.{js→ts}` migrated.
- `server/src/auth/checkAuth.ts`: widen `asyncHandler` type to `Promise<any>`.

## Quyết định thực hiện

- Route files: `import { Router }`, `const router = Router()`, `export = router`. Controllers default-imported (work via esModuleInterop on `export =` controllers).
- `index.ts`: typed `routes(app: Express)`; multer typed; upload handler takes `req.files as Express.Multer.File[] | undefined`.
- `asyncHandler` widened: was `Promise<void>`, now `Promise<any>`. Controller methods that `return res.status(...).json(...)` or `return res.redirect(...)` yield `Promise<Response>` and can't be passed to a `Promise<void>` signature. `.catch(next)` discards the value regardless, so runtime is identical.
- `/admin` inline handler typed `(req: Request, res: Response)`.
- Duplicate `/api/users` in index kept with `TODO(ts): BUG-5`.

## Trạng thái quality gate

- `npx --prefix server tsc -p server/tsconfig.json --noEmit`: exit 0.
- `npm --prefix server test`: 67/67 pass (20.42s).
- `git ls-files server/src/routes -- '*.js'`: empty.

## Báo cáo kỹ thuật nợ

- 1 `TODO(ts)` for BUG-5 duplicate route.
- 1 `TODO(ts)` for asyncHandler type widening.
- 0 bare `any`, 1 `req.files as Express.Multer.File[] | undefined` cast (not `any`).

## Tests written but not executed

None.

## Deviations from the plan

- Had to widen `asyncHandler` (U12 shipped `Promise<void>`) because downstream controllers return `Promise<Response>`. Not listed in the plan; needed for tsc to pass. Behavior unchanged.
