# Soát xét TNCN: không cộng dòng tổng kỳ vào khoản phát sinh

Tình huống giả: ba dòng chi tiết của một người có thu nhập chịu thuế 21, 12 và 42 triệu đồng. Tổng đúng là 75 triệu. Thêm dòng “Tổng năm” 75 triệu ghi tháng 12 khiến bản trước xuất 150 triệu. Dòng “Tổng quý” 33 triệu nằm trong cột Loại dòng của tệp khác, dù dùng mã bảng lương thông thường, khiến bản trước xuất 108 triệu. Người độc lập có 7,6 triệu trong cả hai tình huống.

Ứng viên giữ toàn bộ dòng của đúng CCCD/năm bị trộn và ghi dòng nguồn trong nhật ký Excel. Người độc lập vẫn xuất 7,6 triệu, tổng hiện tại được báo là tạm tính. Bỏ dòng tổng và chạy lại thì 75 triệu trở lại. Hai khoản thực sự phát sinh tháng 12 vẫn cộng đúng 19 triệu. Dòng năm khác không khóa người ở năm đang đối chiếu. Không tự bỏ một số tiền, điều chỉnh thuế, chuyển người hoặc suy một mã bảng lương kín là tổng hợp. Khi có cột Loại dòng, giá trị cần rõ ràng và không bị định dạng hiển thị mâu thuẫn; tệp cũ không bắt buộc thêm cột. Tệp chỉ chứa tổng hợp vẫn tải được nhật ký, không tải được bảng tổng hợp.

Kiểm từ nhập Excel thật qua giao diện Chromium và mở lại cả bảng tổng hợp lẫn nhật ký. Đây là kiểm dữ liệu nguồn, không xuất 05/QTT-TNCN, không khẳng định nhập HTKK/Windows. Người dùng vẫn phải bảo đảm nguồn chỉ chứa phát sinh khi dòng tổng không có nhãn nhận biết.
