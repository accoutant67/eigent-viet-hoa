# Gộp Excel: cột ẩn mang dữ liệu

Đối chứng Chromium dùng Excel giả lập, đọc lại nguồn và file tải xuống bằng openpyxl. Bản gốc gộp 740.000 như đủ tệp (700.000 + 40.000) và làm lộ ghi chú trong cột ẩn, kể cả không chọn cột cộng. Tái hiện trên cả cột đơn và nhóm cột ẩn.

Bản sửa giữ toàn bộ tệp có cột ẩn chứa thông tin (kể cả tiêu đề), chỉ vị trí ô đầu tiên để kiểm. Không bỏ riêng cột một cách im lặng, không chép giá trị ẩn vào ngoại lệ. Tệp còn lại vẫn tải được 40.000 nhưng đánh dấu CHUA_DU_TEP và tổng tạm tính; nếu chỉ có tệp lỗi thì không xuất. Hiện cột hoặc chọn một vùng có đúng phạm vi trong bản sao Excel rồi mới chạy lại.

Kiểm lại: ghi chú ẩn không xuất, mã 0008 của nguồn lành giữ số 0 đầu, bảng có viền và freeze pane; xóa ẩn hoặc ẩn cột hoàn toàn trống vẫn cho 740.000. Test dòng ẩn cũ và bảy unit test merge đều pass. Không xử lý dữ liệu thật; không triển khai.

Lệnh: python scripts/qa-merge-hidden-columns.py dist /path/to/chromium (thêm --baseline trên bản gốc); python scripts/qa-merge-hidden-rows.py dist /path/to/chromium; node --test tests/*merge*.test.cjs.
