# Code Generation Plan — U10 u10-server-models

## Summary

- Builds: 11 model Mongoose `server/src/models/*.model.js` → `.ts` (bằng `git mv`, schema giữ nguyên từng trường/option, chỉ thêm interface document và generic); interface đặt trong `server/src/types/models.ts` (mới)
- Touches: 11 file model + `server/src/types/models.ts`; commit chỉ phía server (tách commit rename nếu git không nhận rename, như U8)
- Tests: 67 test server pass y hệt (mọi model đều được đi qua: user, apikey, otp, product, category, previewProduct, cart, coupon, payments, blog qua upload; message không có test HTTP → kiểm bằng tsc + Docker); `tsc --noEmit` hai phía; build server; lệnh Docker

## Nguồn

- Unit: U10 `u10-server-models` trong `inception/units-generation/unit-of-work.md` (kind `service`, thành phần ServerModels): 11 model + type document; schema không đổi.
- Yêu cầu: FR5.1, FR5.2/FR5.3 (giữ hình dạng export, CommonJS), FR5.5 (type model Mongoose), FR5.7, FR4.6; NFR2, NFR3, NFR5, NFR6. Forbidden: NEVER đổi schema MongoDB.
- Rule `project.md`: `module.exports = X` → `export = X`; type ở biên gồm "model Mongoose"; type dùng chung ở `server/src/types/`.
- Code đã đọc: 11 model (251 dòng). Tất cả dạng `module.exports = mongoose.model('<tên>', schema)`; được `require` ở 33 chỗ (controllers, services, utils, auth, socket — đều `.js`).
- Đặc điểm có sẵn phải giữ nguyên:
  - Nhiều trường dùng `require: true` (sai chính tả của `required`, Mongoose bỏ qua nên **không** bắt buộc) ở users, cartUser, payments, blog, apiKey, previewProduct, category, otp. Đây là bug có sẵn chưa có trong danh sách → ghi bug mới, **không sửa** (sửa sẽ đổi hành vi validate).
  - `otp.model` `default: Date.now()` (BUG-6) giữ nguyên.
  - Tên model (`'user'`, `'products'`, `'cartUser'`, `'payments'`, `'Message'`, `'apikey'`, …), `ref` không khớp tên model (`'users'`, `'product'`, `'User'`), `timestamps`, index, enum giữ nguyên.

## Thiết kế

- Mỗi file: `import mongoose, { Schema } from 'mongoose'`; `const modelX = new Schema<IX>({ ... }, { timestamps: true })` với object schema **y hệt** bản JS; `export = mongoose.model<IX>('<tên>', modelX);`.
- `server/src/types/models.ts`: interface `IUser`, `IApiKey`, `IOtp`, `IProduct`, `ICategory`, `IPreviewProduct`, `ICartUser` (+ `ICartItem`), `ICoupon`, `IPayment` (+ `IPaymentItem`), `IBlog`, `IMessage` theo đúng trường schema; `ObjectId` dùng `Types.ObjectId`, `Date` cho trường Date; trường có `require: true` (không thật sự bắt buộc) và trường không required để **tuỳ chọn** (`?`) cho đúng hành vi thật. Không thêm `timestamps` vào interface trừ khi cần (`createdAt?`, `updatedAt?: Date`).
- Option `require: true`: nếu type `SchemaDefinition` của Mongoose 8 báo lỗi excess property, chặn bằng `@ts-expect-error` + `// TODO(ts): BUG-<số> 'require' sai chính tả, Mongoose bỏ qua` trên từng dòng (hoặc một cách gọn hơn không đổi object lúc chạy, ghi lại trong code-summary). Không đổi `require` thành `required`.
- Vì `checkJs: false`, các file `.js` dùng model không bị ảnh hưởng type. `tsx` (test) và `tsc` (build) đều resolve `require('../models/x.model')` sang `.ts`.

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào dùng model. Không sửa bug (kể cả `require`, `ref` sai, BUG-6). Không đổi tên collection, index, enum, default.
- Không đổi `tsconfig.json`, `package.json`.

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** vào `code-summary.md`: `npm --prefix server test` (67 pass), `tsc --noEmit` server và client thoát 0, `npm --prefix server run build` thoát 0.
- [x] **Step 2 — Kiểm tra test runner**: runner từ U5; lệnh kiểm của unit là toàn suite `npm --prefix server test`.
- [x] **Step 3 — Đổi tên (FR5.1)**: `git mv` 11 file `.js` → `.ts`. Nếu nội dung đổi nhiều đến mức git không nhận rename (kiểm `git diff --cached -M --stat`), làm như U8: commit 1 chỉ đổi tên (nội dung giữ nguyên), commit 2 chuyển cú pháp.
- [x] **Step 4 — Interface dùng chung** trong `server/src/types/models.ts` theo mục Thiết kế.
- [x] **Step 5 — Chuyển cú pháp từng model** theo mục Thiết kế; `export = mongoose.model<IX>(...)`.
- [x] **Step 6 — Kiểm tra sau khi sửa**: `npm --prefix server test` 67 pass, 0 skip, hai lần; `tsc --noEmit` hai phía thoát 0; `npm --prefix server run build` thoát 0, `dist/models/*.js` kết thúc bằng `module.exports = mongoose_1.default.model(...)` (hoặc tương đương), không `exports.default`; so schema: với mỗi model, `Object.keys(model.schema.paths)` và option `required` của từng path giống bản JS ở HEAD (viết một script kiểm tạm trong project, chạy bằng `tsx`, rồi xoá; ghi kết quả); `git log --follow` 11 file thấy commit cũ; prettier pass; không `any`/`@ts-ignore`; lệnh Docker (ở checkpoint).
- [x] **Step 7 — Commit và tài liệu**: commit `chore(ts): U10 models sang TypeScript (server)` (thêm commit đổi tên trước nếu cần), chỉ gồm file của unit; kiểm bằng `git show --stat -M`. Cập nhật `code-summary.md` (định nghĩa bug mới), `source-manifest.json`, `traceability.json` (mỗi `target` là một file).

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR5.1 | Step 3, Step 6 |
| FR5.2, FR5.3 | Step 5, Step 6 |
| FR5.5 | Step 4, Step 5 |
| FR5.7 | Step 5 (`TODO(ts)`) |
| FR4.6 | Step 6 |
| NFR2, NFR3, NFR5, NFR6 | Step 6, Step 7 |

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

- Lớp áp dụng: Data model / database behavior. "Implement" là đổi cú pháp + thêm interface (Step 3–5); "test" là (a) so sánh schema path/required trước–sau bằng script tạm, (b) chạy lại 67 test HTTP đi qua các model với MongoDB trong bộ nhớ (Step 6).
- Không viết test runtime mới cho từng model: schema không đổi và đã được kiểm bằng so sánh trực tiếp; thêm test sẽ trùng lặp.
- Scope floor: không sửa bug (`require` sai chính tả, BUG-6); suite hiện có phải xanh.
