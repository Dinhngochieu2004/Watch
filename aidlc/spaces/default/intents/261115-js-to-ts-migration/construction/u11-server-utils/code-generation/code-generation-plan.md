# Code Generation Plan — U11 u11-server-utils

> Retroactive record. Code already shipped in commit `50ade27` ("chore(ts): U11 utils sang TypeScript (server)"). This plan documents what was done.

## Summary

- Builds: 2 utility files `server/src/utils/chatbot.js` and `server/src/utils/SendMail/sendMailForgotPassword.js` renamed to `.ts`; CommonJS export shape kept; type signatures for Gemini chatbot call and nodemailer mail sender added at the module boundary only.
- Touches: 2 files renamed; no runtime behavior change (schema, response body, side effects all preserved).
- Tests: `npx --prefix server tsc --noEmit` exits 0; `npm --prefix server test` 67/67 pass (FR4.6).

## Nguồn

- Unit: U11 `u11-server-utils` in `inception/units-generation/unit-of-work.md` (kind `embedded`, components ServerCore): `utils/chatbot.js`, `utils/SendMail/sendMailForgotPassword.js`.
- Requirements: FR4.4 (server utils migrate), FR4.6 (tests stay green), FR7.1 (no `.js` in `server/src` by end); NFR1, NFR2.
- Rule `project.md`: giữ hình dạng export (`module.exports = { … }` → named exports); type ở biên; không đổi hành vi.

## Thiết kế

- `chatbot.ts`: typed signature for the Gemini call (prompt in, string out); error handling branch preserved.
- `sendMailForgotPassword.ts`: typed nodemailer `transporter`, typed args `{ to, otp }`; template string loader unchanged.
- Export shape: both files use `module.exports = { … }` originally → named exports (`export const …`). Callers in `.js` controllers keep working via `require()`.

## Bước thực hiện

- [x] **Step 1 — Baseline**: `tsc --noEmit` + 67 server tests pass before start.
- [x] **Step 2 — Rename**: `git mv` both files to `.ts` (history preserved).
- [x] **Step 3 — Syntax**: CommonJS `require`/`module.exports` → ES `import`/named export; typed function signatures.
- [x] **Step 4 — Verify**: `tsc --noEmit` exits 0; 67 tests still pass.
- [x] **Step 5 — Commit**: `50ade27`.

## Traceability

| Yêu cầu | Bước |
|---|---|
| FR4.4 | Step 3 |
| FR4.6 | Step 4 |
| FR7.1 (partial, server utils subset) | Step 2, Step 4 |
| NFR1, NFR2 | Step 3, Step 4 |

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

- Lớp áp dụng: server utility (Business logic). "Implement" là đổi cú pháp + type signature. "Test" là `tsc --noEmit` + existing suite (FR4.6).
- Scope floor: no behavior change; 67 server tests stay green.
