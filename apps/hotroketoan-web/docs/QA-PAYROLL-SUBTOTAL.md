# Đối chiếu lương: loại dòng tổng dán dưới dạng giá trị

Tái hiện từ tài sản chính xác của trang công khai 07/12/2026 trong Chromium 390 px. Có hai người thực nhận 9 triệu và 4 triệu. Dán thêm dòng “TỔNG CỘNG” đủ cả mã/kỳ và tiền (không dùng công thức) làm kết quả tăng từ 13 lên 26 triệu và báo cả ba dòng khớp. Đã mở lại Excel thật và kiểm cột M. Không sử dụng bảng lương thật.

Bản ứng viên dò nhãn tổng nguyên ô, so không dấu, không phân biệt hoa/thường, nén khoảng trắng và bỏ dấu hai chấm cuối. Giữ nguyên mã nguồn trong báo cáo và chuyển dòng có nhãn tổng vào “Không tính” kèm dòng Excel. Phân biệt tổng một phần với toàn bộ. Không dò chuỗi con của mã nhân viên (ví dụ NV-TONG vẫn được tính). Đây chỉ là danh sách nhãn nhận diện, không phải bộ phân tích mọi kiểu bảng tổng hợp. Mã nhân viên nếu trùng nguyên văn nhãn tổng thì chờ đối chiếu mã thật.

Trình duyệt kiểm 2 ca bản công khai (có/không tổng), 6 ca bản ứng viên (chuẩn, 3 dạng nhãn, mã chứa chuỗi và thử lại chuẩn), thực tế tải XLSX và mở lại bằng openpyxl. Giữ mã 001/002 và dòng ngoại lệ thứ 4; ứng viên ghi 13 triệu dạng số, không ghi số thực nhận cho dòng ngoại lệ. Chưa phát hành.

```sh
CHROMIUM_PATH=/path/to/chromium python scripts/qa-payroll-subtotal.py http://127.0.0.1:8849 --prior http://127.0.0.1:8848
```
