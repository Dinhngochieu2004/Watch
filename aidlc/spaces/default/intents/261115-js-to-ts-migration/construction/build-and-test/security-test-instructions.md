# Security test instructions

Scope `bugfix` + migration: no new attack surface introduced; no new security control added or removed.

Preserved controls (verified by characterization suite):

- JWT auth via cookie + `checkAuth` middleware; 401 on missing/bad token.
- `authAdmin` middleware blocks non-admin users on admin endpoints (403 characterization).
- bcrypt for password hashing; salt rounds unchanged (10).
- Cookie flags preserved: `httpOnly: true`, `secure: true`, `sameSite: 'Strict'` (kept byte-for-byte via `as any` cast; see u15 code-summary).
- Secrets exclusively from `process.env` (NEVER rule); grep for hardcoded keys returns empty on the migrated tree.

Known residual issues (pre-existing, not fixed in migration per NEVER rule):

- BUG-2 / BUG-3 — HTTP status code for business errors is 403 instead of 400/409. Not a security defect by itself, but caller branching may misinterpret.
- `cookieHeader!` non-null assertion in `socket.ts` — crashes if a client connects without a cookie. Not exploitable beyond DoS the server already has.
- Null-deref TODO(ts) in `payments.controller.ts`, `message.controller.ts` — unauthenticated callers can crash the process by hitting the callback endpoints with bad `vnp_OrderInfo` / `orderInfo`. Pre-existing; file a post-migration cleanup task.

No new security test added. Post-migration cleanup should:

- Add rate-limiting characterization on auth routes.
- Add a test that `authAdmin` rejects a fabricated admin cookie.
- Add OWASP ZAP baseline against the running image once dist/ is stable in CI.
