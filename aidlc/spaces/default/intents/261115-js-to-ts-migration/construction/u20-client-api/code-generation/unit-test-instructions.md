# Unit Test Instructions — U20 u20-client-api

## Test framework

Client không có test runner. Theo `project.md` (Testing Posture), hành vi UI được xác nhận bằng checklist thủ công cố định, và dự án không cho thêm thư viện test client. Unit này được kiểm bằng các lệnh dưới đây và các mục C2, C3, C4 của checklist NFR1.

## Lệnh của unit này

Chạy từ thư mục gốc repo. Mỗi lệnh phải thoát 0.

1. Type check client: `npx --prefix client tsc --noEmit -p client/tsconfig.json`
2. Type check server: `npx --prefix server tsc --noEmit -p server/tsconfig.json`
3. Không có lối thoát kiểu mới trong ba file của unit (lệnh thoát 1 nghĩa là không tìm thấy, tức là đạt): `git grep -nE "@ts-expect-error|@ts-ignore|: any\b" -- client/src/config/axiosClient.ts client/src/config/request.ts client/src/types/axios.d.ts`
4. Build client: `npm --prefix client run build`
5. Lịch sử file còn giữ: `git log --follow --oneline -- client/src/config/request.ts` và `git log --follow --oneline -- client/src/config/axiosClient.ts` đều có commit cũ hơn U20.
6. Code style: `npx --prefix client prettier --check client/src/config/axiosClient.ts client/src/config/request.ts client/src/types/axios.d.ts`

## Checklist thủ công (bạn chạy)

Chạy trên stack Docker (`docker compose up --build`, mở `http://localhost/`) hoặc `npm run dev` ở `client/`. Mở console trình duyệt.

| # | Thao tác | Kết quả mong đợi |
|---|---|---|
| C2 | Đăng nhập bằng tài khoản thường, tải lại trang, rồi đăng xuất | Giống bản JS; console không có lỗi mới |
| C3 | Mở trang chủ, danh sách sản phẩm, rồi trang chi tiết một sản phẩm | Giống bản JS; console không có lỗi mới |
| C4 | Thêm một sản phẩm vào giỏ, đổi số lượng, rồi xoá | Giống bản JS; console không có lỗi mới |

## Mục tiêu coverage

Không có. Client không có runner, và dự án không đặt ngưỡng coverage cho client. Build and Test kiểm toàn bộ suite của dự án.

## Mock / stub và dữ liệu test

Không áp dụng cho lệnh tự động. Checklist thủ công dùng dữ liệu đang có trong MongoDB của môi trường chạy thử.
