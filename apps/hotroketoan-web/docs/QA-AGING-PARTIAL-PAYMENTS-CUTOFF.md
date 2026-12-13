# Kiểm tuổi nợ: trả từng phần, giá trị lớn và đổi ngày chốt

Kiểm độc lập 07/12/2026 với XLSX tổng hợp, phát lại logic trình duyệt và bộ đọc/ghi bản công khai đã ghim trong môi trường DOM mô phỏng; đọc lại workbook bằng SheetJS. Đây **không phải** điều khiển giao diện Chromium hoặc test dữ liệu thật.

Ảnh chụp logic công khai: HTML Git blob `141299f6dc929ebef62d824647218dac3751108c`; engine bản `aging-trace-20261206` blob `73a12f86b970a8ffaa63977d0cef966827dee413`; giao diện `aging-literal-keys-r1` blob `01cf6ef44f7c0bff827eff8802dcf98039200382`. Cùng ca thử trên bản ứng viên.

- Hai hóa đơn 001 và 002, mỗi hóa đơn 900.000.000.000.000 đồng. Hóa đơn 001 thu 600.000.000.000.000 đồng ngày 30/03 và thu 300.000.000.000.000 đồng ngày 31/03. Khoản thu thêm 1 đồng rơi vào 01/04; hóa đơn 003 giá 700 đồng cũng chưa thuộc thời điểm chốt 31/03.
- Chốt 31/03: hóa đơn 001 trả đủ, 002 còn nguyên. Tổng 1.800.000.000.000.000 giữ dạng văn bản để bảo toàn độ chính xác; tiền đã thu và còn nợ 900.000.000.000.000 giữ dạng số. Dòng sau ngày chốt còn nguyên dấu vết nguồn, không tính vào thu đã phân bổ.
- Đổi ngày chốt sang 01/04: chặn vì thừa 1 đồng ở dòng thanh toán 4, xóa khả năng tải kết quả cũ kể cả khi mô phỏng bấm trực tiếp. Trả về 31/03: phép tính chạy lại, đọc được bốn sheet và số đúng như trên.

Không phát hiện khác biệt ở ca này, không thay đổi chức năng tuổi nợ hay công bố phát hành.

## Tái hiện bằng Excel

Cột hóa đơn: `id_cong_no, ma_khach, ngay_ghi_nhan, han_thanh_toan, so_phai_thu`. Dùng mã dạng văn bản:
- 001, KH01, 2026-03-01, 2026-03-30, 900000000000000
- 002, KH01, 2026-03-30, 2026-03-31, 900000000000000
- 003, KH02, 2026-04-01, 2026-04-15, 700

Cột thanh toán: `id_khoan_thu, id_cong_no, ngay_thu, so_da_thu`:
- 005, 001, 2026-03-30, 600000000000000
- 006, 001, 2026-03-31, 300000000000000
- 007, 001, 2026-04-01, 1

Kiểm `Pham vi!B4` kiểu văn bản, B5/B6 kiểu số; `Vet khoan thu!F4/H4` lần lượt 1/0, `Tuoi no!I2/I3` lần lượt 0/900000000000000. Chạy lại với ngày chốt 2026-04-01 rồi quay lại 2026-03-31.
