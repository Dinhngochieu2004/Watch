# Câu hỏi Requirements Analysis — migrate JS → TS

Phần lớn quyết định đã có trong `aidlc/spaces/default/memory/project.md` (thứ tự unit 0a → 0b → S → 1 → 2+, cách chạy test in-process, danh sách devDependency được phép, giữ CommonJS, giữ nguyên hình dạng export). Những câu dưới đây chỉ hỏi phần `project.md` và bản quét code (`aidlc/spaces/default/codekb/watch/`) chưa trả lời.

## Q1. [Lập trình viên] Xử lý lỗi `tsc` do bug có sẵn

Bản quét ghi lại 22 bug (ví dụ `NotFoundError` chưa được định nghĩa ở `blog.controller.js:41`, `socket.userId` không có trong type `Socket`, `originalRequest._retry` trên `AxiosRequestConfig`). Khi đổi sang `.ts`, `tsc` sẽ báo lỗi ở những chỗ này. Rule cấm sửa bug trong đợt migrate và bắt mọi `any`/`@ts-ignore` mới phải kèm `// TODO(ts): <lý do>`. Nên chặn lỗi type kiểu nào?

A. `// @ts-expect-error` kèm `// TODO(ts): <lý do>` ngay dòng trên (khuyến nghị: khi bug được sửa sau này, `tsc` sẽ báo dòng chặn thừa)
B. `// @ts-ignore` kèm `// TODO(ts): <lý do>`
C. Ép kiểu `as any` (hoặc `as unknown as X`) kèm `// TODO(ts): <lý do>`
X. Other (please specify)

[Answer]: A — `// @ts-expect-error` + `// TODO(ts): BUG-<số> <lý do>` ngay dòng trên. Riêng `socket.userId` và `originalRequest._retry`: đây là thiếu type chứ không phải bug, nên augment type trong `types/` thay vì chặn.

## Q2. [Lập trình viên] Phạm vi Unit S (chuyển secret hardcode sang biến môi trường)

Có 4 chỗ hardcode: Gemini (`server/src/utils/chatbot.js:4`), VNPay (`payments.controller.js:64-65`), MoMo (`payments.controller.js:107-108`) và khoá Goong ở client (`client/src/Pages/CheckOut/CheckOut.jsx:63`). Khoá Goong dùng ở trình duyệt nên kể cả khi chuyển sang `VITE_*` nó vẫn bị nhúng vào bundle. Unit S nên chuyển những chỗ nào?

A. Cả 4: 3 khoá server đọc từ `process.env`, khoá Goong đọc từ `import.meta.env.VITE_GOONG_API_KEY` (khuyến nghị: không còn khoá nào nằm trong source; Unit S tách thành phần server và phần client vì không được trộn)
B. Chỉ 3 khoá server; Goong để nguyên, ghi TODO
X. Other (please specify)

[Answer]: A — cả 4. Tách Unit S-server và Unit S-client. Khoá Goong: ghi chú trong `.env.example` rằng khoá này public trong bundle, cần giới hạn domain ở console Goong.

## Q3. [Lập trình viên] File `.env.example`

Repo hiện không có `.env.example`. Sau Unit S sẽ có thêm biến môi trường mới (ví dụ `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `MOMO_*`). Có thêm file mẫu (chỉ tên biến, không có giá trị) không?

A. Có: thêm `server/.env.example` và `client/.env.example` liệt kê tên mọi biến code đang đọc, giá trị để trống (khuyến nghị)
B. Không thêm file; chỉ liệt kê tên biến trong tài liệu của intent
X. Other (please specify)

[Answer]: A

## Q4. [Lập trình viên] Lint cho file TypeScript

`client/eslint.config.js` hiện chỉ lint `*.{js,jsx}`; server không có ESLint. `typescript-eslint` đã nằm trong danh sách được phép. Nên làm tới đâu?

A. Chỉ client: ở Unit 0b thêm `typescript-eslint` vào cấu hình hiện có để lint cả `*.{ts,tsx}`, giữ nguyên các rule đang có; server không thêm ESLint (khuyến nghị: thay đổi nhỏ nhất)
B. Client như A, và thêm ESLint + `typescript-eslint` cho server
C. Không đổi lint trong đợt này
X. Other (please specify)

[Answer]: A

## Q5. [Lập trình viên] Bật `strict` khi hết file `.js`

Theo DECIDED: "bật strict sau khi hết file .js". Việc này có nằm trong intent hiện tại không?

A. Không: intent này kết thúc khi mọi file đã là `.ts`/`.tsx` với `strict: false`; bật `strict` để một intent riêng (khuyến nghị: bật `strict` sẽ phát sinh hàng trăm lỗi type, không hợp với unit nhỏ)
B. Có: thêm một unit cuối cho mỗi phía (server, client) bật `strict` và xử lý lỗi theo chính sách ở Q1
X. Other (please specify)

[Answer]: A

## Q6. [Kỹ sư kiểm thử] Test đặc tả ở các nhánh đang có bug

Một số API chính đang lỗi sẵn, ví dụ `GET /api/get-cart` trả 500 khi user chưa có giỏ, `GET /api/coupon` luôn 500, callback VNPay ghi `total` thay vì `totalPrice`, `BadRequestError` trả HTTP 403. Test ở Unit 1 nên khoá các hành vi này thế nào?

A. Khoá đúng hành vi hiện tại, kể cả mã lỗi 500 và field sai, mỗi test có comment `// BUG: <số lỗi trong developer-scan.md>` (khuyến nghị: bắt được mọi thay đổi hành vi, kể cả vô tình sửa bug)
B. Chỉ test nhánh chạy đúng; nhánh có bug đánh dấu `it.skip` kèm TODO
X. Other (please specify)

[Answer]: A — mỗi test có comment `// BUG: <số lỗi>`. Khi sau này sửa bug thì sửa test cùng lúc.

## Q7. [Kỹ sư kiểm thử] File do test upload tạo ra

Multer ghi file vào `src/uploads/products` và `src/uploads/blogs` (đường dẫn theo `process.cwd()`, không đổi được nếu không refactor). Các thư mục này đang được commit vào git. Test upload nên xử lý file nó tạo ra thế nào?

A. Test tự xoá đúng các file nó vừa tạo (lấy tên từ response) trong `afterEach` (khuyến nghị)
B. Chạy test với `process.cwd()` là một thư mục tạm có sẵn `src/uploads/...`, nên không đụng tới thư mục thật
X. Other (please specify)

[Answer]: A — xoá file trong `afterEach`, kể cả khi test fail. Sau khi chạy test, `git status` của `src/uploads/` phải sạch.
