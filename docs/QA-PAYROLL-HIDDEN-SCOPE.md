# Đối chiếu lương: không tự cộng dòng Excel đang ẩn
09/12/2026 (22:00 ICT). Nhánh rà, không đổi nghiệp vụ BHXH/MST hay phát hành.

Mẫu thật từ web có người giả 0007 ở dòng 2, thực nhận 1.140, và 0008 ở dòng 4, thực nhận 2.300. Dòng 4 bị ẩn nhưng bản cũ vẫn cho xuất tổng 3.440 không cảnh báo, cao hơn dữ liệu nhìn thấy 2.300. Cửa kiểm phạm vi cục bộ nay chỉ đúng `BangLuong · dòng Excel 4` và giữ tải; không tự giấu, lọc hay bỏ dữ liệu. Dòng tiêu đề đang ẩn cũng bị giữ; dòng trống ẩn không tác động.

Chromium 390 px tải và mở lại XLSX bằng openpyxl: hiện lại hai dòng cho 3.440; tách hàng 4 cho 1.140. Đáp án độc lập: 1.200 + 100 − 150 − 10 = 1.140; 2.400 + 200 − 240 − 50 − 10 = 2.300. Mã 0007 giữ kiểu văn bản, khung, dòng nguồn 4 còn nguyên. Hồi quy định dạng tiền và 29 ca MST/BHXH/lương đạt; 1 kiểm mẫu .xls ngoài bỏ qua. Không kiểm HTKK/VNPT Windows.
