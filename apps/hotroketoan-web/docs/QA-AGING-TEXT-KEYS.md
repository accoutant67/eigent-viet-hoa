# Từ chối mã được lưu dạng số trong Excel tuổi nợ

Phạm vi: đối chiếu số phải thu và khoản thu đã xác nhận, bằng Excel .xlsx. Không tự ghi sổ, nhắc nợ, nộp thuế hay xác nhận số từ một hệ thống bên ngoài.

- Đối chứng giả: công nợ 1.000 ₫, đã thu 100 ₫, dư 900 ₫, quá hạn 1 ngày. Bản trước đọc ô số 123 có định dạng 00000 như chữ 123 và ghép với khoản thu có mã văn bản 123, dù tệp công nợ hiển thị 00123. Tái hiện với đúng tài nguyên website tải công khai, phục vụ lại trên loopback; không gọi đây là kiểm Chromium trực tiếp trên domain.
- Cả bốn cột định danh được kiểm theo ô Excel thật: id công nợ, mã khách, id khoản thu và id công nợ tham chiếu. Ô số, ngày hoặc kiểu khác không qua đối chiếu dù định dạng hiển thị trông như chữ. Không tự thêm 0. Ngày/chữ và số tiền tiếp tục đi theo kiểm tra sẵn có.
- Chromium 390 px: chặn từng cột có mã số, cả ca đổi vị trí cột và dòng trống (báo ô D3). Hai mã văn bản 00123 và 123 không tự ghép. Hai nguồn văn bản hợp lệ, cả inline và shared strings, cho xuất Excel và mở lại thấy dư 900 ₫, mã giữ 0 đầu, dòng nguồn giữ đúng, số tiền là số.
- Nguồn: [Microsoft về giữ số 0 đầu trong Excel](https://support.microsoft.com/vi-vn/excel/keeping-leading-zeros-and-large-numbers). Nếu Excel đã làm mất 0 đầu, tra lại mã gốc rồi nhập dưới dạng Văn bản; chỉ đổi định dạng không phục hồi mã.
- Lệnh: `CHROMIUM_PATH=/path/to/chromium python scripts/qa-aging-literal-keys.py http://127.0.0.1:4797`. Cờ `--baseline` dùng riêng với bản trước sửa. Tất cả số liệu là giả, không xuất production trong lượt này.
