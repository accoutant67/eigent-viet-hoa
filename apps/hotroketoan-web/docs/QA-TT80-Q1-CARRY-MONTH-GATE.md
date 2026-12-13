# 01/GTGT TT80: ngưỡng [40]/[43] quý I/2025 và bảo vệ phạm vi tháng

[01/GTGT TT80 chính thức, Công báo pp18–19](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2021/9/34774/37499-1-2021969-97080-2021-tt-btc.pdf#page=19).
Kiểm trên hiện vật web Pages, không dùng nhánh PR làm bản đang chạy. Mã 842/XML 2.8.3 là tham chiếu phiên bản, không phải xác nhận nhập HTKK.
Dữ liệu giả: VAT đầu ra 2.500.000đ từ doanh thu 5% và 10%, khấu trừ 1.000.000đ, [36] = 1.500.000đ.
Đổi [22] lần lượt 0; 1.499.999; 1.500.000; 1.500.001; 1.900.000đ: cặp [40]/[43]
tương ứng 1.500.000/0; 1/0; 0/0; 0/1; 0/400.000. Mở lại đủ 11 sheet, công thức gốc và
kỳ quý. Ô [22] thiếu giữ chặn; nhóm 8% vẫn chỉ xem theo giới hạn trước.
Web cũ cho tải tệp gắn tên tháng 03/2025 từ khung quý, trong khi kỳ trong workbook vẫn trống.
Bản sửa gỡ lối đó, giữ bảng chỉ tiêu Excel nội bộ có nhãn và khung, không mở rộng hồ sơ tháng.
Bài thử `scripts/qa-tt80-quarter-carry-month-gate.py` chạy trên ảnh chụp byte đúng bản Pages,
kèm Chromium; không nộp hồ sơ hay thử HTKK Windows. Bản Pages quản lý trực tiếp, mã Q1 và mẫu
đã được xác nhận riêng trên Pages, không tự đưa khung gốc này vào nhánh review.
