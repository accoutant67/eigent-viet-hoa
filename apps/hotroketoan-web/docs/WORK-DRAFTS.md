# Hồ sơ đã lưu

Mở trên các màn hình nghiệp vụ hoặc trang chủ. Lần đầu, tạo một cụm mật khẩu kho tối thiểu 12 ký tự. Điền thông tin, đặt tên dễ nhớ và bấm **Lưu hồ sơ mới**. Lần sau mở kho, chọn hồ sơ rồi bấm **Điền lại**. Có thể cập nhật hoặc xóa hồ sơ; mỗi chức năng có danh sách riêng. Các trang soạn văn bản và 01/GTGT cho dùng lại thông tin đơn vị tương thích từ hồ sơ khác mà không đổi kỳ hoặc dữ liệu nghiệp vụ.

- Kho dùng IndexedDB, AES-GCM và PBKDF2; khóa chỉ có trong bộ nhớ tab trong lúc kho mở. Nội dung, tên hồ sơ và tệp đã chọn lưu đều mã hóa. Lưu theo yêu cầu, không tự lưu mật khẩu đăng nhập, xác nhận pháp lý, kết quả đã xuất hay quyền đọc thư mục. Không có đồng bộ máy chủ. Xóa dữ liệu trình duyệt hoặc quên cụm mật khẩu thì không phục hồi.
- Lưu tệp là tùy chọn (tối đa 20 MiB và 20 tệp/hồ sơ, 32 MiB tệp cho cả kho, 16 hồ sơ). Khi mở lại, tệp cũ không thuộc bản lưu được gỡ khỏi ô nhập tránh trộn hai đơn vị; bản gốc không bị sửa. Hãy kiểm lại dữ liệu và xác nhận trước khi chạy nghiệp vụ.
- Mỗi mục trong danh mục trang chủ có ngăn hồ sơ riêng. Trang tiến độ và báo cáo kiểm thử chỉ đọc, không có hồ sơ đầu vào để lưu. Hai chức năng lưu cũ của soạn văn bản và VAT vẫn giữ nguyên để không làm mất bản cũ; không tự đọc/migrate chúng vào kho mới. Kho mới là tùy chọn chung được mã hóa.
- Kiểm thử: AES giải mã bằng đúng cụm mật khẩu; từ chối mật khẩu sai và bản bị sửa; lưu và mở lại VAT kèm tệp sau khi dựng lại trang; không khôi phục cờ xác nhận; tái sử dụng MST sang văn bản; lưu/khôi phục form nhiều trường BHXH kèm mẫu trắng và xóa bản lưu. Dùng dữ liệu giả.
