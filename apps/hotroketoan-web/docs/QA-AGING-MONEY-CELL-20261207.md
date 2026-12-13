# Tuổi nợ: không dùng giá trị ngày Excel làm số tiền

Web chính đã bị lỗi ở cột Tiền phải thu và Tiền đã thu: một ô kiểu ngày/giờ có thể lưu số sê-ri 45000. Với nợ 100.000₫, Excel có ngày kiểu số 45000 trong cột khoản đã thu, web cũ tính đã thu 45.000₫ và còn 55.000₫, cũng tạo báo cáo. Sau bản vá, chặn xuất, nêu chính xác ô và nguồn cần sửa; không lấy ô ngày làm tiền và không tự sửa dữ liệu. Ô số hợp lệ 45.000 có định dạng số vẫn cho kết quả 55.000.

14 ca Chromium native .xlsx (7 bản trước và 7 bản vá), tải báo cáo đối chứng bằng openpyxl; kiểm hai cột tiền, dạng ngày, giờ, ô không ở dòng đầu, mã có số 0 đầu và khôi phục tệp đúng. Bản vá chỉ đổi aging.html và aging-ui.js; giữ các luồng còn lại. Bản nháp này đồng bộ đúng hai tệp public mới, không đưa dữ liệu giả trở lại nút tải mẫu.
