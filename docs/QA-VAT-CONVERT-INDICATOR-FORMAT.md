# Excel → XML nội bộ: kiểm kiểu ô chỉ tiêu tiền 01/GTGT

Nguồn: danh mục HTKK 5.8.6 có 260 mục, gồm TT80 D1 mã 842/XML 2.8.3 và TT89 Z5 mã 2032/XML 3.0.9. Ca này chỉ sửa kiểm tra định dạng tiền trong bảng soát xét nội bộ, không thay mẫu, phạm vi áp dụng pháp lý, chỉ tiêu hay công thức.

- Bản trước đã chặn định dạng tỷ lệ trong ô tiền của hai bảng hóa đơn, nhưng bỏ sót sheet ChiTieu khi chuyển lại sang XML. Dùng chung đúng một kiểm tra ô tiền, giữ nguyên nhánh ngoại tệ.
- Chromium với XLSX giả lập: số bên trong [22]=1 nhưng hiển thị 100% ở C2 vẫn tạo XML ở bản cũ; [25] C7 và [35] C18 cũng lọt. Bản sửa chặn cả ba, báo đúng tọa độ và không phát tệp. Định dạng General, đồng và dấu % dưới dạng chữ hiển thị vẫn qua.
- Mở lại Excel, mã hóa đơn 0007 vẫn là chuỗi, đối chứng doanh thu 1.000 VND, thuế 100 VND. Mở lại XML, [22]=1 và [35]=100, trạng thái DU_THAO_KHONG_NOP. Đổi sang sai tháng thì chặn; đổi sang đúng quý có ngày chứng từ trong kỳ thì giữ đúng giá trị XML.
- Không dùng dữ liệu thật, không nộp, không ký, không thử nhập HTKK Windows. Không tạo lại mẫu kê khai pháp định.
