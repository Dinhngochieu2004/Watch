# Code Generation Plan — U1 u1-ts-skeleton-server

## Summary

- Builds: bộ khung TypeScript cho server — `tsconfig.json`, devDependencies `typescript`/`@types/*`, script `"build": "tsc"` (chỉ để kiểm tra)
- Touches: `server/tsconfig.json` (mới), `server/package.json` (+ `package-lock.json`)
- Tests: không có test tự động (test runner chỉ có từ U5); 5 lệnh kiểm tra có kết quả mong đợi

## Nguồn

- Unit: U1 `u1-ts-skeleton-server` trong `inception/units-generation/unit-of-work.md` (kind `packaging`).
- Yêu cầu: FR2.1, FR2.2 (phần của U1), FR2.5 trong `inception/requirements-analysis/requirements.md`; NFR2, NFR7.
- Rule: `aidlc/spaces/default/memory/project.md`, mục Walking Skeleton (giá trị `tsconfig`) và mục Deployment, mốc "Từ `u1-ts-skeleton-server`": thêm `typescript`, `tsconfig.json`, `"build": "tsc"`; lệnh build chỉ để kiểm tra, Dockerfile chưa dùng.

## Phạm vi và những gì KHÔNG làm

- Không đổi file nào trong `server/src`, không đổi tên `.js` nào.
- Không đổi `"start"` (vẫn `tsx src/server.js`) và `"dev"`. Không đổi `server/Dockerfile` (chưa `RUN npm run build`). Chạy server từ `dist/` (phần còn lại của FR2.2) để tới U19, theo mốc của `project.md`, vì `__dirname` chưa đổi sang `process.cwd()`.
- Không đụng `client/` (U2).
- Không đọc, in ra hay sửa `.env`.
- Không thêm `@types/*` cho các thư viện khác ngoài `node` và `express`; các unit sau thêm khi file của chúng thành `.ts` và cần type.

## Bước thực hiện

- [ ] **Step 1 — Ghi lại trạng thái ban đầu**. Ghi `scripts` và `devDependencies` hiện tại của `server/package.json` vào `code-summary.md`. Xác nhận `server/src` chỉ có file `.js` (ngoài `uploads/`), nên không có asset `.json`/template cần copy vào `dist/`.
- [ ] **Step 2 — Kiểm tra test runner** (Testing Contract `runner_step`). Server chưa có test runner (script `test` là `echo ... && exit 1`); unit này không thêm runner (vitest đến ở U5). Lệnh kiểm tra của unit là các lệnh trong `unit-test-instructions.md`.
- [ ] **Step 3 — devDependencies** (FR2.1, NFR7): trong `server/` chạy `npm install --save-dev typescript @types/node@^20 @types/express@^4` để cập nhật cả `package-lock.json`. `@types/node` ^20 khớp Node 20; `@types/express` ^4 khớp Express 4. Không đổi `dependencies`.
- [ ] **Step 4 — `server/tsconfig.json`** (FR2.1), thụt 4 space theo `.prettierrc`:
  ```json
  {
      "compilerOptions": {
          "target": "ES2022",
          "module": "commonjs",
          "moduleResolution": "node",
          "allowJs": true,
          "checkJs": false,
          "strict": false,
          "esModuleInterop": true,
          "skipLibCheck": true,
          "rootDir": "src",
          "outDir": "dist"
      },
      "include": ["src"],
      "exclude": ["node_modules", "dist", "src/uploads"]
  }
  ```
  Sáu giá trị bắt buộc lấy từ `project.md`. `target: ES2022` vì Node 20 hỗ trợ đủ. `skipLibCheck` để lỗi trong file `.d.ts` của thư viện không chặn build. Loại `src/uploads` vì đó là dữ liệu runtime.
- [ ] **Step 5 — Script `build`** (FR2.1): thêm `"build": "tsc"` vào `scripts` của `server/package.json`. Giữ nguyên `dev`, `start`, `test`. `dist/` đã có trong `.gitignore` gốc và `server/.dockerignore`.
- [ ] **Step 6 — Kiểm tra sau khi sửa** (chạy và ghi kết quả từng lệnh theo `unit-test-instructions.md`):
  - `npx tsc --noEmit` trong `server/` thoát 0 (FR2.1, NFR2).
  - `npm run build` trong `server/` thoát 0 và tạo `server/dist/server.js` (FR2.1). Xoá `server/dist` sau khi kiểm để không lẫn vào lần chạy sau.
  - `npm start` (vẫn chạy bằng `tsx`) trả 200 ở `GET /api/get-all-category` (FR2.2, phần U1). Máy dùng Node 26 không chạy được `jsonwebtoken`, nên kiểm bằng lệnh kiểm tra skeleton đã duyệt: `docker compose up --build`, backend chạy `npm start` trong image Node 20 (FR2.5).
  - `npm ls typescript @types/node @types/express` trong `server/` không báo lỗi.
  - `tsc --noEmit` phía client: không áp dụng vì client chưa có `tsconfig` (U2).
- [ ] **Step 7 — Tài liệu và truy vết**: viết `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR2.1 | Step 3, Step 4, Step 5, Step 6 |
| FR2.2 (phần U1: `npm start` vẫn bằng `tsx` trả 200; chạy từ `dist/` ở U19) | Step 6 |
| FR2.5 | Step 6 |
| NFR2 (`tsc --noEmit` server trước gate) | Step 6 |
| NFR7 (chỉ thêm devDependencies được phép) | Step 3 |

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

- Unit packaging chỉ đổi cấu hình build, không có lớp data model, repository, business logic, API hay frontend để test, nên 5 cặp "implement / test" của `plan_profile` không áp dụng. Chỉ áp dụng: cấu trúc dự án (Step 1), kiểm tra runner (Step 2), cấu hình môi trường/build (Step 3–5), tài liệu và truy vết (Step 7).
- "5–8 test mỗi thành phần" của chiến lược Standard không áp dụng cho file cấu hình; Step 6 có các lệnh kiểm tra với kết quả mong đợi rõ ràng.
- Regression có mục tiêu: unit này không sửa bug nào. Lệnh kiểm tra skeleton (`docker compose up --build` + `curl /api/get-all-category`) là regression cho hành vi chạy server không đổi.
- "Giữ suite hiện có xanh": repo chưa có test nào.
