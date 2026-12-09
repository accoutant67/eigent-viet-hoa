# Dự báo dòng tiền: không được trộn số dư giả với đầu vào mới

07/12/2026 10:30 ICT · Chromium 390 px, thao tác tải Excel giả lên và mở lại Excel đã tải xuống bằng openpyxl. Không dùng dữ liệu thật.

- Đối chứng công khai `/cash-forecast`: HTML Git blob `8b6e110e52c37f2ac33eb2c4c41b6fa15342b722`, core `5861f56fd72d95237f9f66e851f806b27f79c1ef`, UI `4ed5b551e1af891982188a7ac9e7d515b4fc9676`. Sau khi chạy mẫu và chọn workbook với duy nhất một dòng thu 50.000 VND, web vẫn giữ ngày và số dư đầu 1.000 VND của mẫu; tải Excel thấy 51.000 VND. Hai tệp giả lập và tệp dùng đầu vào mới có cùng tên, không có sheet phạm vi.
- Ứng viên PR #6: tải mẫu tạo tên riêng bắt đầu `Gia-lap-` và sheet `Pham vi`. Chọn file mới xóa ngày và số dư giả; chưa điền ngày/số dư hoặc chưa xác nhận thì không cho tải. Điền đầu kỳ 400.000 VND, chọn xác nhận; mở lại workbook thấy số đầu 400.000, cuối tuần 450.000 (hai ô số), dấu vết CF-001. Đã chạy lại script với bản ứng viên trong lượt này; chưa phát hành.
- Dùng `CHROMIUM_PATH=/path/to/chromium python scripts/qa-cash-forecast-scope-download.py http://127.0.0.1:8853` với máy chủ tĩnh phục vụ thư mục dist. Đối chứng phiên bản cũ: thêm đối số `live` và phục vụ chính các tệp đã định danh ở trên.
