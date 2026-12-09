# Đối chiếu tạm nộp TNDN 2025: phạm vi cột phải nhìn thấy
Chỉ kiểm tra bằng chứng trong hai khung Excel nội bộ của web (QuyetToan và ChungTu); không thay luật, công thức hoặc số thuế quyết toán. Danh mục 260 mục HTKK 5.8.6 nhận dạng 03/TNDN TT80, menu N8, mã 892, XML 2.9.4; các khung nhập web không phải mẫu HTKK này.

- Baseline Chromium cho tải kết quả khi cột số tiền chứng từ I, cụm mã/trạng thái/ngày F:H hoặc cột thuế quyết toán E bị ẩn. Khoản 20 triệu trong nguồn không thể coi đã được người dùng xác nhận nếu các cột bắt buộc không nhìn thấy.
- Candidate giữ kết quả và nút tải đóng, dùng tọa độ nguồn chính xác ChungTu!I1, ChungTu!F1, QuyetToan!E1. Cột ẩn hoàn toàn trống ngoài mẫu không ngăn xử lý. Bảo toàn kiểm tra dòng ẩn, năm, loại định dạng số tiền, mã chứng từ trùng và đổi ngày chốt.
- Tải đúng khung có viền từ route localhost, điền số giả lập, đối chứng độc lập khi mở lại XLSX: thuế theo quyết toán 100 triệu, ngưỡng trên UI 80 triệu, số 60 triệu có hiệu lực tại hạn + 20 triệu sau hạn thì tại hạn thiếu 20 triệu; khi cả 80 triệu hợp lệ trước/tại hạn thì không thiếu. File đối chiếu vẫn ghi KHONG-NOP; không dữ liệu thật, không nộp và không thử HTKK Windows.
