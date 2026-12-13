# Đối chiếu khấu hao tháng trước BCTC

Ứng viên nội bộ ở `/depreciation.html`, nối từ BCTC. Nhận hai Excel độc lập: danh mục với cơ sở, tháng bắt đầu, thời gian đã duyệt; và ba số của sổ là lũy kế đầu, khấu hao tháng, lũy kế cuối. Cùng mã đơn vị/kỳ trên từng dòng. Không tự chọn ngày, nguyên giá, khung thời gian, ngưỡng ghi nhận, tài khoản hoặc tính chi phí được trừ. Công thức ở đây là quy ước **đối chiếu** theo tháng tròn với cơ sở và thời gian không đổi, không áp cho tăng giảm giữa tháng, thanh lý, nâng cấp, đổi cách làm tròn hoặc điều chỉnh hồi tố. Tham chiếu nghiệp vụ, không dùng làm bộ quy tắc pháp định: [VBHN số 12/VBHN-BTC](https://vanban.chinhphu.vn/?classid=0&docid=214748&pageid=27160), [công bố hiệu lực QĐ 1760/QĐ-BTC](https://vanban.chinhphu.vn/?classid=0&docid=218751&pageid=27160).

Đáp án giấy độc lập: cơ sở 100, ba tháng từ tháng 02, lịch 33, 33, 34; tháng 03 mở 33 và cuối 66; tháng 04 mở 66 và cuối 100; tài sản đã đủ 90 không trích tiếp, tài sản chưa đến kỳ giữ số 0. Hai tài sản cùng lịch, nếu sổ ghi 34 và 32 thay vì 33 và 33, tổng vẫn 66 nhưng có hai sai lệch +1/−1. So từng mã trước khi cộng; kiểm đầu + phát sinh = cuối với nguồn sổ và từ chối phạm vi sai, thiếu số, mã trùng/lạc. Dùng số nguyên chính xác; kết quả không sửa sổ và không điền vào biểu thuế/BCTC.

## Bằng chứng

- 5/5 unit, gồm trần lũy kế/tháng cuối bù phần lẻ, số 18 chữ số, sai kỳ, thiếu số, sai phương trình sổ, mã trùng/lạc và hai sai lệch bù trừ.
- Chromium 390 px trên nền sạch: ba Excel tải xuống mở bằng openpyxl, xác nhận 2 sheet, dòng tổng, cặp sai lệch +1/−1 và dấu nhận biết dữ liệu giả. Đổi nguồn/kỳ hủy xác nhận và kết quả. Sai kỳ/công thức chặn tải. Không request ngoài hoặc lỗi JS. Lần đầu test tự ghi đè tên tệp nguồn bằng tệp tải và trình duyệt từ chối đọc tệp đã thay; đã sửa tên tệp tải ở script kiểm thử và chạy lại đạt.
- Bộ hồi quy nền cục bộ `qa-operations.cjs`: 682 + 4 + 2 đạt, 2 bỏ qua theo điều kiện kiểm thử cũ; các tệp của ba phân hệ đã chấp nhận giữ đúng dấu kiểm. Không deploy/merge; chưa kiểm dữ liệu thực, chưa tích hợp nối số thẳng vào BCTC.
- Nạp SheetJS CE dùng cơ chế cài cục bộ chung `sh scripts/vendor-mst-sheetjs.sh` trước khi chạy trang. Bản kiểm dùng v0.20.3 đã kiểm SHA-256 theo script; không gọi CDN trong trình duyệt, không đưa thư viện vào bản vá.

```sh
node --test tests/depreciation-review.test.cjs
python -m http.server 4792 --bind 127.0.0.1 --directory dist
# Lệnh sau chạy ở terminal khác; cần playwright và openpyxl.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-depreciation-download.py http://127.0.0.1:4792
```
