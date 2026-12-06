# Đối chiếu tài sản hữu hình trước khi lập BCTC

Liên kết từ BCTC tới /asset-year.html trong nhánh ứng viên. Đây là soát xét hai nguồn Excel đã phân loại, không thay B01/B09, không phân loại chứng từ, không ghi sổ, không phát hành. Tham chiếu trình bày nguyên giá, hao mòn lũy kế và giá trị còn lại: [TT133, Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-133-2016-tt-btc-21048/15524.htm). Phạm vi test nội bộ là năm 2025, hai tài sản giả. Không xác định chế độ áp dụng cho doanh nghiệp thực từ tính năng này.

Nguồn 1 ghi nguyên giá và hao mòn đầu năm, nguyên giá tăng/giảm, khấu hao năm và hao mòn giảm đã duyệt. Nguồn 2 ghi riêng nguyên giá và hao mòn cuối năm. Chốt cùng mã đơn vị/năm, mỗi file một mã nguồn, khác nhau giữa hai file; mã khác không tự chứng minh nguồn độc lập nên người dùng phải xác nhận. Hai nguồn chỉ dán giá trị, không thay thiếu bằng số 0. Hao mòn nhập dương riêng; giá trị còn lại = nguyên giá cuối trừ hao mòn cuối. Trường hợp chuyển nhóm, đánh giá lại và hợp nhất không nằm trong phạm vi này.

Đối chứng tay: A có 100+40−20=120 nguyên giá, 30+15−8=37 hao mòn, còn lại 83. B có 200−50=150 nguyên giá, 100+25−30=95 hao mòn, còn lại 55. Tổng 270/132/138; thay 120/150 bằng 121/149 không đổi tổng nhưng cả hai mã đều sai. Tệp output khi khớp có ba sheet gồm số từng tài sản, dòng của hai nguồn, phạm vi và tổng. Mã thiếu hoặc lệch chặn xuất; cả sổ cuối năm chứa công thức và đơn vị/năm sai cũng bị từ chối.

Kiểm lại với `node --test tests/asset-year.test.cjs` và `python scripts/qa-asset-year-browser.py <loopback URL> <chromium>`. Chạy từ nhánh sạch với SheetJS theo hướng dẫn dự án. Bộ kiểm đọc lại Excel thật, không gọi tệp này là biểu kế toán pháp định hay tệp nhập HTKK.
