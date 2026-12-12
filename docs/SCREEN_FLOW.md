# Sơ đồ chuyển màn hình — Group A v2.1.0

Theo ảnh sơ đồ được cung cấp ngày 10/12/2026, không có login/register sinh viên.

| Từ | Thao tác | Đến |
|---|---|---|
| SCR-01 Trang chủ | Tìm kiếm | SCR-02 Kết quả tìm kiếm |
| SCR-01 | Mở nhật ký | SCR-05 Nhật ký tìm kiếm |
| SCR-02 | Chọn tài liệu | SCR-03 Chi tiết tài liệu |
| SCR-03 | Quay lại | SCR-02 |
| SCR-02 | Xem lộ trình | SCR-04 Lộ trình học tập |
| SCR-04 | Chọn tài liệu | SCR-03 |
| SCR-04 | Mở nhật ký | SCR-05 |
| SCR-02 | Ghi nhật ký | SCR-06 Ghi nhật ký |
| SCR-03 | Ghi chú tài liệu | SCR-06 |
| SCR-05 | Tạo nhật ký | SCR-06 |
| SCR-06 | Lưu thành công | SCR-05 |

`q`, `major`, `format`, `content`, `page` được giữ qua tham số `from` khi mở chi tiết/quay lại. Lộ trình tự chọn học phần nếu kết quả chỉ thuộc một học phần; nếu không có thể chọn học phần. Từ khóa và tài liệu được chuyển vào biểu mẫu nhật ký theo ngữ cảnh. Khi ghi thành công, về `/journal?saved=1`. Lưu thất bại vẫn ở biểu mẫu và hiện lỗi. Có thêm thao tác quay về lộ trình khi mở chi tiết từ lộ trình, sửa/xóa nhật ký, không tạo màn hình xác thực sinh viên mới.

Các tuyến `/upload`, `/status`, `/admin` được giữ ngoài sơ đồ sinh viên để không xóa chức năng Group A P0 đã làm. Admin chỉ xác thực quyền quản trị, không phải hệ thống tài khoản sinh viên.

## Phần bổ sung v2.2.0 (12/12/2026)

Sơ đồ SCR-01..06 phía trên là thiết kế gốc v2.1.0. Nay bổ sung AUTH-01 `/login`, AUTH-02 `/register`, AUTH-03 `/forgot-password`, AUTH-04 `/reset-password`, AUTH-05 `/account`. SCR-01..04 public, SCR-05..06 và upload/status yêu cầu đăng nhập. Khi khách chọn ghi nhật ký hoặc mở nhật ký: hiển thị yêu cầu đăng nhập → AUTH-01/AUTH-02 → quay lại route trước đó, giữ query từ khóa/tài liệu. Khi gửi nhận xét ở SCR-03, khách được dẫn đến AUTH-01 rồi quay lại chi tiết. Login thành công về `next` an toàn hoặc trang chủ. Quên mật khẩu → yêu cầu reset → liên kết có token → đổi mật khẩu → đăng nhập lại. Admin đăng nhập qua cùng AUTH-01 → `/admin` (chỉ role admin), xem queue và tài khoản. Đăng xuất → trang chủ, không hiển thị nhật ký riêng. Không còn màn hình Admin password chung hoặc SQLite runtime.
