# Unit Test Instructions — U4 u4-secrets-client

## Framework và cấu hình

Client không có test runner. Unit này kiểm bằng các lệnh dưới đây và mục checklist thủ công C6. Không lệnh nào in giá trị khoá. Chạy từ gốc repo trừ khi ghi khác.

## Lệnh kiểm tra của unit (chỉ phạm vi U4)

1. Không còn khoá Goong và TinyMCE cũ trong `client/src` (FR3.2):
   ```
   node -e "const {execSync}=require('child_process');const s=f=>execSync('git show b2a0691:client/src/'+f).toString();const ks=[s('Pages/CheckOut/CheckOut.jsx').match(/api_key: '([^'\s]+)'/)[1],...s('Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx').matchAll(/apiKey=\"([^\"\s]+)\"/g)].map(x=>typeof x==='string'?x:x[1]).concat([...s('Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx').matchAll(/apiKey=\"([^\"\s]+)\"/g)].map(m=>m[1]));const cur=execSync('git grep -I -h -e . -- client/src').toString();console.log('keys:',ks.length,'found:',ks.filter(k=>cur.includes(k)).length)"
   ```
   Mong đợi: `keys: 3 found: 0`.

2. `client/.env.example` khớp tên biến (FR3.3):
   ```
   node -e "const fs=require('fs'),cp=require('child_process');const used=new Set(cp.execSync('git grep -h -o -E \"import\\.meta\\.env\\.VITE_[A-Za-z0-9_]+\" -- client/src').toString().trim().split('\n').map(l=>l.replace('import.meta.env.','')));const ex=fs.readFileSync('client/.env.example','utf8').split(/\r?\n/).filter(l=>l&&!l.startsWith('#'));const names=new Set(ex.map(l=>l.split('=')[0]));console.log('missing:',[...used].filter(n=>!names.has(n)),'extra:',[...names].filter(n=>!used.has(n)),'withValue:',ex.filter(l=>l.split('=').slice(1).join('=').trim()!=='').length)"
   ```
   Mong đợi: `missing: [] extra: [] withValue: 0`. Cần `git add -N client/.env.example` nếu file chưa được theo dõi (lệnh chỉ đọc file từ đĩa; `git grep` đọc `client/src`).

3. Kiểm type, lần lượt trong `client/` và `server/`:
   ```
   npx tsc --noEmit
   ```
   Mong đợi: cả hai thoát 0.

4. Build client và kiểm bundle có đúng khoá cũ (hành vi giữ nguyên), chạy trong `client/` rồi lệnh node từ gốc repo:
   ```
   npm run build
   node -e "const fs=require('fs'),path=require('path'),{execSync}=require('child_process');const s=f=>execSync('git show b2a0691:client/src/'+f).toString();const keys={goong:s('Pages/CheckOut/CheckOut.jsx').match(/api_key: '([^'\s]+)'/)[1],tinymce:s('Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx').match(/apiKey=\"([^\"\s]+)\"/)[1]};const d='client/dist/assets';const js=fs.readdirSync(d).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(d,f),'utf8')).join('');for(const [n,k] of Object.entries(keys))console.log(n,js.includes(k)?'in-bundle':'MISSING')"
   ```
   Mong đợi: build thoát 0; in `goong in-bundle` và `tinymce in-bundle`. Nếu `MISSING` thì `client/.env` chưa có biến tương ứng với đúng giá trị cũ.

5. Stack chạy đủ, từ gốc repo:
   ```
   "C:\Program Files\Git\bin\bash.exe" -c "BUILDX_BAKE_ENTITLEMENTS_FS=0 docker compose up --build -d && docker compose wait frontend && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors -o /dev/null http://localhost/ && curl -fsS --retry 15 --retry-delay 2 --retry-all-errors http://localhost/api/get-all-category; s=$?; docker compose down -v; exit $s"
   ```
   Mong đợi: thoát 0.

6. Commit riêng (FR3.4):
   ```
   git show --stat --format=%s HEAD
   ```
   Mong đợi: đúng 5 file `client/.env.example`, `client/src/Pages/CheckOut/CheckOut.jsx`, `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx`, `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx`, `client/src/vite-env.d.ts`.

7. Hai literal TinyMCE giống nhau (Step 1), từ gốc repo:
   ```
   node -e "const {execSync}=require('child_process');const g=f=>[...execSync('git show b2a0691:client/src/Pages/Admin/Components/'+f).toString().matchAll(/apiKey=\"([^\"\s]+)\"/g)].map(m=>m[1]);const a=g('ManagerBlog/BlogAdmin.jsx'),b=g('ManagerProduct/ManagerProduct.jsx');console.log('blog:',a.length,'product:',b.length,'distinct:',new Set([...a,...b]).size)"
   ```
   Mong đợi: `blog: 1 product: 1 distinct: 1`.

## Checklist thủ công — TinyMCE

Mở Admin → quản lý blog và quản lý sản phẩm, mở form thêm/sửa. Mong đợi: editor TinyMCE hiện như cũ, không có thông báo thiếu/sai API key.

## Checklist thủ công — C6

Mục C6 "Đặt hàng COD (gồm gợi ý địa chỉ Goong)": đăng nhập, có ít nhất một sản phẩm trong giỏ, mở trang thanh toán, gõ một phần địa chỉ. Mong đợi: hiện danh sách gợi ý như bản JS cũ; DevTools console không có lỗi mới; đặt COD thành công. Bạn chạy và báo kết quả; mình ghi vào `code-summary.md`.

## Mục tiêu coverage

Không áp dụng (không có runner client).

## Mock / stub

Không dùng. Lệnh 4 và C6 cần `client/.env` có `VITE_GOONG_API_KEY` đúng giá trị cũ.

## Dữ liệu test

C6 tạo một đơn COD thật trong MongoDB; xoá đơn đó sau khi kiểm nếu không muốn giữ.

## Khi không chạy được

Nếu chưa có `VITE_GOONG_API_KEY` trong `client/.env`, lệnh 4 báo 0 và C6 không có gợi ý địa chỉ. Ghi rõ vào `code-summary.md`; không ghi kết quả chưa thực sự chạy.
