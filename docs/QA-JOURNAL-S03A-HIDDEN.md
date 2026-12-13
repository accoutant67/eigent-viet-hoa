# Nhật ký chung S03a-DNN: kiểm phạm vi dòng Excel ẩn

09/12/2026, lượt 18:30 ICT. Bản nháp rà nguồn; không ghi sổ, không sửa tệp nguồn hay thử HTKK.

- Ca giả lập bảng có 220.000 đồng Nợ/Có ghi nhập hàng, sau đó có 220.000 đồng Nợ TK331/Có TK112 trả tiền ở hai dòng 13–14. Khi ẩn cả cặp, bản cũ vẫn đưa đủ 440.000 đồng mỗi bên vào báo cáo và cho xuất vì tổng chuyển trang vẫn khớp. TK112 từ 1.000.000 đồng đầu kỳ còn 780.000 đồng trên tệp kết quả; nếu chỉ tính theo các dòng phát sinh còn hiện thì là 1.000.000 đồng, nhưng công cụ không tự chọn cách hiểu đó.
- Bản sửa dùng chỉ dấu ẩn của worksheet gốc, chặn trước khi cộng và chỉ đúng dòng Excel đầu tiên chứa dữ liệu. Cũng chặn tiêu đề phụ ở dòng 7 và tổng chuyển trang ở dòng 15 nếu bị ẩn. Dòng ẩn trống chỉ có định dạng không làm thay đổi kết quả. Khi hiện đủ, vẫn tải được Excel có khung và vết chứng từ “0007”, “0008”; mở lại xác minh 440.000 mỗi bên và số dư TK112 là 780.000.
- Kiểm Chromium 390 px, tải và mở lại bằng openpyxl, không gửi dữ liệu đi. Chạy `python scripts/qa-journal-s03a-hidden.py <chromium> dist`; thêm `--baseline` chỉ dùng với phiên bản cũ để tái hiện.
