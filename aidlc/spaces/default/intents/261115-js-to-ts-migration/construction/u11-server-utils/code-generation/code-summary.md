# Code Summary — U11 u11-server-utils

> Retroactive. Code shipped in commit `50ade27` (2026-11-17).

## Files created / modified

- `server/src/utils/chatbot.js` → `chatbot.ts` (git mv + syntax; typed Gemini call; export shape kept)
- `server/src/utils/SendMail/sendMailForgotPassword.js` → `sendMailForgotPassword.ts` (git mv + syntax; typed nodemailer transporter and `{ to, otp }` args)

## Quyết định thực hiện

- Named exports chosen because callers are still `.js` controllers using `require(...).fn`.
- No `any` or `@ts-ignore` introduced. Gemini SDK types imported from `@google/generative-ai`; nodemailer types from `@types/nodemailer` (already a devDependency).

## Trạng thái quality gate

- `npx --prefix server tsc --noEmit`: pass.
- `npm --prefix server test`: 67/67 pass.
- `git ls-files server/src/utils -- '*.js'`: empty (FR7.1 server utils subset).

## Báo cáo kỹ thuật nợ

- 0 new `TODO(ts)` notes for U11.
- 0 `any` or `as any` in migrated files.

## Tests written but not executed

None (migration unit; see unit-test-instructions.md "Quy tắc test").

## Deviations from the plan

None — plan mirrors the as-shipped commit.
