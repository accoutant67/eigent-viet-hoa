# Soát BCTC: không đọc nhầm mã tài khoản được định dạng Excel

Mã tài khoản phải khớp nguyên dạng giữa bảng cân đối và bảng phân loại. Excel có thể lưu số 7 nhưng hiển thị 0007 theo định dạng `0000`; trước sửa, bộ đọc dùng 7 và có thể ghép nhầm sang tài khoản 7 rồi vẫn xuất. Kiểm tra mới báo chính xác ô mã ở cả hai tệp, yêu cầu người rà xác nhận và nhập lại dưới dạng Văn bản. Dạng số đơn giản không làm thay đổi mã và mã đã lưu dưới dạng Văn bản vẫn được nhận. Bộ đọc chung chỉ bật tự chọn ở luồng này; không đổi quy tắc cho luồng khác. Không tự thêm/bỏ số 0 đầu.

Chromium 390px: bốn ca lọt bản cũ nay bị chặn (đệm 0 bên bảng cân đối, đệm 0 bên bảng phân loại, tiền tố kiểu TK- trên bảng phân loại, và định dạng ngày trên bảng cân đối). Ba ca hợp lệ mở lại tệp soát xét có khung, tài sản/vốn đều 150.000. Khi cả mã 7 và mã 0007 tồn tại, xuất hai mã riêng dạng chữ. Không phải kiểm chứng tính đầy đủ của danh mục tài khoản, báo cáo pháp định hay HTKK.

`python scripts/qa-bctc-account-display.py /path/chromium dist`; dùng cờ `--baseline` để tái hiện trên bản trước.
