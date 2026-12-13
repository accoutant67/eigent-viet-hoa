# Soát nguồn lương TNCN: không xác nhận bảng có dữ liệu bị ẩn
Nghiệp vụ trên trang TNCN là đối chiếu nguồn theo năm, không phải lập 05/QTT-TNCN. Tham chiếu nhận dạng trong danh mục ghim HTKK 5.8.6: TT80 B9 mã 953/XML 2.9.3 có tờ chính và các phụ lục 05-1/05-2/05-3; không dùng mẫu đó ở ca QA này, không đổi công thức hay căn cứ áp dụng.

## Ca tổng 40 triệu
- Hai XLSX giả lập cùng người, khác tháng; dữ liệu sạch 10 triệu thu nhập chịu thuế đã xác minh, thuế khấu trừ 200 nghìn. Tệp thứ hai 30 triệu và 200 nghìn.
- Bản cũ cộng tệp thứ hai khi dòng có số liệu bị ẩn, cột tiền bị ẩn hoặc cả cụm cột cần thiết bị ẩn; Excel tổng sai phạm vi là 40 triệu/400 nghìn, không có nhật ký ngoại lệ.
- Bản sửa giữ nguyên tệp nghi vấn, báo sheet và dòng/cột Excel đầu tiên ở bảng nhật ký; Excel kết quả tạm tính chỉ gồm tệp đã qua rà 10 triệu/200 nghìn. Nếu chỉ có tệp bị giữ, khóa Excel tổng hợp nhưng cho tải nhật ký. Dòng ẩn trống và cột ghi chú không dùng không làm mất số tiền hợp lệ.
- Chromium 390px và openpyxl mở lại tổng/nhật ký; CCCD giả 12 chữ số có số 0 đầu vẫn là văn bản; khung viền giữ nguyên. Không gửi dữ liệu khỏi localhost, không mở hồ sơ thật hay thử nộp/nhập HTKK.
