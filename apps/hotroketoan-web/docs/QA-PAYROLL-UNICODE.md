# Đối chiếu lương: hai cách mã hóa Unicode của cùng mã trong tháng

[Unicode UAX #15 §1.2](https://www.unicode.org/reports/tr15/#Norm_Forms): dùng NFC khi kiểm trùng, giữ nguyên chuỗi ở bảng chi tiết. Không dùng NFKC, bỏ dấu, đổi hoa thường, đổi loại mã hoặc tự gộp hai dòng.

Dữ liệu giả: hai dòng cùng mã “NV-HÒA-001” (U+00D2 và O + U+0300) có thực nhận 9 triệu mỗi dòng; NV-002 có 4 triệu. Mã công khai đã lấy đúng byte cho tổng 22 triệu, cả ba khớp. Ở bản sửa, cả hai dòng mâu thuẫn không tính, tổng phạm vi một dòng là 4 triệu, không phải tổng lương đầy đủ; bỏ dòng lặp ở nguồn và chạy lại cho 13 triệu. Dòng bị loại vẫn giữ số dòng và nguyên văn mã ở tệp rà. 001/1, mã khác hoa thường và mã ký tự fullwidth không bị gộp.

Thử tại Chromium 390px trên bản sao cục bộ của HTML và script tải từ HTTPS, cả hai bản dùng workbook .xlsx thật, tải và mở lại DoiChieu bằng openpyxl. `CHROMIUM_PATH=... python scripts/qa-payroll-unicode.py <URL> live|candidate`. Sửa đúng engine đối chiếu nội bộ, không tính thuế/BHXH hoặc tạo bảng lương mới. Chưa triển khai.
