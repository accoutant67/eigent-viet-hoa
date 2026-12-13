# Kiểm chuyển bảng cân đối từ S03a-DNN sang BCTC soát xét

Bản cũ từ chối kết quả Excel hợp lệ do Kiểm nhật ký xuất ba sheet thay vì hai. Bản sửa chỉ chọn sheet cân đối tự động khi đủ đúng ba sheet `Can doi`, `Pham vi`, `Dong nguon S03a`, đúng cấu trúc phạm vi và nhận diện nguồn. Dòng nguồn kiểm tra ngày ghi sổ cùng kỳ, số dòng nguyên không trùng và tổng phát sinh Nợ/Có từng tài khoản bằng số trong bảng cân đối. Nhập Excel một sheet do người dùng chuẩn bị và kết quả hai sheet trước đây tiếp tục theo luồng cũ.

Kiểm Chromium 390px tải từ Kiểm nhật ký và tải lại trực tiếp vào Soát BCTC; không dựng file handoff hợp lệ từ code kiểm thử. Đối chứng giả lập: tiền đầu 1.000.000; nhập hàng 200.000 + thuế 20.000 ghi Có 331; trả 220.000 từ 112, còn tiền 780.000 và 331 hết dư. Tổng tài sản 1.000.000 = 780.000 + 200.000 + 20.000, nợ 0, vốn 1.000.000. Mở lại Excel, kiểm số, khung, kỳ và nhãn đối chiếu nguồn S03a. Hai ca hợp lệ (ba sheet và hai sheet); chặn chín ca gồm sheet thứ tư, mất trace, thiếu số dư đầu, nhãn S03a không đúng, sửa một đồng, chuyển khoản phát sinh sang tài khoản khác nhưng không đổi tổng cộng, trùng dòng vật lý, sai tháng và sai tiêu đề trace.

`python scripts/qa-bctc-s03a-handoff.py /path/to/chromium dist` chạy bản sửa. Thêm `--baseline` trên dist cũ để tái hiện từ chối tệp hợp lệ.

Đây là kiểm khớp nội bộ VND và không xác thực nguồn, khóa sổ, chế độ áp dụng, báo cáo pháp định hoặc khả năng nhập HTKK. Tệp kiểm thử chỉ sinh tại chỗ, không lộ ra UI. Không triển khai lên web chính trong lượt này.
