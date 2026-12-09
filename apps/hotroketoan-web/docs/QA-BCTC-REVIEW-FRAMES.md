# Khung Excel của luồng Kiểm BCTC đã lập

Ba nút lấy mẫu của `/kiem-bctc.html` tải Excel trống có khung: số liệu BCTC, nhật ký và số dư–sao kê. Giữ nguyên tên sheet, hàng tiêu đề và năm mã đối chiếu. Hai bảng dài có 24 dòng vào liệu, cố định tiêu đề; mã và ngày theo kiểu Văn bản theo yêu cầu trình đọc, số tiền là số nguyên VND. Không thêm dữ liệu giả, công thức, ô mặc định 0 hoặc sheet hướng dẫn làm hỏng việc nhập lại.

Excel kết quả có viền và tiêu đề cho PhamVi, TongHoa và GiaoDich; hai bảng chính có bộ lọc. Giữ kiểu số, mã có 0 đầu và dòng nguồn; nếu không phát sinh, ghi chú trạng thái thay vì để sheet chỉ có hàng đầu.

Chạy `python scripts/qa-bctc-review-frames.py dist /path/to/chromium`. Tải cả ba mẫu qua trang, điền tình huống tổng số dư 100.000 + 45.000 = 145.000 VND, đối chiếu dòng nhật ký 5 với sao kê 7 (mã 0007). Kiểm lại file xuất, số 0 và lớp định dạng. Chênh 1 VND được phát hiện; không cho xuất nếu thiếu số dư hoặc ngày bị lưu thành ngày Excel thay cho chuỗi ISO. Ca không giao dịch xuất chú thích đúng. Dùng dữ liệu giả, không gửi tệp ra máy chủ. Bản trước không đạt kiểm định dạng; ứng viên đã qua khi chạy độc lập. Đây không phải các biểu BCTC pháp định, không mở rộng phạm vi đối chiếu một tài khoản ngân hàng.
