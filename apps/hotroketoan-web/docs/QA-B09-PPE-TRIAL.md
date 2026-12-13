# B09: thử riêng lịch tăng giảm TSCĐ hữu hình

06/12/2026, 19:30 ICT. Một bảng đối chiếu nội bộ giả lập, **không phải mẫu B09 hoặc hồ sơ nộp**. Mẫu và điều kiện đầy đủ xem [B09-EVIDENCE](B09-EVIDENCE.md). Nhánh thử không chạm luật/kỳ sản xuất.

- Phạm vi cố định: TT133 giả lập, BCTC năm riêng, 01/01–31/12/2025, VND, hoạt động liên tục đã xác nhận cho ca thử. Cần ba nguồn đã xác nhận có tham chiếu riêng: lịch TSCĐ, sổ kế toán và CĐKT. Tham chiếu khai báo chỉ là dấu vết, không tự chứng minh nguồn hợp lệ.
- Đáp án lập riêng: nguyên giá 800 + 300 − 0 = 1.100 triệu đồng; hao mòn 200 + 100 − 0 = 300 triệu đồng; còn lại 600 → 800 triệu. CT12 có 30 triệu VAT riêng: trả 330 triệu không đồng nghĩa tăng nguyên giá 330 triệu. CT13 là 100 triệu hao mòn giả. Không phát sinh thanh lý vẫn phải có xác nhận, không lấy ô trống làm số 0.
- So cả số dư đầu/cuối và chuyển động Nợ/Có của 2111/2141, rồi so riêng [222] nguyên giá, [223] hao mòn âm và [221] ròng trên CĐKT. Mục đích: cản tăng đồng thời nguyên giá/hao mòn 1 đồng mà không đổi số ròng, hoặc bù tăng/giảm trong cùng tài khoản mà số cuối vẫn đúng. Không tự gán loại tài sản, thời gian khấu hao, lý do thanh lý, hoặc phạm vi doanh nghiệp thật.
- Chạy 5/5 test gồm cả ca sai kỳ, dùng lại tham chiếu, sai dấu, ô trống và lấy chi B03 làm nguyên giá. Tệp Excel 4 sheet soát xét được mở lại độc lập bằng openpyxl; khớp E/D 40–42 của CĐKT đã tải trước, giữ đúng dấu và kiểu số, có dấu vết nguồn. Hồi quy 682 + 5 + 2 đạt, 2 tùy chọn bỏ qua. Tệp thử/CĐKT không nằm trong PR.
- Chưa nối vào giao diện hoặc đổi ba khung, không tạo B09 đầy đủ và không mở XML. Các nghiệp vụ mang tính khác như đầu tư xây dựng, chuyển loại, điều chỉnh hồi tố không đi qua ca thử này.
