# Code Summary — U2 u2-ts-skeleton-client

## Trạng thái ban đầu (Step 1)

- `client/package.json` `scripts`: `dev` = `vite`, `build` = `vite build`, `lint` = `eslint .`, `preview` = `vite preview`. `devDependencies` chưa có `typescript` hay `typescript-eslint`.
- `client/vite.config.js`: `defineConfig({ plugins: [react(), tailwindcss()] })`, không có `resolve.alias`, không đổi `build.outDir`.
- `npx eslint .`: 27 problems (22 errors, 5 warnings). Các lỗi này có sẵn từ trước.
- Biến `import.meta.env.VITE_*` đang dùng trong `client/src`: `VITE_URL_API` (4 chỗ), `VITE_URL_IMAGE_API` (17), `VITE_SECRET_CRYPTO` (1), `VITE_CLIENT_ID` (2).

## File đã tạo / sửa

| File | Thay đổi |
|---|---|
| `client/vite.config.js` → `client/vite.config.ts` | Đổi tên bằng `git mv`, nội dung giữ nguyên |
| `client/src/vite-env.d.ts` (mới) | `/// <reference types="vite/client" />` ở dòng đầu; `ImportMetaEnv` với 5 biến `VITE_URL_API`, `VITE_URL_IMAGE_API`, `VITE_SECRET_CRYPTO`, `VITE_CLIENT_ID`, `VITE_GOONG_API_KEY` (kiểu `string`, không có giá trị) |
| `client/tsconfig.json` (mới) | Đúng như Step 6 của kế hoạch: `allowJs`, `checkJs: false`, `strict: false`, `jsx: react-jsx`, `moduleResolution: bundler`, `skipLibCheck`, `isolatedModules`, `noEmit`, `include: ["src"]`. Không có `baseUrl`/`paths` vì Vite không có alias |
| `client/eslint.config.js` | Thêm `import tseslint from 'typescript-eslint'` và block `**/*.{ts,tsx}` dùng `tseslint.parser`, cùng plugin và rule như block JS; `no-unused-vars` thay bằng `@typescript-eslint/no-unused-vars` cùng tuỳ chọn. Block `**/*.{js,jsx}` giữ nguyên |
| `client/package.json`, `client/package-lock.json` | devDependencies thêm `typescript` ^5.9.3, `typescript-eslint` ^8.72.2 |

Không đổi file nào khác trong `client/src`, không đổi `index.html`, `client/Dockerfile`, `docker-compose.yaml`, `server/`. Không đọc và không sửa `client/.env`.

## Kết quả kiểm tra (Step 8)

| # | Lệnh | Kết quả |
|---|---|---|
| 1 | `npx tsc --noEmit` (client) | PASS — exit 0 (TypeScript 5.9.3) |
| 2 | `npm run build` (client) | PASS — exit 0, `✓ built`, có `client/dist/index.html`. Vite có cảnh báo chunk lớn, cảnh báo này có sẵn từ trước |
| 3 | Lint đoạn `.tsx` mẫu qua stdin (`--stdin-filename src/lint-sample.tsx`) | PASS — exit 0, không lỗi parse hay lỗi cấu hình. Không tạo file trên đĩa |
| 4 | `npx eslint .` | PASS — vẫn 27 problems (22 errors, 5 warnings), đúng baseline |
| 5 | `npx tsc --noEmit` (server) | PASS — exit 0 |
| 6 | Lệnh kiểm tra skeleton đã duyệt (`docker compose up --build` → `curl /` → `curl /api/get-all-category` → `down -v`) | PASS — exit 0; `frontend` build bằng `vite.config.ts` |

## Quyết định chính

- Ghim `typescript@^5` vì `typescript-eslint` 8 hỗ trợ TypeScript `<6.1.0`, và để khớp server (U1).
- `include` chỉ gồm `src`, theo yêu cầu của bạn khi duyệt kế hoạch. Vì vậy `tsc --noEmit` không kiểm `vite.config.ts`, còn Vite vẫn đọc file này lúc build.

## Test viết nhưng chưa chạy

Không có test tự động trong unit này. Mọi lệnh kiểm tra ở trên đều đã chạy.

## Lệch so với kế hoạch

Không có. Kế hoạch đã được cập nhật trước khi duyệt: `include: ["src"]`, kèm ghi chú về `baseUrl`/`paths`.

## Ghi nhận cho sau (không sửa trong unit này)

- Block ESLint cho TS dùng `js.configs.recommended`, trong đó có `no-undef`. Khi file `.ts/.tsx` dùng tên type toàn cục (ví dụ `JSX`, `NodeJS`), rule này có thể báo sai. Nếu gặp ở các unit client sau, nên tắt `no-undef` cho block TS, theo khuyến nghị của typescript-eslint.
- 22 lỗi lint có sẵn của client vẫn còn; `npm run lint` vẫn thoát khác 0 như trước.
