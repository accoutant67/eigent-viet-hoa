# Kiểm nguồn và kỳ cho Excel soát xét 01/GTGT

Bản nhánh duyệt, không phát hành. Bỏ mã số thuế và các số giả khi thay dữ liệu minh họa bằng tệp mới. Thay nguồn mua vào cần xác nhận lại [25] và phạm vi; thay mẫu, tháng/quý hoặc mã số thuế cần nhập lại cả [22], [25] và xác nhận. Không tự tính [22] hay tự điền số thiếu. Cổng xuất chặn số nguyên VND vượt 15 chữ số để tránh Excel âm thầm làm tròn tổng hoặc ghi sai mẫu.

## Ca đối chứng Chromium, đọc lại bằng openpyxl

- Tháng 03/2025, TT80: [22] 1.000.000, [23] 60.000.000, [24]/[25] 6.000.000, [32] 100.000.000, [33] 10.000.000, [36] 4.000.000.
- Thay Excel mua bằng 65.000.000 + 6.500.000 VAT; không dùng lại [25] cũ. Sau khi xác nhận, [25] 6.500.000, [36] 3.500.000.
- Sang quý I/2025: dùng bộ nguồn đã rà theo kỳ mới, [22] 900.000, [25] 6.500.000, [36] 3.500.000. Đọc lại cả ba tệp tải. Đổi MST hoặc chọn phiên bản khác chỉ kiểm cổng xóa xác nhận, không suy là kỳ đó áp dụng TT89.
- Ở ca giới hạn, từng ô đầu vào hợp lệ, nhưng cộng [34] từ 999.999.999.999.999 lên 1.000.000.000.000.000 thì chặn cả hai định dạng soát xét, và không điền vào mẫu Excel.

Số liệu giả. Phạm vi là XLSX soát xét (sheet ChiTieu), không phải kiểm nhập HTKK hay xác nhận đủ chỉ tiêu để nộp. XML của nút soát xét khác XML tờ khai. Không đổi ánh xạ thuế suất/phiên bản hoặc phát hành biểu mẫu trong kiểm thử này.

```sh
python -m http.server 4791 --bind 127.0.0.1 -d dist
# Môi trường QA có playwright, openpyxl, Chromium; khôi phục SheetJS bằng script vendor nếu thiếu.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-vat-source-boundary.py http://127.0.0.1:4791
```
