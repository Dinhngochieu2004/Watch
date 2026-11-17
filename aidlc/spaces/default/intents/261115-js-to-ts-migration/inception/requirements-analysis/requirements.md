# Requirements — Migrate `watch` từ JavaScript sang TypeScript

## Sources

- Initial description: "Migrate dự án từ JS sang TS, giữ nguyên hành vi. Tuân thủ memory/project.md. Bắt đầu bằng reverse engineering rồi đề xuất danh sách unit để tôi duyệt." `[desc]`
- Workflow-selected scope: kế hoạch tùy chỉnh `ts-migration` (dựa trên `bugfix`, depth Standard) `[scope]`
- Rule dự án: `aidlc/spaces/default/memory/project.md` (Way of Working, Walking Skeleton, Testing Posture, Deployment, Code Style, Tech Stack, Decided, Forbidden, Mandated) `[memory:M1]`
- Bản quét code: `aidlc/spaces/default/codekb/watch/business-overview.md`, `aidlc/spaces/default/codekb/watch/architecture.md`, `aidlc/spaces/default/codekb/watch/code-structure.md`, cùng `inception/reverse-engineering/developer-scan.md` (danh sách 22 lỗi, đánh số BUG-1 … BUG-22 theo thứ tự trong file đó)
- Câu trả lời: `inception/requirements-analysis/requirements-analysis-questions.md` (Q1–Q7)

## Intent analysis

Mục tiêu là đổi ngôn ngữ của toàn bộ `server/` và `client/` sang TypeScript để có kiểm tra kiểu, **không** thay đổi bất kỳ hành vi nào mà người dùng cuối, API hay MongoDB thấy được `[desc]` `[memory:M1]`. Đây là migration (loại: migration, phạm vi: toàn hệ thống, độ phức tạp: standard). Hệ thống là website bán đồng hồ (xem `business-overview.md`): Express + Mongoose + Socket.io ở server (42 file `.js`), React + Vite ở client (44 file `.jsx`), theo `code-structure.md`.

Ba việc đi kèm, được `project.md` cho phép rõ ràng và không bị coi là "sửa bug": sửa hạ tầng cho khớp mục Deployment (Unit 0a), dựng khung TS (Unit 0b), chuyển secret hardcode sang biến môi trường (Unit S) `[memory:M1]`. Repo chưa có test, nên bằng chứng "giữ nguyên hành vi" là bộ test đặc tả viết trên code JS trước khi migrate (Unit 1) `[memory:M1]`.

## Functional requirements

### FR1 — Hạ tầng khớp mục Deployment (Unit 0a)

- **FR1.1** `docker-compose.yaml` có đúng 3 service `backend`, `frontend`, `nginx`; không còn service `ollama`, volume `ollama_data` hay `depends_on: ollama` `[memory:M1]`. *Đạt khi* `docker compose config --services` in đúng 3 tên đó.
- **FR1.2** `client/Dockerfile` chép source trước bước `npm run build` (sửa BUG-21) `[memory:M1]`. *Đạt khi* `docker compose build frontend` thành công từ một bản checkout sạch.
- **FR1.3** `server/package.json` có `"build"`, `"start": "node dist/server.js"` và script `dev` chạy bằng `tsx watch` thay cho nodemon; `server/Dockerfile` chạy `RUN npm run build` và `CMD ["npm", "start"]`, không gọi trực tiếp `node`/`tsx` trong `CMD` `[memory:M1]`. Tiêu chí tách theo thời điểm:
  - *Đạt ở Unit 0a khi* `"dev": "tsx watch src/server.js"`, `nodemon` đã bị gỡ khỏi `package.json` (ngoại lệ của NFR7, xem đó), và `server/Dockerfile` có đúng hai dòng `RUN npm run build`, `CMD ["npm", "start"]`.
  - *Đạt từ unit tạo `src/server.ts` khi* `"dev": "tsx watch src/server.ts"`.
- **FR1.4** Service `backend` mount uploads tại `/app/src/uploads`, khớp `WORKDIR /app` `[memory:M1]`. *Đạt khi* sau khi upload một ảnh qua container, file xuất hiện ở `server/src/uploads/...` trên máy host.
- **FR1.5** `@types/react` và `@types/react-dom` ở client được hạ về `^18` `[memory:M1]`. *Đạt khi* `client/package.json` ghi `^18.x` cho cả hai và `npm ls @types/react` không báo lỗi peer.

### FR2 — Walking skeleton TypeScript (Unit 0b)

- **FR2.1** `server/tsconfig.json` có `allowJs: true`, `strict: false`, `module: commonjs`, `esModuleInterop: true`, `rootDir: src`, `outDir: dist` `[memory:M1]`. *Đạt khi* `npx tsc --noEmit` trong `server/` thoát với mã 0 khi chưa có file `.ts` nghiệp vụ nào.
- **FR2.2** `npm run build && npm start` trong `server/` khởi động được server từ `dist/` và trả lời một API `[memory:M1]`. Điều kiện tiên quyết: `server/.env` có `CONNECT_DB` trỏ tới một MongoDB đang chạy (compose không có service DB). *Đạt khi* `GET /api/get-all-category` (endpoint công khai, không cần auth, theo `api-documentation.md`) trả HTTP 200 với `metadata` là một mảng.
- **FR2.3** Client có `tsconfig.json`, `vite.config.ts` (thay `vite.config.js`), `src/vite-env.d.ts` khai báo type cho `import.meta.env.VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID` và `VITE_GOONG_API_KEY` (FR3.2) `[memory:M1]`. *Đạt khi* `npm run build` trong `client/` thành công và output vẫn nằm ở `client/dist/`.
- **FR2.4** `client/eslint.config.js` dùng `typescript-eslint` để lint thêm `*.{ts,tsx}`, các rule đang có giữ nguyên; server không thêm ESLint `[Q4]`. *Đạt khi* `npm run lint` trong `client/` chạy trên một file `.tsx` mẫu mà không lỗi cấu hình.
- **FR2.5** `docker compose up --build` chạy đủ 3 service: `backend` chạy, `frontend` build xong và thoát với mã 0, `nginx` phục vụ được trang chủ và `/api/` `[memory:M1]`. *Đạt khi* `curl` tới `http://localhost/` trả HTML của SPA và `http://localhost/api/<endpoint đọc>` trả JSON.

### FR3 — Chuyển secret hardcode sang biến môi trường (Unit S-server, Unit S-client)

- **FR3.1** Khoá Gemini (`server/src/utils/chatbot.js:4`), VNPay (`payments.controller.js:64-65`) và MoMo (`payments.controller.js:107-108`) được đọc từ `process.env` `[memory:M1]` `[Q2]`. Tên biến do Code Generation đề xuất và bạn duyệt trong kế hoạch code. *Đạt khi* sau Unit S, tìm (grep) trong `server/src` không còn chuỗi khoá cũ, và test FR4.7 xác nhận giá trị từ `process.env` tới đúng SDK/lời gọi đã mock.
- **FR3.2** Khoá Goong (`client/src/Pages/CheckOut/CheckOut.jsx:63`) được đọc từ `import.meta.env.VITE_GOONG_API_KEY` `[Q2]`. *Đạt khi* sau Unit S, tìm (grep) trong `client/src` không còn chuỗi khoá cũ, và mục "đặt hàng COD" trong checklist thủ công (NFR1) vẫn gợi ý được địa chỉ khi `.env` có đúng giá trị cũ.
- **FR3.3** Thêm `server/.env.example` và `client/.env.example`, mỗi file liệt kê **tên** mọi biến môi trường mà code đang đọc, giá trị để trống. `client/.env.example` ghi chú rằng khoá Goong là public trong bundle và cần giới hạn domain trong console Goong `[Q2]` `[Q3]`. *Đạt khi* mọi tên biến tìm thấy qua `process.env.*` (server) và `import.meta.env.VITE_*` (client) đều có trong file tương ứng, và không file nào chứa giá trị.
- **FR3.4** Unit S-server và Unit S-client nằm trong các commit riêng, tách khỏi commit migrate kiểu `[memory:M1]` `[Q2]`. *Đạt khi* `git log` cho thấy các commit S tách riêng và mỗi commit chỉ chạm một phía.

### FR4 — Test đặc tả hành vi trên code JS (Unit 1)

- **FR4.1** Test dùng `vitest` + `supertest` + `mongodb-memory-server`, chạy trong cùng tiến trình mà không refactor `server.js` `[memory:M1]`:
  - Một setup file khởi động mongodb-memory-server, đặt `CONNECT_DB` (Assumption A1) và đăng ký mọi `vi.mock` **trước**, rồi mới import `server.js` (tự listen cổng 3000). Cả suite chỉ import `server.js` một lần.
  - Vitest chạy tuần tự (`fileParallelism: false`) để các file test không tranh cổng 3000.
  - `mongodb-memory-server` được phép tải binary `mongod` ở lần chạy đầu tiên rồi dùng cache.

  *Đạt khi* sau lần tải binary đầu tiên, `npm test` trong `server/` chạy xong mà không cần MongoDB ngoài hay mạng, và không có lỗi `EADDRINUSE`.
- **FR4.2** Có test cho các API chính: đăng ký, đăng nhập, quên mật khẩu/OTP, sản phẩm, giỏ hàng, đơn hàng COD, coupon, tạo URL và callback VNPay (mock), upload ảnh `[memory:M1]`. Endpoint cụ thể lấy từ `aidlc/spaces/default/codekb/watch/api-documentation.md`. *Đạt khi* mỗi nhóm có ít nhất một test luồng chính và một test lỗi tiêu biểu.
- **FR4.3** Không test nào gọi dịch vụ thật (Gemini, Gmail/OAuth2, VNPay, MoMo, Cloudinary); tất cả được mock `[memory:M1]`. *Đạt khi* chạy test với mạng bị chặn vẫn pass.
- **FR4.4** Test khoá đúng hành vi hiện tại, kể cả hành vi đang có bug (ví dụ `GET /api/get-cart` trả 500 khi chưa có giỏ — BUG-3, `GET /api/coupon` trả 500 — BUG-2, callback VNPay ghi `total` — BUG-4, `BadRequestError` trả HTTP 403 — BUG-15). Mỗi test như vậy có comment `// BUG: <số lỗi>`. Khi sau này sửa bug thì sửa test cùng lúc `[Q6]` `[memory:M1]`. *Đạt khi* mọi test có khẳng định trên một hành vi thuộc danh sách lỗi đều có comment `// BUG:` đúng số lỗi.
- **FR4.5** Test upload xoá đúng các file nó tạo ra (lấy tên từ response) trong `afterEach`, kể cả khi test fail `[Q7]`. *Đạt khi* `git status --porcelain server/src/uploads` rỗng sau khi chạy toàn bộ test, kể cả khi cố ý làm một test upload fail.
- **FR4.6** Toàn bộ test pass trên code JS hiện tại trước khi có file nghiệp vụ nào được migrate, và pass giống hệt (cùng số test, không sửa khẳng định) sau mỗi unit migrate `[memory:M1]`. *Đạt khi* kết quả `npm test` ở Unit 1 và ở mọi unit sau có cùng số test pass và không có test bị skip mới.
- **FR4.7** Có test xác nhận các SDK/lời gọi đã mock nhận đúng giá trị đọc từ `process.env` cho Gemini, VNPay và MoMo (đặt giá trị giả trong môi trường test rồi khẳng định mock nhận đúng giá trị đó) `[Q2]`. *Đạt khi* đổi tên một biến môi trường trong code làm test tương ứng fail.

### FR5 — Migrate server sang TypeScript (từ Unit 2)

- **FR5.1** Mọi file `.js` trong `server/src/` được đổi thành `.ts` bằng `git mv`, theo thứ tự: config/utils → types → models → middleware/auth → services → controllers → routes → socket → `server.ts` `[memory:M1]`. Các file phụ thuộc lẫn nhau (`auth/checkAuth` + `services/tokenSevices`, `controllers/message` + `socket`) nằm cùng một unit `[memory:M1]`. *Đạt khi* `git log --follow` của từng file `.ts` cho thấy lịch sử của file `.js` cũ.
- **FR5.2** Hình dạng export được giữ nguyên để file `.js` còn lại vẫn `require()` được: `module.exports = { a, b }` → named export; `module.exports = X` → `export = X`; chỉ đổi sang `export default` khi mọi nơi import đã là `.ts` `[memory:M1]`. Bảng ánh xạ từng module nằm trong `code-structure.md`. *Đạt khi* server khởi động được và test FR4 pass sau mỗi unit.
- **FR5.3** File `.ts` dùng cú pháp `import`/`export` nhưng compile ra CommonJS; runtime không chuyển sang ESM `[memory:M1]`. *Đạt khi* `dist/server.js` dùng `require`/`exports` và `package.json` không có `"type": "module"`.
- **FR5.4** Type dùng chung nằm trong `server/src/types/`. Có augment `Express.Request` cho `req.user` và augment type `Socket` cho `socket.userId`; hai chỗ này là thiếu type, không phải bug, nên được khai báo chứ không bị chặn lỗi `[memory:M1]` `[Q1]`. *Đạt khi* `tsc --noEmit` không báo lỗi ở các chỗ dùng `req.user` và `socket.userId`, và không có `@ts-expect-error` nào cho hai thuộc tính này.
- **FR5.5** Mỗi model Mongoose có type cho document, khai báo từ schema hiện có, không đổi schema `[memory:M1]`. *Đạt khi* `git diff` của mỗi model chỉ thêm khai báo type, không đổi field, kiểu, `default`, index hay tên collection.
- **FR5.6** `express.static(path.join(__dirname, '../src'))` ở `server.js:26` được đổi sang resolve từ `process.cwd()` và vẫn phục vụ đúng thư mục `/app/src` `[memory:M1]`. *Đạt khi* `GET /uploads/products/<file có sẵn>` trả ảnh khi chạy cả bằng `npm run dev` lẫn `npm start` từ `dist/`.
- **FR5.7** Lỗi `tsc` không sửa được mà không đổi logic được chặn bằng `// @ts-expect-error` kèm comment `TODO(ts)` ngay dòng trên; logic không đổi `[Q1]` `[memory:M1]`. Lỗi do một bug trong danh sách của `developer-scan.md` dùng `// TODO(ts): BUG-<số> <lý do>`; lỗi khác dùng `// TODO(ts): <lý do>` (khớp NFR3). *Đạt khi* mỗi `@ts-expect-error` trong `server/src` có dòng `TODO(ts):` đi kèm, và dòng nào nhắc tới bug thì ghi đúng số `BUG-<số>`.
- **FR5.8** Server không cần copy asset không phải `.ts`/`.js` vào `dist/`, vì code không đọc template hay JSON nào lúc chạy (theo `developer-scan.md`) `[memory:M1]`. *Đạt khi* tìm trong `server/src` không thấy `readFile`/`require` tới file `.json`, `.html` hay template; nếu có thì phải copy chúng vào `dist/`.

### FR6 — Migrate client sang TypeScript

- **FR6.1** Mọi file `.jsx` trong `client/src/` được đổi bằng `git mv`: file có JSX → `.tsx`; 6 file không có JSX (`config/axiosClient`, `config/request`, `hooks/useDebounce`, `hooks/useFetch`, `hooks/userStore`, `store/Context`) → `.ts`. Thứ tự: config → services/api → utils → context/store → hooks → Components → Pages → Routes → App/main `[memory:M1]`. *Đạt khi* `git log --follow` giữ lịch sử, và đuôi file khớp với việc file có hay không có JSX.
- **FR6.2** `config/request` và `config/axiosClient` (import lẫn nhau) được migrate trong cùng một unit. Thuộc tính `_retry` trên config của axios được khai báo bằng augment type trong `client/src/types/`, không bị chặn lỗi `[memory:M1]` `[Q1]`. *Đạt khi* `tsc --noEmit` không báo lỗi ở `originalRequest._retry` và không có `@ts-expect-error` cho nó.
- **FR6.3** Props của component, giá trị trả về của hook và dữ liệu API dùng ở biên có type; type dùng chung nằm trong `client/src/types/` `[memory:M1]`. *Đạt khi* mỗi component nhận props có kiểu props được khai báo.
- **FR6.4** `index.html` và mọi import có đuôi file tường minh (`main.jsx` → `./Routes/index.jsx`, `./Components/Messger/Messger.jsx`) được cập nhật theo tên mới `[memory:M1]`. *Đạt khi* `npm run build` trong `client/` thành công và trang chủ tải được.
- **FR6.5** Lỗi `tsc` do bug có sẵn ở client được chặn theo đúng quy tắc FR5.7 `[Q1]`. *Đạt khi* mỗi `@ts-expect-error` trong `client/src` có dòng `TODO(ts):` đi kèm theo đúng quy tắc của FR5.7.

### FR7 — Kết thúc migration

- **FR7.1** Khi intent kết thúc, `server/src/` và `client/src/` không còn file `.js`/`.jsx` nào do người viết; cả hai `tsconfig.json` vẫn để `strict: false` `[Q5]` `[memory:M1]`. *Đạt khi* tìm `*.js`/`*.jsx` trong hai thư mục này không còn kết quả, và `strict` vẫn là `false`.

## Non-functional requirements

- **NFR1 — Giữ nguyên hành vi.** Response API (status, body, cookie, header), schema MongoDB, hành vi giao diện và socket không đổi `[memory:M1]`.
  - *Phần API và schema đạt khi* bộ test FR4 pass y hệt trước và sau, và `models/` không đổi gì ngoài khai báo type (FR5.5).
  - *Phần UI và socket đạt khi* checklist thủ công cố định dưới đây cho kết quả giống bản JS và console trình duyệt không có lỗi mới. Mỗi unit client chạy các mục liên quan tới file nó đổi; unit client cuối chạy toàn bộ checklist.

  | # | Mục kiểm tra thủ công | Kết quả mong đợi |
  |---|---|---|
  | C1 | Đăng ký + quên mật khẩu bằng OTP | Giống bản JS, console không có lỗi mới |
  | C2 | Đăng nhập / đăng xuất | Giống bản JS, console không có lỗi mới |
  | C3 | Danh sách + chi tiết sản phẩm | Giống bản JS, console không có lỗi mới |
  | C4 | Thêm / sửa số lượng / xoá trong giỏ hàng | Giống bản JS, console không có lỗi mới |
  | C5 | Áp coupon | Giống bản JS, console không có lỗi mới |
  | C6 | Đặt hàng COD (gồm gợi ý địa chỉ Goong) | Giống bản JS, console không có lỗi mới |
  | C7 | Chuyển hướng sang VNPay | Giống bản JS, console không có lỗi mới |
  | C8 | Trang Admin: CRUD sản phẩm, đơn hàng, blog | Giống bản JS, console không có lỗi mới |
  | C9 | Chat socket: kết nối, gửi / nhận tin | Giống bản JS, console không có lỗi mới |
  | C10 | Chatbot | Giống bản JS, console không có lỗi mới |
- **NFR2 — Cổng chất lượng trước mỗi lần duyệt.** Trước mỗi approval gate có code thay đổi: `tsc --noEmit` pass ở cả `server/` và `client/`, toàn bộ test pass, `npm run build` ở `client/` pass `[memory:M1]`. *Đạt khi* kết quả cả ba lệnh được trình kèm ở mỗi gate.
- **NFR3 — Kiểm soát lối thoát kiểu.** Không thêm `any`, `@ts-ignore` hay `@ts-expect-error` mới nào mà thiếu `// TODO(ts): <lý do>` `[memory:M1]` `[Q1]`. *Đạt khi* tìm các mẫu này trong diff của mỗi unit, dòng nào cũng có `TODO(ts)` đi kèm.
- **NFR4 — Secret.** Không còn khoá hay secret nào nằm trong source sau Unit S; không đọc, in ra hay commit `.env`; test không gọi mạng thật `[memory:M1]`. *Đạt khi* tìm chuỗi khoá cũ trong repo (trừ lịch sử git) không thấy, và `.env` không có trong `git ls-files`.
- **NFR5 — Dễ review.** Mỗi unit chỉ chứa một nhóm file nhỏ của một phía (server hoặc client); không trộn hai phía; đổi tên file bằng `git mv` `[memory:M1]`. *Đạt khi* mỗi commit của unit chỉ chạm `server/` hoặc chỉ chạm `client/` (ngoại lệ là Unit 0a, chạm file hạ tầng ở gốc repo).
- **NFR6 — Code style.** Code mới theo `.prettierrc` hiện có (4 space, nháy đơn, có dấu chấm phẩy, trailing comma all, printWidth 120) `[memory:M1]`. *Đạt khi* `npx prettier --check` trên các file đã đổi không báo lỗi.
- **NFR7 — Phụ thuộc.** Chỉ thêm các devDependency `typescript`, `tsx`, `@types/*`, `vitest`, `supertest`, `mongodb-memory-server`, `typescript-eslint`; mọi gói khác phải hỏi trước; không nâng cấp thư viện runtime (React giữ 18.3) `[memory:M1]`. Ngoại lệ duy nhất: gỡ `nodemon` khỏi `server/package.json` ở Unit 0a, vì `project.md` yêu cầu thay nó bằng `tsx` (FR1.3). *Đạt khi* `dependencies` trong cả hai `package.json` không đổi phiên bản và không mất gói nào ngoài `nodemon`, và `devDependencies` chỉ thêm các gói trong danh sách.

## Constraints

- Server giữ CommonJS ở runtime; không nâng React lên 19; docker-compose có đúng 3 service (DECIDED trong `project.md`).
- Không refactor logic, không đổi tên, không đổi cấu trúc thư mục `[memory:M1]`.
- Bug phát hiện trong lúc migrate được ghi lại (TODO hoặc issue), không sửa trong cùng thay đổi. Ngoại lệ do `project.md` cho phép: sửa hạ tầng ở Unit 0a (gồm BUG-21) và chuyển secret ở Unit S `[memory:M1]`.
- Thứ tự unit: 0a → 0b → S → 1 → 2+ `[memory:M1]`.

## Assumptions

- **A1** (đã xác nhận) Test FR4.1 trỏ MongoDB qua biến **`CONNECT_DB`**, là biến `config/connectDB.js` thực tế đọc (`project.md` ghi `MONGO_URI`). Bạn đã đồng ý ở lần duyệt đầu.
- **A2** `[assumption]` Client không có test tự động trong đợt này (`project.md` chỉ yêu cầu test API server). Client được kiểm chứng bằng `tsc --noEmit`, `npm run build`, lint và checklist thủ công C1–C10 ở NFR1.
- **A3** Thứ tự script `dev` đã được ghi trực tiếp thành tiêu chí ở FR1.3 (0a trỏ `.js`, sau khi có `server.ts` thì trỏ `.ts`).
- **A4** `[assumption]` Test chạy cục bộ trên máy bạn; repo chưa có CI và intent này không dựng CI.
- **A5** `[assumption]` Phần chat realtime (Socket.io) không có test tự động, vì `project.md` không liệt kê nó. Nó được kiểm bằng `tsc` và mục C9 của checklist thủ công ở NFR1.

## Out of scope

- Sửa 22 lỗi trong `developer-scan.md` (trừ BUG-21 ở Unit 0a). Chúng được giữ nguyên và khoá bằng test (FR4.4).
- Bật `strict` hoặc các cờ kiểm tra chặt hơn: để một intent riêng `[Q5]`.
- Chuyển server sang ESM; nâng React 19; nâng cấp thư viện runtime.
- Thêm ESLint cho server `[Q4]`; dựng CI.
- Proxy `/socket.io/` qua nginx, đổi return URL thanh toán khỏi `localhost:3000`, xác minh chữ ký callback, thêm auth cho endpoint quản trị (các mục "Improvement Opportunities" trong `architecture.md`).
- Rotate các khoá đã lộ trong lịch sử git: bạn làm ở console của từng nhà cung cấp, không có thay đổi code.

## Open questions

- Tên chính xác của các biến môi trường mới ở Unit S (FR3.1): được đề xuất trong kế hoạch code của Unit S, bạn duyệt ở đó.
- Cách chia các nhóm lớn (controllers, Components, Pages) thành từng unit nhỏ: quyết định ở Units Generation.

## Assumptions & Open Questions

- A1 đã được xác nhận; A2, A4, A5 là giả định, cần bạn xác nhận ở gate; A3 đã thành tiêu chí của FR1.3.
- Hai câu hỏi mở ở trên được xử lý ở Units Generation và ở kế hoạch code.
