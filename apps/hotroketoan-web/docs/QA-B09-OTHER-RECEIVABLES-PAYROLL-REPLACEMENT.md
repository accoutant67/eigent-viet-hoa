# 07/12/2026 12:00 ICT — Phải thu khác và thay tệp lương khi tệp cũ còn đọc

## BCTC TT133 FY2025, B09-DNN V.3(c) → B01a-DNN

Đối chiếu [Công báo 1105–1106, B09-DNN V.3(c)](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15526-1-1332016tt-btc15583pdf) với [Công báo 1103–1104, hướng dẫn B01a [130], [134], [136]](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf). B09 để dư gốc theo tính chất; B01a [134] là phải thu khác theo dư Nợ chi tiết, [136] là dự phòng 2293 âm, [130] cộng [131] đến [136]. Chỉ thử báo cáo riêng, hoạt động liên tục, VND; toàn bộ khoản phải thu của tình huống thuộc [134], không có các chỉ tiêu phải thu khác trong [130]. TK 1288 chỉ nhận phần đã được xác nhận là cho vay; ca này giới hạn thêm TK 141, 1386 và 1388. Không suy rộng sang TK 1368, 334, 338, các số dư hỗn hợp, hợp nhất hoặc xác định mức dự phòng.

Đáp án cố định, tính tay trước khi chạy (cuối/đầu năm): cho vay 30/24 triệu, tạm ứng 9/7 triệu, nội bộ khác 0/0, còn lại gồm ký quỹ 8/4 triệu. [134] 47/35 triệu, [136] âm 6/2 triệu, [130] 41/33 triệu. Nếu [134] và [136] cùng sai một triệu mà [130] vẫn đúng, chặn. B09 lệch giữa hai nhóm với tổng không đổi cũng chặn. Chỉ kiểm dự phòng đã duyệt theo từng mã, không tự áp mức.

`python scripts/qa-b09-other-receivables.py`: 10/10 ca dùng XLSX thực: đúng hai kỳ, hai ca tổng che lỗi, sai dấu, số đầu kỳ sai một đồng, thiếu/trùng/lạc khoản dự phòng, vượt dư gốc, sai tính chất cho vay. Đọc lại Excel soát xét để kiểm hai kỳ, kiểu số và dấu vết. CLI dùng cho soát xét nội bộ, chưa nối cổng xuất web; không tạo biểu mẫu pháp định hoặc XML HTKK.

## Đối chiếu lương nhiều lượt đọc

Kiểm toán tách biệt bằng DOM adapter và SheetJS: cả hai ca đọc cũ trả muộn hoặc báo lỗi muộn đều giữ nguyên tháng mới. Kiểm lại bằng Chromium 390 px và XLSX đọc bằng openpyxl: cả hai ca đạt trên mã ứng viên và trên bản chụp phát hành có HTML, lõi và UI trùng byte với nội dung tải từ web. Mỗi ca tải trước/sau khi giải phóng tệp cũ; cả 8 lần tải đúng mã nhân viên dạng text `0002`, kỳ 2026-12, thực nhận và tổng 4.000.000 đồng, không lẫn dòng cũ. Kiểm thử điều khiển thời điểm đọc tệp, không thay đổi mã nghiệp vụ. Không có lỗi mới trong phạm vi này.

`python scripts/qa-payroll-replacement-browser.py /path/to/chromium dist`. Hồi quy bảo toàn 682 đạt/1 bỏ qua, BCTC năm 6 đạt/1 bỏ qua, VAT 2 đạt, 38/38 ánh xạ tiêu chí (không phải 38 chức năng nghiệm thu). Không triển khai.
