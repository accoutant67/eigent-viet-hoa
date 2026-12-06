# Điền 05ĐK-TH từ ba tệp

1. Chọn danh sách công nhân và kết quả NIBOT cùng kỳ. Khóa đối chiếu là CCCD, không phải tên. Xác nhận tập kết quả bao phủ đầy đủ người có MST. Các dòng lỗi, trùng mâu thuẫn hoặc chưa đủ dữ liệu bị giữ lại, không ghi vào mẫu.
2. Chọn đúng mẫu gốc HTKK .xls trống với BK05_DK, Data, HDSD. Chưa hỗ trợ mẫu sang .xlsx hoặc cấu trúc cột đã thay đổi. Không gửi dữ liệu ra ngoài trình duyệt.
3. Ưu tiên cột địa chỉ mới: “Số nhà/đường/ấp, Xã hoặc Phường, Tỉnh hoặc Thành phố”. Đối chiếu cặp xã/phường và tỉnh/thành với mã trong sheet Data. Không tự chuyển địa chỉ cũ chưa có đối chiếu. Thường trú và hiện tại giống nhau theo quy tắc của luồng; nếu nguồn ghi khác nhau, kiểm tra lại trước khi nộp.
4. Ghi số định danh cá nhân dưới dạng văn bản, giữ 0 đầu; cột MST đổi thông tin để trống trong lần đăng ký đầu. Không tự gán quốc tịch nếu người dùng chưa xác nhận và nguồn không ghi.
5. Tải .xls đã điền; CSV chỉ dành cho dòng cần kiểm tra, không nhập HTKK. Chưa kiểm nhập HTKK bản Windows. Các tệp dữ liệu và mẫu người dùng không được đưa vào mã nguồn.
6. Thư viện đọc Excel SheetJS CE 0.20.3 (Apache-2.0) nạp tại cùng nguồn, tái tạo bằng `sh scripts/vendor-mst-sheetjs.sh`. Bản ghi BIFF8 được sửa trong bản sao, không tái tạo workbook từ bảng dữ liệu; giữ các sheet phụ, danh mục, gộp ô và bản ghi validation mẫu.

## Sửa lỗi xuất một nút

- Nhận cả tiêu đề `Ngày, tháng, năm sinh`; dấu phẩy không làm mất cột ngày sinh. Chỉ dành cho người có CCCD Việt Nam; nếu file khai quốc tịch khác thì không ghi vào luồng này.
- Đối chiếu địa chỉ cũ bằng bộ dữ liệu công khai [Dorabot](https://github.com/Dorabot-io/sap-nhap-2025), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), bản `9a89430af417136569bd89010806bb3ebf024041`, từ các nghị quyết công bố tại [Cục Thống kê](https://danhmuchanhchinh.nso.gov.vn/NghiDinh.aspx). Bản dẫn xuất lược bỏ trường không cần và chỉ tự đổi bộ ba tỉnh/huyện/xã cũ khớp chính xác, có một đích chuyển toàn bộ; giữ lại ca chia tách hoặc nhiều đích. Chỉ dùng mã đích đã khớp ngược danh mục trong mẫu HTKK. Không tra cứu địa chỉ cá nhân qua mạng.
- Bấm **Xuất Excel theo mẫu 05ĐK-TH** để tải .xls ngay sau khi mở lại kiểm tra. Dòng còn thiếu hiển thị lý do trong trang, không sinh CSV. Nếu không đủ dữ liệu cho bất kỳ dòng nào thì không tạo file trống.
- Biên dịch lại bộ đối chiếu công khai: `sh scripts/vendor-mst-admin.sh`. Không có dữ liệu lao động, CCCD hay địa chỉ đầy đủ trong tài nguyên triển khai.

## Giao diện rút gọn

- Ba ô tệp và một nút **Lọc và tải Excel (.xls)**. Chọn NIBOT là xác định đây là danh sách người đã có MST của cùng kỳ, không cần tích thêm ô. Kiểm tra các trường bắt buộc và an toàn địa chỉ vẫn chạy nền.
- Nếu có đúng một sheet đặt tên là sheet tổng, dùng sheet đó làm danh sách chính; không lấy dòng lặp từ sheet chi tiết. Nếu có nhiều sheet tổng theo nhiều kỳ, yêu cầu chỉ giữ đúng kỳ. Nếu không có sheet tổng, hợp nhất các sheet có cấu trúc nhận diện được.
- Nếu có dòng chưa điền, lý do nằm trong phần thu gọn; không làm phát sinh file CSV.

- Các dòng chỉ có trạng thái/tổng kết và sheet không nhận diện được trong NIBOT không chặn cả đợt. Tách cảnh báo nguồn khỏi các dòng lao động; CCCD có khả năng trùng mất số 0 đầu chỉ tạm giữ chính dòng đó. Nếu có MST thật nhưng hoàn toàn không xác định được người, báo đúng vị trí trong NIBOT và không điền người chưa đối chiếu chắc. Không áp quy tắc này để coi danh sách tra cứu sai kỳ (không khớp CCCD nào) là kết quả hợp lệ.
