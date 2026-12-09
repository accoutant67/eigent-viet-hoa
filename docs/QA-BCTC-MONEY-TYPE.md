# Soát BCTC chặn kiểu dữ liệu không phải số VND

Cùng một số nguyên trong Excel có thể đang biểu thị ngày, tỷ lệ hoặc tiền ngoại tệ. Trước đây bảng cân đối vẫn cho xuất khi các số thô tự cân. Nay kiểm định dạng ở sáu cột tiền theo tên cột, báo địa chỉ ô ngày/giờ, phần trăm hoặc ngoại tệ, không tự đổi đơn vị. Vẫn nhận định dạng VND, kiểu nhóm số, và ký tự phần trăm trong chuỗi hiển thị (không phải toán tử); không áp kiểu tiền sang cột văn bản. Không thay bộ đọc dùng chung.

Chromium 390px, đối chứng tài sản/vốn đầu 100.000, góp thêm 50.000, cuối 150.000. 4 ca cũ xuất sai (ngày ở dư đầu, phần trăm ở phát sinh, USD và dấu EUR ở dư cuối) đều bị chặn. 4 ca hợp lệ tải lại Excel có khung, đúng số tổng và mã 0001 dạng chữ. Chạy `python scripts/qa-bctc-money-type.py /path/chromium dist`; cờ `--baseline` trên bản trước sửa. Số liệu giả nội bộ, không phải xác minh pháp định/HTKK.
