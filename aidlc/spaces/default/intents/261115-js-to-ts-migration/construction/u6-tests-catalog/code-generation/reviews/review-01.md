## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | server/tests/catalog.test.ts > test `GET /api/get-product-new` | Handler `getProductNew` trả mọi sản phẩm kèm `isNew: true`, không lọc theo "3 ngày" như message của nó. Test chỉ tạo sản phẩm mới tạo nên không phân biệt được "trả tất cả" với "lọc 3 ngày"; nó cũng không khoá `message` (`'Lấy sản phẩm tạo trong 3 ngày gần đây'`). Nếu khi migrate ai đó thêm bộ lọc thật, test vẫn xanh. | Thêm một sản phẩm có `createdAt` cũ hơn 3 ngày (chèn qua collection) và khẳng định nó vẫn có trong kết quả, kèm `// BUG:` hoặc ghi chú, và khoá `message`. Có thể làm ở unit sau; không chặn. | New |
| R-02 | Minor | server/tests/catalog.test.ts > test `POST /api/update-product-cart` | Test chỉ khoá nhánh tăng số lượng (2 → 5). Code `updateProductCart` không kiểm tra `quantity > stock`, cũng không rơi vào `BadRequestError` nào khi tăng quá tồn kho (stock có thể âm); đây là hành vi sai tương tự BUG-23 nhưng chưa được ghi lại hay khoá. Cũng chưa có test cho 403 `'Giỏ hàng không tồn tại'` / `'Sản phẩm không tồn tại trong giỏ hàng'` của endpoint này. | Ghi nhận như bug mới (BUG-24, không sửa) trong `code-summary.md` hoặc `developer-scan.md` và cân nhắc thêm một test khoá hành vi; không chặn READY. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/construction/u6-tests-catalog/code-generation/code-summary.md > Test 20 / NFD | Giải pháp `.normalize('NFD')` là hợp lý và bền: phép chuẩn hoá áp dụng lên literal nên không phụ thuộc editor/formatter đổi dạng Unicode của file test, và test khoá đúng byte hiện có của hai message trong `createCoupon`. Rủi ro còn lại chỉ là khi migrate `coupon.controller` sang TS, formatter/editor có thể chuẩn hoá hai chuỗi này sang NFC. Summary đã cảnh báo điều này, nhưng chưa có ghi chú ở nơi unit migrate coupon sẽ đọc. | Khi tới unit migrate `coupon.controller`, nhắc giữ NFD trong plan của unit đó (đã có trong summary; chỉ cần nhắc lại ở đó). | New |
| R-04 | Minor | aidlc/spaces/default/intents/261115-js-to-ts-migration/construction/u6-tests-catalog/code-generation/code-summary.md > Kết quả kiểm tra (dòng 8) | Lệnh Docker đã duyệt chưa chạy ở unit này (ghi "chạy ở checkpoint") và test chỉ chạy trên Node 26 local có shim `SlowBuffer`, không phải `node:20` của production. Chưa có bằng chứng suite xanh trên Node 20. | Chạy suite ở checkpoint bằng lệnh Docker đã duyệt (hoặc Node 20) trước khi coi mốc FR4.6 là cuối cùng. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm --prefix server test` (tôi chạy) | PASS: 2 file, 44 pass (20 U5 + 24 U6), 0 skip, exit 0 | Khớp `code-summary.md`; helper mới không làm vỡ U5. |
| `git show --stat HEAD` | 2 file: `server/tests/catalog.test.ts` (+394), `server/tests/helpers.ts` (+29) | Đúng phạm vi plan (chỉ `server/tests/**`); `git status --porcelain server` rỗng, không đổi `server/src`. |
| Đối chiếu `controllers/{products,cartUser,coupon}.controller.js` và routes | Mọi status, message, tên trường trong test khớp code | Test khoá đúng hành vi hiện tại. |
| `tsc`, `prettier` | Không chạy lại (tin số liệu summary) | Không có dấu hiệu bất thường; test import `./helpers` chỉ thêm export. |

**Kiểm adversarial**

- Test luôn pass: không thấy test nào pass bất kể implementation. Các khẳng định "đếm = 0" (test 2, 11) có đối chứng ở test 1/12/14 cho thấy tên collection (`products`, `cartusers`, `coupons`) đúng, nên không pass giả. Test 22 khoá `coupons` nội dung thật.
- Các `// BUG:` đúng chỗ: BUG-2 ở `GET /api/coupon` (route không có `authUser`, khớp `coupon.routes.js`); BUG-3 ở `get-cart` chưa có giỏ (`findCartUser.totalPrice` trước kiểm tra null); BUG-9 ở `update-product` (`name`, `size` không có trong schema, kiểm bằng DB); BUG-12 ở create/update/delete product và coupon (không auth theo routes); BUG-15 ở mọi 403 từ `BadRequestError`; BUG-23 ở test 14.
- BUG-23 được khoá đúng: 403 `'Số lượng sản phẩm không đủ'`, giỏ vẫn được tạo (quantity 11, totalPrice 9.900.000), stock giữ 10. Khớp nhánh `else` của `addToCart` (create trước `quantityProduct`).
- 500 do `TypeError` (BUG-2, BUG-3) chỉ khoá `status` và `success: false`, không phụ thuộc message của Node: đúng theo plan.
- Test không gọi dịch vụ ngoài (các endpoint không dùng Gmail, Gemini, VNPay, MoMo, Cloudinary).
- Chất lượng phụ: dữ liệu ngày của coupon tính theo `Date.now()` với biên 1 ngày, không flaky; `ids()` sort nên không phụ thuộc thứ tự trả về.

### Summary

Unit U6 đạt: 24 test khoá đúng status/message/dữ liệu hiện tại, sáu `// BUG:` (2, 3, 9, 12, 15, 23) đúng vị trí, BUG-23 được khoá, `.normalize('NFD')` là cách hợp lý, commit đúng phạm vi và toàn suite 44/44 xanh khi tôi chạy lại. Chỉ còn các điểm Minor (get-product-new chưa phân biệt lọc 3 ngày, update-product-cart chưa khoá nhánh vượt tồn kho, chưa chạy trên Node 20/Docker) không chặn. Kết luận: READY (xem dòng Verdict ở đầu review).
