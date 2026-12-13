# Nghiệm thu luồng BCTC quý nội bộ

Bản thử tách biệt từ BCTC tháng V18 của 088788de, không phải bản triển khai chính. Áp dụng [patch rà soát](BCTC-QUY-BASE-088788DE.patch) trên đúng bộ tài sản đã ghim; không áp thẳng lên cây `dist` hiện tại vì còn thiếu phần nhập sổ gốc và các phụ thuộc cùng phiên bản. Giữ nguyên tuyến BCTC tháng, tài sản dùng chung và bản quay lui. Không gộp hay phát hành từ PR này.

## Luồng thử và đáp án riêng

1. Duyệt báo cáo từng tháng ngay trên một trang. Dùng Nhật ký gốc sáu cột + bảng `NoiMa` theo từng vế + hai sao kê độc lập; không ghép theo số tiền. So sáu cột cân đối với tệp riêng, sau đó chạy đối chiếu sổ khóa và ba báo cáo nội bộ.
2. Nạp thử tháng 3, tháng 1, tháng 2 năm 2028. Đầu ra quý phải sắp xếp đúng, không bắt tải xuống rồi tải lại cân đối trung gian. Tài sản 2.448 = Nợ 106 + Vốn 2.342; lãi sau thuế 92. Tiền 1.500 + 71 − 141 + 17 = 1.447. Loại hai vế chuyển nội bộ 470/470, không loại phí.
3. Tải Excel quý và mở lại bằng bộ đọc khác trình duyệt. Phải đủ 8 sheet; 26 dòng cầu nối (hai mốc, 13 tài khoản mỗi mốc); 27 mã SHA-256 đối chiếu tệp đã nạp và 3 tệp cân đối do trình duyệt tính được đánh dấu riêng. SHA-256 nhận diện byte, không xác thực người lập hay tính độc lập của tệp.
4. Thiếu một vế trong `NoiMa` thì chặn trước phê duyệt; đổi PS Nợ và dư Nợ cuối ±1 giữa TK131 và TK211 trong nguồn cân đối so sánh, giữ tổng không đổi, thì chặn nhận tháng và xuất quý. Sau khi thay đúng nguồn được xuất lại. Ba tháng đã duyệt 12/2027, 01/2028, 02/2028 vẫn bị từ chối vì không phải một quý dương lịch trọn vẹn. Làm mới trình duyệt xóa trạng thái thử.

Chạy Chromium với dữ liệu giả QAQ128 và mở lại XLSX bằng openpyxl. Phạm vi duy nhất: ba tháng khóa sổ của cùng đơn vị và cùng hai TK ngân hàng VND trong một quý dương lịch; không coi đây là toàn bộ báo cáo giữa niên độ, không có B09, XML hay kiểm nhập HTKK.
