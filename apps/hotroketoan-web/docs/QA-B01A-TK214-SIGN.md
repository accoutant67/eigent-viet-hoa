# B01a-DNN: sai dấu hao mòn vẫn có thể làm bảng cân

Phạm vi: mẫu B01a-DNN TT133 từ HTKK 5.8.6, sheet `01`. [Phụ lục 2 TT133, Công báo tr. 17](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=16)
quy định [151] là số dư Nợ TK 211; [152] là số dư Có TK 2141/2142/2143, trình bày âm.
Mẫu gốc có C58/N58 mang nhãn/mã [152], W58/R58 là số đầu/cuối năm, W56/R56 cộng hàng 57 và 58.
Không áp dụng tới TK 2147 và mẫu biểu khác.

Đối chứng giả: [151] 150 → 200 triệu trừ [152] 20 → 30 triệu cho giá trị còn lại 130 → 170 triệu.
Nếu vừa giảm [151] còn 110 → 140 vừa đổi [152] thành +20 → +30 thì [150] và cả 22 phép kiểm tổng cũ vẫn khớp.
Kiểm mới ghi đúng ô W58/R58 dương, không tự đổi dấu, không mở tải từ lượt lỗi; số 0 nhập rõ vẫn hợp lệ.
Đây là kiểm dấu, chưa đối chiếu số dư chi tiết TK 214 với sổ. Không ghi BCTC hay xuất XML.

Chạy `python tests/qa-b01a-331-browser.py <dist> <mẫu-gốc.xls> <chromium>`: 23 ca trình duyệt, 9 tệp Excel soát xét/mẫu đã mở lại; chặn ca sai và giữ ca âm/0. Không phát hành.
