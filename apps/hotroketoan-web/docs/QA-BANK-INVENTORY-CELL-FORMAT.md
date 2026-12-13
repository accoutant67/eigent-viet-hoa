# Kiểm thử số tiền và lượng tồn kho đọc từ Excel

Đối chứng ngày 06/12/2026. Chỉ dùng dữ liệu giả. Không phải kiểm định quy định, sao kê hoặc kiểm kê thực tế.

| Luồng | Đáp án tính riêng | Ca thay đổi, giữ nguyên số lưu bên trong |
|---|---|---|
| Đối soát thu tiền | Cùng tham chiếu, 45.000 đồng ở hai nguồn, khớp đúng hai dòng; mã `0007` giữ dạng chữ. | Sao kê A4 đổi thành ngày; hóa đơn B2 đổi thành thời lượng. Báo đúng ô, chặn Excel và xóa kết quả trước. |
| Kiểm số dư | 100.000 + 45.000 − 1.200 = 143.800 đồng. | Sao kê B2 đổi thành ngày. Không tính tổng hay báo khớp. |
| Đối chiếu kho | Tồn 12 + nhập 45.000 = tồn tính 45.012; tồn kiểm kê 45.012; chênh 0. Mã `0001` là văn bản. | Nhập xuất G2 đổi thành thời lượng; tồn đầu C2 hoặc tồn kiểm kê D2 đổi thành ngày. Chặn xuất, không giữ kết quả trước. |

Chromium 390 px: bản cũ cho xuất Excel đối soát với số ngày dưới dạng 45.000 đồng, báo khớp số dư, và cho xuất Excel ghi tồn kho khớp 45.012 khi ô nhập là thời lượng. Bản sửa chặn cả sáu ô thay đổi nói trên. Sau sửa, định dạng tiền và số lượng hợp lệ vẫn tải thật; kiểm riêng bằng openpyxl. Bộ thử giữ nguyên đối chiếu ID dạng văn bản, dòng nguồn và xác nhận phạm vi.

`CHROMIUM_PATH=... python scripts/qa-bank-inventory-cell-format.py http://127.0.0.1:PORT` kiểm bản sửa với máy chủ tĩnh phục vụ `dist`; thêm `--baseline` chỉ khi chạy lại bản lỗi. Đây là đối chiếu theo định dạng còn tồn tại trong tệp gốc. Nếu đã xóa định dạng trước khi gửi, không thể khôi phục giá trị đúng chỉ từ số lưu; phải đối chiếu với chứng từ nguồn. Không tự xác nhận thanh toán, hạch toán, giá vốn hoặc đã khóa sổ.
