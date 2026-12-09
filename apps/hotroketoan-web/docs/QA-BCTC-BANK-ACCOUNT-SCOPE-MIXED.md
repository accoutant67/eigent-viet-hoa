# Kiểm BCTC: giữ mã 112 cũ khi bằng chứng không có tài khoản chi tiết

09/12/2026, dữ liệu giả. Đối chiếu [Thông tư 133/2016/TT-BTC, Công báo, hướng dẫn TK 112 điểm c](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15520?format=pdf#page=8) về theo dõi chi tiết từng tài khoản ngân hàng. Đây là chốt phạm vi của công cụ đối chiếu một tài khoản, không phải kết luận người dùng đã hạch toán đúng luật. Giữ nguyên xác nhận phạm vi do người dùng chọn.

- Nếu phạm vi ghi đúng mã 112, và trong nhóm 112 chỉ có dòng đúng 112 (hoặc không có phát sinh), tiếp tục đối chiếu như trước; không gộp bất kỳ tài khoản nào. Mỗi dòng thu/chi vẫn phải có khóa sao kê và khớp 1–1. Giấy xác nhận phạm vi không thay thế bằng chứng chi tiết.
- Nếu phạm vi ghi 112 nhưng có dòng tài khoản chi tiết 112 ở bên Nợ/Có, dừng trước tải kết quả và chỉ rõ ô NKC. Không sửa mã nguồn dữ liệu, không suy đoán tài khoản nào thuộc sao kê. Khi chọn 1121 khớp đúng, không lẫn 1122. 
- Đỏ trên bản công khai cũ: 45.000 VND ở `NhatKy!D5` bị bỏ qua, dù số cuối độc lập phải là 100.000 + 45.000 = 145.000. Sao kê trống/100.000 không phải “Không có giao dịch”. Đỏ trên bản nháp trước: TK112 thuần bị chặn mặc dù cả hai nguồn khớp.
- Xanh: TK112 thuần 45.000 VND khớp (XLSX tải và mở lại), thay sao kê 1 VND vẫn hiện đúng 3 sai lệch; 112 + 1121/1122 trỏ đúng D5/E11; phạm vi chi tiết xuất đúng 45.000 VND, giữ mã 0007 và loại 8.000 của tài khoản khác; thiếu khoản thu của tài khoản đã chọn báo “Thiếu trong sao kê”.
- Chạy `python scripts/qa-bctc-bank-scope-mixed.py <dist> <Chromium> [old_public|old_review]`. Không dùng dữ liệu thật, không chạy HTKK hoặc đánh giá bộ BCTC đã hoàn thiện.
