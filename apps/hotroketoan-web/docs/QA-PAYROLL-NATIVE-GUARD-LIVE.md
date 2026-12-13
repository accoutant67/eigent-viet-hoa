# Đối chiếu bảng lương: không nhầm ngày hoặc mã nhân viên dạng số

07/12/2026, Việt Nam. Đã phát hành bản vá hẹp trên [trang Đối chiếu bảng lương](https://skillketoan.pages.dev/payroll), deployment 98cd12de (preview eb994c38; rollback e7f15702). Chỉ thay `payroll.html` để đổi phiên bản JS và `payroll-ui.js` để dùng kiểm kiểu ô gốc đã có trên nhánh rà soát. Phát hành từ đúng gói đang hoạt động, không lấy các tính năng nháp theo. Không mở nút tạo dữ liệu giả, không đổi công thức tính hay ba phân hệ đã chốt.

Ca cũ: ô ngày có giá trị nội bộ 45.000 được nhận thành lương ngay cả khi hiển thị ngày. Mã dạng số 1 với định dạng 0000 được nhận và xuất thành 1. Ca mới: số kiểu ngày hoặc giờ bị chặn cùng địa chỉ ô/cột; mã cần là mã gốc lưu kiểu Văn bản, không suy từ kiểu hiển thị. Số nguyên hợp lệ, số 0, mã Văn bản 0001, ô tiền còn thiếu và số chính xác lớn lưu dạng văn bản giữ nguyên ứng xử. Đây là soát tổng lương đã nhập, không xác định nghĩa vụ thuế/bảo hiểm.

So sánh chính xác tệp tại preview, production, URL chính. Đã thử Chromium 390 px và mở lại Excel bằng openpyxl với chính tài sản tải từ production chạy local: 7 ca, thêm 2 hồi quy thay tệp trong lúc chờ đọc. Không đưa dữ liệu thử lên web. Cách tái kiểm:

```sh
python scripts/qa-payroll-native-guard.py /path/to/chromium /path/to/verified-dist
# Để tái hiện cả lỗi cũ, truyền bản trước rồi bản sau: … chromium /path/to/before /path/to/after
```
