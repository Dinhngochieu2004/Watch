## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-15T09:32:28Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR4.1 | Tiêu chí "chạy xong mà không cần MongoDB hay mạng bên ngoài" mâu thuẫn với việc dùng `mongodb-memory-server`: lần chạy đầu phải tải binary `mongod`. Ngoài ra `server.js` tự `listen(3000)` khi nạp; nếu vitest chạy nhiều file test song song, mỗi worker import `server.js` sẽ tranh cổng 3000 (EADDRINUSE). Biến môi trường phải được đặt trước khi import (`server.js` gọi `connectDB()` ngay lúc nạp). Các góc này chưa được xử lý. | Sửa tiêu chí: cho phép tải binary một lần rồi cache (hoặc ghi rõ cách cấu hình sẵn), và ghi rõ test chạy tuần tự / một worker (hoặc cơ chế tương đương) để tránh tranh cổng. Nêu yêu cầu đặt `CONNECT_DB` và mock trước khi import `server.js`. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > NFR1 và Assumption A2/A5 | NFR1 khẳng định "hành vi giao diện không đổi" nhưng tiêu chí đạt chỉ là test FR4 (chỉ phủ API server). Client và socket chỉ được kiểm bằng "một lượt chạy thử thủ công các trang chính", không liệt kê trang/luồng nào, không có kết quả mong đợi. QA không thể viết thành test pass/fail. Client chiếm 44 trong 86 file. | Liệt kê danh sách kiểm tra thủ công cố định cho client (ví dụ: đăng nhập, xem sản phẩm, giỏ hàng, thanh toán, trang Admin) và cho socket (kết nối, gửi/nhận tin nhắn) kèm kết quả mong đợi. Sửa NFR1 để nói rõ phần hành vi UI/socket được xác nhận bằng danh sách này, không bằng FR4. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR3.1, FR3.2 | Unit S chạy trước Unit 1, và FR4.3 mock hết dịch vụ ngoài, nên "hành vi giống hệt khi `.env` có đúng giá trị cũ" không có bằng chứng tự động. Nếu gõ sai tên biến, khoá thành `undefined` và lỗi chỉ lộ khi gọi dịch vụ thật. | Thêm tiêu chí kiểm tra nhẹ: test hoặc bước thủ công xác nhận mã đọc đúng tên biến (ví dụ đặt giá trị giả trong `.env` rồi kiểm tra chúng đến được lời gọi mock), hoặc ghi rõ đây là rủi ro được chấp nhận. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR1.3 và Assumption A3 | FR1.3 yêu cầu `"dev": "tsx watch src/server.ts"` còn A3 cho Unit 0a trỏ `src/server.js`; tiêu chí "đọc thấy đúng các dòng này" mâu thuẫn với A3 ở Unit 0a. Cũng chưa nói `nodemon` (đang nằm trong `dependencies`) có bị gỡ hay không, trong khi NFR7 cấm đổi `dependencies`. | Tách tiêu chí theo thời điểm (0a: trỏ `.js`; sau unit tạo `server.ts`: trỏ `.ts`). Nêu rõ số phận của `nodemon` và đối chiếu với NFR7. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR5.7 và NFR3 | FR5.7 bắt mọi `@ts-expect-error` phải kèm `TODO(ts): BUG-<số>`, nhưng NFR3 chỉ cần `TODO(ts): <lý do>`. Lỗi `tsc` không xuất phát từ bug trong danh sách 22 lỗi (ví dụ thiếu type thư viện) chưa có đường xử lý. | Quy định rõ: lỗi không thuộc BUG-n dùng `TODO(ts): <lý do>` (khớp NFR3), hoặc bổ sung bug mới vào danh sách ghi nhận. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR2.2 | Endpoint kiểm tra chỉ là "ví dụ danh sách sản phẩm" và chưa nói rõ skeleton cần MongoDB nào (compose chỉ có 3 service, không có DB). | Chỉ định đúng một endpoint cụ thể từ `api-documentation.md` và nêu điều kiện tiên quyết về `CONNECT_DB` cho bước kiểm tra skeleton. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/inception/requirements-analysis/requirements.md > FR4.1 | FR4.1 viết "Cả suite chỉ import `server.js` một lần" nhưng cũng nói "setup file" và "các file test". Với vitest mặc định, setup file chạy lại và module được cô lập ở mỗi file test, nên `server.js` có thể bị import (và listen cổng 3000) nhiều lần dù đã chạy tuần tự. Tiêu chí chưa nói cơ chế bảo đảm điều đó, ví dụ dùng `globalSetup` hoặc `isolate: false`. | Nêu rõ cơ chế (một tiến trình dùng chung, hoặc đóng server sau mỗi file) để tiêu chí "không có `EADDRINUSE`" kiểm chứng được. Có thể chốt ở Code Generation của Unit 1. | New |

> R-01 Reviewer note: FR4.1 nay cho phép tải binary `mongod` một lần rồi dùng cache, ghi rõ `fileParallelism: false`, và yêu cầu đặt `CONNECT_DB` cùng `vi.mock` trước khi import `server.js`.

> R-02 Reviewer note: NFR1 có checklist thủ công C1-C10 với kết quả mong đợi, và A2/A5 trỏ tới checklist đó. Cột kết quả hơi chung chung ("Giống bản JS") nhưng đủ để thực hiện được.

> R-03 Reviewer note: FR4.7 thêm test: đổi tên biến môi trường thì test fail. FR3.2 dùng mục C6 làm bằng chứng phía client.

> R-04 Reviewer note: FR1.3 tách tiêu chí theo thời điểm (0a trỏ `.js`, sau đó trỏ `.ts`). `nodemon` được gỡ và NFR7 ghi ngoại lệ tương ứng.

> R-05 Reviewer note: FR5.7 và NFR3 nay nhất quán: lỗi thuộc danh sách bug dùng `BUG-<số>`, lỗi khác dùng `<lý do>`.

> R-06 Reviewer note: FR2.2 chỉ định `GET /api/get-all-category` và nêu điều kiện tiên quyết `CONNECT_DB`.

### Summary

Cả 6 finding trước đã được xử lý trong bản sửa; không còn Critical hay Major. Chỉ còn một điểm Minor về cơ chế chia sẻ `server.js` giữa các file test, có thể chốt khi viết code Unit 1. Kỹ sư có thể bắt đầu mà không cần hỏi lại.
