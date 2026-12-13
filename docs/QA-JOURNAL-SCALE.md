# Nhật ký/Bảng cân đối phát sinh: chặn ô Excel đang hiển thị theo nghìn hoặc triệu
09/12/2026 · bản nháp; không ghi sổ, không sửa tệp nguồn và không phát hành.

Ca giả lập mở đúng trang Nhật ký, đọc sổ có 200.000 + 20.000 + 220.000 phát sinh Nợ (Có cũng 440.000), cùng danh mục có số dư đầu. Trong bản cũ, H10 của S03a-DNN có số gốc 200.000 nhưng định dạng `#,##0,` hiển thị 200 mà web nhập 200.000, vẫn xuất. Lỗi tương tự khi chỉ ô tổng chuyển trang I15 hiển thị 440, và với ô tiền chuẩn hóa F2 dùng định dạng `0.0,,`, hoặc ô số dư đầu B2 có số gốc 1.000.000 nhưng hiển thị 1.000. Trường hợp này cần người soát làm rõ số VND đã xác nhận, không được tự nhân/chia.

Bản nháp giữ bốn trường hợp ở đúng ô H10/I15/F2/B2 và khóa xuất. Vẫn cho dấu phân cách hàng nghìn `#,##0` và dấu phẩy viết như ký tự `0","`. Mở lại Excel (openpyxl) để kiểm phát sinh đúng 440.000 hoặc 200.000, khung còn nguyên, giữ mã chứng từ 0007 và vết nguồn S03a-DNN. Hồi quy toàn bộ 12 ca nhận dạng S03a-DNN (kể cả 1904, sai kỳ, sai tổng chuyển trang, USD, và bảng chuẩn hóa) vẫn đạt. Guard không tự kết luận tính đúng nghiệp vụ, không có Windows/HTKK và không đưa dữ liệu thật ra ngoài.

Lệnh: `python scripts/qa-journal-formatted-scale.py <chromium> dist`; để tái hiện trên mã cũ, thêm `--baseline`.
