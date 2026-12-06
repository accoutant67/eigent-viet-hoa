# Lưu thông tin trên thiết bị khi soạn văn bản

- Chọn **Lưu thông tin công ty** để lưu một bộ thông tin cố định. Khi mở lại cùng trang, các ô chưa có dữ liệu tự điền từ bộ đã lưu. Không ghi đè dữ liệu mà trình duyệt đã hiển thị trong các ô.
- Chọn **Lưu bản nháp** để lưu một bộ dữ liệu biểu mẫu. **Nạp bản nháp vào biểu mẫu** thay các giá trị của biểu mẫu bằng bản đã lưu. Việc nạp xóa lựa chọn tệp mẫu và đặt lại xác nhận.
- Hai mục lưu độc lập, có nút xóa riêng. Xóa bộ đã lưu không xóa nội dung đang mở. Trang không tự ghi dữ liệu và không gửi các mục đã lưu lên máy chủ. Không lưu tệp đính kèm, nhận dạng tệp, chữ ký, xác nhận, hay file đã xuất.
- Bộ nhớ thuộc trang web và hồ sơ trình duyệt đang dùng; không mã hóa hay đồng bộ, có thể bị mất khi xóa dữ liệu web. Không nên dùng trên máy dùng chung. Kiểm thử bằng dữ liệu giả: `node --test tests/document-local.test.cjs`.
