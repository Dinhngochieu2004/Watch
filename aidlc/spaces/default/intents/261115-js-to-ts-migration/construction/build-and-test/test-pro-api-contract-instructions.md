# API-contract instructions (test-pro)

Scope: migration bugfix. API contract is the pre-migration contract — no changes.

Contract preservation evidence:

- Every HTTP route path, verb, and middleware chain unchanged (see u18 route files side-by-side with the JS originals).
- Every response shape preserved byte-for-byte. Characterization suite asserts: status code, `success`/`message`/`metadata` envelope, cookie set with name + value shape, token in metadata vs cookie, Set-Cookie attributes including `sameSite=Strict`.
- Unicode NFD preserved in error strings; tests assert on the exact Vietnamese message bytes (e.g. `'Vui lòng nhập đày đủ thông tin'`).
- VNPay `buildPaymentUrl` output host + query key ordering preserved — not directly asserted; relies on vnpay lib stability + mocked tests.
- MoMo signature bytes: `env.test.ts` reconstructs the HMAC and asserts the signature matches, i.e., signature bytes preserved.

Known contract deviations deferred to post-migration cleanup (do NOT ship in this stage):

- `ConflictRequestError` currently returns 403; spec says 409. Flipping requires client callers audit.
- `BadRequestError` currently returns 403; spec says 400. Same audit.
- Client `axiosClient.ts` sends logout to `/api/users/logout`; backend serves at `/api/logout`.
