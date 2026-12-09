# Gộp Excel: đánh dấu rõ tổng tạm tính khi giữ lại dòng

Bản gốc ghi ngoại lệ nhưng dùng tên tệp không phân biệt và không đánh dấu trạng thái ở bảng Đối chiếu nếu mọi tệp đã đọc mà dòng lỗi bị giữ lại. Trong bộ giả lập, 2 dòng trùng mã 0007 không được gộp, phần hợp lệ còn 40.000; báo cáo mở lại có tổng 40.000 giống một bản đủ dữ liệu. Trạng thái không đi theo khi chỉ chuyển bảng đối chiếu.

Bản sửa không đổi tổng hoặc cách giữ ngoại lệ. Nếu còn dòng hoặc sheet cần rà, web báo tạm tính (hoặc chưa đủ dữ liệu khi không có cột cộng), tên tệp có CHUA_DU_DONG, sheet DoiChieu có trạng thái tạm tính. Nếu cả tệp chưa đọc thì vẫn dùng CHUA_DU_TEP. Tệp sạch dùng tên thường, chỉ nói không phát hiện dòng cần rà trong nguồn đã đọc, không xác nhận tính đầy đủ của dữ liệu nghiệp vụ.

Chứng cứ: Chromium tải file, openpyxl đọc lại hai ngoại lệ, tổng 40.000, mã 0009 dạng chữ, viền và filter. Kiểm thêm sheet chỉ có header sai, trường hợp không cộng, và sửa ba khóa để ra 130.000 không tạm tính. Regression gộp cột ẩn và 7 unit đều xanh. Bản nháp nội bộ, không dữ liệu thật.
