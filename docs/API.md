# API v2.2.0 — Group A

JSON: `{ok:true,data:...}` hoặc `{ok:false,error:{code,message}}`. 401 chưa đăng nhập; 403 thiếu quyền hoặc origin không hợp lệ; 404 không tìm thấy/không sở hữu; 409 xung đột; 429 quá nhiều yêu cầu. Tệp tải xuống trả bytes. Cookie `timhoc_session` HttpOnly, SameSite=Strict; không lưu token vào localStorage. POST/PATCH/DELETE JSON dùng `Content-Type: application/json` (upload multipart). Mọi quyền được kiểm tra ở server. Vai trò: `student`, `admin`.

| Method / path | Quyền | Dữ liệu / kết quả |
|---|---|---|
| GET /api/health | Public | version, group, database |
| GET /api/auth/me | Public | `{user:null}` hoặc user public |
| POST /api/auth/register | Public | `{name,email,password}`; role student; tạo phiên; 201 |
| POST /api/auth/login | Public | `{email,password}`; tạo phiên; user |
| POST /api/auth/logout | Session | `{}`; xóa session và cookie |
| POST /api/auth/forgot-password | Public | `{email}`; phản hồi chung; local outbox hoặc SMTP |
| POST /api/auth/reset-password | Public | `{token,password}`; token 20 phút dùng 1 lần, thu hồi phiên cũ |
| POST /api/auth/claim-legacy | User | `{}`; cookie guest cũ; số bản ghi liên kết |
| GET /api/options | Public | majors, formats, courses |
| GET /api/documents?q=&major=&format=&content= | Public | array đã duyệt |
| GET /api/documents/:id | Public | chi tiết đã duyệt, reviews |
| GET /api/documents/:id/file | Public | file đã duyệt; 409 với link ngoài |
| POST /api/documents | User | multipart title/courseCode/courseName/major/format/source/summary/purpose/usage/file/permission=yes; max 10MB; 201 |
| POST /api/documents/:id/reviews | User | `{cohort,rating,comment}`; tên từ account; một đánh giá/account/tài liệu |
| GET /api/submissions | User | đóng góp của user hiện tại |
| POST /api/status | User | `{trackingCode}`; mã chia sẻ phải giữ kín, không mở tệp pending |
| POST /api/status/feedback | User | `{trackingCode,rating,comment,confirm:true}`; pending |
| GET /api/roadmap?courseCode= | Public | `{course,ordered,unassigned}` |
| GET /api/journal | User | nhật ký cá nhân |
| POST /api/journal | User | `{keyword,documentId?,documentTitle?,learned,fit,reason,note?}` |
| GET/PATCH/DELETE /api/journal/:id | Owner | xem/sửa/xóa nhật ký cá nhân |
| POST /api/journal/import | User | `{entries:[...]}`; import nhật ký Phase 1 có chủ sở hữu hiện tại |
| GET /api/admin/session | Public | `{authenticated:boolean}` nếu role admin |
| GET /api/admin/documents?status= | Admin | hàng chờ / danh sách |
| GET /api/admin/documents/:id | Admin | chi tiết và feedback |
| GET /api/admin/documents/:id/file | Admin | file pending/approved/rejected |
| PATCH /api/admin/documents/:id/decision | Admin | `{status:'approved'|'rejected',note,suitability,learningOrder?,summary?,purpose?,usage?}` |
| GET /api/admin/users | Admin | danh sách tài khoản, không passwordHash/session |

`fit` nhận `phu-hop`, `khong-phu-hop`, `chua-ro`. Điểm 1..5. Admin đăng nhập chung `/api/auth/login` với email + mật khẩu; `/api/admin/login` và `/api/admin/logout` đã loại bỏ. JSON publicUser chỉ id, name, email, role, createdAt. Mật khẩu không trả về. Không nhận userId/role từ request để quyết định quyền. Xem database schema và README.
