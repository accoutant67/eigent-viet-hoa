# Soạn văn bản: kiểm thể thức công văn từ ô tên
09/12/2026. Bản ứng viên, chưa phát hành.

Khi một tên được nhận là công văn/giải trình thông thường, web bắt đầu đối chiếu thể thức ngay, không yêu cầu người dùng tự tìm mẫu. Đối chiếu [Mẫu 1.5, Phụ lục III Nghị định 30/2020/NĐ-CP, trang 48 PDF](https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf#page=48), SHA-256 be2514460c953141923579e4a0ddd0249c611643a59514976790dc1d90589178. Với doanh nghiệp tư nhân đây là thể thức tham khảo, không phải mẫu bắt buộc; biểu mẫu pháp định, văn bản có tên loại khác, công văn gửi kèm hồ sơ và tệp mẫu riêng không tự nhận thể thức này.

Chỉ yêu cầu một PDF chính thức đã biết, không gửi tên gõ hoặc dữ liệu đã nhập. Không chuyển trạng thái “đã đối chiếu” nếu lỗi tải hoặc sai byte. Tải nguồn lỗi vẫn giữ được luồng công văn thông thường từ khung đã rà; không áp dụng sự nới này cho mẫu 04/SS-HĐĐT. Khi đổi loại, bỏ trạng thái và hủy kiểm đang chạy.

Chromium 390 px với bytes nguồn thật cấp qua route: bản cũ thiếu kết quả đối chiếu theo tên; bản mới có nguồn trước khi nhập chi tiết; đổi tên sang công văn khác chỉ dùng một lượt GET, đổi sang 01/GTGT/biên bản không nhận nhầm. Giả HTTP 503 vẫn mở lại đúng Word với lý do “Bận.” và số 05/DLLV; kiểm không gửi query, body hay Referer. Hồi quy luồng đơn nghỉ và thông báo hóa đơn đạt; bộ Node 1.107 ca / 1.074 đạt / 9 lỗi đã có / 24 bỏ qua.
