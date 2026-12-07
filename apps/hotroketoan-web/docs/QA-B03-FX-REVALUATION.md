# B03-DNN trực tiếp: đối chiếu riêng chênh lệch tỷ giá [61]
08/12/2026 00:00 ICT · Bản thử PR #6 · không phát hành luồng BCTC này.

Theo [TT133, phần hướng dẫn B03 trực tiếp, mục 2.4.4.4, tr.56](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=55), [61] lấy phần đánh giá lại số dư ngoại tệ cuối kỳ của tiền và tương đương tiền, đối chiếu sổ 111/112/128 (và tài khoản liên quan) với chi tiết 413. Đồng tiền trình bày VND không đủ để suy bằng 0.

Đọc đúng khung 01-2. SoDoiChieuTyGia là một sheet căn cứ tùy chọn cho **năm nay**, số VND nguyên có dấu đã được người rà đối chiếu từ sổ đủ toàn đơn vị (không phải một TK112); cùng kỳ năm dương lịch và MST; kèm mã tài liệu/mã người rà. Có thể nhập số 0 nếu có căn cứ đầy đủ, nhưng không lấy mặc định. So số độc lập với R64, không thay đổi tờ gốc. Không có căn cứ ghi “Chưa đối chứng”; cột năm trước luôn chưa đối chứng [61] trong bản này. Tệp tải là Excel soát xét, không phải hồ sơ HTKK.

- Kiểm tay ban đầu: 120 triệu đầu năm + 75 triệu biến động + 0 đánh giá lại = 195 triệu; ngân hàng một tài khoản chỉ 100→155 triệu (không dùng thay cả đơn vị). Đổi chi đầu tư thêm −1 triệu và bù +1 triệu tại R64 vẫn khớp toàn bộ 13 phép kiểm cũ; bản thử mới trả đúng 1 sai lệch [61] tại R64 ↔ SoDoiChieuTyGia!F2. Ca đúng trả 0, không có căn cứ không so với 0, khác phạm vi/kỳ, ô trống, định dạng % và trùng dòng đều chặn.
- 9 ca Chromium 390px tải Excel/đọc lại bằng openpyxl, một bộ hồ sơ giả không sửa bản gốc, không tải ra ngoài. Chạy `python tests/qa-b03-fx-browser.py dist /path/to/official-blank.xls /path/to/chromium`. Bộ nguyên bản thêm `--baseline`. 5 ca B03 cũ cũng đạt. Chưa xác minh sổ 413 tự động hay đủ bộ BCTC, không thử nhập HTKK Windows.
