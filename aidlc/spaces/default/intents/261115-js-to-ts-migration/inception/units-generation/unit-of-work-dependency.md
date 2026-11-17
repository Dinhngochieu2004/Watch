# Unit Dependencies — migrate `watch` từ JS sang TS

Đồ thị chỉ mô tả phụ thuộc, không chọn thứ tự thực hiện. Một unit phụ thuộc unit khác khi code hoặc test của nó cần unit đó để build/pass. Riêng nhánh server còn cần điều kiện "test đặc tả phải có trước khi migrate" (FR4.6), và thứ tự tầng của `aidlc/spaces/default/memory/project.md`. Nguồn: `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`, `units-generation-questions.md` (Q3=A).

## Đồ thị phụ thuộc

```yaml
units:
  - name: u0-infra
    kind: packaging
    depends_on: []
  - name: u1-ts-skeleton-server
    kind: packaging
    depends_on: [u0-infra]
  - name: u2-ts-skeleton-client
    kind: packaging
    depends_on: [u0-infra]
  - name: u3-secrets-server
    kind: service
    depends_on: [u1-ts-skeleton-server]
  - name: u4-secrets-client
    kind: ui
    depends_on: [u2-ts-skeleton-client]
  - name: u5-tests-auth
    kind: spec
    depends_on: [u3-secrets-server]
  - name: u6-tests-catalog
    kind: spec
    depends_on: [u5-tests-auth]
  - name: u7-tests-orders
    kind: spec
    depends_on: [u5-tests-auth]
  - name: u8-server-core-config
    kind: service
    depends_on: [u5-tests-auth, u6-tests-catalog, u7-tests-orders]
  - name: u9-server-types
    kind: service
    depends_on: [u8-server-core-config]
  - name: u10-server-models
    kind: service
    depends_on: [u9-server-types]
  - name: u11-server-utils
    kind: service
    depends_on: [u10-server-models]
  - name: u12-server-auth
    kind: service
    depends_on: [u10-server-models]
  - name: u13-server-ctrl-small
    kind: service
    depends_on: [u12-server-auth]
  - name: u14-server-ctrl-catalog
    kind: service
    depends_on: [u12-server-auth]
  - name: u15-server-ctrl-users
    kind: service
    depends_on: [u11-server-utils, u12-server-auth]
  - name: u16-server-ctrl-payments
    kind: service
    depends_on: [u12-server-auth]
  - name: u17-server-socket-message
    kind: service
    depends_on: [u12-server-auth]
  - name: u18-server-routes
    kind: service
    depends_on: [u13-server-ctrl-small, u14-server-ctrl-catalog, u15-server-ctrl-users, u16-server-ctrl-payments, u17-server-socket-message]
  - name: u19-server-entry
    kind: service
    depends_on: [u18-server-routes]
  - name: u20-client-api
    kind: ui
    depends_on: [u4-secrets-client]
  - name: u21-client-chatbot
    kind: ui
    depends_on: [u20-client-api]
  - name: u22-client-store
    kind: ui
    depends_on: [u20-client-api]
  - name: u23-client-components
    kind: ui
    depends_on: [u22-client-store]
  - name: u24-client-pages-account
    kind: ui
    depends_on: [u23-client-components]
  - name: u25-client-pages-shop
    kind: ui
    depends_on: [u23-client-components]
  - name: u26-client-admin-a
    kind: ui
    depends_on: [u23-client-components]
  - name: u27-client-admin-b
    kind: ui
    depends_on: [u23-client-components]
  - name: u28-client-entry
    kind: ui
    depends_on: [u21-client-chatbot, u24-client-pages-account, u25-client-pages-shop, u26-client-admin-a, u27-client-admin-b]
```

```mermaid
flowchart TD
    U0["U0 u0-infra"] --> U1["U1 skeleton-server"]
    U0 --> U2["U2 skeleton-client"]
    U1 --> U3["U3 secrets-server"]
    U3 --> U5["U5 tests-auth"]
    U5 --> U6["U6 tests-catalog"]
    U5 --> U7["U7 tests-orders"]
    U5 --> U8["U8 core-config"]
    U6 --> U8
    U7 --> U8
    U8 --> U9["U9 types"]
    U9 --> U10["U10 models"]
    U10 --> U11["U11 utils"]
    U10 --> U12["U12 auth"]
    U12 --> U13["U13 ctrl-small"]
    U12 --> U14["U14 ctrl-catalog"]
    U11 --> U15["U15 ctrl-users"]
    U12 --> U15
    U12 --> U16["U16 ctrl-payments"]
    U12 --> U17["U17 socket-message"]
    U13 --> U18["U18 routes"]
    U14 --> U18
    U15 --> U18
    U16 --> U18
    U17 --> U18
    U18 --> U19["U19 server-entry"]
    U2 --> U4["U4 secrets-client"]
    U4 --> U20["U20 client-api"]
    U20 --> U21["U21 chatbot"]
    U20 --> U22["U22 store"]
    U22 --> U23["U23 components"]
    U23 --> U24["U24 pages-account"]
    U23 --> U25["U25 pages-shop"]
    U23 --> U26["U26 admin-a"]
    U23 --> U27["U27 admin-b"]
    U21 --> U28["U28 client-entry"]
    U24 --> U28
    U25 --> U28
    U26 --> U28
    U27 --> U28
```

<!-- Text fallback: Mũi tên A --> B nghĩa là B phụ thuộc A. U0 đứng đầu. Nhánh server: U1 → U3 → U5, U5 → U6 và U7, rồi U5/U6/U7 → U8 → U9 → U10; U10 → U11 và U12; U12 → U13, U14, U16, U17; U11 và U12 → U15; U13–U17 → U18 → U19. Nhánh client: U2 → U4 → U20; U20 → U21 và U22; U22 → U23; U23 → U24, U25, U26, U27; U21 và U24–U27 → U28. Hai nhánh chỉ chung gốc U0. -->

## Lý do từng cạnh

| Unit | Phụ thuộc | Lý do |
|---|---|---|
| U1, U2 | U0 | Script, Dockerfile và `@types/react` ^18 phải đúng trước khi dựng khung TS |
| U3 | U1 | Cần khung TS server (build/start) để kiểm hành vi sau khi đổi secret |
| U4 | U2 | Cần `vite-env.d.ts` để khai báo `VITE_GOONG_API_KEY` |
| U5 | U3 | Test env FR4.7 và mock dùng tên biến môi trường mới |
| U6, U7 | U5 | Dùng harness (setup, mongodb-memory-server) của U5 |
| U8 | U5, U6, U7 | Toàn bộ test đặc tả phải có trước file nghiệp vụ đầu tiên được migrate (FR4.6) |
| U9 | U8 | Thứ tự tầng của `project.md` (config/utils → types) |
| U10 | U9 | Thứ tự tầng (types → models) |
| U11 | U10 | `chatbot` import `products.model` (R-02) |
| U12 | U10 | `tokenSevices`/`checkAuth` dùng model `apiKey`, `users` và type `req.user` (U9, qua U10) |
| U13, U14, U16 | U12 | Controller dùng model, core, type `req.user`; thứ tự tầng auth → controllers |
| U15 | U11, U12 | `users.controller` gọi `tokenSevices` và `SendMail` |
| U17 | U12 | `socket.js` gọi `verifyToken` |
| U18 | U13–U17 | Route gắn handler của mọi controller |
| U19 | U18 | `server.ts` nạp `routes(app)` và `initSocket` |
| U20 | U4 | Thứ tự client bắt đầu sau khung TS và secret client |
| U21, U22 | U20 | Gọi các hàm `request*` |
| U23 | U22 | Component dùng `useStore`, `useDebounce` |
| U24–U27 | U23 | Trang dùng Header, Footer, CardBody, Loading |
| U28 | U21, U24–U27 | App/Routes nạp chatbot và mọi trang |

## Điểm tích hợp giữa các unit

- **HTTP `/api/*`:** nhánh client (U20 trở đi) gọi backend qua HTTP. Không có import chéo, nên client không phụ thuộc unit server nào (Q3=A). Hợp đồng API được khoá bằng test U5–U7.
- **Type dùng chung:** `server/src/types/` (U9) được U12, U13–U17 dùng. `client/src/types/` được tạo ở U20 rồi mở rộng ở U22–U27.
- **Biến môi trường:** U3/U4 đặt tên, `.env.example` ghi lại. U5 và U7 dựa vào các tên này.
- **Socket.io:** U17 (server) và U22 (Provider phía client) giao tiếp qua sự kiện `newMessage`/`newMessageUser`. Không có import chéo.

## Cơ hội làm song song

Các nhóm dưới đây không có cạnh với nhau, nên có thể làm theo bất kỳ thứ tự nào. Mỗi nhóm có nhiều thứ tự topo hợp lệ.

- Toàn bộ nhánh server (U1, U3, U5–U19) và toàn bộ nhánh client (U2, U4, U20–U28)
- {U6, U7}
- {U11, U12}
- {U13, U14, U16, U17}; U15 thêm điều kiện chờ U11
- {U21, U22}
- {U24, U25, U26, U27}

Mỗi unit phải xanh cổng chất lượng của phía nó (xem mục Walking skeleton) với code của chính nó, các unit nó phụ thuộc và phần còn lại của project ở trạng thái hiện có. `allowJs` cho phép file `.ts` import file `.js` chưa migrate.

## Walking skeleton

U1 và U2 là "Walking Skeleton" theo `project.md`. Chúng không đổi file nghiệp vụ.
- Sau U0, `docker compose up --build` đã chạy đủ 3 service; backend chạy bằng `tsx src/server.js`.
- Sau U1, `npm run build` (chỉ để kiểm tra) và `npm start` đều chạy, và `GET /api/get-all-category` trả 200.
- Đến U19 backend mới chuyển sang `node dist/server.js` (xem mốc trong mục Deployment của `project.md`).

Cổng chất lượng: unit server chạy toàn bộ test server; unit client chỉ chạy `tsc` client, build client và checklist C1–C10, vì nhánh client có thể chạy trước khi test U5–U7 tồn tại (Q3=A).
