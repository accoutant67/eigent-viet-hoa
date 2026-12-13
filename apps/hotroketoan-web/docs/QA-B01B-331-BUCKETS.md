# B01b-DNN TT133 FY2025: TK331 đầu năm và cuối năm

Bản soát xét nội bộ, 07/12/2026 10:30 ICT, ba Excel giả lập độc lập; không phải mẫu nộp. [Công báo số 1103–1104, TT133 Phụ lục 2](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2016/8/21048/15524-1-1332016tt-btc15581pdf) nêu [132] và [212] từ số dư Nợ chi tiết người bán, dựa vào ngày nhận hàng/tài sản/dịch vụ theo hồ sơ. [411] và [421] từ số dư Có chi tiết người bán, dựa vào hạn thanh toán còn lại. Không hoán đổi hai loại ngày, không lấy số dư thuần TK331, không coi tiền đặt cọc bảo đảm là ứng trước mua hàng. Ca thật cần có chứng từ đã rà. Chỉ kiểm doanh nghiệp giả lập đã xác nhận chu kỳ thông thường 12 tháng, riêng, năm dương lịch 2025; không mặc định cho chế độ hay chu kỳ khác.

- Giá trị so sánh cuối/đầu kỳ (triệu đồng): [132] 41/19, [212] 15/8, [411] 95/60, [421] 55/23. Dời ngày nhận khoản 41 triệu từ 31/12/2026 sang 01/01/2027 chỉ chuyển phân loại sang dài hạn; không đổi giá trị tài sản.
- Bản số sai dù giữ nguyên tổng (bù trừ hai người bán, đảo kỳ hạn) bị giữ. Thiếu ngày, sai bản chất, thiếu hồ sơ đầu năm, lệch 1 đồng, dùng nguồn TK khác hoặc chu kỳ ngoài phạm vi đều không xuất.
- Chạy `python scripts/qa-b01b-331-buckets.py` và hồi quy `python scripts/qa-b01b-131-buckets.py`. Mỗi bộ 11 ca; thu lại tệp Excel kết quả để đối chiếu các ô số và dấu vết. Lệnh kiểm riêng TK331: `python scripts/check-b01b-131-buckets.py --account 331 ledger.xlsx contract.xlsx report.xlsx review.xlsx`.
- Chưa tích hợp màn BCTC, chưa xuất theo khung pháp định, chưa nhập HTKK.
