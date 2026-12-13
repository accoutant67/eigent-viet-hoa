# TT133 B01a [142]: dự phòng là khoản giảm giá trị hàng tồn kho

Nguồn: [TT133/2016/TT-BTC, Công báo Phụ lục 2 trang 17, mã 140–142](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=16): [140]=[141]+[142]; [142] lấy số dư Có TK2294 và trình bày bằng số âm. Phạm vi năm TT133 giả lập 2025, đúng B01a-DNN HTKK 5.8.6. Không tính mức dự phòng phải trích hoặc sửa bút toán từ báo cáo.

- Đối chứng sổ giả đầu năm: giá gốc 190 triệu, dự phòng 10 triệu → thuần 180 triệu; cuối năm giá gốc 270 triệu, dự phòng 20 triệu → thuần 250 triệu. Hai ca sai dùng 170+10 đầu năm hoặc 230+20 cuối năm, nên [140] vẫn khớp, [200]/[500] cuối năm vẫn 665 triệu. Bản cũ báo không thấy sai lệch và tải được Excel soát xét cùng tổng.
- Bản sửa chặn chỉ tiêu [142] dương ở đúng 01!W55 hoặc 01!R55, hướng về số dư TK2294. Không tự đổi dấu. Khung bộ cài có nhãn C55 “giảm giả” trong khi bản Công báo viết “giảm giá”; chỉ nhận đúng hai biến thể đã kiểm, không nhận nhãn bất kỳ. Ca dự phòng âm hoặc bằng 0 không bị chặn.
- Chromium mở lại Excel soát xét hợp lệ, đối chiếu hai dòng [140] với số dạng Number và giữ khung tổng hợp; không phát hành xuất tờ khai, không thử nhập HTKK, không dùng dữ liệu thực.
- Chạy: python scripts/qa-tt133-b01a-stock142.py <dist> <_33_b01a_dnn_bctc_232.xls sạch> <Chromium> [--patched]. Dấu kiểm khung gốc: 6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783.
