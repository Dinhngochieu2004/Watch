# Code Summary — U26 u26-client-admin-a

## Trạng thái ban đầu (Step 1)

Đo trên cây chưa sửa, trước khi đổi tên file:

- `npx --prefix client tsc --noEmit -p client/tsconfig.json`: exit 0.
- `npx --prefix server tsc --noEmit -p server/tsconfig.json`: exit 0.
- `npm --prefix client run build`: exit 0.

## Test runner (Step 2)

`client/package.json` không có script `test` và không có vitest/jest. Dự án không cho thêm thư viện test client, nên bằng chứng tự động là các lệnh trong `unit-test-instructions.md`.

## File đã sửa

| File | Thay đổi |
|---|---|
| `client/src/Pages/Admin/index.tsx` | `git mv`. Giữ nguyên nội dung; 2 `@ts-expect-error` đã có từ bước rename (BUG-35: `[key]` luôn truthy; `parseInt(borderRadius)` nhận number). |
| `client/src/Pages/Admin/Components/ManagerCategory/ManagerCategory.tsx` | `git mv`. Giữ nguyên; type `Category`, `ColumnsType<Category>`, `CategoryFormValues`, `Form.useForm<CategoryFormValues>()`, `useState<Category[]>` đã có từ bước rename. |
| `client/src/Pages/Admin/Components/ManagerProduct/ManagerProduct.tsx` | `git mv`. Type `AdminProduct`, `Category`, `ProductFormValues`, `ProductPayload`, `ColumnsType<AdminProduct>`, `UploadFile`, `UploadProps` đã có. Thêm 3 `@ts-expect-error`: BUG-9 (`record.name`/`record.size` không tồn tại trên `AdminProduct`), `requestCreateProduct` khai báo nhận `FormData` nhưng code gọi với object thường. |
| `client/src/Pages/Admin/Components/ManagerCoupon/CouponManagement.tsx` | `git mv`. Type `AdminProduct`, `Coupon`, `CouponFormValues`, `ColumnsType<Coupon>` đã có. Mở rộng `CouponFormValues` thêm `isActive?: boolean`, `productUsed?: string[]` (code gốc set vào form nhưng không có `Form.Item` tương ứng). |
| `client/src/Pages/Admin/Components/ManagerOrder/ManagerOrder.tsx` | `git mv`. Type `AdminOrder`, `OrderStatus`, `Product`, `ColumnsType<AdminOrder>`, `ColumnsType<Product>` đã có từ bước rename. |
| `client/src/types/store.ts` | Thêm `isActive?: boolean` vào `Coupon` (API có thể trả field này, code CouponManagement dùng). |

Thân hàm, JSX, class CSS, text, `console.log`, URL, thứ tự gọi API, TinyMCE `VITE_TINYMCE_API_KEY_PRODUCT` giữ nguyên. Tên export giữ nguyên; không file import nào phải sửa. `request.ts` không đổi. Không đụng phía server.

## Bug có sẵn (ghi nhận, không sửa)

| Bug | Vị trí | Mô tả |
|---|---|---|
| BUG-9 | `ManagerProduct.tsx:130,137` | `handleEdit` set `name`/`size` vào form nhưng `AdminProduct` không có trường này; form field là `nameProduct`, không có `size` |
| BUG-35 | `Admin/index.tsx:107` | `[key]` luôn truthy nên không bao giờ rơi về `['dashboard']` |

## Kiểm tra sau sửa (Step 6)

- `tsc --noEmit` client: exit 0.
- `tsc --noEmit` server: exit 0.
- `npm run build` client: exit 0.
- `git diff --cached -M --stat`: 5 file nhận rename 100%.
- `@ts-expect-error` mới: 3 (ManagerProduct ×3).
- prettier: pass.
