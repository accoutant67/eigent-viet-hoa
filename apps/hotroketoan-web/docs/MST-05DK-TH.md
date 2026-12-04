# Điền 05ĐK-TH từ ba tệp
1. Chọn danh sách công nhân và kết quả NIBOT cùng kỳ. Khóa đối chiếu là CCCD, không phải tên. Xác nhận tập kết quả bao phủ đầy đủ người có MST. Các dòng lỗi, trùng mâu thuẫn hoặc chưa đủ dữ liệu bị giữ lại, không ghi vào mẫu.
2. Chọn đúng mẫu gốc HTKK .xls trống với BK05_DK, Data, HDSD. Chưa hỗ trợ mẫu sang .xlsx hoặc cấu trúc cột đã thay đổi. Không gửi dữ liệu ra ngoài trình duyệt.
3. Ưu tiên cột địa chỉ mới: “Số nhà/đường/ấp, Xã hoặc Phường, Tỉnh hoặc Thành phố”. Đối chiếu cặp xã/phường và tỉnh/thành với mã trong sheet Data. Không tự chuyển địa chỉ cũ chưa có đối chiếu. Thường trú và hiện tại giống nhau theo quy tắc của luồng; nếu nguồn ghi khác nhau, kiểm tra lại trước khi nộp.
4. Ghi số định danh cá nhân dưới dạng văn bản, giữ 0 đầu; cột MST đổi thông tin để trống trong lần đăng ký đầu. Không tự gán quốc tịch nếu người dùng chưa xác nhận và nguồn không ghi.
5. Tải .xls đã điền; CSV chỉ dành cho dòng cần kiểm tra, không nhập HTKK. Chưa kiểm nhập HTKK bản Windows. Các tệp dữ liệu và mẫu người dùng không được đưa vào mã nguồn.
6. Thư viện đọc Excel SheetJS CE 0.20.3 (Apache-2.0) nạp tại cùng nguồn, tái tạo bằng `sh scripts/vendor-mst-sheetjs.sh`. Bản ghi BIFF8 được sửa trong bản sao, không tái tạo workbook từ bảng dữ liệu; giữ các sheet phụ, danh mục, gộp ô và bản ghi validation mẫu.
