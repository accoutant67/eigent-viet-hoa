# Đối soát thu tiền: truy vết ô Excel gốc
Ngày 07/12/2026, 23:30 ICT · Mục 20/26 · Kiểm thử trên PR, không phát hành.

Bản trước có dòng nguồn và tham chiếu đã chuẩn hóa, không giữ được tên tệp, tên sheet, ô Excel hoặc giá trị chữ gốc. Bản thử thêm sheet “Truy vet” vào tệp đối soát, ghép đúng bằng số nhóm và dòng vật lý. “Doi chieu” giữ nguyên thứ tự/cột, số tiền, quyết định phân nhóm; không tự xác nhận hóa đơn thanh toán, không ghi sổ. Chỉ lấy nội dung từ các tệp .xlsx vừa chọn; không tải dữ liệu ra ngoài. Khi đổi tệp đòi xác nhận lại. Nếu không ghép được ô gốc với kết quả đã chuẩn hóa, dừng xuất.

## Đối chứng
- Hai Excel tự tạo ở Chromium 390 px; dùng hai tên sheet/cột khác nhau, tiêu đề phụ, dòng trống và ba nhóm. Sao kê: 700.000 + 400.000 + 5.000 = 1.105.000. Công nợ: 700.000 + 500.000 = 1.200.000. Khớp đúng 700.000; khoản chênh 100.000 không bị coi là khớp; dòng trống tham chiếu không mất.
- Mở lại Excel tải thực bằng openpyxl. So chính xác năm dòng, tệp, sheet, vị trí A4/C2/A5/C3/A6; tham chiếu sao kê giữ nguyên khoảng cách/chữ thường, mã 0001 giữ kiểu văn bản, tiền được ghi kiểu số. Bản trước không có sheet truy vết. Ca thay tệp ngoại tệ tiếp tục chặn (không quy đổi), không giữ kết quả cũ. Không gửi request ra ngoài trong ca thử.
- Chạy `node --test tests/bank*.test.cjs`: 12 kiểm thử Node đạt, 2 kiểm DOM tùy chọn thiếu jsdom. Tệp bank.test.cjs còn ghi 8 nhóm nội bộ. Thay kiểm DOM bằng kiểm tải lên và tải xuống Chromium cho ca này; không nói toàn bộ DOM suite đạt.
- `python scripts/qa-bank-trace.py dist /path/to/chromium` (Python Playwright + openpyxl). Bản cũ thêm `--baseline`. Bộ hồi quy vận hành lưu riêng trên bản tham chiếu: 682 bảo toàn ba phân hệ, 5 BCTC nội bộ và 2 GTGT đạt, 2 ca tùy chọn bỏ qua. Không tính bộ tham chiếu thành nghiệm thu toàn bộ đúng tip PR.

Nguồn định hướng: [Luật Kế toán 88/2015/QH13](https://vanban.chinhphu.vn/?classid=1&docid=183198&pageid=27160), nguyên tắc bảo toàn và đối chiếu chứng từ, xem thêm [hạch toán](BOT-HACH-TOAN.md). Đây là bổ sung truy vết nội bộ, không phải xác thực pháp lý chứng từ, không nhập sao kê thô của mọi ngân hàng, không thế cho sổ chi tiết hoặc đối chiếu nhiều tài khoản.

## Phát hiện song song, chưa sửa B03
Đối chứng độc lập trong phạm vi dự thảo TT133: tất cả tiền và tương đương tiền là VND, không đánh giá lại; [60] 100 triệu, thu 20 triệu, chi đầu tư 2 triệu, [50] +18 triệu, [61] 0, [70] 118 triệu. Đổi [23]/[30] thành −3 triệu, [50] +17 triệu và [61] +1 triệu vẫn qua 13/13 phép kiểm của bộ đọc trước sửa, kể cả đối chiếu tổng tiền B01a. Hàng đợi: chỉ ràng [61] = 0 khi có chứng cứ độc lập đã rà cho **toàn bộ** tiền và tương đương tiền cùng phạm vi/kỳ, không suy từ đơn vị trình bày VND hoặc một sao kê VND. Khi thiếu bằng chứng phải ghi chưa đối chứng [61]; không tự sửa [23] hay ép tổng.
Nguồn: [TT133, hướng dẫn B03-DNN mục 2.4.4.4](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=55).
