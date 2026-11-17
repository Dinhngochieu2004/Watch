# Code Summary — U5 u5-tests-auth

> **Trạng thái: xong Step 1–6.** 20/20 test pass trên Node 26 local nhờ shim `SlowBuffer` chỉ trong setup test (bạn chọn, 2026-11-16). Đã commit.

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa:

- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `server/package.json` có script `"test": "echo \"Error: no test specified\" && exit 1"`.
- Chưa có thư mục `server/tests`.
- `git status --porcelain server/src`: rỗng.
- Không có tiến trình nào nghe cổng 3000 (`netstat -ano`).

## Test runner (Step 2)

- `npm --prefix server install --save-dev vitest@^3.2.7 supertest@^7 mongodb-memory-server@^10 @types/supertest@^7`: exit 0.
- Phiên bản đã cài: `vitest` 3.2.7, `supertest` 7.3.2, `mongodb-memory-server` 10.4.3, `@types/supertest` 7.2.1. Binary `mongod` tải ở lần chạy test đầu là MongoDB 7.0.24 (khoảng 600 MB).
- `server/package.json`: `"test": "vitest run"`.
- `npm --prefix server test -- --passWithNoTests __runner_smoke__`: exit 0 ("No test files found"). Runner khởi động được trước test đầu tiên.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `server/package.json` | Thêm 4 devDependency, script `test` → `vitest run`. |
| `server/package-lock.json` | Do `npm install` cập nhật (xem "Lệch so với kế hoạch"). |
| `server/vitest.config.mjs` (mới) | Đúng các tuỳ chọn trong plan: `pool: 'forks'`, `singleFork`, `isolate: false`, `fileParallelism: false`, `globalSetup`, `setupFiles`, timeout. |
| `server/tests/setup/global-setup.mjs` (mới) | Khởi động `MongoMemoryServer`, đặt `CONNECT_DB` trước khi tạo worker, dừng ở teardown. |
| `server/tests/setup/node-compat.mjs` (mới) | Shim `buffer.SlowBuffer = Buffer` khi thiếu (Node 25+), nạp trước mọi module khác. Chỉ cho test; production `node:20` không cần. Có TODO nâng/override dependency sau đợt migrate. |
| `server/tests/setup/env.mjs` (mới) | Giá trị giả cho mọi tên trong `server/.env.example` trừ `CONNECT_DB`. Không đọc `server/.env`. |
| `server/tests/setup/mocks.mjs` (mới) | `createRequire` + `vi.spyOn`: `nodemailer.createTransport` → `{ sendMail }` (ghi vào `sentMails`), `google.auth.OAuth2.prototype.getAccessToken` → token giả. |
| `server/tests/setup/server.mjs` (mới) | `node-compat.mjs` → `env.mjs` → `mocks.mjs` → `register()` của `tsx/cjs/api` → `require('../../src/server.js')` một lần (cờ `globalThis.__watchServerLoaded`), rồi chờ mongoose và cổng 3000. |
| `server/tests/helpers.ts` (mới) | `api`, `cookiesFrom`, `setCookies`, `resetDb`, `createUser`, `defaultUser`. |
| `server/tests/auth.test.ts` (mới) | 20 test theo Step 4 (test 1–20 của plan, cùng thứ tự). |

Không file nào trong `server/src` bị đổi.

## Kết quả kiểm tra (Step 5)

Chạy từ thư mục gốc repo, Node local v26.12.1, 2026-11-16.

| # | Lệnh | Exit | Kết quả |
|---|---|---|---|
| 1 | `npm --prefix server test` | 0 | PASS: 1 file, **20 pass, 0 skip** (mốc FR4.6) |
| 1b | Chạy lại lần hai | 0 | PASS: 20/20, không `EADDRINUSE` |
| 2 | `npx --prefix server tsc --noEmit -p server/tsconfig.json` | 0 | PASS |
| 3 | `npx --prefix client tsc --noEmit -p client/tsconfig.json` | 0 | PASS |
| 4 | `git status --porcelain server/src` | 0 | PASS (rỗng) |
| 5 | `npx --prefix client prettier --check server/vitest.config.mjs "server/tests/**/*.{ts,mjs}"` | 0 | PASS |
| — | FR4.3 (không gọi mạng thật) | — | PASS: test 17 và 20 khẳng định mock `sendMail` được gọi; `OAuth2.getAccessToken` là mock |
| 6 | Lệnh Docker đã duyệt | — | Chạy ở checkpoint |

## Đã gỡ chặn: Node 26 local

`jsonwebtoken` → `jws` → `jwa` → `buffer-equal-constant-time@1.0.1` đọc `require('buffer').SlowBuffer.prototype` lúc nạp; Node 25+ đã bỏ `SlowBuffer`. Bạn chọn shim trong setup test (không đụng `server/src`), production vẫn `node:20` và được kiểm bằng lệnh Docker. Shim phải nằm trong module riêng nạp đầu tiên, vì `mocks.mjs` nạp `googleapis` → `jws` → `jwa` trước thân `server.mjs` (lần thử đầu đặt shim trong thân `server.mjs` vẫn lỗi y như cũ).

**TODO sau đợt migrate:** `buffer-equal-constant-time` (qua `jsonwebtoken`) không chạy được trên Node 25+; cần nâng/override dependency để `npm run dev` chạy được trên Node 26.

## Bug có sẵn khoá bằng test (đã xác minh khi chạy)

- **BUG-15** (`BadRequestError` trả 403): test 2, 3 như plan; thêm comment ở test 5, 6, 7, 15, 16, 18, 19 và ở khẳng định mật khẩu cũ của test 20.
- **BUG-11** (`loginGoogle` chỉ `jwtDecode`): test 13, 14.
- **BUG-7** (`forgotPassword` trả response trong callback `bcrypt.hash`): test 17.

## Lệch so với kế hoạch

- Comment `// BUG: 15` được thêm vào mọi test khẳng định HTTP 403 từ `BadRequestError`, không chỉ test 2 và 3. FR4.4 yêu cầu mọi khẳng định trên hành vi có bug phải có comment. Không đổi khẳng định nào.
- Mock `sendMail` trả `{ messageId }`, không phải `vi.fn()` trả `undefined`. Nếu trả `undefined`, `info.messageId` sẽ ném lỗi và lỗi bị nuốt trong `catch` của `sendMailForgotPassword`. Response vẫn giống nhau.
- `npm install` nâng 8 package gián tiếp trong `server/package-lock.json` (vẫn trong range semver): `@mongodb-js/saslprep` 1.2.2→1.6.3, `bson` 6.10.3→6.10.4, `follow-redirects` 1.15.9→1.16.3, `form-data` 4.0.2→4.0.6, `hasown` 2.0.2→2.0.4, `semver` 7.7.1→7.8.6, `side-channel` 1.1.0→1.1.1, `side-channel-list` 1.0.0→1.0.1. Không package trực tiếp nào bị đổi version.
- npm báo postinstall của `mongodb-memory-server` không được chạy (`allowScripts`), nên binary `mongod` được tải ở lần chạy test đầu tiên.
- Thêm file `server/tests/setup/node-compat.mjs` (shim SlowBuffer) theo lựa chọn của bạn.

## Step 6 — Commit

`test(server): U5 harness vitest + test đặc tả auth trên code JS` — 10 file: `server/package.json`, `server/package-lock.json`, `server/vitest.config.mjs`, `server/tests/**` (kiểm bằng `git show --stat HEAD`).
