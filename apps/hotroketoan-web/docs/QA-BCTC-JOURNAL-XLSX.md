# Kiểm luồng Excel từ nhật ký sang soát xét BCTC

Bản dùng thử trên nhánh duyệt. Tệp tải từ Kiểm nhật ký có hai sheet `Can doi` và `Pham vi`. Không cần chép riêng sheet để nhập vào trang BCTC. Chỉ nhận dạng đúng cặp sheet và cấu trúc metadata đã ghi; nhập kỳ YYYY-MM khớp tệp, phải có dư đầu, không dùng bảng giả lập ở nhánh nhập của đơn vị. Những tệp một sheet đúng bảy cột vẫn dùng được theo xác nhận người lập. Thay tệp hoặc sửa kỳ/đơn vị hủy xác nhận cũ. Không nhận việc tự đoán nhóm tài khoản; không tính đồng thời dòng cha và con có phát sinh.

Tệp kết quả lưu kỳ của Kiểm nhật ký cho phép truy lại. Thông tin trong workbook không phải bằng chứng nguồn được ký, không xác nhận pháp định; chế độ, bút toán khóa sổ và bảng phân loại do người lập kiểm. Không mở XML, không nộp hoặc tự lập đầy đủ BCTC.

## Kiểm độc lập

Dữ liệu giả: tiền đầu 100 đồng và vốn 100; nhập hàng 40, trả ngay 5, nợ nhà cung cấp 35. Từ tệp Excel tải thật trên Chromium 390 px qua hai trang: tài sản đầu 100, cuối 135 (tiền 95 + tồn 40); nợ cuối 35, vốn cuối 100, không chênh. Mở lại bằng openpyxl. Cùng ca kiểm chặn nhãn nguồn giả lập, kỳ lệch và thiếu dư đầu; test bổ sung chặn tài khoản cha/con cùng có số.

```sh
# Phục hồi SheetJS bằng scripts/vendor-mst-sheetjs.sh nếu chưa có.
python -m http.server 4791 --bind 127.0.0.1 -d dist
# Môi trường thử riêng có playwright/openpyxl.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-journal-handoff.py http://127.0.0.1:4791
```
