# Đối chứng Excel: ô ngày giờ trong cột tiền lương

06/12/2026, 18:30 ICT. Dữ liệu hoàn toàn giả lập; kiểm soát nhập liệu, không xác nhận nghĩa vụ thuế, bảo hiểm hoặc số thực tế.

- Tệp Excel do openpyxl tạo: hàng 1 trống, hàng 2 tiêu đề, thứ tự kỳ rồi mã, hàng 3 mã `0007`. Ô C3 mang giá trị lưu 45.000, lần lượt có định dạng ngày, thời lượng và số. Chỉ thay định dạng để chứng minh giá trị lưu giống nhau. Ngoài thử trình duyệt, ca đơn vị kiểm các dạng `m/d/yy`, `hh:mm`, `[h]:mm:ss` ở cột khấu trừ.
- Trước sửa: đường nhập Excel của ứng viên báo 1 khớp và tải báo cáo dù C3 là ngày. Sau sửa: Chromium từ chối ngày và giờ, chỉ đúng ô C3, không giữ quyền xuất; tệp số vẫn tải. Không âm thầm đổi ngày thành VND hoặc hướng dẫn chỉ đổi định dạng mà chưa đối chiếu nguồn.
- Đọc lại tệp tải bằng openpyxl độc lập: dòng nguồn 3, mã văn bản `0007`, lương 45.000, phụ cấp 5.000, tổng 50.000, khấu trừ 2.000, thực nhận 48.000, chênh 0. Số tiền vẫn là ô số.
- 11/11 kiểm thử lương, gồm giao diện nhập và tải Excel. Hồi quy: 682 phân hệ đã chấp nhận, 5 BCTC giả lập, 2 GTGT; 2 kiểm thử tùy chọn bỏ qua trong lệnh hồi quy mặc định.
- Giới hạn: không thể nhận diện ngày đã bị chuyển thành số thường hoặc văn bản chỉ chứa chữ số mà không còn dấu vết định dạng. Chỉ chặn khi Excel còn định dạng ngày/giờ hoặc kiểu ngày. Không phát hành production trong lượt này.
