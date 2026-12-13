# Đối chiếu ca: không tính ca ở dòng Excel đang ẩn
09/12/2026 · Kiểm thử ứng viên, không sửa bảng lương, BHXH, MST hoặc phát hành.

Trong chính mẫu Excel tải từ web, mã nhân viên dạng văn bản `0007` có ca thấy ở dòng 2, 22:00–02:00, và ca 08:00–10:00 ở dòng 4 bị ẩn. Với ngày nghỉ nhập riêng là 31/12, ca thấy là 240 phút gồm 120 phút ngày nghỉ. Bản cũ cộng cả ca ẩn, trả Excel 360/240 và không báo ngoại lệ. Không thể xác định người dùng muốn cộng hay loại ca ẩn từ dữ liệu thô; bản sửa báo rõ `CaLam · dòng Excel 4` và chưa cho xuất. Không tự bỏ ca.

Khi hiện lại dòng 4, Excel khớp 360/240; khi tách ca đó khỏi bảng, Excel khớp 240/120. Dòng trống đang ẩn không ảnh hưởng, không đổi số dòng nguồn. Chromium 390 px tải thật và mở lại Excel: mã `0007` giữ kiểu chữ, còn khung, thẻ chi tiết giữ dòng 4, hợp lệ chạy tiếp. Hồi quy luồng mẫu ca qua đêm, 60 phút trùng, ca đổi giờ và file Excel hỏng vẫn đạt. 29 ca hồi quy lương/BHXH/MST đạt, 1 ca tạm bỏ do không đưa mẫu .xls bên ngoài; không kiểm nhập HTKK/VNPT Windows.
