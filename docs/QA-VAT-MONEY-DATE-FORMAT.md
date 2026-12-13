# 01/GTGT: chặn ngày, giờ và thời lượng trong ô tiền
Phạm vi: luồng soát xét Excel VAT và chuyển bảng kê do web tạo sang XML nội bộ. Không thay chỉ tiêu, mẫu và quy tắc thuế. Danh mục HTKK 5.8.6 có 260 mục; TT80 D1 mã 842/XML 2.8.3, TT89 Z5 mã 2032/XML 3.0.9. Các file test đều giả lập, không thử HTKK Windows hoặc nộp.

Bản trước lấy số sê-ri của ô tiền mang định dạng ngày/giờ như VND. Bộ đọc giờ thu thập thông tin kiểu ngày/giờ khi VAT yêu cầu; chỉ khóa ở vị trí cần tiền, không áp nhầm vào cột ngày hóa đơn. Dựa trên [tài liệu numFmt của Microsoft/ISO](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.numberingformat?view=openxml-3.0.1) cho định dạng sẵn và token định dạng. Không xem ký tự trong chuỗi định dạng trích dẫn là đơn vị ngày/giờ.

- Baseline/Chromium: nguồn G2 (ngày built-in), H2 (ngày tùy chỉnh) và I2 (thời lượng) đã được nhận sai; [22] C2, [25] C7 và [35] C18 từng chuyển nhầm vào XML nội bộ. Candidate chặn cả sáu, báo đúng sheet và ô.
- Đối chứng Excel đọc lại: hóa đơn 0007 vẫn lưu dưới dạng văn bản; cột ngày nhập bằng ngày Excel thực vẫn qua; [22]/[25]/[32]/[33]/[35]/[36] = 1/0/1000/100/100/100. General, VND và chữ định dạng literal vẫn dùng. Mở lại XML sạch kiểm số và nhãn DU_THAO_KHONG_NOP; kỳ không chứa ngày hóa đơn vẫn chặn, quý phù hợp vẫn qua.
