# Nhập xuất tồn: không giữ tệp tồn đầu khi đổi kỳ
Dữ liệu thử: tháng 11 tồn đầu 10 và nhập 2 → 12. Khi chuyển sang tháng 12 và chỉ tải tệp nhập xuất mới (+1), bản chính được chụp lại từ 1ca55909 và bản nháp 961f836 đều có thể xuất **11** ghi kỳ tháng 12 (mã 0007) vì tệp tồn đầu tháng 11 vẫn còn. Sau khi chọn tồn đầu tháng 12 là 100 thì đúng **101**.

Bản thử xóa cả hai lựa chọn khi đổi tháng đã chọn, bỏ kết quả cũ và chặn xuất cho đến khi có đủ hai tệp đúng kỳ. Lần chọn kỳ đầu tiên vẫn bảo toàn tệp đã đưa vào. Không suy kỳ của tệp tồn đầu từ tên tệp. Đối chứng thực với Chromium và mở lại bốn sheet có viền; 10,125 + 2,375 − 3,002 = 9,498; ô kiểm kê 0 khác ô chưa kiểm kê.
Chạy `python scripts/qa-inventory-period-scope.py <dist> <Chromium>`; dùng `--baseline` chỉ cho bản gốc chưa vá để đối chứng số 11. Bản sửa trong PR, chưa phát hành lên web chính.
