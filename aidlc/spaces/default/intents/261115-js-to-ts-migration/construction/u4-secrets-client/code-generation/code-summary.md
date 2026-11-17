# Code Summary — U4 u4-secrets-client

File này không chứa giá trị khoá nào.

## Trạng thái ban đầu (Step 1)

- Có 3 khoá hardcode trong `client/src`, mỗi khoá xuất hiện 1 lần: Goong (`CheckOut.jsx:63`), TinyMCE (`BlogAdmin.jsx:282`) và TinyMCE (`ManagerProduct.jsx:349`).
- So sánh hai literal TinyMCE (không in giá trị) cho kết quả `blog: 1 product: 1 distinct: 2`, tức là **hai khoá khác nhau**. Theo kế hoạch, mình dừng lại và hỏi bạn. Bạn chọn **hai biến riêng** để giữ đúng hành vi.
- Client đang đọc 4 biến `VITE_*`: `VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID`.

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `client/src/Pages/CheckOut/CheckOut.jsx` | `api_key: import.meta.env.VITE_GOONG_API_KEY` |
| `client/src/Pages/Admin/Components/ManagerBlog/BlogAdmin.jsx` | `apiKey={import.meta.env.VITE_TINYMCE_API_KEY_BLOG}` |
| `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.jsx` | `apiKey={import.meta.env.VITE_TINYMCE_API_KEY_PRODUCT}` |
| `client/src/vite-env.d.ts` | Thêm `VITE_TINYMCE_API_KEY_BLOG`, `VITE_TINYMCE_API_KEY_PRODUCT` vào `ImportMetaEnv` |
| `client/.env.example` (mới) | 7 tên biến `VITE_*`, không có giá trị; ghi chú rằng `VITE_*` là public và khoá Goong/TinyMCE cần giới hạn domain |

Mỗi file nguồn chỉ đổi đúng 1 dòng (`git diff --stat`: 3 file, mỗi file `1 +/1 -`). Các literal được thay bằng script `<record>/.aidlc-engine/tmp-u4/keys.js` (thư mục đã được gitignore). Script dùng regex, yêu cầu mỗi file khớp đúng 1 chỗ, và không in giá trị.

## Kết quả kiểm tra (Step 5)

| # | Kiểm tra | Kết quả |
|---|---|---|
| 1 | Khoá cũ (lấy từ `b2a0691`) còn trong `client/src` | PASS — `keys: 3 found: 0` |
| 2 | `client/.env.example` so với `import.meta.env.VITE_*` mà code đọc | PASS — `diff` không có khác biệt; 0 dòng có giá trị |
| 3 | `npx tsc --noEmit` client, server | PASS — cả hai exit 0 |
| 4 | `npm run build` client + kiểm bundle | PASS — build exit 0; `goong`, `tinymce-blog` và `tinymce-product` đều `in-bundle`, tức là `client/.env` có đúng 3 giá trị cũ |
| 5 | Lệnh kiểm tra skeleton đã duyệt | PASS — exit 0 |
| C6 + TinyMCE | Checklist thủ công (bạn chạy) | PASS (2026-11-16). Lần đầu trang trắng do hai lỗi có từ trước, không do U4: client gọi thẳng `localhost:3000`, và một lỗi `.map` trên `null`. Sau commit `afc89b6` sửa base URL, bạn chạy lại và báo đạt |

Lần chạy đầu, lệnh shell bị chặn vì bước kiểm tra an toàn của auto mode lỗi. Lần sau thì chạy được.

## Step 6 — Commit

Đã commit `2fa8095` `chore(security): đọc khoá Goong và TinyMCE từ biến môi trường (client)`, gồm đúng 5 file trong plan (`git show --stat HEAD`: 5 file, +16/-3).

Lưu ý khi build: `client/.env.production` không chứa `VITE_GOONG_API_KEY` và `VITE_TINYMCE_*`. Vì vậy build Docker cần `client/.env` có đủ 3 khoá này. Nếu thiếu, `api_key`/`apiKey` thành `undefined` mà không báo lỗi.

## Quyết định chính

- Dùng 2 biến TinyMCE riêng, vì hai khoá cũ khác nhau. Bạn chọn cách này để giữ đúng hành vi.
- Không đổi `client/.dockerignore`, vì Vite cần `client/.env` lúc build.

## Ghi nhận cho sau (không sửa trong unit này)

- **BUG — `.map` trên `null` (có sẵn, bạn báo khi chạy checklist U4):** khi API không trả dữ liệu (ví dụ client gọi sai base URL), một component gọi `.map` trên giá trị `null`. Lỗi này làm cả trang trắng thay vì chỉ thiếu dữ liệu. Chưa xác định file; cần stack trace trong console để ghi `// TODO(ts): BUG-<số>` đúng chỗ khi migrate file đó. Không sửa trong đợt migrate.
- **Cấu hình base URL của client:** đã sửa theo yêu cầu của bạn trong một commit riêng, tách khỏi U4: `fix(infra): client build Docker gọi đường dẫn tương đối qua nginx, proxy /socket.io/`.
  - Không có chỗ nào hardcode `localhost:3000` trong `client/src`. Mọi URL đến từ `VITE_URL_API` (axios, `useFetch`, socket.io trong `store/Provider.jsx`) và `VITE_URL_IMAGE_API` (ảnh).
  - `client/.env.production` (được tạo và commit theo ngoại lệ bạn cho phép, không chứa secret; phải `git add -f` vì `.gitignore` chặn `.env.*`) đặt hai giá trị:
    - `VITE_URL_API=` (rỗng);
    - `VITE_URL_IMAGE_API=/.` (bạn chọn). Không để rỗng được, vì code ghép `${URL}/${image}` với `image` dạng `/uploads/...` sẽ ra `//uploads/...`, trình duyệt hiểu là host `uploads`.
  - `npm run dev` không bị ảnh hưởng, vì vẫn dùng `client/.env`.
  - `nginx/default.conf` có thêm `location /socket.io/` (Upgrade/Connection), proxy sang `backend:3000`.
  - Kiểm tra trên stack Docker:
    - bundle đang phục vụ: 0 file chứa `localhost:3000`;
    - `/api/get-all-category` trả 200;
    - ảnh trả 200 với `/./uploads/...`, `/.//uploads/...` và `//uploads/...`;
    - socket.io bắt tay qua nginx trả 200, có hỗ trợ nâng lên websocket.
  - Lệnh kiểm tra Docker của intent đã được thay (bạn duyệt), thêm hai bước: `index.html` phải có trong nginx, và bundle không chứa `localhost:3000`. Hai lệnh `exec` có `MSYS_NO_PATHCONV=1`, vì nếu không Git Bash sẽ đổi `/usr/share/...` thành đường dẫn Windows.
