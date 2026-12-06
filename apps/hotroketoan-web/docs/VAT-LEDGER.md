# Bảng kê mua vào, bán ra và XML soát xét 01/GTGT

1. Mở trang 01/GTGT, điền kỳ, chọn phiên bản mẫu, nhập MST dùng để đối chiếu hai chiều.
2. Thả bảng mua vào và bán ra vào đúng hai ô. Mỗi tệp CSV UTF-8 hoặc XLSX chứa một bảng; nếu một chiều không phát sinh, dùng mẫu trống có tiêu đề. Bảng gộp trước đây vẫn được hỗ trợ. Tải bộ mẫu để đối chiếu các cột.
3. Bấm **Điền bảng kê**. Dữ liệu được soát theo MST, kỳ, số/ký hiệu hóa đơn, trạng thái, tổng tiền và cặp mã chỉ tiêu. Không suy mã theo thuế suất, không tự xác nhận [22]/[25], không bỏ qua dòng lỗi.
4. Kiểm tra và xác nhận kết quả. Tải Excel với các sheet Mua vào, Bán ra, ChiTieu và PhamVi; hoặc tải ZIP gồm Excel và XML nội bộ. Mục điền bản sao mẫu trắng HTKK XLSX đã kiểm giữ nguyên cơ chế xác thực phiên bản và vị trí ô.
5. **Excel → XML** nhận lại workbook bảng kê mới do trang tạo, soát từng dòng và đối chiếu lại tổng trước khi tải XML. XML soát xét mang namespace riêng, không dùng để nhập, ký hay nộp tại HTKK. Không lấy Excel bất kỳ rồi đổi đuôi thành XML.

Để triển khai XML nhập HTKK: cần mẫu 01/GTGT xuất từ đúng phiên bản HTKK và loại kỳ, bảng ánh xạ đủ chỉ tiêu và metadata bắt buộc, schema có thể kiểm chứng và chạy thử nhập lại bằng HTKK trên Windows. Không công bố tương thích trước các bước này. Tệp và kết quả được xử lý trên trình duyệt. Lưu hai nguồn vào phiên cục bộ theo dạng một bảng gộp đã rà; không giữ nguyên các bản tính đầu vào.
