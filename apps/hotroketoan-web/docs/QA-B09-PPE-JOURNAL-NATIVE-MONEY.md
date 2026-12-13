# Thuyết minh TSCĐ và kiểm kiểu ô tiền trong nhật ký
07/12/2026 11:00 ICT · Hai luồng riêng, tất cả số liệu giả lập.

## B09-DNN nhóm V.5.A — nối với B01a-DNN năm 2025
Nguồn chính thức: [Công báo 1105–1106, B09-DNN](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15526-1-1332016tt-btc15583pdf), nhóm V.5.A; [Công báo 1103–1104](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf), hướng dẫn B01a [150]–[152]. Chỉ báo cáo riêng FY2025 TT133, hoạt động liên tục, toàn bộ nhóm TSCĐ trong ca giả lập là hữu hình. Không suy rộng sang B01b, TSCĐ vô hình/thuê tài chính, tài sản bảo đảm, ngừng hoạt động, thay đổi nguyên giá ngoài mua/thanh lý hoặc pháp định. Chỉ dùng số khấu hao đã duyệt, không tự chọn mức.

| Chỉ tiêu (triệu đồng) | Đầu | Tăng | Giảm | Cuối |
|---|---:|---:|---:|---:|
| Nguyên giá | 300 | 90 | 60 | 330 |
| Hao mòn (giá trị tuyệt đối) | 75 | 38 | 20 | 93 |
| Cầu nối giá trị còn lại để soát | 225 | 52 | 40 | 237 |

B01a cuối/đầu [150] 237/225, [151] 330/300, [152] −93/−75. Không đủ nếu chỉ khớp giá trị thuần. Phép thử gây sai riêng từng biến động dù số cuối đúng; không cho sai một đồng ở cột so sánh. Chứng từ thiếu, trùng, lệch kỳ, thiếu thứ tự cùng tài sản trong một ngày hoặc thanh lý không khớp sổ đều không xuất. Chạy `python scripts/qa-b09-ppe-rollforward.py`: 10 ca CLI, mở lại số Excel và dấu vết; chưa đưa lên màn BCTC, chưa xuất theo khung pháp định hay thử HTKK.

## Nhật ký: Excel lưu ngày/giờ dưới số sê-ri
Đối chứng bản công khai: HTML `e5f15e97261299e240076c199e6390e92b63abb8`, core `3447d3f9f82b49f4b8f7dc066db8e02e8a99aa89`, UI `9dcb7e42e6ff529da38d6c871efc5a5e1f62395e`. Ô ngày 15/03/2023 (sê-ri 45000) hoặc thời lượng Excel ở cột tiền từng được đưa vào bảng cân đối như 45.000 đồng; bảng vẫn cân. Đã tái hiện cả `so_tien`, `du_no_dau`, `du_co_dau` bằng tệp giả lập.

Bản ứng viên đọc định dạng ô gốc ở ba cột, nêu đúng địa chỉ và chặn xuất trước khi tính; không đổi công thức sổ. Thử Chromium 390 px từ tải lên đến mở lại tệp đã tải: ba ca sai kiểu bị giữ, ca tiền đúng cho tổng đầu kỳ 45.000 mỗi bên và cuối kỳ 90.000 mỗi bên; ca đúng sau ca lỗi vẫn xuất được. Hồi quy mã chứng từ dạng văn bản và chuyển kỳ đều qua. Tái lập: `CHROMIUM_PATH=/path/to/chromium python scripts/qa-journal-native-money.py http://127.0.0.1:8862`; thêm `--live` chỉ để đối chứng bản cũ có dấu kiểm trên. Tránh dùng tổng cân đối để khẳng định loại ô đầu vào đúng. Chưa phát hành.
