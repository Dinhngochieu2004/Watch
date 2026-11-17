# Requirement-to-test traceability matrix (test-pro)

| Requirement | Satisfied by | Verifying test(s) |
|---|---|---|
| FR4.1 server entry TS | `server/src/server.ts` (u19) | `tests/*.ts` all import `src/server.ts` via tsx register; failure to compile fails every test |
| FR4.2 Dockerfile build step | `server/Dockerfile` RUN npm run build | not auto-tested here; verified by `npm --prefix server run build` producing `dist/server.js` |
| FR4.3 auth middleware TS | `checkAuth.ts` + `tokenSevices.ts` (u12) | `tests/auth.test.ts` — protected endpoints 401 on bad / missing token |
| FR4.4 utils TS | `utils/chatbot.ts`, `utils/SendMail/sendMailForgotPassword.ts` (u11) | `tests/auth.test.ts` forgot-password path exercises mail util; chatbot path not tested (external) |
| FR4.5 controllers TS | `controllers/*.ts` (u13–u17) | `tests/catalog.test.ts`, `tests/orders.test.ts`, `tests/auth.test.ts` — one branch per public method |
| FR4.5 routes TS | `routes/*.ts` (u18) | every characterization test hits HTTP routes; route wiring is implicit |
| FR4.5 socket TS | `socket.ts` (u17) | not in characterization suite; verified manually via C9/C10 |
| FR4.6 67 tests stay green | all units | every CI run of `npm --prefix server test` |
| FR5 scripts final | `server/package.json` (u19) | `npm --prefix server run build` exit 0 |
| FR6.* client TS | `client/src/**/*.tsx` (u20–u28) | manual C1–C10 (pending u28) + `tsc --noEmit` + Vite build |
| FR7.1 server | u11–u19 | `git ls-files 'server/src/**/*.js'` empty |
| FR7.1 client | u20–u28 | pending u28 commit |
| NFR1 no behavior change | all units | 67/67 characterization identical to pre-u11 |
| NFR2 no bare any | all units | every `any` paired with `TODO(ts):` grep-verifiable |
| NFR6 git mv | all units | `git log --format=%s --diff-filter=R` shows renames |

Coverage note (scope `bugfix` test-after): no fresh coverage floor applied; 67-suite coverage of the pre-migration surface remains the operative target.
