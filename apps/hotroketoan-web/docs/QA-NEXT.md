# Đợt nối tiếp: không chờ lịch hẹn

- **30 Dòng tiền**: hai phương án ngày thu/chi, 13 tuần, tải Excel từ CSV giả. Chưa đối chiếu thực tế hoặc phát hành.
- **27 Tuổi nợ**: hai CSV, thanh toán từng phần đến ngày chốt, xuất CSV. Không soạn/gửi nhắc nợ.
- **18 Phân ca**: lõi và kiểm thử ca qua đêm, trùng và ngày nghỉ nhập tay. Chưa nối giao diện.
- **7 Lịch nghĩa vụ thuế**: lõi mốc chưa điều chỉnh cho khai định kỳ tháng 7–12 và quý III–IV năm 2026, theo [Nghị định 252/2026/NĐ-CP, Điều 10](https://vanban.chinhphu.vn/?classid=1&docid=218690&orggroupid=2&pageid=27160) và [tóm tắt của Báo Chính phủ](https://xaydungchinhsach.chinhphu.vn/quy-dinh-thoi-han-nop-ho-so-khai-thue-119260703120801722.htm). Không suy lịch nghỉ/làm bù, gia hạn, hạn nộp tiền hay hạn cuối áp dụng. Chưa nối giao diện.
- Tiếp theo: các nhóm không bị chặn trong bảng 38 mục, chẳng hạn rà tồn theo nhiều kho, đối chiếu công nợ, tài sản; không lấy trạng thái sơ bộ làm nghiệm thu.

## Nghiệm thu định kỳ 04/12

- Mục 18 đã có giao diện thử trên nhánh PR: CSV giả → tách ca qua đêm, phát hiện trùng → mở lại Excel ba sheet. Dữ liệu mẫu phân bổ 240 phút thành 120 phút trên mỗi ngày; người có ca trùng không có tổng. Chưa phát hành, không tự xếp ca hoặc tính lương.
- BHXH 600: 5 bài XLSX với workbook dựng từ đầu, không dùng dữ liệu thật. Xác minh ô ngày nhuận, ngày để trống, số 0 đầu, công thức và giá trị lưu; chặn ngày sai, thiếu ngày sinh khi đăng ký lần đầu, trùng STT và phụ lục không khớp. Bản production từ chối đúng dấu hiệu workbook giả; bài kiểm thử mô phỏng dấu hiệu mẫu bằng môi trường cô lập. Không phải kiểm nhập VNPT.
- HTKK 01/GTGT: 7 kỳ vọng XSD bằng dữ liệu tổng hợp dùng tham chiếu chính thức 5.8.6 được ghim; XSD vẫn chấp nhận tổng sai về số học. Không tạo tờ khai nộp và chưa chạy HTKK Windows.
- Chạy lại: `NODE_PATH=/path/to/node_modules node --test scripts/qa-bhxh600-synthetic.cjs`; `python3 -B scripts/qa-htkk-vat-controls.py /path/to/pinned-htkk-schemas`. Các tham chiếu của nhà phát hành không có trong Git.

## Tiếp theo sau kết nối Windows

- Mục 12/13: kiểm lại trên giao diện DOM mô phỏng, từ XML hóa đơn giả tới tệp CSV tải xuống. Cờ MST bên mua khác, nguồn XML hỏng, và xóa khi đang đọc được kiểm; luồng không gọi mạng.
- Mục 22: bản thử lõi đối chiếu từ bảng cân đối phát sinh xuất bởi mô-đun Nhật ký. Bắt buộc bảng phân loại được duyệt; kiểm số dư lăn kỳ, dựa trên tính chất đã khai, và cân tài sản/nguồn vốn. Không tự phân loại hoặc chuẩn hóa thành BCTC pháp định; chưa có giao diện.
- Windows đã kết nối nhưng phiên HTKK đang dùng công ty thật. Không mở hồ sơ và chưa chạy xuất/nhập XML trên máy đó. Trước hết cần môi trường Windows thử tách riêng, không tự thay đổi cấu hình máy người dùng.

## Kỳ khai 01/GTGT: giữ riêng bốn ca

Bộ kiểm soát nội bộ thử TT80 tháng, TT80 quý, TT89 tháng và TT89 quý: giữ riêng kỳ trong đầu ra, chỉ cộng hóa đơn trong biên đúng, chặn ngày đầu kỳ kế tiếp. Đây không phải kiểm hồ sơ pháp định; mẫu và loại kỳ do người dùng xác nhận, không tự suy chỉ vì doanh nghiệp mới. [Thông tư 89 và đính chính](https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160), [thông báo HTKK 5.8.4](https://www.gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/e21c90b4-6b2e-4cde-b110-2e73e6532aaa). Ngày phát hành chức năng không quyết định mẫu áp dụng cho mọi hồ sơ cũ hoặc bổ sung. Danh mục HTKK có nhiều XSD TT80; không chọn phiên bản XSD theo số hậu tố một cách tự động.

Kiểm độc lập danh mục biểu mẫu lấy từ bộ cài chính thức HTKK 5.8.6: mẫu 01/GTGT TT80 có mã tờ khai **842**, phiên bản XML **2.8.3** cho mục đối chiếu đã xác định; 01/GTGT TT89 có mã **2032**, phiên bản XML **3.0.9**. Hậu tố tên tệp XSD không phải mã tờ khai. Hai mục có cùng dạng lựa chọn kỳ; không suy điều kiện tháng/quý hoặc hiệu lực khi quyết toán/bổ sung chỉ từ danh mục phần mềm. Các giá trị này dùng để chỉnh ca tổng hợp, không sao chép hồ sơ công ty hay khẳng định XML do web tạo đã nhập được.

[Khoản 1 Điều 100, bản ký](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/89-btc.signed.pdf#page=199) dùng mẫu trước thời điểm có hiệu lực cho kỳ tính thuế trước 01/07/2026, không chọn mẫu chỉ theo ngày hiện tại. Kiểm cấu trúc đã tách 4 mẫu tổng hợp: TT80 tháng 6 / quý II, TT89 tháng 10 / quý IV. Danh mục cài đặt và văn bản quy phạm không đồng nhất về phạm vi hiển thị trong giai đoạn chuyển tiếp tháng 7–9/quý III; không đoán cách HTKK xử lý giai đoạn này hoặc hồ sơ bổ sung từ XSD. Trình XSD chặn kiểu kỳ không hợp lệ nhưng chấp nhận chuỗi ngày không tồn tại; chức năng vẫn cần kiểm ngày độc lập.
