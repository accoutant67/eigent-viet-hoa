# Không bật chế độ thử trên bản khách
07/12/2026: bản Cloudflare Pages công khai đã gỡ 16 nút nạp/thử/xuất dữ liệu giả trên 14 trang nghiệp vụ. 23 mẫu đầu vào chỉ có tiêu đề cột. Các fixture kiểm thử của nhánh review tiếp tục dùng nội bộ. Fallback phiên VAT demo cũ không được biến thành dữ liệu biểu mẫu, không xóa các phiên đã lưu.

**Cổng phát hành:** lấy bản đang chạy đã xác minh làm cơ sở. Không tải toàn bộ dist review lên web khi còn demo. Với mỗi thay đổi, kiểm không có nút nạp hoặc tạo dữ liệu giả, tải lại các mẫu trống trên trang bị đổi và mở lại workbook; thử dữ liệu giả bằng file upload riêng trên máy kiểm thử. Đảm bảo các lỗi và cảnh báo số liệu cũ vẫn còn hoạt động. Không phục hồi mẫu điền sẵn hoặc phiên demo cũ.

Script `scripts/build-customer-no-demo.py <baseline.zip> <output.zip>` tái tạo đúng overlay ngày 07/12 từ **đúng ZIP bản trước**; từ chối SHA khác. Không chạy khi bản cơ sở đã chứa overlay. Các phát hành sửa chữa sau dùng bản đã triển khai, giữ overlay. Khi xây một bản đầy đủ mới, áp thay đổi tương đương vào controller và trang tương ứng, kiểm 14 route + 23 workbook trước khi phát hành; fixture nội bộ không chuyển sang web khách.

Bản chính 21a8f7b7 / quay lui 247e8fe1; 35 asset của preview và production khớp. XLSX tải thực tế trên web mở lại chỉ một dòng tiêu đề. Giữ nguyên cảnh báo tiền tệ, mã mẫu HTKK, cơ chế phiên làm việc và các phép tính.
