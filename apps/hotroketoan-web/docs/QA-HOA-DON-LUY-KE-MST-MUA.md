# Đối chiếu MST bên mua khi nối các đợt hóa đơn
07/12/2026, dữ liệu giả; chỉ tổng soát xét, không xác minh MST trên cổng hay nộp thuế.

Đối chứng tính riêng: kỳ Q4/2026 của đơn vị giả `0000000001`: 500.000 VND đúng từ 01/10; giữ ngoài tổng hóa đơn 400.000 ngày 31/12 có MST bên mua `00000-00001`, hóa đơn 800.000 ngày 01/01 và hóa đơn 700.000 của đơn vị khác. Mã sai không được ghép bằng cách bỏ dấu gạch rồi giả thành MST đúng. Bản trước cộng 900.000; bản sửa cộng 500.000, ba dòng giữ trong danh sách cần rà. Ca đi qua lưu và mở lại mô hình sổ lũy kế; không kết luận cổng xác thực hóa đơn. Hai cách viết MST chi nhánh hợp cấu trúc vẫn khớp chính chi nhánh, không nhầm với MST công ty mẹ; không chặn hóa đơn bán chỉ vì bên mua trống hoặc mã nước ngoài. Dữ liệu đầu ra vẫn chỉ là tổng soát xét.

Kiểm thử: 11/12 trước vá, 12/12 sau. Chromium 390px: tải XML đợt 1, tải Excel, dùng chính Excel đó nối đợt 2 rồi tải Excel lại. Mở bằng openpyxl: trước 900.000/2 và 2 dòng cần rà, sau 500.000/1 và 3 dòng cần rà. Không có yêu cầu mạng ra ngoài. Chỉ ở nhánh xem xét, chưa phát hành mục lũy kế.
