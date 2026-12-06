# Đối chiếu mã Excel và số dư khách hàng | 06/12/2026

## Mã hàng / đối tượng: không suy mã từ cách Excel hiển thị

Bản web hiện tại đọc số 123 thành mã “123”, ngay cả khi định dạng Excel hiển thị 00123. Số 1234567890 hiển thị 13 chữ số cũng có thể bị lấy làm MST 10 chữ số. Với các mã giả, bản cũ ghép khớp cả 4 ca nhầm kiểu ô (MST và mã, ở tệp đầu vào và ở danh mục đã duyệt). Bản ứng viên đối chiếu kiểu và chuỗi gốc ở từng ô có mã. Khi không phải Văn bản, dừng và chỉ đúng tệp/ô; không giữ nút tải kết quả cũ. Kiểm trên màn hình 390 px: sửa ở tệp giả, nhập lại mã theo nguồn; mở lại Excel bằng openpyxl thấy cả MST “0000000001” và mã “00123” là chuỗi. Không xác minh định danh pháp nhân. Không tự ghi danh mục.

Chạy `CHROMIUM_PATH=/path/to/browser python scripts/qa-master-native-ids.py http://127.0.0.1:4847 after`; tham số `before` với bản chụp đang chạy dùng để tái hiện. Không đổi quy tắc sinh mã, không thay ba phân hệ đã chốt.

## B01a-DNN và thuyết minh: không net TK 131 giữa các khách hàng

Phạm vi kiểm nội bộ: B01a-DNN, TT133, báo cáo năm riêng và giả định hoạt động liên tục. Không dùng như quy tắc phân loại kỳ hạn hoặc ánh xạ cho B01b-DNN/TT99. B01a trình bày [131] phải thu của khách hàng và [312] người mua trả tiền trước tách nhau; không thêm chữ “ngắn hạn” vào hai chỉ tiêu này. Tham chiếu [Thông tư 133, Điều 81](https://vanban.chinhphu.vn/default.aspx?docid=186679&pageid=27160) và [hướng dẫn phần mềm MISA đúng mẫu B01a](https://helpsme.misa.vn/2026/kb/nguyen-tac-va-cach-lay-so-lieu-bao-cao-tai-chinh-theo-tt133-mau-so-b01a-dnn/).

Dữ liệu giả của bảng chi tiết: khách A dư Nợ 1, khách B dư Có 1. Đáp án [131] 1, [312] 1; tài sản 101, nợ 1, vốn 100. Nếu bù hai khách thì còn 100 = 0 + 100 và sáu tổng giữa B01/B09 vẫn khớp; bản trước vẫn cho soát. Bản ứng viên yêu cầu bảng `customerBalancesClose` đã duyệt cùng đơn vị/kỳ, bằng chứng riêng và mã đối tượng không trùng. Cộng riêng hai phía rồi so với B01a và số trong thuyết minh. Bảng trống chỉ được chấp nhận khi đã xác nhận 0 có nguồn; mọi mâu thuẫn dừng ở kiểm nội bộ. Không tự ghi lại số, không xuất/hoàn thành B09, không kiểm nhập HTKK.

Chạy `node --test tests/bctc-readiness.test.cjs`.
