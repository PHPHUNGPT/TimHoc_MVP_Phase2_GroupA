# Tìm Học — MVP Phase 2 | Group A · v2.2.0

Bản nâng cấp từ v2.1.0 của nhóm 犬たち: Next.js / React / Node.js / **MongoDB** (NoSQL). Giữ 6 màn hình học tập, 130 học liệu nguồn công khai và luồng đóng góp/kiểm duyệt. Thêm đăng ký, đăng nhập, đăng xuất, quên/đặt lại mật khẩu, tài khoản cá nhân và quyền sinh viên/Admin. Không phải bản tích hợp Group B.

## 1. Chạy trên Windows (khuyến nghị cho demo)

1. Cài Node.js **22.16+**, khuyến nghị 24 LTS. Kiểm tra `node -v`, `where node`. Nếu Windows còn nhận v20, sửa PATH trước.
2. Tải [MongoDB Community Server](https://www.mongodb.com/try/download/community), chọn Windows x64, MSI; chọn Complete, Install MongoD as a Service. Có thể cài Compass để xem database. [Hướng dẫn Windows chính thức](https://www.mongodb.com/docs/manual/administration/install-community-windows/). Không cần Atlas hoặc API key nếu dùng local. Chỉ cho MongoDB lắng nghe loopback; không mở cổng 27017 ra Internet.
3. Giải nén bản FULL vào **thư mục mới**, không ghi đè bản v2.1.0. Mở CMD tại thư mục có `package.json`.

```cmd
node -v
copy .env.example .env
npm install
notepad .env
```

Điền cấu hình, ví dụ (tự chọn mật khẩu mạnh, không dùng nguyên văn placeholder):

```env
HOST=127.0.0.1
PORT=3000
APP_URL=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=timhoc
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=THAY_BANG_MAT_KHAU_RIENG_12_KY_TU_TRO_LEN
RESET_DELIVERY=local
```

`ADMIN_EMAIL` + `ADMIN_PASSWORD` chỉ để tạo Admin đầu tiên nếu email chưa tồn tại. Đổi email thành email thật của bạn nếu muốn nhận thư reset. Mật khẩu tối thiểu 12 ký tự; không còn mật khẩu chung GroupA-2026. Khởi chạy lại không thay mật khẩu Admin đã tạo. Có thể xóa `ADMIN_PASSWORD` khỏi `.env` sau khi tài khoản đã được tạo. Không commit `.env`.

4. Nếu service MongoDB chưa chạy, dùng Services (`services.msc`) hoặc CMD Administrator `net start MongoDB`. Sau đó:

```cmd
npm run dev
```

Mở http://localhost:3000. Vào `/login` để đăng nhập Admin hoặc `/register` để tạo sinh viên. Truy cập `http://localhost:3000/api/health`: `database` phải là `mongodb`. Kết nối Compass bằng `mongodb://127.0.0.1:27017`, mở database `timhoc`, collection `documents` (130 records lúc cài mới).

### MongoDB Atlas (tùy chọn, không bắt buộc)

Tạo cluster, database user có quyền trên DB của dự án, thêm IP đang dùng vào IP Access List, lấy driver connection string. Điền `MONGODB_URI=mongodb+srv://...` và `MONGODB_DB=timhoc` trong `.env`. Mã hóa URL các ký tự đặc biệt trong mật khẩu. Không đẩy URI lên GitHub, không mở IP toàn cầu nếu không cần. Hướng dẫn: https://www.mongodb.com/docs/atlas/driver-connection/.

## 2. Quên mật khẩu

Mặc định `.env.example` dùng `RESET_DELIVERY=local` **chỉ để thử trên localhost**. Hãy tạo tài khoản, mở `/forgot-password`, nhập email, rồi mở `data/reset-outbox.jsonl` bằng VS Code (nằm phía máy chủ, không nằm trong public). Sao chép URL dòng mới nhất vào trình duyệt. Token có hiệu lực 20 phút, dùng một lần; đổi mật khẩu sẽ vô hiệu hóa phiên cũ. Xóa outbox sau khi demo. Đây không phải email đã được gửi thật.

Để gửi email thật, thay cấu hình bằng SMTP của nhà cung cấp (ví dụ Gmail dùng App Password nếu tài khoản đủ điều kiện, không dùng mật khẩu Gmail thường):

```env
RESET_DELIVERY=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=0
SMTP_USER=YOUR_EMAIL
SMTP_PASS=YOUR_SMTP_APP_PASSWORD
SMTP_FROM="Tim Hoc <YOUR_EMAIL>"
APP_URL=http://localhost:3000
```

Dùng tài khoản SMTP hợp lệ và địa chỉ FROM được nhà cung cấp cho phép. Nếu không cấu hình email, dùng `RESET_DELIVERY=disabled`; API sẽ báo chức năng chưa được cấu hình. Phản hồi quên mật khẩu không tiết lộ email có tồn tại hay không, lỗi giao thư ghi thông báo chung ở server. Với SMTP thật phải xác nhận nhận thư trước khi nộp. Link reset dùng APP_URL cố định, không lấy Host do người dùng cung cấp.

## 3. Chuyển dữ liệu cũ (chỉ khi có dữ liệu phát sinh ở v2.1)

130 bản ghi catalog tự seed vào MongoDB khi chạy, không phải import SQLite. Để giữ đóng góp, đánh giá và nhật ký thực sự đã tạo:

- Dừng server cũ, sao lưu toàn bộ thư mục `data` (bao gồm file WAL/SHM nếu còn). Chỉ chạy migration trên bản sao đồng bộ đã đóng server. Không cần dùng lại .env cũ.
- Trong bản v2.2 đã cấu hình MongoDB, chạy:

```cmd
npm run migrate -- "C:\Users\tanhu\Downloads\TimHoc_MVP_Phase2_GroupA\data\timhoc.sqlite"
```

Sửa đường dẫn theo nơi chứa bản sao. Script chỉ đọc SQLite; MongoDB mới chứa catalog và các bản ghi cũ không phải sample. Dừng các ứng dụng khác sử dụng DB đích trong lúc migrate. Chạy import trước khi liên kết tài khoản; không chạy lại sau khi người dùng đã xóa dữ liệu, vì bản ghi bị xóa có thể được nhập lại. Không nhập phiên Admin cũ. Các bản ghi guest cũ được giữ với owner legacy, không công khai nhật ký. Người dùng đăng ký/đăng nhập trên đúng trình duyệt và đúng hostname cũ (localhost hoặc 127.0.0.1), vào Tài khoản → Liên kết dữ liệu cũ. Cookie cũ là bằng chứng sở hữu; nếu mất cookie thì cần quản trị viên xử lý thủ công có xác minh, không tự gán cho tài khoản đầu tiên. Mỗi guest chỉ liên kết với một tài khoản. Không xóa bản SQLite gốc cho đến khi kiểm tra đầy đủ.

## 4. Phân quyền

| Chức năng | Khách | Sinh viên | Admin |
|---|---|---|---|
| Xem/tìm/tải học liệu công khai, lộ trình | Có | Có | Có |
| Nhật ký cá nhân | Không | Của mình | Của mình |
| Đánh giá, đăng học liệu, đóng góp cá nhân | Không | Có | Có |
| Tra cứu trạng thái bằng mã chia sẻ | Không | Có | Có |
| Xem tệp pending, duyệt/từ chối | Không | Không | Có |
| Xem danh sách tài khoản | Không | Không | Có |

Đăng ký luôn tạo role student. Không tự nâng quyền. Admin được khởi tạo bằng biến môi trường của quản trị viên; không có API đổi role từ client. Các API kiểm tra quyền chứ không chỉ ẩn nút. Nhật ký gắn user ID, không gắn trình duyệt; cùng tài khoản có thể xem trên máy khác khi dùng chung backend MongoDB.

## 5. Cấu trúc và kiểm thử

- `app/`, `components/`: Next.js, giữ SCR-01..06 và thêm tài khoản.
- `server/db.mjs`, `store.mjs`: MongoDB driver, collections và repository; `auth.mjs`: xác thực, mật khẩu, phiên, SMTP; `api.mjs`: API + kiểm tra quyền.
- `server/catalog-v2.json`, `database/catalog.csv`: 130 bản ghi gốc. `server/migrate-sqlite.mjs`: công cụ đọc bản SQLite cũ tùy chọn; không dùng SQLite khi chạy ứng dụng.
- `tests/`: bài kiểm thử HTTP có adapter document giả lập riêng và chế độ tích hợp MongoDB thật.
- `docs/`: API, schema, chuyển màn hình, checklist, báo cáo tiếng Nhật, kết quả.

```cmd
npm test
npm run typecheck
npm run build
```

`npm test` mặc định chạy test adapter, KHÔNG chứng minh MongoDB thật. Để chạy các bài test trên MongoDB local thật (tạo và xóa database thử nghiệm ngẫu nhiên, không dùng database ứng dụng):

```cmd
set "TEST_MONGODB_URI=mongodb://127.0.0.1:27017"
npm test
set "TEST_MONGODB_URI="
```

Chỉ dùng URI dành cho test có quyền tạo/xóa DB thử nghiệm. Với Atlas, kiểm tra quyền tương ứng. Trước khi `npm start` (production), đặt RESET_DELIVERY=smtp hoặc disabled (local outbox chỉ dành cho dev). Không dùng server API-only để demo giao diện. `npm run api` dành riêng cho phát triển API.

### Hạn chế và bảo mật MVP

15/15 test HTTP/migration đã đạt trong môi trường test adapter, 25 file TS/TSX kiểm tra cú pháp không lỗi. Chưa xác nhận build/typecheck Next.js, tích hợp MongoDB thật, gửi SMTP thật hoặc trình duyệt thực vì môi trường tạo bản này thiếu các dịch vụ/dependencies. Cần nghiệm thu tại local; xem docs/LOCAL_CHECKLIST.md. Không tuyên bố production-ready. Mật khẩu dùng scrypt + salt, session/reset token được băm SHA-256, cookie HttpOnly/SameSite Strict, kiểm tra CSRF/role, rate-limit trong bộ nhớ (chỉ một process). Đăng ký chưa xác minh quyền sở hữu email, chưa có MFA; upload chưa quét malware; cần hoàn thiện trước khi công khai. Nếu triển khai ngoài localhost, dùng HTTPS APP_URL và SECURE_COOKIES=1, MongoDB có xác thực, backup, và thêm giới hạn bền vững, xác minh email. Không triển khai với local outbox. Dữ liệu outbox, file môi trường và DB cũ đều là dữ liệu riêng tư.
