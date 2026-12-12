# Đối chiếu 17 task — Group A (犬たち)

Nguồn: `MVP資料_木2_犬たち(4).xlsx`, sheet `MVP(Phase2)開発進捗管理シート(A)` hàng 4–20. Tên task tiếng Nhật và người phụ trách lấy trực tiếp từ sheet; không thay đổi phân công hoặc % tiến độ gốc. Mốc tiến độ gốc là thông tin trong tài liệu, không phải kết quả xác nhận bản code này.

| No. | Task | Phụ trách | Hạn | Tiến độ gốc | Đối chiếu bản nộp |
|---:|---|---|---|---:|---|
| 1 | 要件とAPI契約を確定する | Nguyen Dinh Gia Huy | 04/12/2026 | 100% | README + docs/API.md; P0/P1, schema, quyền; nhóm cần xác nhận API chung. |
| 2 | 既存DB構造を確認・更新する | Le Ky Long | 04/12/2026 | 100% | server/store.mjs + catalog-v2.json; test 02, 18, migration. |
| 3 | 資料検索・絞り込みAPIを実装する | Le Ky Long | 07/12/2026 | 100% | GET /api/documents, server/store.mjs; test 03, 04, 08. |
| 4 | 検索画面を実装する | Pham Tan Hung | 09/12/2026 | 100% | app/search + phase2-catalog.tsx; test API 03–04; cần demo UI. |
| 5 | 資料詳細APIを実装する | Le Ky Long | 07/12/2026 | 100% | GET /api/documents/:id; test 05, 08, 13. |
| 6 | 資料詳細画面を実装する | Pham Tan Hung | 09/12/2026 | 100% | app/documents/[id] + Detail; cần demo UI. |
| 7 | 資料アップロード画面を実装する | Pham Tan Hung | 09/12/2026 | 100% | app/upload + Upload; cần demo UI. |
| 8 | 資料アップロードAPIを実装する | Le Ky Long | 07/12/2026 | 100% | POST /api/documents; test 06–08. |
| 9 | 承認・却下APIを実装する | Le Ky Long | 09/12/2026 | 100% | PATCH /api/admin/documents/:id/decision; test 09–12, 17. |
| 10 | 審査待ち一覧と状態表示を実装する | Nguyen Dang Tung Lam | 10/12/2026 | 80% | AdminQueue + StatusView; test API 07, 09–12; cần demo UI. |
| 11 | 検索・学習日記を保存する | Nguyen Dang Tung Lam | 13/12/2026 | 20% | Journal API + JournalForm; test 14, 16, 18; cần demo UI. |
| 12 | 日記履歴画面を実装する | Nguyen Dang Tung Lam | 13/12/2026 | 20% | JournalList + journal/[id]; test API 14, 18; cần demo UI. |
| 13 | 設定済みの資料順序を表示する | Nguyen Dang Tung Lam | 13/12/2026 | 20% | GET /api/roadmap + Roadmap; test 15; cần demo UI. |
| 14 | P0の主要フローを結合テストする | Nguyen Dinh Gia Huy | 12/12/2026 | 0% | test 03–12 (luồng P0 qua HTTP); chạy lại toàn luồng UI Next ở local. |
| 15 | 最終回帰テストを行う | Nguyen Dinh Gia Huy | 14/12/2026 | 0% | 19 API + 1 renderer + 1 migration (21/21 đạt); còn build và hồi quy UI local. |
| 16 | 画面間の表示・エラー状態を調整する | Pham Tan Hung | 10/12/2026 | 60% | SiteHeader, Banner, Load, ErrorBox, Empty, ActionMessage + các route; cần xác nhận UI local. |
| 17 | API仕様を共有し連携を支援する | Le Ky Long | 08/12/2026 | 100% | docs/API.md, model và ví dụ; nhóm cần đối chiếu với B trước merge. |

## Xác nhận trước báo cáo TL
- Toàn bộ phạm vi chức năng được triển khai trong mã nguồn; 21/21 kiểm thử tự động đã đạt (19 API, 1 renderer preview giả lập DOM, 1 migration).
- Cần cài dependency và chạy `npm run typecheck`, `npm run build`, kịch bản UI, rồi ghi các lỗi phát sinh và cập nhật tiến độ theo mức 0/20/40/60/80/100.
- Chỉ điền 100% khi xác nhận cuối; cần ít nhất 2 thành viên kiểm tra checklist gốc. Không sửa Excel thay cho thành viên hoặc xác nhận giảng viên.
- So sánh bản A/B ngày 14/12; merge nếu cần ngày 15/12; xác nhận cuối ngày 16/12 theo kế hoạch của nhóm.

## Cập nhật v2.1.0
- Luồng sinh viên SCR-01 đến SCR-06 theo sơ đồ mới, xem SCREEN_FLOW.md. Không có tài khoản sinh viên. Upload, tra cứu và kiểm duyệt vẫn là các tuyến riêng để bảo toàn P0 cũ.
- Thay 5 bản ghi minh họa bằng 130 học liệu liên kết nguồn thật. Xem database/README.md. Không thay đổi phân công hoặc tiến độ gốc.

## Cập nhật v2.2.0 (12/12/2026)
- Bảng phía trên ghi lại trạng thái và bằng chứng **v2.1.0**; không phải kết quả kiểm thử v2.2.0. Phân công/% tiến độ trong tài liệu nhóm vẫn giữ nguyên.
- Task 1,2,17: API/schema chuyển MongoDB, thêm contract xác thực. Task 3–13: giữ các chức năng cũ, bổ sung quyền tài khoản; kiểm thử v2.2 số 01–09, 13–15. Task 14–16: xem `TEST_RESULTS.txt` (15/15 trên adapter), cần chạy MongoDB thật, typecheck/build và kiểm tra UI, SMTP. Bổ sung yêu cầu AUTH theo cập nhật mới của người dùng, không tự sửa tiến độ chính thức.
