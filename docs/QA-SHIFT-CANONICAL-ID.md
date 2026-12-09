# Đối chiếu ca: hai cách mã hóa cùng mã NV tiếng Việt
09/12/2026 · 21:30 ICT. Bản nháp, không đổi nghiệp vụ BHXH/MST và không phát hành.

Trên chính mẫu Excel tải từ giao diện, `NV-THƯ` dạng ký tự ghép sẵn có ca 08:00–09:00; mã nhìn hệt vậy nhưng dùng `U` và dấu móc kết hợp có ca 08:30–10:00. Bản cũ xuất hai người đều đạt, 60 và 90 phút, mất cảnh báo trùng 30 phút. Ký tự kết hợp hợp lệ không bị cấm chung. Chỉ khi hai cách viết khác nhau có cùng dạng so sánh NFC thì chỉ rõ `CaLam!A2, A3` rồi giữ xuất. Không thay mã gốc, không tự gộp.

Chromium 390 px, XLSX tải và mở lại bằng openpyxl: khi sửa thành một mã nhất quán thì báo trùng 30 phút, không có tổng cho người đó; mã thật sự khác 0007 và 7 vẫn có dòng 2/3 và tổng riêng 60/90, kiểu văn bản và khung đúng; mã kết hợp không xung đột được giữ nguyên. Hồi quy ký tự điều khiển/vô hình và 29 ca MST/BHXH/lương đạt, 1 mẫu .xls ngoài bỏ qua. Không kiểm nhập HTKK/VNPT Windows.
