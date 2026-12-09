# Sao kê Excel: không khớp giả vì mất số 0 đầu

Trong bản thử `/bank.html`, Excel có thể lưu 1 dạng số nhưng hiển thị 0001 nhờ định dạng. Bản đọc trước dùng giá trị thô 1, có thể gán nhầm khoản 90.000 đồng với tham chiếu văn bản "1" của công nợ. Căn cứ kỹ thuật: [Microsoft, giữ số 0 ở đầu](https://support.microsoft.com/vi-vn/excel/keeping-leading-zeros-and-large-numbers). Đây không phải điều kiện pháp lý xác nhận thanh toán.

Bổ sung kiểm kiểu ô gốc tại lúc nhập: mã dòng và tham chiếu khác rỗng phải là chuỗi Excel, trên hai đầu vào so khớp. Độc lập kiểm ID của sao kê kiểm số dư. Dùng chung ánh xạ tiêu đề tương đương của bộ so khớp để báo dòng Excel thật, không đoán bù theo cách hiển thị. Cột tiền vẫn được nhập dạng số VND nguyên. Một tham chiếu để trống vẫn là dòng thiếu tham chiếu, không coi là khớp.

Kiểm thử trên Chromium 390 px: ca số hiển thị 0001 so với văn bản "1" bị chặn; hai tham chiếu văn bản "0001" và "1" hợp lệ thành hai nhóm riêng 91.000 và 92.000, tổng từng nguồn 183.000 đồng, mở lại Excel có đúng mã và dòng. Tên cột tiếng Việt đảo thứ tự, có tiêu đề và dòng trống được nhận đúng. Chặn ID kiểu số ở công nợ và phần số dư; kiểm lại ca thiếu phí và dấu mẫu. Tái lập `CHROMIUM_PATH=/path/to/chromium python scripts/qa-bank-source-boundary.py http://127.0.0.1:4891`.

Chỉ đối soát nguồn đã xác nhận đúng kỳ/phạm vi, không đọc đầy đủ định dạng ngân hàng tùy ý, không xác nhận đã thanh toán hoặc ghi sổ. Không thay tệp, không đổi mẫu tải xuống ngoài báo cáo dùng đúng mã; chưa triển khai.
