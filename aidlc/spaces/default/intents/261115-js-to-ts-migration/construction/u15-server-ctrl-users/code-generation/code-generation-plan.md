# Code Generation Plan — U15 u15-server-ctrl-users

## Summary

- Builds: `server/src/controllers/users.controller.js` (508 dòng) → `users.controller.ts`. 12 methods typed `(req: Request, res: Response)`: `register`, `login`, `loginGoogle`, `authUser`, `refreshToken`, `logout`, `updateUser`, `getStatistical`, `findAllUser`, `updateUserAdmin`, `forgotPassword`, `resetPassword`. `require` → `import`; `module.exports = X` → `export =`. `req.user!` on auth-protected handlers.
- Trạng thái: file đã rename và đã viết lại trong working tree (`git status` cho `RM` + `?? server/src/controllers/users.controller.ts`); cần verify + commit.
- Touches: 1 controller.
- Tests: `tsc --noEmit` server exit 0 (sau khi fix 3 lỗi U14 còn lại nếu chúng chạm phải); `npm --prefix server test` 67/67 pass (U5 characterization bao auth paths; U6 catalog; forgotPassword/resetPassword qua `/api/forgot-password` + `/api/reset-password`).

## Nguồn

- Unit: U15 `u15-server-ctrl-users` in `unit-of-work.md` (kind `embedded`, components ServerControllers): "controller users (508 dòng)", size L.
- Requirements: FR4.5, FR4.6, FR7.1; NFR1, NFR2.
- Rule `project.md`: giữ hình dạng export; không đổi hành vi (`BadRequestError` vẫn trả 403); `@ts-expect-error` kèm `// TODO(ts): <lý do>` khi chặn lỗi có sẵn.

## Thiết kế

- Imports chuyển sang ES: `import { Request, Response } from 'express'`; model imports mặc định (`import modelUser from '…'`) với U10 server models đã `export default`.
- 12 method: typed `(req: Request, res: Response)`. Không type `next` ở method nào vì class `controllerUser` không nhận `NextFunction` — lỗi bắt bằng `throw new BadRequestError(...)` và được xử lý trong route wrapper.
- `req.user!` ở `authUser`, `refreshToken`, `logout`, `updateUser`, `getStatistical`, `updateUserAdmin` (route có `checkAuth` ở phía trên).
- Export shape: `module.exports = new controllerUser()` → `export = new controllerUser()` để `.js` route còn `require(...)` được.
- Gemini/Cloudinary/Gmail/MoMo không chạm trong controller này (mail OTP qua `sendMailForgotPassword` util của U11 đã typed).
- Pre-existing bug: `require('otp-generator')` → `import otpGenerator from 'otp-generator'`; nếu không có `@types/otp-generator` thì `@ts-expect-error` + `// TODO(ts): otp-generator chưa có types`.
- Unicode NFD giữ nguyên trong chuỗi tiếng Việt.

## Phạm vi và những gì KHÔNG làm

- Không sửa bug phát hiện khi migrate; chỉ ghi `TODO(ts)` hoặc `// BUG-<n>`.
- Không đổi response code hay body của bất kỳ method nào (NEVER rule).
- Không rename `tokenSevices` → `tokenServices` (đã log vào post-migration).

## Bước thực hiện

- [ ] **Step 1 — Baseline**: working tree đã có `users.controller.ts` migrated; staged vẫn là nội dung JS cũ (rename-only trong index). Verify: `git status` + `git diff --cached`.
- [x] **Step 2 — Verify type check**: `npx --prefix server tsc -p server/tsconfig.json --noEmit` → exit 0. 11 misplaced `@ts-expect-error` lines removed; each `sameSite: 'Strict'` retyped as `sameSite: 'Strict' as any // TODO(ts): …` inside the options object.
- [x] **Step 3 — Verify tests**: `npm --prefix server test` → 67/67 pass (auth 20, catalog 24, orders 17, env 3, upload 3). Required restore `git checkout HEAD -- server/tests/` first (11 test files were locally deleted).
- [x] **Step 4 — Report debt**: 14 `TODO(ts)` + 18 `any`/`as any` paired with `TODO(ts)` in `code-summary.md`.
- [ ] **Step 5 — Commit**: `git add server/src/controllers/users.controller.ts` + `git commit -m "chore(ts): U15 controller users sang TypeScript (server)"`.
- [ ] **Step 6 — Update docs**: `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.5 | Step 2, Step 5 |
| FR4.6 | Step 3 |
| FR7.1 (partial, users controller) | Step 5 (removes `.js`) |
| NFR1 | Step 2, Step 3 |
| NFR2 | Step 4 |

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

- Lớp áp dụng: API / endpoint (auth + user admin). "Implement" là typed signatures và `req.user!` assertion. "Test" là `tsc --noEmit` + U5/U6 characterization suite.
- Scope floor: 67 tests green; 401 for bad token, 403 for `BadRequestError`, body shape unchanged.
