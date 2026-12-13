# 07/12/2026 12:30 ICT — XDCB dở dang và thứ tự dòng nhập xuất

## TT133 FY2025: B09-DNN V.7 → B01a-DNN [170]

- [Công báo 1103–1104, hướng dẫn lập và mẫu B01a-DNN](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf): [170] là dư Nợ TK 241, [160] là bất động sản đầu tư của chính mẫu hoạt động liên tục này. B01b [240] là mã khác. Không dùng khung không hoạt động liên tục. [Công báo 1105–1106, thuyết minh B09-DNN V.7](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15526-1-1332016tt-btc15583pdf): tách mua sắm, XDCB, sửa chữa lớn. [Công báo 1101–1102, TK 241](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15522-1-1332016tt-btc15579pdf): tương ứng 2411, 2412, 2413.
- [HTKK của cơ quan thuế](https://www.gdt.gov.vn/wps/portal/home/hotrokekhai): đọc đúng Excel mẫu 5.8.6 `_33_b01a_dnn_bctc_232.xls`, sheet `01`; C62/N62 XDCB [170], C59/N59 bất động sản đầu tư [160]. Kiểm byte SHA-256 và ô bằng `node scripts/qa-htkk-586-cip-frame.cjs /path/to/original.xls`. Đây là mẫu từ bộ cài, không phải Excel/XML xuất từ Windows.
- Đáp án giả lập cố định tính riêng: TK 2411 đầu 20 triệu + tăng 10 − bàn giao đủ 30 = 0; TK 2412 đầu 80 + tăng 70 − bàn giao 50 = 100; TK 2413 đầu 0 + tăng 12, chưa bàn giao = 12. Chỉ tiêu [170] đúng **112/100 triệu** cuối/đầu năm. Nếu đổi 5 triệu bàn giao giữa hai dự án, tổng vẫn đúng nhưng biên bản của từng dự án không khớp, phải chặn.
- `python scripts/qa-b09-cip.py`: 10/10 native XLSX; kiểm hai kỳ, mã [160] sai, sai nhóm dù tổng đúng, hoán đổi bàn giao giữa dự án, số đầu kỳ lệch một đồng, thiếu/trùng biên bản xác nhận, sai TK, số dư không nối, bàn giao hết mà còn dư. Đầu ra mở lại để xác nhận kiểu số và dấu vết.
- Chỉ kiểm tình huống riêng, đã duyệt, VND, không điều chỉnh khác ngoài tăng và bàn giao theo sổ; không suy quy tắc quyết toán, chi phí đủ điều kiện, thanh lý, chênh tỷ giá hoặc tự ghi sổ. Chưa nối cổng web, chưa xuất XML hoặc nhập HTKK Windows.

## Kho: minh bạch giả định khi không có giờ giao dịch

Các giao dịch cùng ngày dùng thứ tự dòng nguồn. Không tự kéo nhập lên trước xuất vì như vậy có thể che tồn âm. Quy tắc đã ghi trong mục trợ giúp bản phát hành; ứng viên đưa lời nhắc ra cạnh ô chọn tệp và ghi vào sheet `PhamVi` của Excel. Không thay thứ tự tính hoặc số liệu.

Đối chứng độc lập SheetJS, sau đó Chromium 390 px và đọc lại Excel thật bằng openpyxl: SKU 0042 tồn đầu 2 kg, kiểm kê 3 kg, cùng ngày nhập 3 và xuất 2,5. Nhập trước cho tồn 2,5, chênh −0,5; xuất trước giữ mã để rà ở dòng 2, ô tồn tính và chênh để trống, không ra 0. SKU 0005 độc lập luôn khớp 11 kg. Hai ca mỗi bản, ứng viên có lời nhắc trong XLSX; bản đối chiếu phát hành với ba tệp chính byte-for-byte trùng web. `python scripts/qa-inventory-source-order-browser.py /path/to/chromium dist`. 4 unit kho đạt, 1 DOM tùy chọn bỏ qua; không có lỗi tính mới.

Hồi quy bảo toàn: 682 đạt/1 tùy chọn bỏ qua; BCTC năm 6 đạt/1 bỏ qua; VAT 2 đạt; 38/38 kịch bản ánh xạ, chưa phải 38 mục nghiệm thu. Chưa phát hành.
