# Code Generation Plan — U19 u19-server-entry

## Summary

- Builds: `server/src/server.js` → `server.ts`. Typed Express `App`, `Request`, `Response`, `NextFunction`; typed error handler; `__dirname` → `process.cwd()` (project.md Deployment rule). Rename test setup import from `../../src/server.js` → `../../src/server.ts`.
- `server/package.json`: finalize scripts — `"dev": "tsx watch src/server.ts"`, `"start": "node dist/server.js"`, `"build": "tsc"` (keep).
- `server/Dockerfile`: add `RUN npm run build` before `CMD ["npm", "start"]`.
- Touches: 4 files (server.ts, package.json, Dockerfile, tests/setup/server.mjs).
- Tests: `tsc --noEmit` exit 0; `npm --prefix server test` 67/67 pass; **`npm run build` must produce `server/dist/server.js`**; `git ls-files server/src -- '*.js'` empty (FR7.1 server side complete).

## Nguồn

- Unit: U19 `u19-server-entry` in `unit-of-work.md` (kind `standalone`, components ServerEntry + BuildAndDeployConfig). Explicitly ends server-side `.js` presence.
- Requirements: FR4.1 (server entry migrate), FR4.2 (Dockerfile build step), FR4.6, FR7.1 (server), FR5 (deployment); NFR1, NFR2.
- Rule `project.md` Deployment: scripts final state; Dockerfile `RUN npm run build`; `__dirname` → `process.cwd()`; uploads path remains `/app/src/uploads`.

## Thiết kế

- `server.ts`:
  - `import express, { Express, Request, Response, NextFunction } from 'express';`
  - `import { createServer } from 'node:http';`
  - `import { initSocket } from './socket';`
  - `import bodyParser from 'body-parser';`
  - `import cors from 'cors';`
  - `import cookieParser from 'cookie-parser';`
  - `import path from 'path';`
  - `import routes from './routes/index';`
  - `import connectDB from './config/connectDB';`
  - `import { askQuestion } from './utils/chatbot';`
  - `import 'dotenv/config';`
  - `app.use(express.static(path.join(process.cwd(), 'src')));` — `__dirname/../src` from project root becomes `./src`; Docker WORKDIR `/app` keeps the resolution.
  - Error handler typed: `(err: any, req: Request, res: Response, next: NextFunction) => { ... }` (`err: any` + TODO because Express's error type isn't strict).
  - Chatbot handler typed `async (req: Request, res: Response)`.
- `package.json`: scripts final state.
- `Dockerfile`: insert `RUN npm run build` line.
- `tests/setup/server.mjs`: update one require path.

## Phạm vi và những gì KHÔNG làm

- Không đổi body of initSocket, connectDB, routes.
- Không đổi EXPOSE 3000 hay port literal.
- Không thêm service docker-compose.

## Bước thực hiện

- [x] **Step 1 — Baseline**: tsc + tests pass.
- [x] **Step 2 — Rename**: `git mv src/server.js src/server.ts`.
- [x] **Step 3 — Write server.ts**: ES imports, typed app + handlers, `process.cwd()`.
- [x] **Step 4 — Update package.json scripts** to final state.
- [x] **Step 5 — Update Dockerfile** add `RUN npm run build`.
- [x] **Step 6 — Update test setup** to import `server.ts`.
- [x] **Step 7 — Verify**: tsc exit 0; tests 67/67; `npm --prefix server run build` produces `server/dist/server.js`; `git ls-files server/src -- '*.js'` empty.
- [x] **Step 8 — Commit** (single commit for the 4 files) — `741108d`.
- [x] **Step 9 — Update docs**.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR4.1 | Step 2, Step 3 |
| FR4.2 | Step 5 |
| FR4.6 | Step 7 |
| FR7.1 (server, final) | Step 2, Step 7 |
| FR5 | Step 4, Step 5 |
| NFR1 | Step 3 |
| NFR2 | Step 3 |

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

- Lớp áp dụng: Environment/build configuration + API / endpoint (server entry).
- Scope floor: 67 tests green; `npm run build` must succeed (produces `dist/`).
