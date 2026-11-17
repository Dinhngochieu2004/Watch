# Cross-Unit Traceability

Maps each requirement to the units that satisfied it and the commits.

## Functional

| Requirement | Statement | Units | Commits |
|---|---|---|---|
| FR4.1 | Server entry file (`server.js` → `server.ts`) | u19 | `741108d` |
| FR4.2 | Server Dockerfile adds `RUN npm run build` | u19 | `741108d` |
| FR4.3 | Server auth middleware migrated | u12 | `59564ab` |
| FR4.4 | Server utils (chatbot, mail) migrated | u11 | `50ade27` |
| FR4.5 | Server controllers (blog, category, coupon, previewProduct, products, cartUser, users, payments, message) migrated | u13, u14, u15, u16, u17 | `5ef0af6`, `671894b`, `24eb385`, `815f7d4`, `bf313ee` |
| FR4.5 | Server routes (10 files + index) migrated | u18 | `ac18244` |
| FR4.5 | Server socket migrated | u17 | `bf313ee` |
| FR4.6 | Server characterization suite stays 67/67 | every | every |
| FR5 | Server package.json scripts final state (dev/start/build) | u19 | `741108d` |
| FR6.1 | Client component renames `.jsx → .tsx` | u20–u27 | prior session |
| FR6.1 | Client entry (App/Routes/main) `.jsx → .tsx` | u28 | pending (client commit blocked on C1–C10) |
| FR6.5 | Client checklist C1–C10 run at final client unit | u28 | pending |
| FR7.1 | `server/src/**/*.js` empty | u11–u19 | `741108d` closes this |
| FR7.1 | `client/src/**/*.jsx` empty | u20–u28 | pending u28 commit |

## Non-functional

| Requirement | Statement | How verified |
|---|---|---|
| NFR1 | No runtime behavior change | 67/67 characterization tests green on same assertions as JS baseline; Set-Cookie preserved byte-for-byte; Unicode NFD preserved |
| NFR2 | No new bare `any` or `@ts-ignore` unexplained | Every `any` / `@ts-expect-error` paired with `TODO(ts): …` |
| NFR6 | File renames via `git mv` | All renames in commit history are `R <old> -> <new>` |

## Pre-existing bugs preserved during migration

| BUG | Area | TODO(ts) sites | Deferred to |
|---|---|---|---|
| BUG-1 | `'use stric'` typo in error.response | fixed at u8 | n/a |
| BUG-2 | ConflictRequestError returns 403 (should 409) | n/a | post-migration-cleanup |
| BUG-3 | BadRequestError returns 403 (should 400) | n/a | post-migration-cleanup |
| BUG-4 | Duplicate `/api/users` in routes/index | u18 `TODO(ts)` | post-migration-cleanup |
| BUG-5 | axiosClient logout URL wrong | u20 client TODO(ts) | post-migration-cleanup |
| BUG-6 | `tokenSevices` filename typo | — | post-migration-cleanup |
| BUG-7..36 | Client UI/data bugs | 40 TODO(ts) in `client/src` | post-migration-cleanup |
