# Tuổi nợ phải thu: phần trăm không phải số tiền

Dữ liệu giả lập: nợ 100.000 VND, khoản thu hợp lệ 99.999 VND; một ô mang giá trị 1 nhưng hiển thị 100%. Trình duyệt bản gốc coi ô này là 1 VND và đóng hết nợ; file Excel mở lại có «đã thu đủ». Bản sửa chặn xuất khi cột số tiền công nợ hoặc khoản thu hiển thị phần trăm; chỉ đúng vị trí để đối chiếu chứng từ và nhập lại. Không thay công thức tuổi nợ, không tự quy đổi.

Đối chứng Chromium tải file, openpyxl đọc lại: số 1 VND thực đóng hết nợ; nếu chưa thanh toán trong kỳ, dư đúng 1 VND; khoản thu sau ngày chốt giữ số 0 đầu và không cộng. Dấu phần trăm được hiển thị bị chặn; dạng padding hoặc phần điều kiện không áp dụng thì không. Ngày và ngoại tệ vẫn bị chặn, bốn sheet giữ khung. Phạm vi: định dạng được trình đọc Excel hỗ trợ; không kiểm chứng chứng từ gốc.

Lệnh: python scripts/qa-aging-percent-display.py /path/to/parent/dist dist /path/to/chromium; node --test tests/aging.test.cjs (6 pass, 1 optional skip). Bản nháp chưa phát hành.
