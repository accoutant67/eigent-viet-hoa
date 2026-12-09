# Khung Excel đối chiếu ca

So với bản đang chạy ngày 08/12/2026, nút lấy mẫu `/shifts.html` cũ chỉ sinh một hàng tiêu đề. Mẫu ứng viên giữ nguyên tên sheet `CaLam` và bốn khóa cột ở dòng 1, thêm 24 dòng trống có viền, định dạng văn bản và cố định tiêu đề. Không có dữ liệu giả trong mẫu công khai.

Báo cáo thêm khung riêng cho tổng hợp, chi tiết và ngoại lệ. Mỗi sheet có tiêu đề, hướng dẫn đọc, cột có viền, bộ lọc và cố định tiêu đề. Sheet ngoại lệ nói rõ khi không phát hiện lỗi thay vì chỉ có đầu cột. Đây là báo cáo đối chiếu nội bộ, không phải biểu mẫu pháp định, không tính lương.

Chạy `python scripts/qa-shift-frame.py dist /path/to/chromium` (Playwright, openpyxl). Kiểm bằng tệp tải thật trên Chromium 390 px, không dùng dữ liệu doanh nghiệp. Ca 22:00–02:00 qua ngày nghỉ cho 240 phút, trong đó 120 phút ngày nghỉ. Đổi 02:00 thành 03:00 cho 300/180 phút. Hai dòng vật lý 4 và 5 trùng 60 phút bị giữ lại; mã `007` giữ dạng văn bản. Tệp giả đuôi XLSX bị chặn; không có yêu cầu mạng ra ngoài web kiểm thử. Bản cũ không đạt kiểm khung; bản ứng viên đã qua. Chưa kiểm phát hành.
