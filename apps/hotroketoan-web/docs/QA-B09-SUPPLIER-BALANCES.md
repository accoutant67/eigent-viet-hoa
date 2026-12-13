# B09 khoản ứng trước và phải trả người bán ↔ B01a: thử XLSX riêng năm 2025

Đối chiếu nguồn gốc TT133/2016/TT-BTC: [Công báo 1103–1104, trang 16 và 18](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf) hướng dẫn [132] là dư Nợ chi tiết TK 331 theo từng người bán, [311] là dư Có chi tiết theo từng người bán. [Công báo 1105–1106, trang 11 và 14](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15526-1-1332016tt-btc15583pdf) tách B09-DNN V.3(b) (ứng trước người bán) và V.9(a) (phải trả người bán), mỗi mục có phần trong đó là bên liên quan. Điều này không thiết lập quy tắc pháp lý nhận diện bên liên quan; cờ từng người bán tại từng ngày chốt phải đến từ hồ sơ riêng đã xác nhận.

## Đáp án tính tay trước khi chạy

- B01a [132] / B09 V.3(b), cuối/đầu năm: 16/13 triệu (8+8 và 5+8), trong đó bên liên quan 8/5 triệu.
- B01a [311] / B09 V.9(a), cuối/đầu năm: 23/20 triệu (14+9 và 12+8), trong đó bên liên quan 14/12 triệu.
- Cả hai kỳ đều có dư Có ròng 7 triệu trước khi tách. Ra [132] = 0 và [311] = 7 triệu là sai dù hiệu không đổi; thay đổi cả [132]/[311] cùng 1 đồng cũng phải chặn.

`python scripts/qa-b09-supplier-balances.py` chạy trên ba tệp XLSX tổng hợp từ dữ liệu giả cho mỗi ca: TK 331 chi tiết, xác nhận bên liên quan, bản rà B09/B01a. Kết quả 11/11: mở lại XLSX kiểm từng số đầu/cuối, dấu vết và mã text giữ số 0 đầu; các ca âm chặn bù trừ, sai 1 đồng, sai bên liên quan, thiếu/trùng xác nhận, cờ chưa biết, mã kiểu số, hai vế cùng tồn tại chưa có hồ sơ xử lý và thiếu kỳ mở sổ. Tệp XLSX chỉ dùng soát xét; không ghi đè, không xuất nếu sai, không thay sổ hoặc chuyển/nộp HTKK.

## Giới hạn

Chỉ TT133 giả lập, BCTC riêng, hoạt động liên tục, VND và đúng năm kế toán 2025 với hai ảnh chụp sổ đã xác nhận đủ. Giới hạn TK 331 và một dòng trên mỗi người bán/ngày; không tự bù theo hợp đồng hoặc giữa người bán, không suy ra dòng tiền B03, không hỗ trợ B01b, phân loại kỳ hạn, ngoại tệ, hợp nhất hoặc lập trọn B09. Quy trình CLI chưa tích hợp website.
