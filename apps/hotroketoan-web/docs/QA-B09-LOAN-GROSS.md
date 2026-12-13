# TT133 2025 - đối chứng riêng tiền vay và trả gốc

Mục đích: phát hiện hai khoản tăng/giảm cùng sai nhưng dư nợ và dòng tiền thuần vẫn đúng. Phạm vi mẫu giả: một khoản vay ngân hàng VND TK3411; giải ngân tiền và trả tiền gốc; không lãi, thuê, ngoại tệ, phát hành cổ phần hay giao dịch phi tiền. Không áp đồng nhất chuyển động B09 và dòng tiền B03 với hồ sơ ngoài phạm vi này.

Nguồn BCTC: Công báo TT133, [trang in 19, B01a [316]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=18), [trang in 55, B03 [33], [34]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=54), và [trang in 15, B09-DNN V.11](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15526?format=pdf#page=14). Đã so bản PDF Công báo; kiểm riêng V.11 đúng nhóm ngắn/dài hạn khi làm bộ thật. Tệp XLSX do test tạo ở đây là bảng chỉ tiêu đối chiếu, **không phải mẫu BCTC chuẩn hoặc đầu ra HTKK**.

Đáp án độc lập: dư gốc đầu 100 triệu, giải ngân 40, trả gốc 25, dư cuối 115; B03 [33] +40, [34] −25, [40] +15; tiền đầu 110 và cuối 125 triệu. Nếu cả V.11 và B03 cùng khai 50 tăng và 35 giảm, các số cuối vẫn đúng nhưng bốn ô gross đều phải bị chặn. Kiểm thêm sai dấu, thiếu số 0 có căn cứ, công thức thay giá trị số đã chuẩn hóa và mã dòng trùng. Không suy đặt 0 khi thiếu.

Chạy `python scripts/check-b09-loan-gross.py` (openpyxl), 6 ca được mở lại từ Excel thật. Chưa gắn vào web, chưa đổ mẫu hoặc nhập Windows HTKK.
