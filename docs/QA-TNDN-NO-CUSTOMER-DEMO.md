# Đối chiếu nguồn TNDN: dữ liệu thử chỉ ở bộ kiểm nội bộ
Bản nháp có nút nạp dữ liệu giả và có thể tải kết quả mà không chọn Excel. Bản public đã ẩn nút; thay đổi này giữ yêu cầu trong mã nhánh nháp và chuyển fixture từ mã chạy trên web sang tests.
- Chromium trên bản cũ thấy nút và thấy nút xuất được bật khi không có tệp. Bản mới không còn điều khiển lẫn fixture trên trang; không chọn tệp thì hai nút kết quả vẫn khóa.
- Mở lại Excel mẫu 24 dòng trống có viền. Điền hai dòng kiểm thử tại chỗ rồi mở lại tổng hợp và nhật ký: 4.000.000 doanh thu, 1.250.000 chi phí, 2.750.000 chênh lệch; thiếu điều chỉnh vẫn để trống. Các mã 0007/7 tách đúng và tham chiếu giữ 0 đầu.
- Chỉ là đối chiếu nguồn, không tính nghĩa vụ thuế hay xuất tờ khai. Kiểm thử giả lập nằm ngoài bản dựng public.
