# Unit Test Instructions — U5 u5-tests-auth

## Test framework

- `vitest@^3.2.7` (chạy được trên Node 20 của image backend), `supertest@^7`, `mongodb-memory-server@^10`, `@types/supertest@^7` (devDependency của `server/`).
- Cấu hình ở `server/vitest.config.mjs`: chạy tuần tự trong một worker (`pool: 'forks'`, `singleFork: true`, `isolate: false`, `fileParallelism: false`), `globalSetup` khởi động mongodb-memory-server, `setupFiles` đặt env giả, đăng ký mock, rồi nạp `server/src/server.js` đúng một lần.
- Script: `"test": "vitest run"` trong `server/package.json`.

## Điều kiện trước khi chạy

- Không có tiến trình nào đang nghe cổng 3000 (tắt `npm run dev` của server và stack Docker nếu đang chạy, vì `server.js` tự `listen(3000)`).
- Lần chạy đầu cần mạng để `mongodb-memory-server` tải binary `mongod`. Các lần sau dùng cache, không cần mạng.
- Không cần MongoDB ngoài và không cần `server/.env`: setup đặt giá trị giả cho mọi biến môi trường mà code đọc.

## Lệnh của unit này

Chạy từ thư mục gốc repo. Mỗi lệnh phải thoát 0.

1. Test của unit: `npm --prefix server test -- tests/auth.test.ts`. Kỳ vọng 20 test pass, 0 skip.
2. Type check server: `npx --prefix server tsc --noEmit -p server/tsconfig.json`
3. Type check client: `npx --prefix client tsc --noEmit -p client/tsconfig.json`
4. Không đổi code nghiệp vụ (in ra rỗng là đạt): `git status --porcelain server/src`
5. Code style: `npx --prefix client prettier --check server/vitest.config.mjs "server/tests/**/*.{ts,mjs}"`

## Mục tiêu coverage

Không có ngưỡng coverage. `project.md` không đặt ngưỡng, và scope không có sàn 80%. Thước đo của FR4.6 là số test pass: ghi số test pass của lệnh 1 vào `code-summary.md`. Mọi unit server sau phải giữ đúng số đó, không có test bị skip mới. Build and Test kiểm toàn bộ suite.

## Mock / stub

- Không dùng `vi.mock` cho module của server, vì code server nạp module bằng `require()`, mà `vi.mock` không chặn được `require()`. Mock bằng `vi.spyOn` trên đúng đối tượng module mà server dùng (lấy qua `createRequire`):
  - `nodemailer.createTransport` trả về `{ sendMail: vi.fn() }`. Các lần gọi được ghi vào `sentMails`, và test lấy OTP từ đó.
  - `google.auth.OAuth2.prototype.getAccessToken` trả về token giả.
- Không gọi Gmail/OAuth2, Gemini, VNPay, MoMo hay Cloudinary thật (FR4.3).

## Dữ liệu test

- `beforeEach` xoá dữ liệu mọi collection, nên mỗi test tự tạo dữ liệu qua API (`createUser`) và không phụ thuộc thứ tự chạy.
- Cookie của server có `Secure`, nên test đọc `Set-Cookie` và tự gửi lại bằng header `Cookie`.
- JWT của Google cho test 13–14 được ghép tay (header và payload base64url, chữ ký bất kỳ), không dùng khoá thật.
