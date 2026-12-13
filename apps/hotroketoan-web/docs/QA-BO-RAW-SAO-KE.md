# Một lượt soát B01a, S03a và căn cứ sao kê · 07/12/2026

Bản thử tĩnh trên nhánh review. Đọc trực tiếp hai tệp .xlsx đúng bố cục đã kiểm (B01a-DNN theo sheet 01 của HTKK 5.8.6 và một sheet/trang S03a-DNN TT133) mà không chép lại cột hoặc chạy công thức từ tệp. Tệp thứ ba là một Excel ngân hàng theo khung có sẵn: sao kê, số dư sổ độc lập, khóa ghép do kế toán đối chứng và phạm vi. Chưa nhận trực tiếp Excel sao kê bất kỳ, chưa kiểm toàn bộ BCTC.

- Một năm dương lịch, một đơn vị, một tài khoản ngân hàng VND và một tài khoản sổ chi tiết dưới 112. B01a xác minh MST và ngày chốt; S03a so năm và nhãn đơn vị, không thay chứng minh pháp nhân cho sổ không in MST. Cần xác nhận ba nguồn đầy đủ trong phạm vi.
- Độc lập cộng lại B01a đầu/cuối; không lấy [110] thay số dư một ngân hàng. Riêng tài khoản được kiểm: dư kỳ của sao kê kiểm với phát sinh trên sao kê, dư sổ kiểm với phát sinh trên Nhật ký; so từng số dư và từng tổng thu/chi. Không net một khoản lệch vào khoản khác. Chứng từ mất cân Nợ/Có và bất thường đi vào nơi cần rà.
- Ghép 1–1 bằng mã giao dịch gốc ↔ **số dòng vật lý Excel và số chứng từ nguyên dạng** đã được xác nhận. Không suy tự động từ số tiền, tên hay số thứ tự. Trùng khóa dừng; sai/thiếu khóa, số, ngày hoặc chiều được ghi cùng dòng nguồn. Tên tệp và kết quả chỉ xuất về máy người dùng; không đưa lên GitHub hay máy chủ.
- Đối chứng độc lập: TK11211 và sao kê cùng đầu 100 triệu, thu 70 triệu, hai khoản chi 11 và 4 triệu, cuối 155 triệu. B01a [110] hợp lệ 195 triệu vì trong ví dụ còn tài sản tương đương tiền ngoài tài khoản kiểm. Đổi khóa hai khoản chi cùng ngày: tổng vẫn khớp nhưng báo đúng hai giao dịch lệch. Sổ bắt đầu/kết thúc hơn sao kê 1 đồng, tự cộng vẫn đúng nhưng báo hai chênh dư. Mất khóa ghép giữ cả bên chưa ghép; mã “0007” không biến thành “7”.
- 13 ca native XLSX/Chromium 390 px, 8 báo cáo tải về cùng 1 khung trống mở lại bằng openpyxl. Kiểm các ngoại lệ giữ khóa số 0, ô tiền kiểu ngày, TK/dòng chứng từ, tổng B01a sai 1 nhưng 2 vế cân, thiếu tổng S03a và sai đơn vị. Không gọi mạng ngoài hoặc tự tính lại tệp.
- Chưa tải nhiều trang S03a, báo cáo B02/B03/B09, tài khoản/ngoại tệ khác, kết hợp nhiều dòng, xử lý phí ngoài scope, xác minh nhập HTKK trên Windows, ký/nộp hay tự sửa báo cáo. Trang công khai không đổi.

Nguồn khuôn: [Thông tư 133/2016/TT-BTC, Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-133-2016-tt-btc-21048/15524.htm) và khung trống trong bộ cài HTKK 5.8.6 đã được đối chiếu ở QA-B01A-HTKK-XLSX-READ-ONLY.md. Ca thử chuyển khung cài sạch sang XLSX và thêm dữ liệu giả, không phải file thật đã xuất từ HTKK Windows.

Chạy: `python tests/qa-bo-raw-browser.py DIST MAU-B01A-HTKK-CHINH-THUC-TRONG.xls CHROMIUM` với các tài sản đã có trên nhánh, file trống chuẩn chỉ dùng cục bộ.
