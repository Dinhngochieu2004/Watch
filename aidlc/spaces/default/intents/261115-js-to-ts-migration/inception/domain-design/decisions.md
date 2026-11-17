# Architecture Decision Records — Domain Design

Nguồn: `inception/requirements-analysis/requirements.md`, `aidlc/spaces/default/codekb/watch/architecture.md`, `aidlc/spaces/default/codekb/watch/component-inventory.md`, `aidlc/spaces/default/memory/project.md`.

## ADR-001: Chia thành phần theo tầng code hiện có, không theo miền nghiệp vụ

- **Context** — Đây là migration giữ nguyên hành vi. `project.md` cố định thứ tự migrate theo tầng (server: config/utils → types → models → auth → services → controllers → routes → socket → server.ts; client: config → api → utils → store → hooks → Components → Pages → Routes → App/main). Hệ thống hiện là monolith phân tầng (theo `architecture.md`), controller gọi thẳng model.
- **Decision** — Mỗi thành phần là một tầng code đã có (ServerCore, ServerModels, ServerAuth, ServerControllers, ServerRoutes, ServerSocket, ServerEntry; ClientApi, ClientChatbot, ClientStore, ClientComponents, ClientPages, ClientEntry), cộng ba thành phần mới: ServerTypes, ClientTypes, CharacterizationTests. Cấu hình build và triển khai gom vào BuildAndDeployConfig.
- **Consequences** — Tích cực: khớp 1:1 với thứ tự unit trong `project.md`, nên Units Generation chỉ cần chia nhỏ thêm; ranh giới đúng với cấu trúc thư mục, không phải dời file. Tiêu cực: một tầng lớn (ServerControllers với 9 file, ClientPages với 23 file) phải được Units Generation chia tiếp thành nhiều unit.
- **Alternatives Rejected** — (1) Chia theo miền nghiệp vụ (Tài khoản, Sản phẩm, Giỏ hàng, Thanh toán...), mỗi miền gồm model + controller + route: bị loại vì trái thứ tự tầng của `project.md` và làm một unit chạm nhiều tầng cùng lúc. (2) Một thành phần cho mỗi phía (server, client): bị loại vì quá thô, không phản ánh được các phụ thuộc mà thứ tự migrate cần.

## ADR-002: Gom `auth/checkAuth` với `services/tokenSevices`, gom `store/` với `hooks/`

- **Context** — `checkAuth` gọi `verifyToken` của `tokenSevices`, ngược với thứ tự "auth trước services" trong `project.md`; `project.md` yêu cầu gom các file phụ thuộc kiểu này vào cùng unit. `hooks/userStore` chỉ đọc `store/Context`.
- **Decision** — ServerAuth gồm cả `checkAuth.js` và `tokenSevices.js`. ClientStore gồm cả `store/*` và `hooks/*`.
- **Consequences** — Tích cực: khi migrate, type của `verifyToken` và của giá trị Context có sẵn ngay cho nơi dùng. Tiêu cực: thứ tự trong `project.md` ("middleware/auth → services", "context/store → hooks") được gộp thành một bước thay vì hai.
- **Alternatives Rejected** — Tách riêng auth và services (hoặc store và hooks) thành hai thành phần: bị loại vì cái chạy trước sẽ tạm mất type ở chỗ giao nhau, đúng tình huống `project.md` muốn tránh khi bảo gom file phụ thuộc vào cùng unit.

## ADR-003: Type dùng chung là thành phần riêng (ServerTypes, ClientTypes)

- **Context** — FR5.4 và FR6.2 yêu cầu augment `Express.Request.user`, `Socket.userId` và `_retry` của axios thay vì chặn lỗi. `project.md` đặt type dùng chung trong `server/src/types/` và `client/src/types/`, và cấm thêm tầng abstraction.
- **Decision** — ServerTypes và ClientTypes là hai thành phần chỉ chứa khai báo type, không có code chạy, không phụ thuộc thành phần nào khác.
- **Consequences** — Tích cực: các tầng dùng type có một nguồn duy nhất, và không tạo vòng phụ thuộc. Tiêu cực: type cho model Mongoose vẫn nằm trong ServerModels (FR5.5), nên ServerTypes chỉ giữ type chung, không giữ type document.
- **Alternatives Rejected** — Khai báo type ngay trong từng file dùng: bị loại vì `req.user` và `socket.userId` được dùng ở nhiều tầng, sẽ bị khai báo trùng; và trái quy định của `project.md` về vị trí type dùng chung.

## ADR-004: Giữ quan hệ một chiều `ServerControllers → ServerSocket`, không gộp hai thành phần

- **Context** — `message.controller` gọi `getIO()` của `socket.js`; `socket.js` không gọi lại controller. `project.md` gọi đây là "phụ thuộc vòng" và yêu cầu migrate cùng unit.
- **Decision** — Giữ hai thành phần riêng với cạnh một chiều. Yêu cầu "cùng unit" của `project.md` được đáp ứng ở Units Generation, bằng cách đặt `message.controller` và `socket.js` vào cùng một unit.
- **Consequences** — Tích cực: đồ thị thành phần không có vòng; ranh giới phản ánh đúng code. Tiêu cực: một unit sẽ chứa file thuộc hai thành phần.
- **Alternatives Rejected** — Gộp ServerSocket vào ServerControllers: bị loại vì socket có vòng đời riêng (kết nối realtime, được `server.js` khởi tạo) và chỉ một trong 9 controller dùng nó.
