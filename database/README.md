# MongoDB — v2.2.0

Database mặc định `timhoc`. `server/catalog-v2.json` tự upsert 130 bản ghi nguồn công khai (9 nguồn, 8 học phần) bằng `_id` cố định; không tạo bản ghi mẫu, review giả hoặc lượt tải giả. `catalog.csv` phục vụ báo cáo. Link là tài liệu gốc; URL được đối chiếu ở bản v2.1, chưa rà lại trong v2.2. Mã học phần nội bộ không phải mã chương trình chính thức đã xác minh. Không còn file snapshot SQLite trong bản FULL.

| Collection | Nội dung | Index |
|---|---|---|
| documents | `_id`, courseCode, title, metadata, status, owner, fileBytes (BSON binary cho file upload), trackingHash | status/course/order; owner; sourceUrl và trackingHash unique khi string |
| users | `_id`, email, name, passwordHash, role, authVersion, createdAt | unique email |
| sessions | `_id` hash token, userId, authVersion, expiresAt Date | TTL expiresAt, userId |
| password_resets | `_id` userId, tokenHash, authVersion, expiresAt Date | unique tokenHash, TTL |
| journals | `_id`, owner, keyword, documentId, learned, fit, reason, note, thời gian | owner/createdAt |
| reviews | `_id`, documentId, owner, name, cohort, rating, comment, createdAt | unique documentId/owner |
| feedback | `_id`, documentId, owner, rating, comment, createdAt | unique documentId/owner |
| legacy_claims | `_id` legacy hash, userId, createdAt | `_id` unique |

Tài liệu dùng document model thay vì SQL; array objectives/prerequisites là array BSON, không phải chuỗi JSON. File upload tối đa 10MB, dưới giới hạn BSON 16MB; danh sách loại fileBytes khỏi projection. Phù hợp quy mô MVP, dữ liệu lớn nên chuyển sang GridFS/object storage và phân trang server-side. Tìm kiếm hiện lấy danh mục đã lọc từ MongoDB rồi chuẩn hóa tiếng Việt tại Node.js, không dùng Atlas Search. Chỉ chạy node:sqlite trong migration đọc backup cũ (opt-in). Test adapter chỉ dùng khi NODE_ENV=test và TIMHOC_TEST_MODE=1.

Mật khẩu băm scrypt với salt ngẫu nhiên. Session và reset lưu hash; TTL MongoDB dọn record hết hạn và API kiểm tra expiresAt ngay khi dùng (không dựa riêng vào TTL). Password reset tăng authVersion để vô hiệu hóa cả các phiên đã tồn tại. Các collection nhạy cảm không expose trực tiếp qua API.
