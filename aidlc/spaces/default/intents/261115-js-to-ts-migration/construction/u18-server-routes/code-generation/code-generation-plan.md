# Code Generation Plan — U18 u18-server-routes

## Summary

- Builds: 10 route files `server/src/routes/*.js` → `.ts`. `require` → `import` (`import { Router } from 'express'`); `module.exports = router` → `export = router` (single-module-export shape kept so `index.ts` can keep its `require` + call pattern). Multer config in `index.ts` typed with `Multer` types from `@types/multer` (installed in U13).
- Touches: 10 files. No route path change, no handler wiring change, no multer behavior change.
- Tests: `tsc --noEmit` exit 0; `npm --prefix server test` 67/67 pass (routes exercised end-to-end by characterization suite).

## Nguồn

- Unit: U18 `u18-server-routes` in `unit-of-work.md` (kind `embedded`, components ServerRoutes): 10 route files + multer config.
- Requirements: FR4.5 (server routes migrate), FR4.6, FR7.1; NFR1, NFR2.
- Rule `project.md`: giữ hình dạng export; không đổi route path.

## Thiết kế

- Per-route file:
  - `import { Router, Request, Response } from 'express';`
  - `const router = Router();`
  - `import controllerX from '../controllers/x.controller';` (`.controller.ts` uses `export =`, works with default import under esModuleInterop).
  - `import { asyncHandler, authUser, authAdmin } from '../auth/checkAuth';`
  - Multer import where used: `import multer from 'multer';`.
  - `export = router;` — keeps `require('./users.routes')` returning the Router.
- `index.ts`:
  - typed `routes(app: Express)`.
  - multer storage typed via `multer.StorageEngine`.
  - upload handler `(req: Request, res: Response) => void`.
  - Keep duplicate `app.get('/api/users', ...)` (BUG-5; log for post-migration).

## Phạm vi và những gì KHÔNG làm

- Không xóa duplicate route `/api/users` (bug; TODO comment only).
- Không đổi multer destination hay naming.
- Không đổi order of route registration.

## Bước thực hiện

- [ ] **Step 1 — Baseline**: tsc + 67 tests.
- [ ] **Step 2 — Rename**: `git mv` 10 files.
- [ ] **Step 3 — Write each route.ts**: typed Router + default imports of controllers; `export = router`.
- [ ] **Step 4 — Write index.ts**: typed routes(app: Express); multer typed; upload handler typed.
- [ ] **Step 5 — Verify**: tsc exit 0; 67 tests pass.
- [ ] **Step 6 — Report debt**: count TODO(ts) + any/as any.
- [ ] **Step 7 — Commit**.
- [ ] **Step 8 — Update docs**.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.5 | Step 3, Step 4 |
| FR4.6 | Step 5 |
| FR7.1 (partial, routes subset) | Step 2, Step 5 |
| NFR1 | Step 3, Step 4 |
| NFR2 | Step 6 |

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

- Lớp áp dụng: API / endpoint. Tests = characterization suite (routes are the surface the suite calls).
- Scope floor: 67 tests green; route paths and method bindings byte-identical.
