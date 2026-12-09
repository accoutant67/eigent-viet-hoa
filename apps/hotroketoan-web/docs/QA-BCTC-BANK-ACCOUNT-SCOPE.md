# Kiểm BCTC: không rà một sao kê bằng tài khoản tổng hợp 112

Lượt 09/12/2026. Căn cứ tham chiếu: [Thông tư 133/2016/TT-BTC, Công báo, hướng dẫn TK 112 điểm c](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15520?format=pdf#page=8) nêu theo dõi chi tiết theo từng tài khoản ở từng ngân hàng. Bản vá chỉ bảo vệ phạm vi đối chiếu **một tài khoản sao kê đã xác nhận** sẵn có của website; không đổi hạch toán, không đoán mã chi tiết, không cấp chứng nhận báo cáo.

- Ca đỏ: sao kê thiếu dòng thu VND 45.000 hiện diện ở `NhatKy!D5/F5` của TK 1121, số dư giả lần lượt 100.000 → 145.000. Ba phạm vi ghi 112 và sao kê/tổng dùng 100.000 cuối kỳ. Bản trước bỏ qua 1121 vì chỉ ghép tài khoản bằng nhau, báo không sai lệch và xuất “Không có giao dịch”.
- Ca xanh: mã tổng hợp 112 bị giữ trước khi chạy phép kiểm; thông báo chỉ rõ ô F2 hoặc F3 nếu có dòng trống, không có tệp kết quả. Chọn 1121 nhưng vẫn thiếu dòng sao kê thì phát hiện “Thiếu trong sao kê”; chọn đúng mã riêng hợp lệ thì mở lại Excel đối chiếu, số thu 45.000 dạng số, mã 0007 dạng chữ, không nhập khoản 8.000 từ mã ngân hàng khác. Không gửi dữ liệu ra mạng.
- Repro: `python scripts/qa-bctc-bank-account-scope.py <dist> <Chromium> [baseline]`. Hồi quy cũ `scripts/qa-bctc-review-fx.py` bảo toàn bốn chốt ngoại tệ, ô thiếu/ngày và khung Excel. Không chạy trên dữ liệu thật/HTKK.
