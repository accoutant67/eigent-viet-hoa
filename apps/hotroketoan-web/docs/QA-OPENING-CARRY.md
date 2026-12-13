# Đối chiếu số dư chuyển năm trước khi lập BCTC

Từ trang BCTC bản thử, mở `/opening-review.html`. So hai Excel độc lập, bảng số dư đã khóa năm trước và bảng mở đầu năm nay, cùng đơn vị/chế độ, hai ngày kề nhau. Đây là bước soát xét nội bộ, không phải quy định trình bày. Tham chiếu quy trình mở/khóa sổ: [Luật Kế toán 88/2015/QH13](https://vanban.chinhphu.vn/default.aspx?docid=183198&lang=vi&pageid=27160) và `BOT-BCTC.md`. Chế độ là phạm vi đã duyệt, không phải kết luận tự động về hiệu lực. Không xử lý thay đổi chế độ, hồi tố, đổi tài khoản/đối tượng; không tự ghi sổ, điền BCTC hoặc chứng minh hai nguồn thực sự đủ nếu cả hai bỏ sót giống nhau.

**Đáp án độc lập** (30/09 → 01/10): 131 KH-0001 Nợ 100, KH-0002 Nợ 50; 331 NCC-0001 Có 150. Nếu đầu năm chuyển 1 đồng giữa hai khách, cả hai bảng vẫn cân 150, nhưng chênh theo khóa lần lượt −1/+1. Nếu đồng thời tăng Nợ/Có 1 ở một khóa, số thuần không đổi nhưng phải báo riêng cả hai vế. Dòng thiếu ở một nguồn bị chặn, không tự coi là 0.

**Kiểm thực tế trên tệp giả:** 5 unit đạt; Chromium 390 px mở lại hai Excel xuất từ trình duyệt, xác minh 2 sheet, mã đối tượng và sai lệch −1/+1; nhập thiếu mã khóa tải ngay cả khi số tổng cân. Đổi tệp hủy xác nhận; không request ngoài, không lỗi JS. Hồi quy nền sạch: 682 + 4 + 2 đạt, hai ca tùy điều kiện bỏ qua, ba phân hệ đã chấp nhận không đổi. Không phát hành.

```sh
# Nạp bản SheetJS ghim v0.20.3 nếu máy chưa có.
sh scripts/vendor-mst-sheetjs.sh
node --test tests/opening-review.test.cjs
python -m http.server 4793 --bind 127.0.0.1 --directory dist
# Terminal khác, cần playwright và openpyxl.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-opening-review-browser.py http://127.0.0.1:4793
```
