# Đối chiếu lương: xác minh cột đầu vào đang hiển thị
09/12/2026, 22:30 ICT · Bản nháp kiểm thử · Không thay đổi BHXH/MST hay phát hành.

Bảng lương giả lập tải từ trang có lương 1.200, phụ cấp 100, BH 150 và khấu trừ thuế 10. Dữ liệu thực nhận 1.140 là phù hợp khi cả các thành phần đều thấy; nếu người đối chiếu chỉ nhìn thấy phần đang mở khi cột F (thuế) ẩn, phép tính nhìn thấy là 1.150. Bản cũ vẫn xuất và báo khớp 1.140 mà không cho biết đã dựa vào ô ẩn.

Bản mới lấy phạm vi cột ẩn từ metadata XLSX gốc và đối chiếu với tiêu đề thật (có thể chuyển vị trí hoặc có dòng trống đầu). Chỉ chặn cột thuộc tám trường đã kiểm của mẫu; nêu địa chỉ tiêu đề, không tự cộng hay bỏ số ẩn. Kiểm bằng Chromium 390px: ẩn thuế báo đúng `BangLuong!F1`; đổi vị trí thuế, chuyển tiêu đề xuống hàng 2 và ẩn nhóm C:D phát hiện đúng `BangLuong!D2` theo thứ tự trường kiểm. Cột I trống ẩn không tác động. Hiện lại cột rồi tải lại, mở XLSX cho 1.140 (1.200 + 100 − 150 − 10) cùng mã 0007, định dạng số tiền và khung.

Ca cũ dòng ẩn vẫn chặn đúng; 29 ca MST/BHXH/lương đạt, 1 ca tuyên bố không kiểm vì cần mẫu .xls ngoài. Không dùng hồ sơ thật, không kiểm HTKK/VNPT Windows.
