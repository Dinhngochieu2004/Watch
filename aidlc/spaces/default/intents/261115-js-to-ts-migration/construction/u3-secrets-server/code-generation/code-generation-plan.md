# Code Generation Plan — U3 u3-secrets-server

## Summary

- Builds: chuyển khoá Gemini, VNPay, MoMo đang hardcode ở server sang `process.env`; thêm `server/.env.example` chỉ chứa tên biến
- Touches: `server/src/utils/chatbot.js`, `server/src/controllers/payments.controller.js`, `server/.env.example` (mới); theo yêu cầu khi duyệt: `server/.dockerignore`, `docker-compose.yaml` (`.env` ra khỏi image, backend nhận biến qua `env_file`); trước đó commit riêng U0, U1, U2
- Tests: test tự động cho FR4.7 thuộc U7 (chưa có test runner); unit này kiểm bằng grep chuỗi khoá cũ, `tsc`, khởi động module với env giả, và lệnh kiểm tra Docker

## Nguồn

- Unit: U3 `u3-secrets-server` trong `inception/units-generation/unit-of-work.md` (kind `service`).
- Yêu cầu: FR3.1, FR3.3 (phần server), FR3.4 (phần server) trong `inception/requirements-analysis/requirements.md`. FR3.1 ghi rõ "Tên biến do Code Generation đề xuất và bạn duyệt trong kế hoạch code": tên biến đề xuất ở Step 3–4.
- Rule: `project.md` — Forbidden "NEVER hardcode API key hay secret", "NEVER đọc, in ra hay commit file .env"; Way of Working "Ngoại lệ: chuyển secret hardcode sang biến môi trường (Unit S) không bị coi là sửa bug; làm trong commit riêng, giữ nguyên hành vi khi `.env` có đúng giá trị cũ".

## Phạm vi và những gì KHÔNG làm

- Không đổi tên file, không chuyển sang `.ts` (migrate kiểu ở U11/U16).
- Chỉ thay đúng 5 literal: khoá Gemini (`chatbot.js:4`), `tmnCode` và `secureSecret` VNPay (`payments.controller.js:64-65`), `accessKey` và `secretkey` MoMo (`payments.controller.js:107-108`). Không đổi `vnpayHost`, `partnerCode = 'MOMO'`, URL redirect/IPN, `model` Gemini hay logic nào khác.
- Không sửa `server/.env`. Không đọc, không in giá trị khoá. Bạn tự thêm 5 biến mới vào `server/.env` với **đúng giá trị cũ** (lấy từ lịch sử git, commit `b2a0691`) để giữ nguyên hành vi.
- Không xoá hay sửa `server/src/config/vnpay.js` (file không được dùng; U8 xử lý).
- Không thêm validate "thiếu biến thì báo lỗi": thêm sẽ đổi hành vi. Thiếu biến thì SDK nhận `undefined`, ghi nhận như rủi ro.

## Bước thực hiện

- [ ] **Step 0 — Commit riêng U0, U1, U2** (yêu cầu khi duyệt; chạy trước mọi thay đổi của U3). Mỗi unit một commit, chỉ gồm file trong `source-manifest.json` của unit đó; không add `.gitignore`, `.claude/`, `aidlc/`, `.mcp.json`, `aidlc.settings.json`, `.env`.
  - `server/package.json`/lock đang chứa cả thay đổi U0 (gỡ `nodemon`, thêm `tsx`, script `dev`/`start`) lẫn U1 (`typescript`, `@types/*`, `build`); `client/package.json`/lock chứa cả U0 (`@types/react*` ^18) lẫn U2 (`typescript`, `typescript-eslint`). Để revert được từng unit: sao lưu 4 file hiện tại vào `<record>/.aidlc-engine/tmp-split/` (thư mục bị gitignore), ghi tạm `package.json` ở trạng thái U0 (bỏ các devDependencies và script của U1/U2), chạy `npm install --package-lock-only --ignore-scripts` để lock chỉ bỏ các gói đó (không đụng `node_modules`), commit U0, rồi chép lại đúng 4 file sao lưu (so `cmp` byte-for-byte) và xoá thư mục tạm.
  - Commit U0 `chore(infra): U0 compose 3 service, Dockerfile, tsx thay nodemon, @types/react 18`: `docker-compose.yaml`, `server/Dockerfile`, `server/.dockerignore`, `client/Dockerfile`, `client/.dockerignore`, `server/package.json`, `server/package-lock.json`, `client/package.json`, `client/package-lock.json` (bản U0).
  - Commit U1 `chore(ts): U1 khung TypeScript server`: `server/tsconfig.json`, `server/package.json`, `server/package-lock.json`.
  - Commit U2 `chore(ts): U2 khung TypeScript client`: `client/tsconfig.json`, `client/vite.config.ts` (rename từ `vite.config.js`, đã stage bằng `git mv`), `client/src/vite-env.d.ts`, `client/eslint.config.js`, `client/package.json`, `client/package-lock.json`.
  - Sau 3 commit: `git status` không còn thay đổi nào trong các file trên; `git diff HEAD~3 --stat` khớp tổng các manifest.
- [ ] **Step 1 — Ghi lại trạng thái ban đầu**. Ghi vào `code-summary.md`, không ghi giá trị: số lần 4 chuỗi khoá cũ xuất hiện trong `server/src` (đếm bằng `grep -c -F` với chuỗi đọc từ `git show HEAD:<file>`, không in ra), và danh sách tên biến `process.env.*` server đang đọc (14 tên: `CONNECT_DB`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `VNPAY_URL`, `VNPAY_RETURN_URL`, `DOMAIN_URL`, `SECRET_CRYPTO`, `JWT_SECRET`, `GOOGLE_CLIENT`, `GOOGLE_SECRET`, `REDIRECT_URI`, `REFRESH_TOKEN`, `USER_EMAIL`, `EMAIL_USER`).
- [ ] **Step 2 — Kiểm tra test runner** (Testing Contract `runner_step`). Server chưa có test runner (vitest đến ở U5). Test FR4.7 (mock nhận đúng giá trị từ `process.env`) viết ở U7. Lệnh kiểm tra của unit này ở `unit-test-instructions.md`.
- [ ] **Step 3 — `server/src/utils/chatbot.js`** (FR3.1): `new GoogleGenerativeAI('<literal>')` → `new GoogleGenerativeAI(process.env.GEMINI_API_KEY)`. `dotenv` đã được nạp ở `server.js:4`, trước khi `chatbot.js` được `require` (`server.js:17`), nên giá trị có sẵn lúc module khởi tạo.
- [ ] **Step 4 — `server/src/controllers/payments.controller.js`** (FR3.1). File đã có `require('dotenv').config()`.
  - VNPay: `tmnCode: '<literal>'` → `tmnCode: process.env.VNPAY_TMN_CODE`; `secureSecret: '<literal>'` → `secureSecret: process.env.VNPAY_SECRET_KEY`. Dùng lại đúng 2 tên mà `config/vnpay.js` đã khai báo, để không có hai tên cho cùng một khoá.
  - MoMo: `var accessKey = '<literal>'` → `var accessKey = process.env.MOMO_ACCESS_KEY`; `var secretkey = '<literal>'` → `var secretkey = process.env.MOMO_SECRET_KEY`. Giữ `var` và tên biến cục bộ như cũ.
- [ ] **Step 5 — `server/.env.example`** (mới, FR3.3): liệt kê theo thứ tự chữ cái 17 tên biến server đọc (14 tên ở Step 1 + `GEMINI_API_KEY`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`), mỗi dòng `TEN_BIEN=` để trống giá trị. Một dòng chú thích đầu file: sao chép thành `.env` rồi điền giá trị. `.gitignore` gốc đã có `!.env.example` nên file này được commit; `.env` vẫn bị ignore.
- [ ] **Step 5a — `.env` ra khỏi image backend** (yêu cầu khi duyệt, xử lý finding R-03 của U0 cho phía server):
  - `server/.dockerignore`: thêm dòng `.env` (giữ `node_modules`, `dist`). Không đổi `client/.dockerignore`: Vite cần `client/.env` lúc build để nhúng `VITE_*`, và các giá trị đó vốn public trong bundle.
  - `docker-compose.yaml`, service `backend`: thêm `env_file: ./server/.env`. Code vẫn gọi `require('dotenv').config()`; trong image không còn file `.env` nên dotenv không nạp gì, còn biến đã có sẵn trong môi trường container nhờ `env_file`, nên hành vi giữ nguyên.
  - Rủi ro ghi nhận: Compose và dotenv phân tích `.env` gần giống nhau, nhưng có thể khác với giá trị có ký tự đặc biệt (dấu nháy lẻ, `#`, `$`). Phép kiểm ở Step 6 (backend nối được MongoDB, API trả 200) xác nhận `CONNECT_DB` được đọc đúng.
- [ ] **Step 6 — Kiểm tra sau khi sửa** (theo `unit-test-instructions.md`):
  - Không còn chuỗi khoá cũ trong `server/src` (đếm = 0; chuỗi lấy từ `git show HEAD:...`, không in ra) (FR3.1).
  - Tên biến trong `.env.example` khớp đúng tập `process.env.*` mà `server/src` đọc (FR3.3); `.env.example` không có giá trị nào sau dấu `=`.
  - `node -e` nạp `chatbot.js` với `GEMINI_API_KEY=test-key`: khởi tạo không lỗi, không gọi mạng.
  - `npx tsc --noEmit` ở `server/` và ở `client/` thoát 0 (Mandated).
  - Image không còn `.env` nhưng backend vẫn đọc được biến: `docker compose build backend`, rồi `docker compose run --rm --no-deps --entrypoint sh backend -c 'test ! -e /app/.env && test -n "$CONNECT_DB" && test -n "$GEMINI_API_KEY" && echo ok'` in `ok` (không in giá trị nào).
  - Lệnh kiểm tra skeleton đã duyệt thoát 0 (backend nhận `CONNECT_DB` qua `env_file`, nối được MongoDB, `/api/get-all-category` trả 200). Điều kiện: bạn đã thêm 5 biến vào `server/.env`. Lệnh này không gọi Gemini/VNPay/MoMo; kiểm tra thanh toán thật bằng test FR4.7 ở U7 và checklist thủ công.
- [ ] **Step 7 — Commit riêng** (FR3.4, chỉ phía server): khi Step 6 đạt, tạo 2 commit:
  - `chore(security): đọc khoá Gemini, VNPay, MoMo từ biến môi trường (server)`: đúng 3 file `server/src/utils/chatbot.js`, `server/src/controllers/payments.controller.js`, `server/.env.example`. Commit này chỉ chạm phía server.
  - `chore(docker): không đóng gói server/.env vào image, backend nhận biến qua env_file`: `server/.dockerignore`, `docker-compose.yaml`. Tách riêng để commit secret ở trên vẫn đúng FR3.4 ("mỗi commit chỉ chạm một phía"), và revert được độc lập.
  - Kiểm tra bằng `git show --stat HEAD~1` và `git show --stat HEAD`.
- [ ] **Step 8 — Tài liệu và truy vết**: `code-summary.md` (không chứa giá trị khoá), `source-manifest.json`, `traceability.json`.

## Truy vết bước → yêu cầu

| Yêu cầu | Bước |
|---|---|
| FR3.1 | Step 3, Step 4, Step 6 |
| FR3.3 (phần server) | Step 5, Step 6 |
| FR3.4 (phần server) | Step 7 |
| Finding R-03 của U0 (`.env` trong image, phía server) — yêu cầu khi duyệt | Step 5a, Step 6, Step 7 |
| Commit riêng U0–U2 — yêu cầu khi duyệt | Step 0 |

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

- Lớp áp dụng: business logic (cách `chatbot.js` và `payments.controller.js` lấy khoá) và cấu hình môi trường. Không có data model, repository, API mới hay frontend.
- Test-after cho lớp business logic: theo DAG đã duyệt, test tự động cho đúng thay đổi này là FR4.7 ở U7 (`u7-tests-orders`), vì test runner (vitest) chỉ có từ U5. Unit này để lại các kiểm tra chạy được ngay ở Step 6 (grep, nạp module với env giả, `tsc`, Docker). Đây là lệch có chủ đích so với "5–8 test mỗi thành phần", ghi rõ để Build and Test không coi là đã đủ.
- Regression có mục tiêu: không sửa bug. Regression cho "không còn khoá cũ" là phép đếm chuỗi = 0 ở Step 6, và FR4.7 ở U7 sẽ fail nếu đổi tên biến môi trường.
- "Giữ suite hiện có xanh": chưa có test.
