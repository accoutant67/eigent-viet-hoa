# Mốc đối chứng B02-DNN gốc, HTKK 5.8.6

Dùng pháp nhân giả cho đối chứng; không dùng lại thông tin được lưu sẵn trong bộ cài. Kết quả này chỉ chốt layout và công thức để triển khai đọc tệp, chưa phải nghiệm thu tính năng.

- Mẫu B02-DNN TT133 nằm trong sheet `01-1` của `_33_b01a_dnn_bctc_232.xls` (SHA-256 `6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783`). B1 là tiêu đề, B2 là TT133, J19 là đơn vị; F3/E4/E5 liên kết với sheet Header cho năm/tên/MST. Không xác thực đầu biểu từ chuỗi bất kỳ hoặc coi giá trị sẵn là mặc định.
- Mã chỉ tiêu ở H22:H37: 01, 02, 10, 11, 20, 21, 22, 23, 24, 30, 31, 32, 40, 50, 51, 60. J là năm nay, K là năm trước. Sáu hàng có công thức bản gốc cùng cột: 24, 26, 31, 34, 35, 37.
- [Thông tư 133 và phụ lục, Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-133-2016-tt-btc-21048/15524.htm). Mã [23] là phần lãi vay nằm trong [22], không trừ hai lần; [51] âm trong bộ thử là ca hoàn nhập có căn cứ giả định, không tự suy từ sổ.

Đáp án độc lập, đơn vị dưới đây là triệu đồng để tiện đọc (trong file thử là VND):

| Kỳ | 01/02/11/21/22/23/24/31/32/51 | 10/20/30/40/50/60 |
|---|---|---|
| Nay | 100 / 4 / 65 / 3 / 2 / 1 / 11 / 0 / 6 / -2 | 96 / 31 / 21 / -6 / 15 / 17 |
| Trước | 80 / 5 / 70 / 0 / 2 / 1 / 4 / 1 / 4 / 0 | 75 / 5 / -1 / -3 / -4 / -4 |

Đối chứng đọc lại trong bộ nhớ 12/12 ô công thức qua BIFF → XLSX, giữ biểu thức và tính lại từ dữ liệu tham chiếu riêng. Chưa nối với nhật ký/sổ chi tiết, chưa có kiểm tra định danh đầu biểu hoặc nhập lại HTKK Windows.

## Đọc cùng bộ B01a đã xác định phạm vi

Trên trang đối chiếu tệp gốc bản nháp, bật **Kiểm công thức B02-DNN** nếu workbook có sheet 01-1. Đọc 16 chỉ tiêu cho hai năm và kiểm 6 công thức mỗi năm. Cột năm, người nộp thuế và MST phải khớp B01a; nếu đầu biểu dùng công thức Header thì đối chiếu cả giá trị gốc và cache, không chạy công thức tải lên. Chỉ chấp nhận đúng công thức tại các ô tổng và số VND nguyên đã lưu tại các ô nhập. Thiếu giá trị lưu, dùng ô ngày, sai bố cục hoặc không có sheet thì dừng. Không bù số để làm khớp báo cáo; nếu các giá trị lưu lệch, xuất Excel soát xét chỉ rõ ô, số so và chênh lệch.

Kiểm thử Chromium 390 px: 15 kịch bản B02 bổ sung sau 37 kịch bản trước; mở lại Excel kết quả để so 16 chỉ tiêu và 12 phép kiểm. Sai 1 đồng ở K37 và trừ lãi vay hai lần cùng [30], [50], [60] vẫn bị phát hiện đúng tại hàng gây sai. File B02 gốc không bị sửa. Sheet kết quả `B02Nguon` và `B02CongThuc` là bằng chứng soát xét, không phải biểu mẫu nộp. Chưa so các chỉ tiêu với sổ/kết chuyển, chưa đối chiếu B09, không dùng cho biến thể TT99 hoặc HTKK Windows.

```sh
python tests/qa-bo-raw-browser.py dist /path/to/checked/htkk-template.xls /path/to/chromium
```

Tệp .xls ở lệnh trên chỉ là khung bộ cài dùng tạo dữ liệu giả, không phải định dạng người dùng được nạp. Ứng dụng nhận .xlsx giữ đúng bố cục; không đưa tệp giả lên web.
