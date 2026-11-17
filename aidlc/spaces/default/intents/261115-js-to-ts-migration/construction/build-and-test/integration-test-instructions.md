# Integration test instructions

The entire 67-test suite is already integration-level: each test spins up the real `src/server.ts` on port 3000 against a MongoDB in-memory server and drives it via supertest. There is no separate integration tier.

To run:

```
npm --prefix server test
```

Scope note: the migration is `bugfix` + `test-after`; no fresh integration test written. The existing integration coverage was authored at u5–u7 against the JS baseline and must stay green across the migration.

Mocks used (do NOT replace with real services in test):

- Gemini via `vi.mock('../src/utils/chatbot')`.
- Cloudinary via `vi.mock('cloudinary')`.
- Gmail via `vi.mock` of `sendMailForgotPassword`.
- VNPay via `vi.mock('vnpay')` + sandboxed URL builder.
- MoMo via `vi.mock` of `axios.post` to `test-payment.momo.vn`.

Boundary coverage:

- MongoDB: real (in-memory).
- HTTP: real (supertest against listening server).
- Cookies / sessions: real cookie-parser.
- File upload: real multer, writes to a temp dir inside `server/src/uploads/`.

New integration tests added to the suite in post-migration cleanup should keep the same mock boundaries.
