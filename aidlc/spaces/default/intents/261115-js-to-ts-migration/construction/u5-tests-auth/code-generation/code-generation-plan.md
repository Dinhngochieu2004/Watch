# Code Generation Plan — U5 u5-tests-auth

## Summary

- Builds: harness test server (vitest + supertest + mongodb-memory-server, nạp `server.js` một lần trong cùng tiến trình) và bộ test đặc tả cho đăng ký, đăng nhập, phiên (auth/refresh/logout), đăng nhập Google và quên mật khẩu/OTP, chạy trên code JS hiện tại
- Touches: `server/package.json` + `server/package-lock.json` (4 devDependency, script `test`), `server/vitest.config.mjs`, `server/tests/setup/*` (mới), `server/tests/auth.test.ts` (mới); không đổi file nào trong `server/src`
- Tests: 20 test tích hợp HTTP trong `server/tests/auth.test.ts`, gồm 4 test khoá bug có sẵn (`// BUG: 7`, `// BUG: 11`, `// BUG: 15`)

## Nguồn

- Unit: U5 `u5-tests-auth` trong `inception/units-generation/unit-of-work.md` (kind `spec`): harness vitest (`isolate: false`, `fileParallelism: false`, setup đặt `CONNECT_DB` và mock trước khi nạp `server.js` một lần), test đăng ký, đăng nhập, quên mật khẩu/OTP.
- Yêu cầu: FR4.1, FR4.2 (nhóm đăng ký, đăng nhập, quên mật khẩu/OTP), FR4.3, FR4.4, FR4.6 trong `inception/requirements-analysis/requirements.md`. FR4.5 (upload) và FR4.7 (env Gemini/VNPay/MoMo) thuộc U7.
- Rule `project.md` (Testing Posture): dùng `vitest` + `supertest` + `mongodb-memory-server`; chạy in-process, không refactor `server.js`; `MONGO_URI` trỏ tới mongodb-memory-server (biến thật trong code là `CONNECT_DB`, Assumption A1); mock dịch vụ ngoài; test chạy trên JS hiện tại và phải pass y hệt sau khi chuyển sang TS, kể cả `BadRequestError` trả 403. Way of Working: được thêm devDependency `vitest`, `supertest`, `mongodb-memory-server`, `@types/*`.
- Code đã đọc: `server/src/server.js`, `config/connectDB.js`, `routes/index.js`, `routes/users.routes.js`, `controllers/users.controller.js`, `auth/checkAuth.js`, `services/tokenSevices.js`, `core/*.response.js`, `models/{users,apiKey,otp}.model.js`, `utils/SendMail/sendMailForgotPassword.js`.
- Bug có sẵn liên quan (theo `inception/reverse-engineering/developer-scan.md`): BUG-7 (`forgotPassword` trả response trong callback `bcrypt.hash`), BUG-11 (`loginGoogle` chỉ `jwtDecode`, không xác minh chữ ký), BUG-15 (`BadRequestError` trả 403).

## Quyết định thiết kế cần bạn biết khi duyệt

1. **Mock bằng `vi.spyOn` trên module dùng chung, không dùng `vi.mock`.** Code server nạp module bằng `require()` (CommonJS). `vi.mock` của vitest chỉ chặn `import` mà vitest tự biến đổi, nên không chặn được `require()` trong `server/src`. Harness lấy đúng đối tượng module mà server dùng (qua `createRequire`), rồi dùng `vi.spyOn` để thay các hàm gọi ra ngoài: `nodemailer.createTransport` (trả về `{ sendMail: vi.fn() }`) và `google.auth.OAuth2.prototype.getAccessToken` (trả token giả). Cách này giữ đúng ý của rule (mock dịch vụ ngoài bằng vitest) và vẫn hoạt động sau khi các file chuyển sang `import` ở U8–U19, vì `import` một package CommonJS trả về cùng đối tượng `module.exports`.
2. **Nạp server bằng `require` gốc của Node, có đăng ký hook CommonJS của `tsx`.** Setup gọi `register()` của `tsx/cjs/api` (tsx đã có trong devDependencies từ U0), rồi `require('../src/server.js')`. Hiện tại chưa cần hook vì toàn bộ là `.js`. Hook này để khi U8–U18 đổi dần file sang `.ts`, `server.js` vẫn `require` được chúng và test không phải sửa (FR4.6).
3. **Biến môi trường giả được đặt trước khi nạp server.** `dotenv.config()` không ghi đè biến đã có. Setup đặt mọi tên trong `server/.env.example` thành giá trị giả (ví dụ `JWT_SECRET=test-jwt-secret`, `SECRET_CRYPTO=test-secret-crypto`) và `CONNECT_DB` = URI của mongodb-memory-server, nên giá trị thật trong `server/.env` không được dùng. Không đọc hay in `server/.env`.
4. **Cookie đặt `secure: true`, nên test tự gửi header `Cookie`.** supertest chạy qua HTTP thường, nên cookie jar không gửi lại cookie `secure`. Test đọc `Set-Cookie` từ response rồi gửi lại bằng `.set('Cookie', ...)`.
5. **Gọi server qua cổng thật.** `server.js` không export `app` và tự `listen(3000)`. Setup chờ `mongoose.connection` mở và cổng 3000 nhận kết nối, rồi test dùng `supertest('http://127.0.0.1:3000')`. Không được có server dev nào đang chạy ở cổng 3000 khi chạy test.
6. **Phiên bản devDependency chọn cho Node 20** (image backend là `node:20`): `vitest@^3.2.7` (vitest 5 yêu cầu Node ≥ 22.12), `mongodb-memory-server@^10`, `supertest@^7`, `@types/supertest@^7`. Lần chạy đầu, `mongodb-memory-server` tải binary `mongod` rồi dùng cache (FR4.1 cho phép).

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào trong `server/src`. Không sửa BUG-7, BUG-11, BUG-15: test khoá đúng hành vi hiện tại và có comment `// BUG: <số>`.
- Không thêm test cho sản phẩm, giỏ hàng, coupon (U6), đơn hàng, VNPay, upload, env (U7). Harness U5 được viết để U6/U7 dùng lại.
- Không đổi `server/Dockerfile`, `server/tsconfig.json` (test nằm ngoài `src`, nên `tsc` không kiểm và không build chúng), hay `docker-compose.yaml`.
- Không đổi Docker: image backend vẫn `npm install` cả devDependencies (mốc U0), nên sẽ cài thêm 4 package này. Nếu postinstall của `mongodb-memory-server` làm lệnh Docker đã duyệt fail, mình dừng lại và hỏi bạn, không tự đổi Dockerfile.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npx --prefix server tsc --noEmit -p server/tsconfig.json` thoát 0; `server/package.json` có script `test` giả (`exit 1`); chưa có thư mục `server/tests`; `git status --porcelain server/src` rỗng.
- [x] **Step 2 — Dựng test runner** (runner chưa có, nên dựng trước test đầu tiên): `npm --prefix server install --save-dev vitest@^3.2.7 supertest@^7 mongodb-memory-server@^10 @types/supertest@^7`. Đổi script `"test"` trong `server/package.json` thành `"vitest run"`. Tạo `server/vitest.config.mjs`: `environment: 'node'`, `include: ['tests/**/*.test.ts']`, `globalSetup: ['tests/setup/global-setup.mjs']`, `setupFiles: ['tests/setup/server.mjs']`, `pool: 'forks'`, `poolOptions.forks.singleFork: true`, `isolate: false`, `fileParallelism: false`, `testTimeout: 30000`, `hookTimeout: 120000`. Chạy `npm --prefix server test -- --passWithNoTests` để xác nhận runner khởi động.
- [x] **Step 3 — Harness**:
  - `server/tests/setup/global-setup.mjs`: khởi động `MongoMemoryServer`, gán `process.env.CONNECT_DB` = URI của nó trước khi worker được tạo, và dừng nó ở teardown.
  - `server/tests/setup/env.mjs`: đặt giá trị giả cho mọi tên trong `server/.env.example`, trừ `CONNECT_DB`.
  - `server/tests/setup/mocks.mjs`: dùng `createRequire` và `vi.spyOn` để mock `nodemailer.createTransport` và `google.auth.OAuth2.prototype.getAccessToken`, theo Quyết định 1. Export `sentMails` (mảng các lần `sendMail` được gọi) để test đọc OTP.
  - `server/tests/setup/server.mjs` (setupFile): chạy `env.mjs`, rồi `mocks.mjs`, rồi `register()` của `tsx/cjs/api`, rồi `require('../../src/server.js')` đúng một lần (có cờ trên `globalThis` để không nạp lại). Sau đó chờ kết nối mongoose và cổng 3000.
  - `server/tests/helpers.ts`: `api` (supertest tới `http://127.0.0.1:3000`), `cookiesFrom(res)` (gom `Set-Cookie` thành header `Cookie`), `resetDb()` (xoá dữ liệu mọi collection, gọi trong `beforeEach`), `createUser(...)` (đăng ký qua API).
- [x] **Step 4 — Test đặc tả auth** trong `server/tests/auth.test.ts` (test-after: code JS đã có, test khoá hành vi hiện tại):
  - Đăng ký (`POST /api/register`):
    1. Thành công: trả 201, `message: 'Đăng ký thành công'`, `metadata` có `token` và `refreshToken`, có 3 cookie `token`, `logged=1`, `refreshToken` (đều có `Secure`, `SameSite=Strict`), user lưu với `typeLogin: 'email'` và mật khẩu đã hash.
    2. Thiếu trường: trả 403 và message `'Vui lòng nhập đày đủ thông tin'` (`// BUG: 15`).
    3. Email đã tồn tại: trả 403 và message `'Người dùng đã tồn tại'` (`// BUG: 15`).
  - Đăng nhập (`POST /api/login`):
    4. Thành công: trả 200, `message: 'Đăng nhập thành công'`, có 3 cookie.
    5. Sai mật khẩu: trả 403, `'Tài khoản hoặc mật khẩu không chính xác !!!'`.
    6. Email không tồn tại: trả 403, cùng message.
    7. User `typeLogin: 'google'`: trả 403, `'Vui lòng đăng nhập bằng Google'`.
  - Phiên:
    8. `GET /api/auth` có cookie `token`: trả 200; giải mã `metadata.auth` bằng AES với `SECRET_CRYPTO` giả, kết quả chứa đúng email.
    9. `GET /api/auth` không có cookie: trả 401, `'Vui lòng đăng nhập'`.
    10. `GET /api/auth` có token sai: trả 401, `'Vui lòng đăng nhập lại'`.
    11. `GET /api/refresh-token` có cookie `refreshToken`: trả 200, `message: 'Refresh token thành công'`, có cookie `token` mới.
    12. `GET /api/logout`: trả 200, `'Đăng xuất thành công'`, header xoá cả 3 cookie, apikey của user bị xoá. Sau đó `GET /api/auth` với token cũ trả 401.
  - Đăng nhập Google (`POST /api/login-google`):
    13. Credential là JWT không có chữ ký hợp lệ, với email mới: trả 200 và tạo user `typeLogin: 'google'` (`// BUG: 11` — không xác minh chữ ký).
    14. Email đã có: trả 200, không tạo user thứ hai.
  - Quên mật khẩu (`POST /api/forgot-password`):
    15. Thiếu email: trả 403, `'Vui lòng nhập email'`.
    16. Email không tồn tại: trả 403, `'Email không tồn tại'`.
    17. Thành công: trả 200, `message: 'Gửi thành công !!!'`, có cookie `tokenResetPassword`. `sendMail` giả được gọi một lần với đúng email và OTP 6 chữ số; có một bản ghi otp với `type: 'forgotPassword'` (`// BUG: 7` — response gửi trong callback của `bcrypt.hash`).
  - Đặt lại mật khẩu (`POST /api/reset-password`):
    18. Không có cookie `tokenResetPassword`: trả 403, `'Vui lòng gửi yêu cầu quên mật khẩu'`.
    19. OTP sai: trả 403, `'Sai mã OTP hoặc đã hết hạn, vui lòng lấy OTP mới'`.
    20. OTP đúng (lấy từ `sentMails`): trả response thành công như code hiện tại. Sau đó đăng nhập bằng mật khẩu mới trả 200, còn mật khẩu cũ trả 403.
  - Message, status và tên cookie trong mỗi khẳng định lấy nguyên văn từ code hiện tại. Nếu khi chạy thấy hành vi thật khác mô tả ở trên, mình khoá theo hành vi thật, ghi lại chỗ lệch vào `code-summary.md`, và **không** sửa `server/src`.
- [x] **Step 5 — Chạy và kiểm** (theo `unit-test-instructions.md`):
  - `npm --prefix server test -- tests/auth.test.ts` thoát 0: 20 test pass, 0 skip.
  - Chạy lại lần hai: kết quả y hệt (không phụ thuộc thứ tự, không `EADDRINUSE`).
  - Test không gọi mạng thật: mock `sendMail` được gọi, và không có request ra ngoài (FR4.3).
  - `npx --prefix server tsc --noEmit -p server/tsconfig.json` và `npx --prefix client tsc --noEmit -p client/tsconfig.json` thoát 0.
  - `git status --porcelain server/src` vẫn rỗng.
  - `npx --prefix server prettier --check` trên các file mới thoát 0. Nếu `server` không có prettier, chạy bằng prettier của client (`npx --prefix client prettier --check <file>`), vì `.prettierrc` nằm ở gốc repo.
  - Lệnh Docker đã duyệt thoát 0 (chạy ở checkpoint).
- [x] **Step 6 — Commit và tài liệu**: commit `test(server): U5 harness vitest + test đặc tả auth trên code JS`. Commit chỉ gồm `server/package.json`, `server/package-lock.json`, `server/vitest.config.mjs` và `server/tests/**` (NFR5). Kiểm bằng `git show --stat HEAD`. Sau đó cập nhật `code-summary.md` (gồm số test pass, là mốc cho FR4.6), `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.1 | Step 2, Step 3, Step 5 |
| FR4.2 (đăng ký, đăng nhập, quên mật khẩu/OTP) | Step 4 (test 1–20), Step 5 |
| FR4.3 | Step 3 (mock), Step 5 |
| FR4.4 | Step 4 (test 2, 3, 13, 17 có `// BUG:`) |
| FR4.6 (mốc số test) | Step 5, Step 6 |
| NFR4 (không dùng secret thật) | Step 3 (env giả) |
| NFR5, NFR6 | Step 5, Step 6 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "bugfix",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "project",
      "text": "- Repo chưa có test: Unit 1 viết test đặc tả hành vi (characterization) bằng `vitest` + `supertest` + `mongodb-memory-server` cho các API chính: đăng ký/đăng nhập/OTP, sản phẩm, giỏ hàng, đơn hàng, coupon, thanh toán VNPay (mock), upload.\n- Test chạy in-process, không refactor `server.js`: đặt `MONGO_URI` trỏ tới mongodb-memory-server, `vi.mock` dịch vụ ngoài, rồi import `server.js` (tự listen cổng 3000) và gọi bằng supertest.\n- Test chạy trên code JS hiện tại và phải pass giống hệt sau khi chuyển sang TS, kể cả hành vi hiện có như `BadRequestError` trả HTTP 403.\n- Không gọi dịch vụ thật (Gemini, Cloudinary, Gmail, VNPay, MoMo) trong test; dùng mock.\n\n- Hành vi UI và socket được xác nhận bằng một checklist thủ công cố định kèm kết quả mong đợi; mỗi unit client chạy các mục liên quan, unit client cuối chạy toàn bộ. (learned 2026-11-15)"
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:98048f89f86581ef85dc4228d4f198814c7b85bb44738653da809a2668bb64b8",
  "contract_sha256": "sha256:b5ecde505435880d67db0684a1761a84bf9e5c30480b7754890a8161038860c2"
}
```

## Áp dụng Testing Contract cho unit này

- Đây là unit test đặc tả: code nghiệp vụ (JS) đã có sẵn và không đổi, nên phần "implement" của test-after là code hiện tại. Unit này viết và chạy test cho lớp API/endpoint, đi qua business logic, data access và model qua HTTP với MongoDB thật trong bộ nhớ.
- Runner chưa có, nên Step 2 dựng runner và chạy thử trước test đầu tiên (`runner_ready_before_first_test`).
- Strategy Standard: thành phần "Auth" (users controller phần auth, checkAuth, tokenSevices) được phủ bằng 20 test, chia theo 6 endpoint nhóm (mỗi nhóm 2–5 test). Đây là test tích hợp ở biên HTTP, đúng loại `project.md` yêu cầu. Không viết unit test riêng cho từng hàm, vì sẽ phải refactor hoặc đổi file nguồn.
- Scope floor (regression có mục tiêu): unit không sửa bug. Bug có sẵn được khoá bằng test 2, 3 (BUG-15), 13 (BUG-11) và 17 (BUG-7).
- "Giữ suite hiện có xanh": trước unit này chưa có test. Từ U5, toàn bộ test server là cổng chất lượng của mọi unit server sau (Mandated).
