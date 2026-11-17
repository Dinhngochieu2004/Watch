# Requirement → Unit Map

Không có `stories.md`, nên mỗi dòng ứng với một yêu cầu FR trong `inception/requirements-analysis/requirements.md`. Unit lấy từ `unit-of-work.md`. Danh mục thành phần ở `inception/domain-design/components.md`.

| Requirement | Unit ID | Directory |
|---|---|---|
| FR1.1 | U0 | u0-infra |
| FR1.2 | U0 | u0-infra |
| FR1.3 | U0; U19 | u0-infra; u19-server-entry |
| FR1.4 | U0 | u0-infra |
| FR1.5 | U0 | u0-infra |
| FR2.1 | U1 | u1-ts-skeleton-server |
| FR2.2 | U1; U19 | u1-ts-skeleton-server; u19-server-entry |
| FR2.3 | U2 | u2-ts-skeleton-client |
| FR2.4 | U2 | u2-ts-skeleton-client |
| FR2.5 | U1; U2 | u1-ts-skeleton-server; u2-ts-skeleton-client |
| FR3.1 | U3 | u3-secrets-server |
| FR3.2 | U4 | u4-secrets-client |
| FR3.3 | U3; U4 | u3-secrets-server; u4-secrets-client |
| FR3.4 | U3; U4 | u3-secrets-server; u4-secrets-client |
| FR4.1 | U5 | u5-tests-auth |
| FR4.2 | U5; U6; U7 | u5-tests-auth; u6-tests-catalog; u7-tests-orders |
| FR4.3 | U5; U6; U7 | u5-tests-auth; u6-tests-catalog; u7-tests-orders |
| FR4.4 | U5; U6; U7 | u5-tests-auth; u6-tests-catalog; u7-tests-orders |
| FR4.5 | U7 | u7-tests-orders |
| FR4.6 | U5; U6; U7 | u5-tests-auth; u6-tests-catalog; u7-tests-orders |
| FR4.7 | U7 | u7-tests-orders |
| FR5.1 | U8; U9; U10; U11; U12; U13; U14; U15; U16; U17; U18; U19 | u8-server-core-config; u9-server-types; u10-server-models; u11-server-utils; u12-server-auth; u13-server-ctrl-small; u14-server-ctrl-catalog; u15-server-ctrl-users; u16-server-ctrl-payments; u17-server-socket-message; u18-server-routes; u19-server-entry |
| FR5.2 | U8; U10; U11; U12; U13; U14; U15; U16; U17; U18 | u8-server-core-config; u10-server-models; u11-server-utils; u12-server-auth; u13-server-ctrl-small; u14-server-ctrl-catalog; u15-server-ctrl-users; u16-server-ctrl-payments; u17-server-socket-message; u18-server-routes |
| FR5.3 | U1 | u1-ts-skeleton-server |
| FR5.4 | U9 | u9-server-types |
| FR5.5 | U10 | u10-server-models |
| FR5.6 | U19 | u19-server-entry |
| FR5.7 | U8; U10; U11; U12; U13; U14; U15; U16; U17; U18; U19 | u8-server-core-config; u10-server-models; u11-server-utils; u12-server-auth; u13-server-ctrl-small; u14-server-ctrl-catalog; u15-server-ctrl-users; u16-server-ctrl-payments; u17-server-socket-message; u18-server-routes; u19-server-entry |
| FR5.8 | U1 | u1-ts-skeleton-server |
| FR6.1 | U20; U21; U22; U23; U24; U25; U26; U27; U28 | u20-client-api; u21-client-chatbot; u22-client-store; u23-client-components; u24-client-pages-account; u25-client-pages-shop; u26-client-admin-a; u27-client-admin-b; u28-client-entry |
| FR6.2 | U20 | u20-client-api |
| FR6.3 | U20; U22; U23; U24; U25; U26; U27 | u20-client-api; u22-client-store; u23-client-components; u24-client-pages-account; u25-client-pages-shop; u26-client-admin-a; u27-client-admin-b |
| FR6.4 | U28 | u28-client-entry |
| FR6.5 | U20; U21; U22; U23; U24; U25; U26; U27; U28 | u20-client-api; u21-client-chatbot; u22-client-store; u23-client-components; u24-client-pages-account; u25-client-pages-shop; u26-client-admin-a; u27-client-admin-b; u28-client-entry |
| FR7.1 | U19; U28 | u19-server-entry; u28-client-entry |

## Yêu cầu cắt ngang nhiều unit

- **FR5.1, FR5.2, FR5.7 (server) và FR6.1, FR6.3, FR6.5 (client)** áp dụng cho mọi unit migrate cùng phía. U19 và U28 là nơi xác nhận không còn file `.js`/`.jsx` nào bị sót (R-01 ở Domain Design).
- **FR4.6** áp dụng cho mọi unit server từ U8 trở đi: số test pass không đổi. Unit client (U20–U28) không chạy test server; cổng chất lượng của chúng là `tsc` client, build client và checklist C1–C10.
- **FR1.3 và FR2.2** hoàn tất ở U19: Dockerfile `RUN npm run build`, `start` = `node dist/server.js`. U0 và U1 làm phần chạy bằng `tsx` và `tsc` kiểm tra, theo mốc trong mục Deployment của `project.md`.
- **NFR1–NFR7** áp dụng cho mọi unit; checklist C1–C10 (NFR1) chạy ở U20–U28.

## Thứ tự làm bên trong mỗi unit

1. Chạy `tsc --noEmit`, test và build để có kết quả nền trước khi sửa.
2. `git mv` các file của unit.
3. Thêm type ở biên, chặn lỗi type theo quy ước `TODO(ts)`.
4. Chạy lại cổng chất lượng; ở unit client, chạy thêm các mục liên quan trong checklist C1–C10.

## Kiểm tra độ phủ

- 35/35 yêu cầu FR đều được giao cho ít nhất một unit.
- 29/29 unit đều xuất hiện trong ít nhất một dòng. U9 có ở FR5.1 và FR5.4; U21 có ở FR6.1 và FR6.5.
