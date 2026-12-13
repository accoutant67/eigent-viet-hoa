# Soát xét BCTC: bỏ dữ liệu tự tạo khỏi luồng dùng

09/12/2026, 19:00 ICT. Chỉ bản nháp; không triển khai, không sinh báo cáo pháp định.

- Đối chiếu snapshot công khai đã xác minh: phần Soát xét công khai không có nút chạy thử/điền giả và dùng mẫu trống. Nhánh review lại có hai nút giả, hai nút chạy giả ở Soát kết chuyển, và panel bộ sổ năm chỉ dùng dữ liệu giả; panel đó còn yêu cầu `synthetic-export-jobs.js` không tồn tại. Bỏ panel và các script chỉ phục vụ nó khỏi trang; không xóa các mô-đun và fixture đang được kiểm ngoại tuyến.
- Hai mẫu cân đối/phân loại có khung 24 dòng trống. Ba mẫu đối chiếu kết chuyển chỉ gồm tên cột, không còn số làm sẵn; giữ bộ nhập ba tệp, điều kiện người dùng xác nhận và chức năng tải kết quả thật. Không làm thay đổi phép tính, nguồn, phạm vi hay bất kỳ cấu hình HTKK.
- Chromium 390px: không còn nút giả hoặc yêu cầu script 404 ở trang này; tải rồi mở lại hai mẫu có khung, kiểm ba mẫu kết chuyển trống; đưa 3 dòng có kiểm soát vào, tải đủ 3 sheet nội bộ, mở lại số 100.000→150.000 VND và mã văn bản 0001; sai 1 VND khóa xuất. Nhập mẫu Excel có sẵn từ người dùng và bảng vị trí, file tải lại đúng 6 ô đã điền, giữ viền và công thức ngoài vùng điền. Bộ kiểm kết chuyển riêng mở lại report từ ba file do kiểm thử nhập, khớp 360.000.000 VND; ca lệch, công thức, trùng nguồn và bù trừ đều bị giữ. Không gửi dữ liệu ra ngoài.
- Dữ liệu giả chỉ còn dùng trong các bài kiểm nội bộ. Hai bài jsdom đã chuyển qua nạp XLSX nội bộ tại vị trí input, không cần bật lại UI mẫu giả; nếu thiếu jsdom, dùng các kiểm Chromium đã chạy. Bộ kiểm đóng sổ và workbook 9/9 đạt.
