# Kiểm tra định dạng số kế thừa ở Đối soát ngân hàng

Tất cả sổ, mã và tiền trong ca kiểm là giả lập. Phạm vi là công cụ đối soát VND; không quy đổi tỷ giá, không xác nhận chứng từ hay số dư pháp định.

## Ca trước/sau trên Chromium

1. Đặt một định dạng số có nhãn ngoại tệ ở cột C, không đặt định dạng riêng ở ô C2. Ở sao kê, C2 lưu 2.970.400 và hiển thị MXN; bảng đối soát bản trước vẫn tạo “Khớp 1–1” như số VND. Bản vá giữ tệp và nêu ô C2.
2. Đặt JPY sẵn ở dòng 2 của bảng công nợ; đặt EUR sẵn ở dòng 2 của bảng kiểm số dư. Cả hai bị giữ thay vì được coi là VND. Ca định dạng phần trăm hoặc hiển thị theo nghìn cũng bị giữ. Không coi định dạng là thông tin để tự quy đổi.
3. Cột VND thật, ô VND tường minh ghi đè cột, hoặc dòng VND tường minh ghi đè cột đều hợp lệ. Ba tệp tải lại khớp hai cặp giao dịch, tổng hai phía là 6.000.000 VND, và giữ nguyên mã có số 0 đầu. Số dư VND hợp lệ tính lại 4.040.800 VND.

LibreOffice Calc hiển thị đúng nhãn EUR trong một tệp đối chứng riêng có định dạng ở cột và không có định dạng ở ô. Thứ tự đọc để rà số tiền: ô định dạng tường minh, rồi dòng định dạng tường minh, rồi cột. Không chọn im lặng nếu nhiều mặc định xung đột. Chỉ luồng ngân hàng yêu cầu đọc định dạng số kế thừa từ bộ đọc bảng tính dùng chung.

## Hồi quy riêng

- 01/GTGT: 6 ca tháng/quý và mở lại 3 tệp Excel. Tiền nhập khẩu 4.000.000 và thuế 400.000 là phần nằm trong tổng mua 10.000.000 và thuế 1.000.000; đổi riêng dòng nhập khẩu thì chỉ tiêu chi tiết và tổng liên quan đổi. Cùng số hóa đơn của hai bên bán không bị gộp. Trùng cùng bên bán/ký hiệu hoặc ngày ngoài kỳ bị giữ.
- Tuổi nợ: 5 ca và mở lại 2 tệp Excel; ghép theo mã hóa đơn được khai, không theo thứ tự hoặc số tiền giống nhau.
- Đây là bằng chứng kiểm tệp và phép tính trong phạm vi trên; không phải thử nhập HTKK/VNPT trên Windows.
