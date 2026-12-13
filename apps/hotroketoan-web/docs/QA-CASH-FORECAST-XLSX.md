# Dòng tiền 13 tuần: phạm vi số dư đầu và kiểm Excel

Phạm vi nội bộ: dự báo thu/chi từ Excel đã xác nhận, theo tuần từ thứ Hai đến Chủ nhật. Chỉ so kế hoạch và kịch bản đổi ngày; không dùng làm lưu chuyển tiền tệ thực tế, không tự xác thực sao kê, không đảm bảo đủ tiền từng ngày và không tạo hồ sơ pháp định. [Nguồn liên kết sổ tiền/sao kê trước BCTC](BOT-HACH-TOAN.md). Người dùng nhập số dư đầu kỳ theo đúng mốc đã đối chiếu, không tự kéo bất kỳ số dư ngân hàng nào.

- Chọn nguồn sau khi chạy thử sẽ xóa ngày và số dư còn mang giá trị giả; giữ giá trị đã gõ tay nhưng phải xác nhận lại sau mọi lần đổi ngày, số dư hoặc tệp. Không bỏ trống rồi tính bằng 0.
- Excel có ba sheet: 13 tuần, vết từng dòng nguồn có tuần gốc/kịch bản, và phạm vi số dư/ngày/cảnh báo. Bản thử có tiền tố Gia-lap và dấu “Giả lập” trong workbook. Số nguyên vừa độ chính xác Excel là số, tổng quá 15 chữ số giữ dạng Văn bản. Mã gốc giữ chữ/số, phát hiện trùng không phân biệt hoa thường, không tự gộp.
- Tiền vào và tiền ra sau 13 tuần không bị biến thành 0 trong dữ liệu nguồn. Ghi rõ ngoài kỳ ở từng phương án.

## Kiểm thực tế

Tệp giả: 500 thu tuần 1 dời tuần 2, 1.200 chi tuần 1, 60 thu ngày chốt tuần 13 dời ra ngoài. Với mở đầu 2.000, tuần 1 gốc 1.300 và kịch bản 800, chênh −500; tuần 2 cùng 1.300; tuần 13 là 1.360 và 1.300. Số dư do người dùng nhập 0 phải cho −700 và −1.200 tuần 1, không dùng 1.000 của ví dụ. Mã nguồn 0007 đọc lại đúng định dạng. Hai mã C/c chặn cả bản dự báo. 15 giao dịch 999.999.999.999.999 xuất tổng chính xác 14999999999999985 dạng Văn bản, không làm tròn.

Chromium 390px tải và mở lại bốn XLSX bằng openpyxl; kiểm không tràn ngang, không lỗi JS hay gửi dữ liệu. Dùng SheetJS đã ghim của dự án, không đưa dữ liệu, vendor hoặc fixture vào commit. Đây là nhánh chờ duyệt, không phát hành.

```sh
# Serve dist on loopback; install playwright and openpyxl for QA.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-cash-forecast-xlsx.py http://127.0.0.1:4837
node --test tests/cash-forecast.test.cjs
```
