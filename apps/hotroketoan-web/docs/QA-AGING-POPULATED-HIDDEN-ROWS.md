# Tuổi nợ phải thu: xác minh phạm vi dòng ẩn trước khi tính

Khoản giả lập 100.000 VND có 60.000 VND đã thu tại dòng hiển thị và 40.000 VND từ dòng Excel 3 bị ẩn. Bản gốc ra «đã thu đủ», dư 0 VND và kéo mã khoản thu ẩn vào tab vết. Chromium tải file thật và openpyxl kiểm dữ liệu nguồn, báo cáo.

Bản sửa không tự cộng cũng không tự bỏ một dòng có dữ liệu bị ẩn trong hai tệp nguồn; báo nguồn và dòng để người dùng hiện hoặc lưu đúng phạm vi vào bản sao. Không thay công thức, thứ tự phân bổ hay cách chia tuổi nợ. Dòng hoàn toàn trống đang ẩn không ảnh hưởng.

Đối chứng sửa xong: nếu phạm vi hiện hành chỉ có 60.000 VND thì còn 40.000; khoản thu sau ngày chốt vẫn có vết nhưng không cộng. Hiện cả khoản 40.000 VND đúng phạm vi thì hết nợ. Excel mở lại đúng 4 tab có khung, mã giữ số 0 đầu và tiền VND đúng kiểu. Dòng tiêu đề ẩn và dòng hóa đơn ẩn cũng bị chặn. Chỉ synthetic, chưa triển khai.
