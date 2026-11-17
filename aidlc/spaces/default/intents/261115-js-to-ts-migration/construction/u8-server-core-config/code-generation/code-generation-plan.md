# Code Generation Plan — U8 u8-server-core-config

## Summary

- Builds: `server/src/core/{error.response,success.response,statusCodes,reasonPhrases}.js` và `server/src/config/{connectDB,vnpay}.js` → `.ts` (bằng `git mv`, chỉ thêm type và đổi cú pháp module, logic giữ nguyên)
- Touches: 6 file trên; một commit chỉ phía server
- Tests: toàn suite server 67 test (U5–U7) phải pass y hệt; `tsc --noEmit` hai phía; `npm --prefix server run build`; lệnh Docker đã duyệt

## Nguồn

- Unit: U8 `u8-server-core-config` trong `inception/units-generation/unit-of-work.md` (kind `service`, thành phần ServerCore): `core/*` (4), `config/connectDB`, `config/vnpay.js` (không được dùng: migrate, ghi `TODO(ts)`, không xoá).
- Yêu cầu: FR5.1 (đổi tên `.js` → `.ts` bằng `git mv`), FR5.2/FR5.3 (giữ hình dạng export, CommonJS ở runtime), FR5.7, FR4.6 (test pass y hệt); NFR2, NFR3, NFR5, NFR6.
- Rule `project.md` (Code Style): `import`/`export` trong `.ts`, compile ra CommonJS; `module.exports = { a, b }` → named export; `module.exports = X` → `export = X`; chỉ khai báo type ở biên.
- Code đã đọc: 6 file trên; `server/tsconfig.json` (`target: ES2022`, `module: commonjs`, `strict: false`, `esModuleInterop`); 19 chỗ `require('../core/...')` trong controllers/auth và `require('./config/connectDB')` trong `server.js` (đều là `.js`, không ghi đuôi). `config/vnpay.js` không được file nào import.

## Thiết kế

- **Hình dạng export (giữ để các file `.js` còn `require()` được):**
  - `error.response`: `module.exports = { ConflictRequestError, BadRequestError, BadUserRequestError, BadUser2RequestError }` → `export class ...` cho từng class.
  - `success.response`: `module.exports = { OK, Created }` → `export class OK`, `export class Created`; `SuccessResponse` giữ không export như cũ.
  - `statusCodes`, `reasonPhrases`: `module.exports = { KEY: value, ... }` (344 dòng mỗi file) → `export const KEY = value;` cho từng khoá, giữ nguyên comment JSDoc và thứ tự. Bên trong `error.response.ts`/`success.response.ts` đổi `const statusCodes = require('./statusCodes')` thành `import * as statusCodes from './statusCodes'` (cùng đối tượng lúc chạy).
  - `connectDB`: `module.exports = connectDB` → `export = connectDB`; `require('mongoose')` → `import Mongoose from 'mongoose'`; `require('dotenv').config()` → `import dotenv from 'dotenv'` + `dotenv.config();` đặt ngay sau import (thứ tự chạy như cũ).
  - `vnpay`: `module.exports = { ... }` → `export const tmnCodeVNPAY = ...` (4 named export), thêm `// TODO(ts): file không được import ở đâu — xem xét xoá ở đợt dọn dẹp sau migrate`.
- **Field của class:** `tsconfig` có `target: ES2022`, nên field khai báo kiểu thường sẽ thành class field lúc chạy (define semantics). Để output giữ y hệt bản JS, khai báo bằng `declare`: `declare statusCode: number;` trong `ErrorResponse`; `declare message: string; declare statusCode: number; declare metadata: unknown;` trong `SuccessResponse`. Không có field nào được thêm vào object lúc chạy, thứ tự khoá JSON giữ nguyên.
- **Type ở biên:** tham số constructor `(message?: string, statusCode?: number)`; `SuccessResponse` nhận `{ message?: string; statusCode?: number; reasonPhrasesCode?: string; metadata?: unknown }`; `send(res: Response, header = {})` với `Response` của `express`.
- **Giữ nguyên:** chuỗi `'use stric'` (lỗi chính tả có sẵn, không tác dụng — chỉ ghi TODO cho đợt dọn dẹp), tham số `header` không dùng, `useNewUrlParser`/`useUnifiedTopology` (deprecated, chỉ cảnh báo), `catch` chỉ log trong `connectDB`.

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào import các module này (vẫn là `.js`, `require` không ghi đuôi; `tsx` lúc dev/test và `tsc` lúc build đều resolve `.ts`).
- Không sửa BUG-15 (`BadRequestError` mặc định 403) hay bug nào khác; không xoá `config/vnpay.ts` (theo unit-of-work).
- Không đổi `tsconfig.json`, `package.json`, Dockerfile.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (67 pass), `tsc --noEmit` server và client thoát 0, `npm --prefix server run build` thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: runner từ U5; lệnh kiểm của unit là toàn suite `npm --prefix server test` (unit không thêm test mới: hành vi được khoá bởi 67 test đặc tả, đặc biệt status/message của `BadRequestError`, `BadUserRequestError`, `OK`, `Created`).
- [x] **Step 3 — Đổi tên (FR5.1)**: `git mv` 6 file `.js` → `.ts`.
- [x] **Step 4 — Chuyển cú pháp và thêm type** theo mục Thiết kế. Nếu `tsc` báo lỗi không xử lý được bằng type thường: `@ts-expect-error` kèm `// TODO(ts): <lý do>`. Không dùng `any`.
- [x] **Step 5 — Kiểm tra sau khi sửa**:
  - `npm --prefix server test`: 67 pass, 0 skip, chạy hai lần.
  - `npx --prefix server tsc --noEmit -p server/tsconfig.json` và client thoát 0.
  - `npm --prefix server run build` thoát 0; `dist/core/*.js`, `dist/config/*.js` dùng `exports.X`/`module.exports =` (kiểm bằng đọc file sinh ra), không có `exports.default` cho các module trên.
  - `git log --follow` của 6 file thấy commit cũ (thêm `-M20%` nếu file nhỏ như `vnpay.ts`).
  - Không có `any`/`@ts-ignore` mới; prettier pass trên 6 file.
  - Lệnh Docker đã duyệt (ở checkpoint).
- [x] **Step 6 — Commit và tài liệu** (người dùng chọn tách 2 commit để giữ lịch sử, 2026-11-17):
  - Commit 1 `chore(ts): U8 đổi tên core + config .js → .ts (nội dung giữ nguyên)`: chỉ `git mv` 6 file, nội dung y hệt bản `.js` (git nhận rename 100%). Trước khi commit, kiểm ở trạng thái này: `tsc --noEmit` server thoát 0 và `npm --prefix server test` 67 pass; nếu `tsc` báo lỗi ở file `.ts` còn `module.exports`/`require`, ghi lại và vẫn giữ commit 1 chỉ đổi tên (không sửa nội dung), vì trạng thái đúng là sau commit 2.
  - Commit 2 `chore(ts): U8 core + config sang TypeScript (server)`: đổi cú pháp và type như Step 4.
  - Kiểm `git log --follow --oneline` của cả 6 file thấy commit cũ `.js`; `git show --stat -M` của hai commit chỉ gồm 6 file.
  - Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json` (mỗi `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR5.1 | Step 3, Step 5 |
| FR5.2, FR5.3 | Step 4, Step 5 (build ra CommonJS, giữ hình dạng export) |
| FR5.7 | Step 4 (`TODO(ts)` cho `vnpay.ts`) |
| FR4.6 | Step 5 (67 test pass y hệt) |
| NFR2, NFR3, NFR5, NFR6 | Step 5, Step 6 |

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

- Unit migrate kiểu dữ liệu, không đổi hành vi: phần "implement" là đổi cú pháp và thêm type (Step 3–4); phần "test" là chạy lại 67 test đặc tả đã có (Step 5). Các test này đi qua mọi đường dùng `BadRequestError`, `BadUserRequestError`, `OK`, `Created` và `connectDB` (server khởi động được trong harness).
- Không viết test mới cho từng class: hành vi đã được khoá ở biên HTTP; thêm unit test riêng sẽ trùng lặp.
- Scope floor: không sửa bug; BUG-15 vẫn được khoá bởi các test có `// BUG: 15`.
- "Giữ suite hiện có xanh": 67/67 pass là điều kiện qua unit.
