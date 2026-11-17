# Unit Test Instructions — U3 u3-secrets-server

## Framework và cấu hình

Server chưa có test runner; vitest được thêm ở U5. Test tự động cho thay đổi này (FR4.7: mock Gemini/VNPay/MoMo nhận đúng giá trị từ `process.env`) thuộc U7. Unit này kiểm bằng các lệnh dưới đây. Không lệnh nào in giá trị khoá.

## Lệnh kiểm tra của unit (chỉ phạm vi U3)

Mỗi lệnh là một lệnh riêng; chạy từ gốc repo trừ khi ghi khác.

1. Không còn khoá cũ trong `server/src` (FR3.1). Lấy các literal cũ từ commit gốc rồi đếm, không in chúng:
   ```
   node -e "const {execSync}=require('child_process');const s=n=>execSync('git show b2a0691:'+n).toString();const lits=[...s('server/src/utils/chatbot.js').matchAll(/GoogleGenerativeAI\('([^'\s]+)'\)/g),...s('server/src/controllers/payments.controller.js').matchAll(/(?:tmnCode|secureSecret|accessKey|secretkey)\s*[:=]\s*'([^'\s]+)'/g)].map(m=>m[1]);const cur=execSync('git grep -I -h -e . -- server/src').toString();console.log('literals:',lits.length,'found:',lits.filter(l=>cur.includes(l)).length)"
   ```
   Mong đợi: `literals: 5 found: 0`. Literal được lấy từ `b2a0691`, commit gốc trước U3, nên lệnh vẫn có giá trị sau khi U3 đã commit. `git grep` đọc các file đang được theo dõi trong working tree.

2. `.env.example` khớp tên biến (FR3.3):
   ```
   node -e "const fs=require('fs'),cp=require('child_process');const used=new Set(cp.execSync('git grep -h -o -E \"process\\.env\\.[A-Za-z0-9_]+\" -- server/src').toString().trim().split('\n').map(l=>l.replace('process.env.','')));const ex=fs.readFileSync('server/.env.example','utf8').split(/\r?\n/).filter(l=>l&&!l.startsWith('#'));const names=new Set(ex.map(l=>l.split('=')[0]));const withValue=ex.filter(l=>l.split('=').slice(1).join('=').trim()!=='');console.log('missing:',[...used].filter(n=>!names.has(n)),'extra:',[...names].filter(n=>!used.has(n)),'withValue:',withValue.length)"
   ```
   Mong đợi: `missing: [] extra: [] withValue: 0`. Lệnh này chỉ thấy file đã `git add`; chạy sau khi stage ở Step 7, hoặc dùng `--untracked` nếu cần.

3. Nạp `chatbot.js` với env giả, chạy trong `server/`:
   ```
   GEMINI_API_KEY=test-key node -e "require('./src/utils/chatbot.js'); console.log('ok')"
   ```
   Mong đợi: in `ok`. Nạp module chỉ khởi tạo client Gemini, không gọi mạng (model Mongoose được require nhưng không truy vấn).

4. Kiểm type, chạy lần lượt trong `server/` và `client/`:
   ```
   npx tsc --noEmit
   ```
   Mong đợi: cả hai thoát 0.

4a. Image backend không chứa `.env` nhưng container vẫn có biến (yêu cầu khi duyệt), từ gốc repo:
   ```
   "C:\Program Files\Git\bin\bash.exe" -c "BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose build backend && docker compose run --rm --no-deps --entrypoint sh backend -c 'test ! -e /app/.env && test -n \"\$CONNECT_DB\" && test -n \"\$GEMINI_API_KEY\" && echo ok'"
   ```
   Mong đợi: in `ok`, thoát 0. Không in giá trị biến nào.

5. Stack chạy đủ, từ gốc repo. Điều kiện: `server/.env` đã có `GEMINI_API_KEY`, `VNPAY_TMN_CODE`, `VNPAY_SECRET_KEY`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY` với đúng giá trị cũ (bạn tự thêm).
   ```
   "C:\Program Files\Git\bin\bash.exe" -c "BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d && docker compose wait frontend && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors -o /dev/null http://localhost/ && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://localhost/api/get-all-category; s=$?; docker compose down -v; exit $s"
   ```
   Mong đợi: thoát 0.

6. Commit riêng (FR3.4 và yêu cầu khi duyệt):
   ```
   git log --stat --format=%s -5
   ```
   Mong đợi, từ cũ đến mới: commit U0, U1, U2 (mỗi commit chỉ có file trong manifest của unit đó); commit secret chỉ có `server/.env.example`, `server/src/controllers/payments.controller.js`, `server/src/utils/chatbot.js`; commit docker chỉ có `server/.dockerignore`, `docker-compose.yaml`.

## Mục tiêu coverage

Chưa đo (chưa có runner). Coverage của hai file này được tính khi U7 có test FR4.7.

## Mock / stub

Lệnh 3 dùng giá trị giả `test-key`. Không gọi Gemini, VNPay, MoMo thật.

## Dữ liệu test

Không tạo dữ liệu.

## Khi không chạy được

Nếu bạn chưa thêm 5 biến vào `server/.env`, lệnh 5 vẫn có thể pass vì nó không gọi thanh toán hay chatbot. Ghi rõ điều này trong `code-summary.md`; không coi lệnh 5 là bằng chứng cho thanh toán.
