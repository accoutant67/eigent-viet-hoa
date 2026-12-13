# B01a-DNN TT133: đối chiếu riêng hai bên công nợ phải thu

Phạm vi: B01a-DNN theo TT133 trong bộ cài HTKK 5.8.6, sheet `01`: [131] W47/R47
và [312] W70/R70. [Phụ lục 2, Công báo trang 15](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=14)
quy định [131] là tổng dư Nợ chi tiết TK 131; [trang 19](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=18)
quy định [312] lấy dư Có chi tiết theo từng khách hàng và không gồm doanh thu nhận trước.
Không áp dụng cho B01b, chế độ khác, báo cáo hợp nhất, hoặc kỳ không phải năm dương lịch.

Người dùng bật phần TK 131 khi có bộ sổ đã rà cả hai thời điểm, cùng MST, kỳ, TT133 và VND.
Sheet căn cứ SoDoiChieu131 gồm một dòng mỗi khách, mã khách dạng chữ, bốn dư nguyên không âm,
mã tra sổ và người rà. Thiếu số không phải 0. Không tự bù trừ giữa các khách.
Trùng mã, thiếu nguồn, hai bên dư đồng thời cùng một thời điểm là ngoài phạm vi; cần rà bảng chi tiết.
Được đổi bên giữa đầu năm và cuối năm. Không dùng tiền ngân hàng để suy số dư TK 131.
Không bật thì nêu chưa đối chiếu. Không sửa báo cáo gốc.

Ca độc lập: đầu năm A dư Nợ 60 triệu, B dư Có 22 triệu; cuối năm A dư Có 30 triệu,
B dư Nợ 90 triệu. Nếu bù sai thì [131] còn 38/60 triệu, [312] về 0. Cả 22 phép cộng vẫn khớp,
nhưng bốn ô lệch −22/−22 triệu đầu năm và −30/−30 triệu cuối năm.
Excel soát xét ghi ô gốc và sheet truy nguồn riêng. Không tạo báo cáo pháp định/hạch toán/XML.

`python tests/qa-b01a-331-browser.py <dist> <mẫu-gốc.xls> <chromium>` kiểm bản đúng, bù sai,
không bật, thiếu sheet, sheet ẩn, mã trùng, dư thiếu, sai kỳ và tải mẫu tiêu đề.
Các ca TK 331 và kiểm dấu cũ tiếp tục chạy. Chỉ dùng số liệu giả; chưa phát hành.
