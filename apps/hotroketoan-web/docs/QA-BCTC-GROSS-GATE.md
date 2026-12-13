# BCTC đúng khung: KQKD không bỏ qua doanh thu và chi phí tự triệt tiêu

Phạm vi là bộ khung Excel giả đã ghim của `/bctc-frame-trial.html`. Kỳ thử 2025, không nộp. Đây không phải chứng nhận bộ ba khung cùng chế độ pháp định.

Đối chứng riêng: [Phụ lục 2 TT133, chỉ tiêu 21](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=35), [chỉ tiêu 22–30](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=36). Phải trình bày riêng doanh thu tài chính và chi phí tài chính, kể cả khi hai khoản triệt tiêu ở tổng. Chỉ tiêu lãi vay là phần chi tiết cần căn cứ riêng; không giả định toàn bộ tài khoản 635 là lãi vay. Mẫu Excel đã ghim có ô D17 [21], D18 [22], D19 [23] và công thức D22 [30]; cấu trúc các chỉ tiêu khác không được đồng nhất với B02-DNN theo TT133.

Ca giả thêm hai điều chỉnh công nợ không dùng tiền, 515 Có 1 đồng và 635 Nợ 1 đồng, cùng kết chuyển riêng vào 911. Sổ vẫn khóa được: [30] 450.000.000, lợi nhuận sau thuế 360.000.000 và tổng tiền không đổi; dự kiến [21] và [22] đều tăng 1. Bản trước trả Excel KQKD trùng từng byte với ca không phát sinh, tức đã bỏ cả hai dòng riêng. Bản sau từ chối bộ khung khi xuất hiện phát sinh KQKD ngoài bốn tài khoản đã đối chiếu, ngay cả nếu số dư cuối đều 0. Không thêm giá trị vào các ô chưa xác minh.

Kiểm lại bằng `CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-frame-trial.py http://127.0.0.1:4860 /private/blank /private/reference`. Dùng 3 khung trắng đã làm sạch và đối chứng tổng hợp; không đưa tệp vào repo. Ca gốc vẫn mở lại được ba Excel trong đúng khung, công thức và định dạng nguyên vẹn. XML khóa; chưa kiểm B09, nhập HTKK, hoặc hồ sơ có thật. Không phát hành.
