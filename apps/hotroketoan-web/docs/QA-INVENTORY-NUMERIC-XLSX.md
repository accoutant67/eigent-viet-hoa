# Kiểm kiểu ô Excel trong báo cáo nhập xuất tồn

Phạm vi: bản nháp /inventory.html, số lượng một kho trong tháng, không phải hồ sơ HTKK, không tính giá vốn. Dữ liệu hoàn toàn giả.

- Đối chứng độc lập: tồn đầu 4, nhập 1,125, xuất 1,5, tồn tính 3,625; tồn kiểm kê 3,66, chênh −0,035. Mã 0004 khác mã 4. Giữ nguyên mã hàng và số chứng từ dạng văn bản.
- A: tải qua Chromium 390 px từ bản nhánh trước sửa, mở lại bằng openpyxl: ô số lượng và tồn tính là văn bản; Excel SUM bỏ các ô này.
- B: ô số lượng và số tồn là số thật khi xuất an toàn, 0 thật khác ô trống; ô chưa kiểm kê hoặc chưa có chênh lệch để trống, không thế 0. Thử riêng dạng số có định dạng 0000 làm mã hàng hoặc số chứng từ đều bị từ chối.
- Tính nội bộ vẫn dùng số nguyên theo 1/1000 đơn vị. Chỉ chuyển số khi không vượt ngưỡng 15 chữ số có nghĩa, biên số nguyên an toàn và kiểm ngược đúng ba chữ số thập phân. Nếu kết quả cần nhiều hơn, ví dụ 1.000.000.000.000,001, vẫn hiển thị chính xác để rà nhưng chặn xuất toàn tệp, không tải bảng có số bị làm tròn hoặc bị SUM bỏ qua.
- Nguồn: [Microsoft giới hạn độ chính xác số](https://support.microsoft.com/en-us/excel/format-numbers-as-text) và [hàm SUM bỏ ô văn bản](https://support.microsoft.com/en-us/excel/functions/sum-function?faq=5).

Kiểm thử: `node --test tests/inventory.test.cjs` và `CHROMIUM_PATH=/path/to/chromium python scripts/qa-inventory-keys.py http://127.0.0.1:4797` với dist trên loopback. Cờ `--baseline` tái hiện riêng trên bản trước khi sửa. Không có lưu lượng ngoài loopback trong kiểm thử; chưa phát hành, chưa triển khai trên website đang dùng.
