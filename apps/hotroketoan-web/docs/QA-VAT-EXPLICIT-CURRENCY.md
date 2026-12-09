# 09/12/2026 — Không cộng cột đơn vị tiền khác VND vào bảng GTGT

Căn cứ kỹ thuật: bảng soát xét của web nhận số VND và [01/GTGT TT80, Phụ lục II Công báo, trang PDF 18](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2021/9/34774/37499-1-2021969-97080-2021-tt-btc.pdf#page=18) ghi đơn vị Đồng Việt Nam. Đây là kiểm đơn vị dữ liệu nguồn, không chọn tỷ giá, không tư vấn kê khai ngoại tệ hoặc xác minh tình trạng hóa đơn.

Ca giả: một dòng mua 500.000/50.000 VND và một dòng 20.000/2.000 ghi rõ USD (hoặc EUR) tại cột Tiền tệ/DVTTe, các ô số đều General. Trước sửa, web coi cả hai cùng VND và cho xuất [23]=520.000, [24]=52.000. Không có tổng chung hợp lệ cho hai đơn vị nếu thiếu căn cứ số VND quy đổi. Bản vá chỉ đúng ô Mua!L3 và chặn cả Excel/XML để người dùng đối chiếu nguồn, không bỏ dòng hay tự quy đổi.

Nếu cả hai dòng ghi VND/VNĐ/Đồng Việt Nam thì đối chứng thật sự là [23]=520.000 và [24]=52.000. Trường hợp cũ không có cột hoặc cột để trống vẫn dùng cách xử lý hiện có; không coi đó là đã xác minh đơn vị từ tệp. Cột đơn vị trùng hoặc giá trị mâu thuẫn như VND$ bị giữ. Bên bán [34]=700.000, [35]=70.000, [25] đã xác nhận 50.000 nên [36]=20.000 trên các ca hợp lệ. Đã mở lại XLSX bốn sheet, kiểm ô tiền dạng số, mã 0007 dạng chuỗi và viền.

Tải lại chính bảng Excel soát xét hợp lệ vẫn kết xuất XML nội bộ. Khi thêm cột Tiền tệ=USD vào một dòng Chi tiết mua mà không thay số, cổng chuyển đổi cũ vẫn ra XML; bản vá mới từ chối. Không xuất thử tờ khai HTKK, không thay khung hoặc cổng phát hành.
