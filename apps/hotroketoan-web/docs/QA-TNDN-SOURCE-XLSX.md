# Excel kiểm nguồn TNDN: năm, dòng bị giữ và ô trống

07:00 giờ Việt Nam, 06/12/2026, bản ứng viên PR #6. Đây là soát xét doanh thu và chi phí cho năm dương lịch, không phải 03/TNDN. Chưa áp thuế suất, chưa xác định chi phí/lỗ đủ điều kiện, không trừ số tạm nộp để ra thuế phải nộp. Danh mục HTKK có 03/TNDN với các phiên bản khác nhau; chỉ sử dụng mẫu thật đúng kỳ theo [quy trình HTKK](BOT-HTKK.md). Lượt này không đổi biểu pháp định và không mở XML.

## Kết quả thử

- Đối chứng độc lập: 100 triệu doanh thu trừ 60 triệu chi phí cho số nguồn 40 triệu. Có điều chỉnh tăng đã xác nhận 5 triệu, giảm đã xác nhận bằng 0, cho 45 triệu. Lỗ chuyển có chứng từ 10 triệu, cho chênh lệch tham khảo 35 triệu. Chỉ theo dõi 4,5 triệu tạm nộp riêng. Tệp thực tải từ Chromium đã được đọc lại bằng openpyxl.
- Bỏ điều chỉnh giảm (khác với ghi 0 có căn cứ), thêm dòng chưa có chứng từ hoặc tệp không đọc được: để trống chênh lệch; tổng nguồn đã rà được ghi là tạm tính khi có dòng bị giữ.
- Hai bản ghi nguồn trùng mã sau chuẩn hóa: giữ cả hai, liệt kê tệp và dòng Excel, đưa vào nhật ký nhưng không tính. Bỏ bản sao rồi chạy lại khôi phục đúng phép tính.
- Đổi năm 2026 sang 2025 xóa xác nhận và bản tải cũ; các dòng 2026 không lọt sang tổng 2025. Kết quả từ nút dữ liệu mẫu có tên riêng và dấu giả lập trong Excel.

Chạy `node --test tests/tndn.test.cjs` (11 ca đối chứng) và `CHROMIUM_PATH=/path/to/chromium python scripts/qa-tndn-bridge-xlsx.py http://127.0.0.1:4795` với `dist` phục vụ trên loopback, SheetJS đúng dấu kiểm. Trình duyệt 390 px không gửi dữ liệu ra ngoài. Hồi quy ba phân hệ đã chốt 682 đạt/1 bỏ qua tùy chọn, BCTC năm 4 đạt và 01/GTGT 2 đạt. Không dùng dữ liệu thật, không thử nhập HTKK và chưa phát hành.
