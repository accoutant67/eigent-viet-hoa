# QA ngân hàng: dữ liệu nằm ở dòng ẩn
Nguồn Excel: [Microsoft Support — lọc dữ liệu](https://support.microsoft.com/en-us/excel/get-started/filter-data-in-a-range-or-table-in-excel). AutoFilter ẩn dòng không đạt tiêu chí, không xóa dòng khỏi tệp.
 
- Ở bản trước, hàng 3 ẩn giá trị 900.000 vẫn được cộng vào dòng 2 hiển thị 100.000; một bảng hai bên giống nhau còn có thể báo khớp 1.000.000 dù người dùng chỉ nhìn 100.000.
- Ranh giới an toàn: chặn nguồn Excel một sheet có dòng tiêu đề/dữ liệu ẩn, áp dụng cho hai nguồn đối soát và sao kê kiểm số dư. Không ngầm cộng/bỏ dữ liệu, không xác định kỳ từ trạng thái ẩn. Dòng ẩn thực sự trống và AutoFilter chưa làm ẩn dòng không chặn.
- Đối chứng: cùng dữ liệu khi hiện toàn bộ phải khớp 1.000.000; khi tạo bản riêng chỉ có dòng thực sự thuộc phạm vi, phải khớp 100.000. Mở lại Excel đầu ra và kiểm từng dòng. Quy tắc này chỉ kiểm trạng thái ẩn đã lưu; không bảo đảm đầy đủ dữ liệu ngân hàng, lọc tuỳ chọn của ứng dụng chưa lưu, hay khớp hóa đơn pháp lý.
