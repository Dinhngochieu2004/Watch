# Code Summary — U15 u15-server-ctrl-users

> Work in progress. File `users.controller.ts` already written in working tree; verify + commit still pending.

## Files created / modified

- `server/src/controllers/users.controller.js` → `users.controller.ts` (520 lines; 12 methods typed; `require` → `import`; `module.exports = new controllerUser()` → `export =`; `req.user!` on auth-required methods)

## Quyết định thực hiện

- `(req: Request, res: Response)` on every method; `next` not added because the class pattern uses `throw new BadRequestError(...)` which is caught by the route wrapper.
- `req.user!` non-null assertion on auth-protected methods (`authUser`, `refreshToken`, `logout`, `updateUser`, `getStatistical`, `updateUserAdmin`).
- Export shape `export = new controllerUser()` preserves `.js` route `require`.
- `BadRequestError` still returns 403 (characterization locks it in; cleanup in post-migration-cleanup).
- Unicode NFD preserved in Vietnamese messages ("Vui lòng nhập đày đủ thông tin", etc.).

## Trạng thái quality gate

- `npx --prefix server tsc -p server/tsconfig.json --noEmit`: **pass** (exit 0). 3 pre-existing U14 errors at `products.controller.ts:137,142,143` are no longer reported — either products.controller was fixed between U14 and U15 or the errors were coupled to the stale `users.controller.ts` imports.
- `npm --prefix server test`: **67/67 pass** (auth 20 + catalog 24 + orders 17 + env 3 + upload 3 = 67; duration 39.78s). FR4.6 green.
- Working-tree state before commit: `R  users.controller.js → users.controller.ts` (index) + `M` edits on cookie options.

## Báo cáo kỹ thuật nợ

- 14 `TODO(ts)` notes in `users.controller.ts`.
- 18 `: any` / `as any` occurrences, each paired with `TODO(ts)`:
  - 11× `sameSite: 'Strict' as any` (cookie behavior preservation; RFC case-insensitive).
  - `const dataToken: any` in `loginGoogle` (jwtDecode payload).
  - `req.user as any` on admin methods where augmentation shape doesn't carry extra fields.
  - Miscellaneous local `any` for Mongoose aggregate / query shape with TODO(ts).
- `otp-generator` imported via default import; no `@ts-expect-error` needed (typings resolve through `@types/otp-generator` already in lock).
- `BadRequestError` still returns 403 (NEVER rule; follow-up in post-migration-cleanup).

## Tests written but not executed

None.

## Deviations from the plan

- Step 2 revealed that 11 `@ts-expect-error` comments were misplaced (above `res.cookie(`, not above `sameSite`), so each `sameSite: 'Strict'` line was retyped as `sameSite: 'Strict' as any` with an inline `TODO(ts)` and the 11 unused `@ts-expect-error` lines deleted. This is minor cleanup inside the migration unit; no behavior change.
- Working-tree had `server/tests/` deleted locally (11 files) before the gate ran. Restored from HEAD via `git checkout HEAD -- server/tests/` because the 67-test suite is the mandated verification. Not committed (restoration undoes a local delete, not a source change).
