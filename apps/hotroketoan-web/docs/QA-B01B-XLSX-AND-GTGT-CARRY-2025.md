# 07/12/2026 05:00 ICT — hai đối chứng riêng
Chỉ dữ liệu giả, nhánh chờ duyệt. Không phát hành.

## B01b-DNN: so hai bên TK131 từ Excel
Nguồn [Phụ lục 2 TT133 của Bộ Tài chính](https://vbpq.mof.gov.vn/DKC.FileManagement/FileStorage/File/19990#page=8) quy định tên chỉ tiêu và thứ tự Số cuối năm / Số đầu năm. Dùng 3 tệp Excel xác nhận riêng: sổ chi tiết và tổng số dư gộp riêng Nợ/Có, lịch nghĩa vụ đã đối chiếu, khung đọc nội bộ có đúng mã/nhãn/cột. Các sheet của nguồn nằm trong lược đồ cố định trong script; không tự đoán bố cục HTKK. Đọc khoản phải thu theo thời hạn thu; tiền người mua trả trước theo thời hạn nghĩa vụ cung cấp. Đúng 12 tháng ở ca này vẫn ngắn hạn.
- Openpyxl mở lại Excel kết quả: [131] 28/15 triệu, [211] 20/28 triệu, [412] 6/2 triệu, [422] 4/10 triệu (cuối/đầu). Ba dấu kiểm nguồn khác nhau, ba nguồn gốc giữ nguyên. Chặn đảo bucket dù cùng tổng ở bên Nợ hoặc Có, thiếu ô, ô %/công thức, đảo cột năm và điều khoản chưa có hiệu lực ngày chốt. Không sinh tệp nếu gặp ngoại lệ; không ghi đè tệp đã có.
- `python scripts/qa-b01b-customer-balances.py` thực thi CLI thật bằng ba XLSX giả, đọc lại Excel, kiểm giữ nguyên dữ liệu nhập. Chỉ là soát xét bốn dòng, không điền hoặc xuất cả BCTC, không chạy trên web và chưa kiểm HTKK.

## 01/GTGT TT80 mã 842 / XML 2.8.3
[TT80, khung 01/GTGT](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37499?format=pdf#page=18). Bộ thử chỉ diễn tập lần đầu: tháng 03/2025 chọn nguồn [43] tháng 02/2025, quý I/2025 chọn [43] quý IV/2024. Không nhận chéo kỳ kể cả cùng số tiền. Đổi kỳ hoặc đổi nguồn xóa xác nhận và khóa kết quả cũ; chưa đối chiếu thì ghi rõ, không tự lấy 0. Hồ sơ giả chỉ dùng thao tác xác nhận nguồn thủ công, không đọc hoặc xác thực tờ khai kỳ trước.
- Chromium 390px tải 10 XML giả và đọc độc lập XSD đã ghim, đối chiếu kỳ/số. Ở hai 2025: [36]=6 triệu; [22]=5.999.999 → [40]=1, [43]=0; [22]=6.000.001 → [40]=0, [43]=1. Định dạng kỳ tháng M/03/2025 và quý Q/1/2025 tách riêng. Chọn Excel/XML trước khi xuất; vẫn khóa Excel tháng vì chưa có khung Excel tháng đã kiểm. Không thay trạng thái TT89 hay nhập HTKK Windows.
- Đã mở lại năm Excel quý bằng đúng khung đã ghim, số ô thay đổi đúng danh sách. Lần chạy ban đầu dùng nhầm bản Excel khác và dừng ở dấu kiểm file; thay bằng mẫu đã ghim rồi chạy lại đạt.
