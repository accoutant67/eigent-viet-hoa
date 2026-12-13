# Hóa đơn Excel: giữ đối chiếu MST bên mua khi kiểu ô đổi mã
Overlay đúng hai tệp cho snapshot đang chạy 6bc83a91. Các tệp dist của PR #6 có thay đổi độc lập; không chép cả dist ra sản xuất.

Đối chứng hai tệp độc lập: hóa đơn Excel 550.000đ số MST gốc 1234567890 ở HoaDon!H2, phủ định dạng 0"-001" làm hiển thị một chi nhánh; hóa đơn XML 660.000đ mang MST gốc. Bản trước báo cả hai không phát hiện sai lệch cơ bản, tương ứng 1.210.000đ trong tập không có cờ. Bản vá giữ nguyên số và mã gốc nhưng gắn cờ KIEU_O_MST_MUA đúng ô; phần không cờ chỉ còn 660.000đ. Không dùng mã hiển thị để đoán MST thật. File Excel báo cáo giữ định dạng khung và dữ liệu nguồn. MST dạng Văn bản, số thông thường, hoặc dấu gạch trước cùng ba chữ số chi nhánh không bị chặn. Kiểu không đọc được giữ riêng dòng, không bỏ tệp.

Chạy từ thư mục ứng dụng: `python scripts/qa-invoice-buyer-cell.py --base /path/to/verified-6bc83a91-root --candidate production-patches/2026-12-08-invoice-buyer-cell --chromium /path/to/chromium`. Không tự kéo hóa đơn trên cổng Thuế, hợp nhất các lần tải, truy vấn MST chính thức hoặc chứng nhận hóa đơn.

Bản thử cuối: https://486ef64b.skillketoan.pages.dev · Phát hành: https://be93e0dd.skillketoan.pages.dev · Bản dự phòng: https://6bc83a91.skillketoan.pages.dev.
