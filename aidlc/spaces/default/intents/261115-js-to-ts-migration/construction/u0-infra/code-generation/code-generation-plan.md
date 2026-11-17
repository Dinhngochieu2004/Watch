# Code Generation Plan — U0 u0-infra

## Summary

- Builds: hạ tầng chạy được trước khi có TypeScript — compose đúng 3 service, Dockerfile, script `tsx`, gỡ `nodemon`, hạ `@types/react*` về ^18
- Touches: `docker-compose.yaml`, `server/Dockerfile`, `client/Dockerfile`, `server/.dockerignore` (mới), `client/.dockerignore` (mới), `server/package.json` (+ lock), `client/package.json` (+ lock)
- Tests: không có test tự động (unit hạ tầng, test runner chỉ có từ U5); 6 bước kiểm tra lệnh build/chạy có kết quả mong đợi

## Nguồn

- Unit: U0 `u0-infra` trong `inception/units-generation/unit-of-work.md` (kind `packaging`).
- Yêu cầu: FR1.1, FR1.2, FR1.3 (phần của U0), FR1.4, FR1.5 trong `inception/requirements-analysis/requirements.md`; NFR4, NFR5, NFR7.
- Rule: `aidlc/spaces/default/memory/project.md`, mục Deployment (các mốc cấu hình theo unit). Mô tả compose đích lấy từ `aidlc/spaces/default/knowledge/project-context.md`.
- Bug liên quan: BUG-21 (`client/Dockerfile` build trước khi COPY source) được sửa trong unit này, theo ngoại lệ Unit 0a của `project.md`.

## Phạm vi và những gì KHÔNG làm

- Không đổi file nghiệp vụ nào trong `server/src` hay `client/src`.
- Không đổi `nginx/default.conf`; thư mục SPA vẫn là `/usr/share/nginx/html`.
- Không đọc, in ra hay sửa `.env`. Hành vi đọc `server/.env` và `client/.env` giữ nguyên: Dockerfile vẫn `COPY . .` như cũ, và `.dockerignore` mới (Step 7a) KHÔNG loại `.env`, nên `.env` vẫn được chép vào image như trước.
- Không thêm `typescript`, `tsconfig` hay script `build` của server: những thứ đó thuộc U1.
- Không publish cổng 3000 ra host, không proxy `/socket.io/` (ngoài phạm vi, BUG-20).

## Bước thực hiện

- [x] **Step 1 — Ghi lại trạng thái ban đầu** (FR1.1–FR1.5). Ghi nội dung hiện tại của 5 file sẽ đổi vào `code-summary.md` (dạng tóm tắt) để so sánh. Chạy `docker compose config --services` và ghi kết quả (đang là `ollama`, `backend`, `nginx`).
- [x] **Step 2 — Kiểm tra test runner** (Testing Contract `runner_step`). Repo chưa có test runner: script `test` của server là `echo ... && exit 1`, client không có script `test`. Unit này không thêm runner (vitest đến ở U5). Lệnh kiểm tra của unit là các lệnh build/chạy trong `unit-test-instructions.md`.
- [x] **Step 3 — `server/package.json`** (FR1.3, NFR7):
  - Gỡ `"nodemon"` khỏi `dependencies` (ngoại lệ NFR7 đã duyệt).
  - Thêm `"tsx"` vào `devDependencies` qua `npm install --save-dev tsx` chạy trong `server/`, để cập nhật luôn `package-lock.json`.
  - `scripts`: `"dev": "tsx watch src/server.js"`, `"start": "tsx src/server.js"`. Giữ nguyên script `test`. Chưa thêm `build` (U1).
  - Gỡ nodemon bằng `npm uninstall nodemon` trong `server/` để lock khớp.
- [x] **Step 4 — `server/Dockerfile`** (FR1.3): giữ `FROM node:20`, `WORKDIR /app`, `COPY package.json ./`, `RUN npm install` (cài cả devDependencies vì không đặt `NODE_ENV=production`, nên `tsx` có trong image), `COPY . .`, `EXPOSE 3000`; đổi `CMD` thành `CMD ["npm", "start"]`. Chưa có `RUN npm run build`.
- [x] **Step 5 — `client/Dockerfile`** (FR1.2, BUG-21): chỉ còn bước build Node: `FROM node:20`, `WORKDIR /app`, `COPY package.json package-lock.json ./`, `RUN npm install`, `COPY . .`, `RUN npm run build`. Bỏ stage `nginx:stable-alpine` (compose dùng image `nginx:alpine` riêng). Output vẫn là `/app/dist`.
- [x] **Step 6 — `client/package.json`** (FR1.5): hạ `@types/react` và `@types/react-dom` về `^18` qua `npm install --save-dev @types/react@^18 @types/react-dom@^18` trong `client/`, để cập nhật lock. Không đổi `react`/`react-dom` (giữ 18.3.1).
- [x] **Step 7 — `docker-compose.yaml`** (FR1.1, FR1.4), giữ thụt 4 space như file hiện tại:
  - Xoá service `ollama` và volume `ollama_data`.
  - `backend`: `build: ./server`, `container_name: backend`, `restart: always`, `expose: ['3000']`, volume `./server/src/uploads:/app/src/uploads`. Xoá `depends_on: ollama`, xoá `command` (dùng `CMD` của Dockerfile), xoá volume `./server:/server`.
  - `frontend` (mới): `build: ./client`, `container_name: frontend`, volume `client_dist:/client_dist`, `command: sh -c "rm -rf /client_dist/* && cp -r /app/dist/. /client_dist/"`; service build xong, chép xong thì thoát với mã 0.
  - `nginx`: giữ `image: nginx:alpine`, cổng `80:80`, mount `./nginx/default.conf`. Đổi mount SPA thành `client_dist:/usr/share/nginx/html`. `depends_on`: `backend` (service_started) và `frontend` (`condition: service_completed_successfully`).
  - `volumes:` chỉ còn `client_dist:`.
- [x] **Step 7a — `server/.dockerignore` và `client/.dockerignore`** (FR1.2, FR1.3; thêm theo yêu cầu của bạn sau khi `docker compose up` cho thấy backend crash `bcrypt_lib.node: invalid ELF header`, vì `COPY . .` chép `node_modules` build trên Windows đè lên `node_modules` cài trong image Linux). Mỗi file có đúng 2 dòng: `node_modules` và `dist`. Không loại `.env`.
- [x] **Step 8 — Kiểm tra sau khi sửa** (chạy và ghi kết quả từng lệnh theo `unit-test-instructions.md`):
  - `docker compose config --services` → đúng 3 dòng `backend`, `frontend`, `nginx` (FR1.1).
  - `docker compose build frontend` thành công từ checkout hiện tại (FR1.2).
  - `docker compose build backend` thành công.
  - Điều kiện tiên quyết: `server/.env` có `CONNECT_DB` trỏ tới một MongoDB đang chạy. Nếu thiếu, ghi lại là "chưa chạy được" kèm lý do, không bịa kết quả. Khi đủ điều kiện: `docker compose up --build -d` → `frontend` thoát mã 0, `curl -s -o /dev/null -w "%{http_code}" http://localhost/` trả `200`, `curl -s http://localhost/api/get-all-category` trả JSON có `metadata` là mảng.
  - Upload qua container ghi file vào `server/src/uploads/...` trên host (FR1.4). Kiểm thủ công bằng cách `docker compose exec backend ls /app/src/uploads/products` và so với thư mục host.
  - `npm ls @types/react @types/react-dom` trong `client/` không báo lỗi peer (FR1.5).
  - `npm run dev` trong `server/` khởi động bằng `tsx` (dừng sau khi thấy log listen).
- [x] **Step 9 — Tài liệu và truy vết**: viết `code-summary.md` (file đã đổi, kết quả kiểm tra, lệnh nào chưa chạy được và vì sao), `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR1.1 | Step 7, Step 8 |
| FR1.2 | Step 5, Step 7a, Step 8 |
| FR1.3 (phần U0: `tsx`, `dev`/`start`, `CMD ["npm","start"]`) | Step 3, Step 4, Step 7a, Step 8 |
| FR1.4 | Step 7, Step 8 |
| FR1.5 | Step 6, Step 8 |
| NFR7 (ngoại lệ gỡ nodemon, chỉ thêm `tsx`) | Step 3, Step 6 |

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

- Unit packaging không có lớp data model, repository, business logic, API hay frontend để test, nên 5 cặp "implement / test" của `plan_profile` không áp dụng. Chỉ áp dụng: cấu trúc dự án (Step 1), kiểm tra runner (Step 2), cấu hình môi trường/build (Step 3–7), tài liệu và truy vết (Step 9).
- Phần "5–8 test mỗi thành phần" của chiến lược Standard không áp dụng được cho unit chỉ chứa file cấu hình. Thay vào đó, Step 8 có 6 lệnh kiểm tra với kết quả mong đợi rõ ràng.
- Regression có mục tiêu cho BUG-21 là lệnh `docker compose build frontend` ở Step 8. Lệnh này fail với Dockerfile cũ và phải pass với Dockerfile mới.
- "Giữ suite hiện có xanh": repo chưa có test nào, nên không có gì phải giữ.
