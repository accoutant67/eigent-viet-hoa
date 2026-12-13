# Đối soát thu tiền: so số Excel hiển thị theo nghìn/triệu
09/12/2026, ứng viên. Không thay tính toán, khuôn Excel hoặc kết luận pháp lý.

Theo [hướng dẫn định dạng số của Microsoft Excel](https://support.microsoft.com/en-us/excel/review-guidelines-for-customizing-a-number-format), `#,##0` dùng dấu phân nhóm còn dấu phẩy ngay sau ký hiệu chữ số (ví dụ `#,##0,` hoặc `0.0,,"M"`) chia giá trị hiển thị theo lũy thừa 1.000. Bản trước nhận ô C2 hiển thị 12 và ngầm đưa số thô 12.000 vào đối soát; dùng cả dữ liệu khác trùng số thô thì báo khớp. Với sổ theo VND nguyên, không đồng nhất hai cách đọc khi người dùng chưa đối chiếu quy mô đơn vị.

Bản mới kiểm định dạng của cột số tiền, chỉ đúng địa chỉ ô, chặn mọi nhánh dùng cùng hàm: sao kê, hóa đơn/công nợ và kiểm số dư. Không tự nhân/chia, không đụng dấu phẩy phân nhóm, dấu phẩy ghi làm chữ, định dạng ngày/giờ, phần trăm/ngoại tệ hoặc các quy tắc dòng/cột ẩn. Đây không phải trình kiểm mọi định dạng tùy chỉnh của Excel.

Chromium 390 px, openpyxl đọc đầu vào và mở lại kết quả. Bản trước xuất số thô từ 3 ca hiển thị theo nghìn/triệu. Bản sửa chặn đúng ô C2. Đối chứng: báo cáo đối soát có hai dòng 12.000 khớp; kiểm số dư 1.000 + 12.000 = 13.000, chênh 0, giữ khung Excel. Chỉ dữ liệu giả, không nộp/ký, không phát hành riêng lẻ.
