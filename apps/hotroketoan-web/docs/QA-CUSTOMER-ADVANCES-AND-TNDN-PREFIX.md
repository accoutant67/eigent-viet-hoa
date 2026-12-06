# 07/12/2026 04:30 ICT — kiểm độc lập B01b và dòng nguồn TNDN
Chỉ số liệu giả, nhánh chờ duyệt, không phát hành.

## B01b-DNN: [412] và [422] (TT133, năm dương lịch 2025)
[Công báo TT133, trang 29](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=28) và [trang 31](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=30): đối chiếu số dư Có chi tiết TK131 của khoản khách trả trước với nghĩa vụ giao hàng/cung cấp dịch vụ còn lại. Không phân loại theo ngày thu tiền, không bù trừ số dư Nợ, không đưa doanh thu chưa thực hiện vào hai mã này. Với chu kỳ đã xác nhận không quá 12 tháng, đúng ngày kỷ niệm 12 tháng là ngắn, trễ một ngày là dài.
- Hai ảnh chụp cùng phạm vi và ba nguồn xác nhận riêng: số dư Có theo nghĩa vụ, điều khoản có bằng chứng hiệu lực tại ngày chốt, bảng chỉ tiêu. Việc duyệt có thể thực hiện sau ngày chốt, nhưng điều khoản mới không được áp ngược.
- Đáp án độc lập [412]/[422]: đầu năm 2/10 triệu; cuối năm 6/4 triệu. Đảo 4/6 hoặc dồn 10/0 bị giữ lại dù tổng 10 triệu không đổi. Bỏ ô khác với số 0 đã xác nhận; thiếu nguồn hoặc nhầm TK3387 bị từ chối.
- Đây chỉ là kiểm soát hai chỉ tiêu, không tự nhận dạng điều khoản, không tạo hay chứng nhận cả bộ BCTC, chưa nối đường xuất và chưa kiểm HTKK Windows.

## Soát xét TNDN: tránh bỏ dòng trước tiêu đề
Phát hiện ở cả ứng viên và mã đang phục vụ /tndn, kiểm lại trên Chromium 390px bằng đúng HTML và phiên bản tài nguyên tải từ bản công khai. Excel giả có 20 triệu doanh thu đặt trước tiêu đề. Bản đang phục vụ bỏ dòng, báo 0 cần rà, ghi doanh thu 100 triệu và chênh lệch sau điều chỉnh 45 triệu, sau lỗ 35 triệu.
- Ứng viên liệt kê dòng 2 cần rà, giữ 100 triệu là tổng tạm, để trống hai chênh lệch trong Excel đã tải; nhật ký Excel chỉ đúng số dòng. Chuyển chính dòng đó xuống sau tiêu đề: 0 cần rà, 120 triệu doanh thu, 65 triệu sau điều chỉnh và 55 triệu sau lỗ. Cho phép hàng trống và tối đa một tiêu đề mô tả dạng chữ đơn trước đầu cột.
- Mở lại XLSX bằng openpyxl; bộ browser hồi quy gồm thiếu điều chỉnh, dữ liệu lỗi, trùng và sửa lại. Không tính thuế pháp định, không tạo tờ khai.
- Chạy: `node --test tests/tt133-b01b-{ar-maturity,customer-advance}-check.test.cjs tests/tndn-prefix-rows.test.cjs`; phục vụ dist qua localhost, `CHROMIUM_PATH=… python scripts/qa-tndn-prefix-rows.py http://127.0.0.1:8430 candidate`.
