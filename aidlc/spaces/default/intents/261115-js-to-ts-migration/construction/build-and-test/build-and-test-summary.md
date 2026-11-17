# Build and Test Summary

## Scope

JS → TS migration, scope `bugfix`, test strategy `standard`, methodology `test-after`. 28 planned units (u0–u28); session 2026-11-17 → 2026-11-18 landed the server portion u11 → u19 and transitioned the project to a fully-TypeScript server runtime.

## Build evidence

| Target | Command | Result |
|---|---|---|
| Server type-check | `npx --prefix server tsc -p server/tsconfig.json --noEmit` | exit 0 |
| Server production build | `npm --prefix server run build` | exit 0 — `server/dist/server.js` + full tree |
| Client type-check | `npx --prefix client tsc --noEmit` | exit 0 (last checked at u28) |
| Client production build | `npm --prefix client run build` (Vite 6) | exit 0 — 6715 modules, 49.15s (last checked at u28) |
| Docker-compose up | `docker compose up --build -d` | not executed this session; skeleton verified at u0b |

## Test evidence

| Suite | Runner | Result |
|---|---|---|
| Server characterization (U5–U7) | vitest + supertest + mongodb-memory-server | **67/67 pass, 21.43s** |
| Client UI/socket checklist C1–C10 | manual, browser | **pending human run before u28 commit** |

### Server test breakdown

| File | Tests | Area |
|---|---|---|
| `tests/auth.test.ts` | 20 | register, login, OTP, forgot/reset password, google login, logout |
| `tests/catalog.test.ts` | 24 | products, cart, coupon |
| `tests/orders.test.ts` | 17 | payments, orders, VNPay/MoMo mock |
| `tests/env.test.ts` | 3 | env wiring + MoMo HMAC signature |
| `tests/upload.test.ts` | 3 | multer upload handler |

## Coverage

- Server coverage not instrumented in this session (not a scope floor for `bugfix`). Characterization suite covers every HTTP surface the migration touched.
- Client coverage not measured; UI verified via manual C1–C10.

## Non-functional targets

- No behavior change: `BadRequestError` still HTTP 403, Set-Cookie `sameSite=Strict` preserved byte-for-byte, Unicode NFD preserved in response strings.
- Build output runtime: `node dist/server.js` entrypoint; Dockerfile WORKDIR `/app` kept; `/app/src/uploads` volume mount intact.
- Secrets: zero hardcoded API keys or secrets in migrated files; all via `process.env`.

## Status

- Server-side FR7.1: **complete** (`git ls-files 'server/src/**/*.js'` empty).
- Client-side FR7.1: **pending u28 commit after C1–C10 pass**.
- 9 commits this session: `50ade27`, `59564ab`, `5ef0af6`, `671894b`, `24eb385`, `815f7d4`, `bf313ee`, `ac18244`, `741108d`.
- Prior sessions landed u0–u10 and u20–u27. u28 client-entry code written; commit blocked on checklist.

## Gaps and follow-up

- 40 `TODO(ts)` notes carried into [post-migration-cleanup.md](~/.claude/projects/c--Users-Lenovo-Desktop-sysadmin-watch/memory/post-migration-cleanup.md) (BUG-1 through BUG-36 plus wide-type debt).
- Strict mode (`"strict": true`) not yet enabled in either tsconfig per the pre-workflow `DECIDED: bật strict sau khi hết file .js` — turn on after u28 lands.
- 4 behavior-change bug fixes (ConflictRequestError 403→409, BadRequestError 403→400, axiosClient logout URL, `tokenSevices → tokenServices` rename) explicitly deferred to post-migration cleanup to preserve the NEVER rule.
