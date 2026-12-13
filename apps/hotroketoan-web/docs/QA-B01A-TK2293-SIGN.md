# B01a-DNN: chặn ghi dương dự phòng phải thu khó đòi [136]

Phạm vi: công cụ soát xét B01a-DNN theo TT133, Excel lưu từ mẫu bộ cài HTKK 5.8.6
`_33_b01a_dnn_bctc_232.xls` (SHA-256 `6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783`).
Không áp dụng cho B01b, TT99, hoặc biểu khác. [Phụ lục 2 TT133, Công báo trang 16](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=15)
quy định lấy số dư Có TK 2293 và trình bày âm. Cột N tại dòng 52 mang mã 136;
C52 là nhãn gốc, W52 và R52 là đầu/cuối năm.

Đối chứng độc lập, triệu đồng: ghi đúng [131] 55/70, [136] −5/−10 thì [130] 50/60.
Ghi [131] 45/50 và [136] +5/+10 vẫn ra [130] 50/60, tài sản 170/255,
vốn 170/255 và khớp 22 kiểm tổng. Phép kiểm mới chỉ đúng W52/R52 ghi dương,
không tự sửa dấu. Số 0 ghi rõ vẫn hợp lệ; giá trị thiếu không được đổi thành 0.
Kiểm dấu không xác nhận số dư dự phòng chính xác: cần sổ TK 2293 đã rà để đối chiếu số tiền.
Khi sai dấu, không tải báo cáo soát xét của lượt đó. Tệp đầu vào không bị đổi.

Kiểm thử Chromium dùng mẫu nguyên bản làm khung, chỉ số giả. Có ca hai ô sai, chỉ đầu năm sai,
chỉ cuối năm sai, âm hợp lệ và 0 hợp lệ. Ca âm và ca 0 tải và mở lại Excel soát xét.
Không kết xuất BCTC, không sinh XML, không thử hoạt động trên HTKK Windows.
Bản nháp, chưa phát hành. Không thay đổi Đăng ký MST, Soạn văn bản hoặc BHXH.

`python tests/qa-b01a-331-browser.py <dist> <mẫu-gốc.xls> <chromium>`
