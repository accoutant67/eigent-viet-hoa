# B01a-DNN TT133 [160] – Không bỏ sót giá trị còn lại âm

Phạm vi: rà soát bản XLSX lưu theo khung B01a-DNN HTKK 5.8.6, sheet 01, 2025. Không lập BCTC, không chỉnh số, không tạo XML hay xác nhận nhập HTKK.

[Công báo TT133, B01a [160]–[162]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=17): [160] là giá trị còn lại; [161] theo số dư Nợ TK 217, gồm xử lý tổn thất đối với BĐSĐT nắm giữ chờ tăng giá; [162] theo dư Có TK 2147 với dấu trừ. Bảng kiểm giới hạn ở trường hợp tổng hai số đã lưu cho giá trị còn lại âm, không suy rằng mọi chi tiết hoặc dấu của từng dòng đã khớp sổ.

Đối chứng lập trước mã: BĐSĐT cho thuê đầu năm nguyên giá 60.000.000, hao mòn 20.000.000 → 40.000.000; cuối năm nguyên giá 70.000.000, hao mòn 30.000.000 → 40.000.000. Biến thể ghi hao mòn vượt nguyên giá đúng 1 đồng, cộng bù phần hàng tồn kho để hai tổng tài sản và nguồn vốn vẫn cân (đầu năm 500.000.000, cuối năm 665.000.000). Trường hợp nguyên giá bằng hao mòn phải tiếp tục chấp nhận trong phạm vi kiểm tra này.

Tái hiện từ HEAD `961f8362050569b329cab90a9eaa8cb2de7572ef` với thư viện SheetJS địa phương, khung cài đặt `_33_b01a_dnn_bctc_232.xls` SHA-256 `6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783`. Chạy `python scripts/qa-tt133-b01a-bdsdt160.py <dist> <official-blank.xls> <chromium> --patched` (bỏ cờ khi xác minh bản cũ). Chỉ dữ liệu giả lập; không đưa các tệp kiểm thử vào dist khi phát hành.
