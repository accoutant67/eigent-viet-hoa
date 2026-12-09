# Đọc trực tiếp Excel B01a-DNN giữ bố cục HTKK

## Nguồn và biến thể cố định

- [TT133/2016/TT-BTC, Công báo 1103–1104, Phụ lục 2 trang 83–84](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf). Đây là bằng chứng tên/mã mẫu, nội dung và phép đối chiếu, không tự suy chế độ của doanh nghiệp hoặc thay thế kiểm quy định theo kỳ. B01a chỉ cho doanh nghiệp đáp ứng giả định hoạt động liên tục; B01b/DNNKLT khác. B01a [200] là tổng tài sản, [300] nợ phải trả, [400] vốn chủ, [500] tổng nguồn vốn, [110] tổng tiền và các khoản tương đương tiền.
- Đối chiếu mẫu cài HTKK 5.8.6 `_33_b01a_dnn_bctc_232.xls`, SHA-256 `6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783`; sheet 01. Chỉ nhận bản sao XLSX giữ nguyên bố cục có B1/B2/E5, T36, N37/R37/W37 và chuỗi mã N40:N87 đúng từng hàng; không suy ra theo tên tệp. Mẫu `.xls1` có dòng tiêu đề/đơn vị khác; không hỗ trợ. Các tệp mẫu có tên/mã chỗ giữ chỗ và thiếu ngày đều bị chặn.
- Đối chiếu MST và ngày chốt nhập độc lập với G8/J3. Nếu G7/G8/J3 là công thức HTKK đã lưu, chỉ nhận đúng biểu thức xác định và đối chiếu lại dữ liệu tĩnh của sheet Header C3, C2:L2/N2:P2 hoặc V33. Không chạy công thức; chặn Header thiếu, bộ nhớ sai, hoặc biểu thức không được xác minh.
- Đọc số nguyên VND đã lưu ở R/W, bắt buộc có giá trị. Tổng có thể là số tĩnh hoặc bộ nhớ công thức cộng cột đúng bố cục. So từng số lưu với ô thành phần, không định nghĩa số 0 cho ô trống, không đọc kiểu ngày hoặc số ngoài 15 chữ số, không chạy công thức của Excel. Xuất tệp soát xét riêng kèm đường dẫn worksheet XML, code và các tọa độ.

## Kiểm thử không chứa dữ liệu thật

Trên Chromium 390 px kiểm 14 trường hợp bằng các bản XLSX thử dựng lại đúng lưới từ mẫu cài (biên dịch từ BIFF sang OOXML ở máy thử, không phải mẫu kết xuất native do HTKK Windows chạy). Hai lần tải thật được mở lại bằng openpyxl. B01a [200]/[500] 500.000.000 đầu năm, 600.000.000 cuối năm; [110] 120.000.000/130.000.000. Kiểm 22 phép. Ca đẩy đồng thời [200] và [500] lên 1 đồng giữ hai vế cân nhưng hai phép kiểm thành phần phát hiện lệch. Chặn công thức sai, thiếu cache, lạc mã, mã trùng, nhầm mẫu, đơn vị nghìn đồng, metadata sai kỳ, MST không khớp Header/điền xác nhận, ngày trong ô tiền và tệp .xls. Không ghi đè nguồn, không có tải lên hoặc request ra ngoài.

`python tests/qa-b01a-htkk-reader.py /abs/stage /abs/_33_b01a_dnn_bctc_232.xls /tmp/chromium`

## Tích hợp an toàn

Tệp triển khai chỉ có 3 tệp mới: `kiem-b01a-htkk.html`, `kiem-b01a-htkk-ui.js`, `b01a-htkk-xlsx.js`. Phụ thuộc công cụ sẵn có `vat-input.js`, `mst-vendor/xlsx.full.min.js`, `xlsx-workflow.js`, CSS chung. Nhãn nút/link phải ghi rõ “Kiểm B01a từ Excel HTKK”, không làm thay trang kiểm kết hợp với nhật ký/sao kê.

B01a [110] không phải số dư một ngân hàng. Không nối vào soát xét tiền gửi theo tài khoản/tờ sao kê khi chưa có chi tiết TK112 độc lập và xác nhận phạm vi. Không kiểm B02/B03/B09, không khẳng định đủ bộ pháp định, không mở .xls, không xác nhận bản native xuất HTKK Windows hoặc nhập HTKK/DVC. Không công khai mẫu cài hoặc các bản thử.
