# Checklist nghiệm thu v2.2.0

- [ ] Node >=22.16; MongoDB service chạy; .env đúng, admin email và mật khẩu riêng; npm install thành công.
- [ ] GET /api/health trả database=mongodb; Compass thấy 130 documents ở DB mới, users có admin.
- [ ] `npm test` mặc định: test adapter; `set "TEST_MONGODB_URI=mongodb://127.0.0.1:27017"` rồi `npm test`: MongoDB thật. Dùng DB test riêng.
- [ ] `npm run typecheck` và `npm run build` thành công. Không dùng kết quả syntax thay build/typecheck.
- [ ] SCR-01 → SCR-02 → SCR-03 và quay lại giữ từ khóa/bộ lọc/trang; mở lộ trình SCR-04, kiểm tra thứ tự.
- [ ] Đăng ký tài khoản A và B, login đúng/sai; logout; A tạo nhật ký từ SCR-03, trở lại SCR-05; B không thấy và không đọc được URL journal A; đăng nhập A ở browser khác thấy dữ liệu.
- [ ] Guest không upload/đánh giá/ghi nhật ký; redirect login về đúng màn hình có query; Admin dùng login chung.
- [ ] Sinh viên gửi tài liệu → pending → Admin duyệt → public; sinh viên không mở admin queue và file pending.
- [ ] Forgot/reset local: mở outbox trên server, link chỉ dùng 1 lần, mật khẩu cũ và session cũ không còn hiệu lực. Nếu bật SMTP, nhận email thật (kiểm tra thư rác) và test liên kết thật.
- [ ] Nếu có dữ liệu v2.1, backup, migration, liên kết bằng cookie cũ; không gán nhầm account.
- [ ] Không commit .env, outbox, SQLite backup. Trước deploy HTTPS, email verification, rate limit bền vững, quét malware, auth DB, sao lưu.
- [ ] Hai thành viên xác nhận kết quả thực tế trước khi cập nhật % tiến độ; chưa tích hợp Group B.
