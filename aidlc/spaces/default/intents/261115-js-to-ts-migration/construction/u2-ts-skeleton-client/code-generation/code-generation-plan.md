# Code Generation Plan — U2 u2-ts-skeleton-client

## Summary

- Builds: bộ khung TypeScript cho client — `tsconfig.json`, `vite.config.js` → `vite.config.ts`, `src/vite-env.d.ts` (5 biến `VITE_*`), `typescript-eslint` cho `*.{ts,tsx}`
- Touches: `client/tsconfig.json` (mới), `client/vite.config.js` → `client/vite.config.ts` (`git mv`), `client/src/vite-env.d.ts` (mới), `client/eslint.config.js`, `client/package.json` (+ `package-lock.json`)
- Tests: không có test tự động (client không có test runner; hành vi UI kiểm bằng checklist từ các unit sau); 6 lệnh kiểm tra có kết quả mong đợi

## Nguồn

- Unit: U2 `u2-ts-skeleton-client` trong `inception/units-generation/unit-of-work.md` (kind `packaging`).
- Yêu cầu: FR2.3, FR2.4, FR2.5 (phần client) trong `inception/requirements-analysis/requirements.md`; NFR2, NFR7.
- Rule: `aidlc/spaces/default/memory/project.md`, mục Walking Skeleton (client: `tsconfig.json`, `vite.config.ts`, `src/vite-env.d.ts`; `npm run build` vẫn chạy), mục Deployment (output Vite vẫn là `dist/`), Mandated (`git mv`; trước gate chạy `tsc --noEmit` client, build client và `tsc` phía server vì server đã có tsconfig).

## Phạm vi và những gì KHÔNG làm

- Không đổi tên hay sửa file nào trong `client/src` ngoài việc thêm `src/vite-env.d.ts`. `index.html` vẫn trỏ `/src/main.jsx` (đổi ở U28).
- Không đổi nội dung cấu hình Vite (plugin `react()`, `tailwindcss()`), không đổi `outDir` nên output vẫn là `client/dist/`.
- Không đổi rule ESLint đang có cho `*.{js,jsx}`; không sửa 22 lỗi / 5 cảnh báo lint đang có sẵn (baseline `npx eslint .` hiện tại).
- Không đổi `client/Dockerfile`, `docker-compose.yaml`, không đụng `server/`.
- Không đọc, in ra hay sửa `client/.env`. `vite-env.d.ts` chỉ khai báo tên biến và kiểu, không chứa giá trị.

## Bước thực hiện

- [ ] **Step 1 — Ghi lại trạng thái ban đầu**. Ghi vào `code-summary.md`: `scripts`/`devDependencies` của `client/package.json`, nội dung `vite.config.js`, số lỗi/cảnh báo của `npx eslint .` (đang là 22 lỗi, 5 cảnh báo), và 4 biến `import.meta.env.VITE_*` đang được dùng trong `client/src` (`VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID`).
- [ ] **Step 2 — Kiểm tra test runner** (Testing Contract `runner_step`). Client không có script `test` và không có test runner. Unit này không thêm runner; lệnh kiểm tra là các lệnh trong `unit-test-instructions.md`.
- [ ] **Step 3 — devDependencies** (FR2.3, FR2.4, NFR7): trong `client/` chạy `npm install --save-dev typescript@^5 typescript-eslint` để cập nhật cả `package-lock.json`. Ghim `typescript@^5` vì `typescript-eslint` 8 chỉ hỗ trợ TypeScript `<6.1.0`, và cho khớp server (U1). Không đổi `dependencies`.
- [ ] **Step 4 — `client/vite.config.js` → `client/vite.config.ts`** (FR2.3): `git mv client/vite.config.js client/vite.config.ts`. Giữ nguyên nội dung. Vite tự nhận `vite.config.ts`, không cần sửa script.
- [ ] **Step 5 — `client/src/vite-env.d.ts`** (FR2.3), thụt 4 space theo `.prettierrc`:
  ```ts
  /// <reference types="vite/client" />

  interface ImportMetaEnv {
      readonly VITE_URL_API: string;
      readonly VITE_URL_IMAGE_API: string;
      readonly VITE_SECRET_CRYPTO: string;
      readonly VITE_CLIENT_ID: string;
      readonly VITE_GOONG_API_KEY: string;
  }

  interface ImportMeta {
      readonly env: ImportMetaEnv;
  }
  ```
  `VITE_GOONG_API_KEY` chưa được dùng; U4 sẽ dùng nó (FR3.2), FR2.3 yêu cầu khai báo sẵn.
- [ ] **Step 6 — `client/tsconfig.json`** (FR2.3):
  ```json
  {
      "compilerOptions": {
          "target": "ES2020",
          "lib": ["ES2020", "DOM", "DOM.Iterable"],
          "module": "ESNext",
          "moduleResolution": "bundler",
          "jsx": "react-jsx",
          "allowJs": true,
          "checkJs": false,
          "strict": false,
          "esModuleInterop": true,
          "skipLibCheck": true,
          "isolatedModules": true,
          "resolveJsonModule": true,
          "noEmit": true
      },
      "include": ["src"]
  }
  ```
  `strict: false` và `allowJs: true` theo quyết định "bật strict sau khi hết file .js". `noEmit` vì Vite build, không phải `tsc`. `moduleResolution: bundler` khớp cách Vite resolve import. `include` chỉ gồm `src` theo yêu cầu của bạn, nên `tsc --noEmit` không kiểm `vite.config.ts`; Vite vẫn đọc file đó lúc build. `vite.config` hiện không có `resolve.alias`, nên không cần `baseUrl`/`paths`; nếu sau này thêm alias thì phải khai báo `baseUrl` + `paths` tương ứng.
- [ ] **Step 7 — `client/eslint.config.js`** (FR2.4): giữ nguyên block `**/*.{js,jsx}` và kiểu viết của file (2 space, không chấm phẩy). Thêm `import tseslint from 'typescript-eslint'` và một block mới cho `**/*.{ts,tsx}`: `languageOptions.parser: tseslint.parser`, cùng `globals`, cùng plugin `react-hooks`/`react-refresh` và cùng các rule của block JS; riêng `no-unused-vars` thay bằng `@typescript-eslint/no-unused-vars` cùng tuỳ chọn (rule gốc báo sai trên type). Thêm plugin `@typescript-eslint` qua `tseslint.plugin`.
- [ ] **Step 8 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`):
  - `npx tsc --noEmit` trong `client/` thoát 0 (FR2.3, NFR2).
  - `npm run build` trong `client/` thoát 0, output ở `client/dist/` (FR2.3).
  - `npx eslint --stdin --stdin-filename src/lint-sample.tsx` với một đoạn `.tsx` mẫu đưa qua stdin: không có lỗi cấu hình hay lỗi parse (FR2.4). Không tạo file mẫu trên đĩa.
  - `npx eslint .`: vẫn đúng 22 lỗi, 5 cảnh báo như baseline (rule JS không đổi).
  - `npx tsc --noEmit` trong `server/` thoát 0 (Mandated, phía bên kia đã có tsconfig).
  - Lệnh kiểm tra skeleton đã duyệt (`docker compose up --build` → `curl /` → `curl /api/get-all-category` → `down -v`) thoát 0 (FR2.5).
- [ ] **Step 9 — Tài liệu và truy vết**: viết `code-summary.md`, `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR2.3 | Step 3, Step 4, Step 5, Step 6, Step 8 |
| FR2.4 | Step 3, Step 7, Step 8 |
| FR2.5 (phần client) | Step 8 |
| NFR2 (`tsc --noEmit` hai phía, build client trước gate) | Step 8 |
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

- Unit packaging chỉ đổi cấu hình build/lint, không có lớp data model, repository, business logic, API hay hành vi frontend mới để test, nên 5 cặp "implement / test" của `plan_profile` không áp dụng. Chỉ áp dụng: cấu trúc dự án (Step 1), kiểm tra runner (Step 2), cấu hình môi trường/build (Step 3–7), tài liệu và truy vết (Step 9).
- "5–8 test mỗi thành phần" của chiến lược Standard không áp dụng cho file cấu hình; Step 8 có 6 lệnh kiểm tra với kết quả mong đợi rõ ràng.
- Regression có mục tiêu: unit này không sửa bug nào. `npm run build` và lệnh kiểm tra skeleton là regression cho việc client vẫn build và được phục vụ như cũ; số lỗi lint giữ nguyên baseline là regression cho việc rule JS không đổi.
- Checklist UI thủ công (theo Testing Posture): unit này không đổi code UI nào, nên không có mục checklist liên quan; trang chủ được `curl` trong lệnh kiểm tra skeleton.
- "Giữ suite hiện có xanh": repo chưa có test nào.
