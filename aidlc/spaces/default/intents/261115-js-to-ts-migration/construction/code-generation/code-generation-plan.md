# Code Generation Plan — Migrate còn lại (U9–U19, U28)

## Summary

Chạy single-stage Code Generation cho 12 unit chưa hoàn tất, migrate toàn bộ 36 file `.js` server và 3 file `.jsx` client còn lại sang TypeScript. Giữ nguyên hành vi runtime, schema MongoDB, response API, và UI.

| Unit | Thành phần | File chính | Độ phức tạp |
|---|---|---|---|
| U9 | ServerTypes | 3 file type mới (`auth.ts`, `express.d.ts`, `socket.d.ts`) | S |
| U10 | ServerModels | 11 model `.js` → `.ts` + `types/models.ts` | M |
| U11 | ServerCore | `chatbot.js`, `sendMailForgotPassword.js` → `.ts` | S |
| U12 | ServerAuth | `checkAuth.js` + `tokenSevices.js` → `.ts` | S |
| U13 | ServerControllers | blog, category, coupon, previewProduct controllers → `.ts` | M |
| U14 | ServerControllers | products, cartUser controllers → `.ts` | M |
| U15 | ServerControllers | users controller (508 dòng) → `.ts` | L |
| U16 | ServerControllers | payments controller (362 dòng) → `.ts` | L |
| U17 | ServerSocket+Controllers | `socket.js` + message controller → `.ts` | M |
| U18 | ServerRoutes | 10 route files → `.ts` | M |
| U19 | ServerEntry+BuildConfig | `server.js` → `server.ts`, `__dirname` → `process.cwd()`, Dockerfile update | M |
| U28 | ClientEntry | `App.jsx`, `Routes/index.jsx`, `main.jsx` → `.tsx` | S |

## Nguồn

- `inception/units-generation/unit-of-work.md`: unit U9–U19, U28
- `inception/requirements-analysis/requirements.md`: FR5.1–FR5.7, FR6.1, FR6.5, FR7.1, FR4.6; NFR1–NFR6
- `aidlc/spaces/default/memory/project.md`: thứ tự migrate, export shape, deployment milestones, code style, forbidden/mandated rules
- Per-unit plans đã có: U9 (`code-generation-plan.md`), U10 (`code-generation-plan.md`)

## Quy tắc chung

1. **`git mv`** đổi tên `.js` → `.ts` / `.jsx` → `.tsx` (FR5.1, ALWAYS rule)
2. **Giữ hình dạng export**: `module.exports = { a, b }` → named export; `module.exports = X` → `export = X` (FR5.2, FR5.3)
3. **CommonJS output** (server): `import`/`export` trong `.ts`, compile ra CJS
4. **Không đổi hành vi**: schema MongoDB, API response, UI, socket — giữ nguyên (NEVER rule)
5. **`@ts-expect-error`** kèm `// TODO(ts): BUG-<n>` hoặc `// TODO(ts): <lý do>` (NEVER rule: không `any`/`@ts-ignore` trần)
6. **Không hardcode secret**: đọc từ `process.env` / `import.meta.env` (NEVER rule)
7. **Type ở biên**: request/response, model Mongoose, props, hook return; ưu tiên type suy luận
8. **Bug phát hiện**: ghi TODO, KHÔNG sửa trong cùng commit

## Thứ tự thực hiện (unit-major, serial)

Theo thứ tự project.md: config/utils → types → models → middleware/auth → services → controllers → routes → socket → server.ts → client entry.

Mỗi unit:
1. Đọc code JS hiện tại
2. `git mv` đổi tên
3. Chuyển cú pháp `import`/`export`, thêm type
4. Kiểm tra: `tsc --noEmit` server + client, test server (67 pass), build server
5. Commit `chore(ts): U<n> <mô tả> (server|client)`
6. Cập nhật `code-summary.md`, `source-manifest.json`, `traceability.json`

### U9 — Server Types (3 file mới)

- Tạo `server/src/types/auth.ts` (AuthPayload), `express.d.ts` (augment `Request.user`), `socket.d.ts` (augment `Socket.userId`)
- Không đổi file `.js` nào; chỉ thêm type
- Kiểm augment bằng file tạm, xoá sau
- Commit: `chore(ts): U9 type dùng chung req.user + socket.userId (server)`

### U10 — Server Models (11 model + types/models.ts)

- `git mv` 11 `.model.js` → `.model.ts`
- Tạo `server/src/types/models.ts` với interface cho mỗi model
- Giữ nguyên mọi schema (kể cả `require: true` sai chính tả, BUG-6 `Date.now()`)
- `export = mongoose.model<IX>('tên', schema)`
- Commit: `chore(ts): U10 models sang TypeScript (server)`

### U11 — Server Utils (chatbot, SendMail)

- `git mv` `chatbot.js` → `.ts`, `sendMailForgotPassword.js` → `.ts`
- Import Gemini SDK, nodemailer types; giữ secret từ `process.env`
- Commit: `chore(ts): U11 utils sang TypeScript (server)`

### U12 — Server Auth (checkAuth + tokenSevices)

- `git mv` 2 file → `.ts`
- Import `AuthPayload` từ U9; type `Request`, `Response`, `NextFunction`
- `tokenSevices` giữ hình dạng `module.exports = { ... }` → named exports
- Commit: `chore(ts): U12 auth sang TypeScript (server)`

### U13 — Server Controllers nhỏ (4 file)

- `git mv` blog, category, coupon, previewProduct `.controller.js` → `.ts`
- Type `Request`, `Response`; giữ `req.user` dùng `AuthPayload` từ augment
- Commit: `chore(ts): U13 controllers nhỏ sang TypeScript (server)`

### U14 — Server Controllers catalog (2 file)

- `git mv` products, cartUser `.controller.js` → `.ts`
- File lớn hơn: products (~300 dòng), cartUser (~200 dòng)
- Commit: `chore(ts): U14 controllers catalog sang TypeScript (server)`

### U15 — Server Controller users (1 file, 508 dòng)

- `git mv` `users.controller.js` → `.ts`
- Nhiều hàm: register, login, forgotPassword, verifyOTP, resetPassword, getInfo, updateInfo, getAllUsers, updateRole, etc.
- Commit: `chore(ts): U15 controller users sang TypeScript (server)`

### U16 — Server Controller payments (1 file, 362 dòng)

- `git mv` `payments.controller.js` → `.ts`
- VNPay/MoMo tích hợp; secret từ `process.env` (đã chuyển ở U3)
- Commit: `chore(ts): U16 controller payments sang TypeScript (server)`

### U17 — Server Socket + Message Controller

- `git mv` `socket.js` → `.ts`, `message.controller.js` → `.ts`
- Phụ thuộc vòng socket ↔ message: gom cùng unit
- Import `Socket` augment từ U9
- Commit: `chore(ts): U17 socket + message sang TypeScript (server)`

### U18 — Server Routes (10 file)

- `git mv` 10 route files (kể cả `index.js`) → `.ts`
- Cấu hình multer giữ nguyên; type `Router`
- Commit: `chore(ts): U18 routes sang TypeScript (server)`

### U19 — Server Entry + Build Config

- `git mv` `server.js` → `server.ts`
- `__dirname` → `process.cwd()` cho mọi đường dẫn runtime
- `package.json`: `"start": "node dist/server.js"`, `"dev": "tsx watch src/server.ts"`
- `server/Dockerfile`: thêm `RUN npm run build` trước `CMD ["npm","start"]`
- Xác nhận không còn `.js` trong `server/src` (FR7.1 server)
- Commit: `chore(ts): U19 server entry + Dockerfile sang TypeScript (server)`

### U28 — Client Entry (3 file)

- `git mv` `App.jsx` → `.tsx`, `Routes/index.jsx` → `.tsx`, `main.jsx` → `.tsx`
- Xác nhận không còn `.jsx` trong `client/src` (FR7.1 client)
- Chạy toàn bộ checklist C1–C10
- Commit: `chore(ts): U28 client entry sang TypeScript (client)`

## Phạm vi và những gì KHÔNG làm

- Không refactor logic, không đổi tên biến/hàm, không đổi cấu trúc thư mục
- Không sửa bug phát hiện trong quá trình migrate (ghi TODO)
- Không nâng cấp dependency (trừ `@types/*` nếu cần)
- Không đổi schema MongoDB, response API, UI behavior
- Không trộn file server và client trong cùng commit

## Truy vết bước → yêu cầu

| Yêu cầu | Unit |
|---|---|
| FR5.1 (git mv server) | U9–U19 |
| FR5.2, FR5.3 (export shape, CJS) | U10–U19 |
| FR5.4 (type augment) | U9 |
| FR5.5 (type model Mongoose) | U10 |
| FR5.7 (TODO(ts) cho lỗi type) | U9–U19 |
| FR6.1 (migrate client) | U28 |
| FR6.5 (client checklist) | U28 |
| FR7.1 (không còn .js/.jsx) | U19, U28 |
| FR4.6 (test giữ nguyên) | Mỗi unit |
| NFR1 (behavior preservation) | Mỗi unit |
| NFR2 (quality gate) | Mỗi unit |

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
