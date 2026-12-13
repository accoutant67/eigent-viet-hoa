# Giữ kiểm soát kiểu hiển thị trên nhánh rà hóa đơn
09/12/2026. Khôi phục lớp đọc Excel của web đang chạy cho bảng kiểm hóa đơn đơn giản trên nhánh nháp, tránh làm mất chốt định dạng và đưa mẫu giả trở lại khi ghép mã. Phần đối chiếu hai nguồn thử nghiệm ở cuối trang vẫn riêng và chưa nghiệm thu; không dùng bản nhánh để thay web chính.

- Mã mua hiện thêm hậu tố chi nhánh do định dạng số: giữ số đầu vào để truy vết, đánh dấu đúng ô, không tuyên bố khớp.
- Số định dạng ngoại tệ/ngày không được đọc như VND; giữ các dòng khác. Nút nghiệp vụ chỉ tải mẫu Excel trống có kẻ khung.
- Chromium 390px: tải mẫu trống, điền 3 dòng giả, nhập và mở lại Excel theo tên cột. Dòng là 660.000 VND đi qua; hai dòng có hậu tố MST chỉ ở định dạng hoặc ô tiền hiện USD bị giữ đúng lỗi. Kiểm hồi quy theo tên cột `mst_mua`; không mặc định là cột cuối vì đã thêm `mau_so`.
- [Cổng Hóa đơn điện tử Cục Thuế](https://hoadondientu.gdt.gov.vn/) chỉ là cổng lấy bản gốc khi có quyền; kiểm thử ngoại tuyến không tra trạng thái hóa đơn hoặc xác thực chữ ký.
