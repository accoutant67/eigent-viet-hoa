# B02-DNN TT133: đối chứng các mã lợi nhuận với sổ đã rà, hai niên độ

Phạm vi thử: bản Excel sao từ khung bộ cài HTKK 5.8.6, hai năm giả lập 2025/2024,
VND, sheet `01-1`. [Mẫu B02-DNN chính thức](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15526?format=pdf#page=4)
và [hướng dẫn lập](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=37)
phân biệt lợi nhuận thuần [30], khác [40], trước thuế [50], sau thuế [60].
[23] đã nằm trong [22]; [51] được giữ dấu theo số đã xác nhận, không tính theo thuế suất giả định.

Đối chứng riêng bằng triệu đồng: 2025, [30] = 100 − 4 − 65 + 3 − 10 − 11 = 13;
[40] = 3 − 9 = −6; [50] = 7; [60] = 7 − (−2) = 9. Năm trước: 8 / −3 / 5 / 4.
Kiểm so với đúng các ô J/K31, J/K34, J/K35, J/K37 và ghi tham chiếu sổ dùng làm căn cứ.
Đổi [21] nguồn đã rà thêm đúng 1 đồng thì [30]/[50]/[60] lệch 1 đồng, [40] không đổi.
Đổi dấu [51] trong báo cáo thì công thức của báo cáo vẫn tự nhất quán; đối chứng báo
[60] còn 5 triệu so với 9 triệu đúng. Thiếu cả hai năm [32] chỉ kiểm được [30];
thiếu riêng năm trước [32] thì báo thiếu. Không tự dùng 0 hoặc dựa vào một ô tổng của chính B02.

Chạy `scripts/qa-tt133-b02-profit-ledger.py <dist> <mẫu .xls sạch từ bộ cài> <Chromium>`.
Nền giữ 24 kiểm tra / ca đầy đủ; ứng viên 32. Cả 5 ca tải Excel hoặc chặn tải đúng kỳ vọng.
File tải là bản soát xét có dẫn ô và dòng nguồn, không phải báo cáo pháp định.
Không ghi sổ, xuất XML hay thử nhập HTKK Windows. Giữ ở nhánh review.
