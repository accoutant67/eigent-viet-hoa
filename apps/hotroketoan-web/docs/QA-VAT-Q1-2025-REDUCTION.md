# 01/GTGT TT80 quý I/2025 có 8%: soát tổng, không xuất

Nguồn: [Công báo TT80 mẫu 01/GTGT](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2021/9/34774/37499-1-2021969-97080-2021-tt-btc.pdf#page=18); [NĐ180 Điều 1, Điều 2 và Phụ lục IV](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/01/180nd.signed.pdf#page=104). Khoản 6 yêu cầu phụ lục giảm riêng; Mục II cột (3) là doanh thu bán ra chưa GTGT, cột (4) là thuế GTGT được giảm. Không đồng nhất 0%, không chịu thuế, không phải kê khai tính thuế; không xác định điều kiện giảm theo phép chia. Bản thử chỉ áp dụng số giả có nhóm 8%, không có điều chỉnh, hoàn hoặc nhập khẩu, mẫu lần đầu TT80 kỳ Q1/2025. Không áp ra Q2, tháng, TT89 hay kỳ khác.

Đối chứng độc lập: KCT 7m, 0% 20m, 5% 10m thuế 0,5m, 8% 50m thuế 4m, 10% 30m thuế 3m, KKK 3m. Phụ lục phần bán ra 50m, tiền thuế được giảm 1m. Đối chiếu nội bộ [32]/[33] 80m/7m, [27]/[28] 113m/7,5m, [34]/[35] 120m/7,5m; [25] 6m trong [24] 6m, [22] 1m, [36] 1,5m, [40] 500.000. Chuyển 1 đồng giữa hai nhóm giữ [33] bằng nhau vẫn bị chặn. Đây không phải quy tắc làm tròn theo dòng thực tế. Không ghi đè số thuế thực tế.

Chạy `node --test tests/vat-q1-2025-reduction.test.cjs tests/vat-independent-2025.test.cjs tests/vat-tt80-842-demo.test.cjs`. Kiểm Chromium 390px bằng `CHROMIUM_PATH=... python scripts/qa-vat-q1-2025-reduction.py <URL-local>`. Trang không liên kết vào luồng kê khai hiện hữu; không xuất hoặc tạo phụ lục. Khi chỉnh số, xóa kết quả cũ; kiểm 1 đồng sai, bỏ trống, nhập lại đúng, và không gửi dữ liệu ra ngoài. Phải ghim đúng cấu trúc và thử cặp tờ khai/phụ lục trên HTKK trước khi mở xuất. Luồng Excel/XML trước đó giữ nguyên.

### Đối chứng Mục I mua vào
Dựa trên [Phụ lục IV NĐ180/2024, Mục I](https://congbao.chinhphu.vn/tai-ve-van-ban-so-180-2024-nd-cp-43749-54046?format=pdf#page=82), tách giá trị chưa thuế [05] và thuế đầu vào [06] của nhóm giảm thuế. Phiên bản soát xét giả quý I/2025 so hai số này với bảng kê 8% đã được đối chiếu độc lập. Khoản mua 10 triệu × 8% là 800.000 đồng, khoản mua 20 triệu × 10% là 2 triệu đồng. Đổi 800.000 thành 800.001 và điều chỉnh ngược nhóm 10% giữ nguyên [24]/[25] = 2.800.000 nhưng làm sai [06]. Kiểm cả [05] lệch 1 đồng; ô trống không tự thay bằng 0. Khi có số phát sinh, rà điều kiện [06] < [05] được mô tả trong thông báo nâng cấp HTKK 5.7.1 của Cục Thuế (mục phụ lục giảm thuế).

Các ca dùng dữ liệu giả nguyên đồng, không kiểm chỉnh hóa đơn, không xác định quyền khấu trừ từ tỷ lệ và không áp sang kỳ khác. Đây chỉ là đối chiếu cục bộ; chức năng xuất không mở, chưa thử nhập HTKK Windows.

Kiểm lõi: `node --test tests/vat-q1-2025-purchase.test.cjs`. Kiểm giao diện đọc lại từng chỉ tiêu: `python scripts/qa-vat-q1-2025-purchase.py dist /duong-dan/chromium`.
