# Soát xét TNDN: không diễn giải tỷ lệ và ngoại tệ thành tiền VND
Luồng /tndn.html: tổng hợp nguồn nội bộ, không tính thuế phải nộp, không thay quyết toán. Danh mục HTKK 5.8.6 (260 mục) nhận dạng 03/TNDN TT80 là N8 mã 892, XML 2.9.4; ca này không lập hoặc xác nhận hồ sơ đó.

- Bản cũ nhận giá trị số 45.000 ở ô D6 có kiểu phần trăm, USD/EUR hoặc ký hiệu $, rồi báo 40.045.000 sau điều chỉnh và 30.045.000 sau lỗ. Đó không phải bằng chứng về VND.
- Bản sửa giữ dòng có định dạng chưa xác minh, ghi đúng ô D6 và mã SO_DINH_DANG. Tổng kế toán sạch vẫn 40.000.000 VND; hai kết quả suy ra để trống. Nếu cùng mã xuất hiện ở một dòng khác, giữ cả nhóm để kiểm, không chọn dòng nhìn có vẻ đúng. Giữ hành vi phát hiện kiểu ngày/giờ trước có.
- Chromium và openpyxl dùng Excel giả lập: bốn ca âm (0.00%, USD, EUR, $), ba ca dương (General, ký hiệu đồng, dấu phần trăm trích dẫn dạng chữ), một ca mã trùng. Kiểm mở lại Excel tổng hợp/nhật ký, khung bảng và mã 0001 dạng văn bản. Không đưa dữ liệu ra ngoài localhost, không xuất XML để nộp, không thử HTKK Windows.
