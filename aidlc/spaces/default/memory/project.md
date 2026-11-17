# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance; contradictions with broader policy
> are rejected. Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).
>
> Mô tả stack và hạ tầng chi tiết: xem `aidlc/spaces/default/knowledge/project-context.md`.

## Way of Working

Mục tiêu hiện tại: migrate toàn bộ dự án từ JavaScript sang TypeScript, GIỮ NGUYÊN hành vi.

- Đây là migration thuần kiểu dữ liệu: không refactor logic, không đổi tên, không đổi cấu trúc thư mục, không nâng cấp thư viện trừ khi cần cho type.
- Được phép thêm devDependencies: `typescript`, `tsx`, `@types/*`, `vitest`, `supertest`, `mongodb-memory-server`, `typescript-eslint`. Thư viện khác phải hỏi trước.
- Mỗi unit/Bolt chỉ chứa một nhóm file nhỏ để dễ review; không trộn server và client trong cùng một unit.
- Thứ tự unit:
    1. Unit 0a — Sửa hạ tầng cho khớp mục Deployment: bỏ ollama, thêm service frontend, sửa thứ tự COPY/build trong `client/Dockerfile`, thêm script `build`/`start`, nodemon → `tsx watch`, hạ `@types/react`/`@types/react-dom` về ^18.
    2. Unit 0b — Walking Skeleton TS (xem bên dưới).
    3. Unit S — Chuyển secret hardcode sang biến môi trường.
    4. Unit 1 — Characterization test trên code JS hiện tại (xem Testing Posture).
    5. Từ Unit 2 — migrate theo thứ tự bên dưới; file phụ thuộc vòng (vd. `checkAuth` + `tokenSevices`, `message` controller + `socket`, `request.jsx` + `axiosClient.jsx`) gom vào cùng unit.
- Thứ tự server: config/utils → types (gồm augment `Express.Request` cho `req.user`) → models → middleware/auth → services → controllers → routes → socket → server.ts.
- Thứ tự client: config → services/api → utils → context/store → hooks → Components → Pages → Routes → App/main.
- Phát hiện bug trong lúc migrate: ghi lại (TODO hoặc issue), KHÔNG sửa trong cùng thay đổi.
- Ngoại lệ: chuyển secret hardcode sang biến môi trường (Unit S) không bị coi là sửa bug; làm trong commit riêng, giữ nguyên hành vi khi `.env` có đúng giá trị cũ.

## Walking Skeleton

Unit 0b chỉ dựng hạ tầng TS (sau khi Unit 0a đã sửa compose/Dockerfile), không đổi file nghiệp vụ nào:

- server: `tsconfig.json` (`allowJs: true`, `strict: false`, `module: commonjs`, `esModuleInterop: true`, `rootDir: src`, `outDir: dist`), script `dev`/`build`/`start` như mục Deployment; `npm run build && npm start` khởi động được server và trả lời được một API.
- client: `tsconfig.json`, `vite.config.ts`, `src/vite-env.d.ts` (khai báo type cho `import.meta.env.VITE_*`); `npm run build` vẫn chạy.
- `docker compose up --build` vẫn chạy đủ 3 service: backend chạy, frontend build xong và thoát với mã 0, nginx phục vụ được trang chủ và `/api/`.

## Testing Posture

- Repo chưa có test: Unit 1 viết test đặc tả hành vi (characterization) bằng `vitest` + `supertest` + `mongodb-memory-server` cho các API chính: đăng ký/đăng nhập/OTP, sản phẩm, giỏ hàng, đơn hàng, coupon, thanh toán VNPay (mock), upload.
- Test chạy in-process, không refactor `server.js`: đặt `MONGO_URI` trỏ tới mongodb-memory-server, `vi.mock` dịch vụ ngoài, rồi import `server.js` (tự listen cổng 3000) và gọi bằng supertest.
- Test chạy trên code JS hiện tại và phải pass giống hệt sau khi chuyển sang TS, kể cả hành vi hiện có như `BadRequestError` trả HTTP 403.
- Không gọi dịch vụ thật (Gemini, Cloudinary, Gmail, VNPay, MoMo) trong test; dùng mock.

- Hành vi UI và socket được xác nhận bằng một checklist thủ công cố định kèm kết quả mong đợi; mỗi unit client chạy các mục liên quan, unit client cuối chạy toàn bộ. (learned 2026-11-15) <!-- cid:261115-js-to-ts-migration:requirements-analysis:0a7de9df01682d9ff51f6de0dfd2e660520983c7bcb9df40526cee4e4a87e713 -->

## Guard Policy

strict

## Deployment

- KHÔNG đổi cấu trúc docker-compose (đúng 3 service backend, frontend, nginx); không thêm service nếu chưa được duyệt.
- Production khởi động bằng `npm start`. Script trong `server/package.json`:
    - `"build": "tsc"` (cộng bước copy asset nếu có, xem bên dưới)
    - `"start": "node dist/server.js"`
    - `"dev": "tsx watch src/server.ts"`
- `server/Dockerfile`: `RUN npm run build` rồi `CMD ["npm", "start"]`. Không gọi trực tiếp `node`/`tsx` trong `CMD`.
- Mọi đường dẫn file runtime (uploads, template email, asset tĩnh) phải trỏ đúng vị trí cũ sau khi build ra `dist/`: KHÔNG dựa vào `__dirname`; resolve từ `process.cwd()` (WORKDIR `/app`), ví dụ uploads luôn là `/app/src/uploads` để khớp volume.
- File không phải `.ts`/`.js` mà server đọc lúc chạy (template, json) phải được copy vào `dist/` trong bước build, hoặc đọc trực tiếp từ `src/`.
- Output của Vite vẫn là `dist/`; nếu đổi thì phải sửa lệnh `cp` của service frontend.
- Các script và Dockerfile ở trên là trạng thái **cuối** (từ unit `u19-server-entry`). Trước đó, cấu hình đi theo các mốc sau:
    - Từ `u0-infra`: `tsx` có trong devDependencies; `"dev": "tsx watch src/server.js"`, `"start": "tsx src/server.js"`; `server/Dockerfile` chỉ có `CMD ["npm", "start"]`, chưa `RUN npm run build`. Image phải cài cả devDependencies.
    - Từ `u1-ts-skeleton-server`: thêm `typescript`, `tsconfig.json`, `"build": "tsc"`. Lệnh build chỉ để kiểm tra; Dockerfile chưa dùng nó.
    - Tại `u19-server-entry` (làm cùng lúc): `__dirname` → `process.cwd()`, `"start": "node dist/server.js"`, `"dev": "tsx watch src/server.ts"`, Dockerfile thêm `RUN npm run build`. Lý do: không chạy từ `dist/` trước khi bỏ `__dirname`, để `/uploads` không bị ảnh hưởng ở U1–U18.

## Code Style

- Theo `.prettierrc` hiện có: 4 space, nháy đơn, có dấu chấm phẩy, trailing comma all, printWidth 120.
- Server: dùng cú pháp `import`/`export` trong file .ts nhưng compile ra CommonJS; không chuyển runtime sang ESM trong đợt này.
- Giữ nguyên "hình dạng" export để file .js cũ còn `require()` được:
    - `module.exports = { a, b }` → named export (`export const a`, `export function b`).
    - `module.exports = X` → `export = X`.
    - Chỉ đổi sang `export default` khi mọi nơi import module đó đã là .ts.
- Ưu tiên type suy luận được; chỉ khai báo type ở biên: request/response, model Mongoose, props component, giá trị trả về của hook.
- Type dùng chung đặt trong `server/src/types/` và `client/src/types/`; không tạo thêm tầng abstraction.

- Khi chặn lỗi type bằng `@ts-expect-error`: lỗi do một bug có sẵn ghi `// TODO(ts): BUG-<số> <lý do>`; mọi lỗi type khác ghi `// TODO(ts): <lý do>`. (learned 2026-11-15) <!-- cid:261115-js-to-ts-migration:requirements-analysis:3ccf3563e78574e59c310fdc3b32e34fc998199b94441eb263b62e74982d98ce -->

## Tech Stack

- server: Node 20, Express 4, Mongoose 8, Socket.io 4, TypeScript, tsx (dev).
- client: React 18.3, Vite 6, antd 5, SCSS modules, Tailwind 4, TypeScript.
- `@types/react` và `@types/react-dom` phải là ^18 để khớp React 18.3.

## Decided

DECIDED: Migrate JS → TS tăng dần với allowJs, bật strict sau khi hết file .js (pre-workflow, 2026-11-15)
DECIDED: Server giữ CommonJS ở runtime trong đợt migrate (pre-workflow, 2026-11-15)
DECIDED: Không nâng React lên 19 trong đợt migrate (pre-workflow, 2026-11-15)
DECIDED: docker-compose gồm đúng 3 service backend, frontend, nginx; đã bỏ ollama vì không có code nào dùng (pre-workflow, 2026-11-15)

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

NEVER thay đổi hành vi runtime, response API hay schema MongoDB trong đợt migrate TS (affirmed 2026-11-15)
NEVER thêm `any` hoặc `@ts-ignore` mới mà không kèm `// TODO(ts): <lý do>` (affirmed 2026-11-15)
NEVER hardcode API key hay secret trong code; luôn đọc từ biến môi trường (affirmed 2026-11-15)
NEVER đọc, in ra hay commit file .env hoặc secret (affirmed 2026-11-15)

## Mandated

ALWAYS trước mỗi approval gate: unit server chạy `tsc --noEmit` server + toàn bộ test server (khi U5–U7 đã có); unit client chạy `tsc --noEmit` client + build client + checklist liên quan; chạy thêm `tsc` phía bên kia nếu phía đó đã có tsconfig (affirmed 2026-11-15)
ALWAYS đổi tên file bằng `git mv` để giữ lịch sử (affirmed 2026-11-15)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
