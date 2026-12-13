# Kiểm phạm vi sao kê và Excel đối soát

06:30 giờ Việt Nam, 06/12/2026. Ứng viên PR #6, chưa triển khai. Chỉ dùng Excel .xlsx giả lập ở giao diện. Đây là sổ làm việc nội bộ, không phải tờ khai thuế; không xuất XML thuế hoặc tự hạch toán.

## Hai luồng tách riêng

- Đối soát các khoản tiền vào và công nợ theo tham chiếu: Excel mẫu có tên riêng và sheet `Pham vi` báo dữ liệu giả. Thay nguồn xóa xác nhận cũ và vô hiệu nút xuất cho đến khi kiểm lại. Không kết luận hóa đơn đã thanh toán chỉ từ khớp tham chiếu và tiền.
- Kiểm số dư toàn bộ sao kê: thay tệp hoặc sửa số dư phải xác nhận lại. Thoát bản giả lập xóa các số dư mẫu chưa được sửa; không lấy số dư mẫu tính cho tệp mới. Luồng này không dùng danh sách thu đã lọc ở luồng đối soát.

## Đối chứng số

Tệp mẫu đối soát có hai tổng độc lập 1.565.000 và 1.730.000 VND, lưu rõ là giả lập. Đổi sang hai Excel QA khác cùng mã RX, sao kê B01 và công nợ I01 đều 90.000 VND: XLSX tải lại chỉ có đúng hai dòng nguồn, không lẫn dòng mẫu.

Với đầu kỳ 1.000.000, vào 700.000, ra 192.000, nếu file mới không có dòng phí thì cuối kỳ tính ra 1.508.000 VND. Số dư cuối kỳ ghi 1.500.000 tạo chênh lệch −8.000 VND; không tự thêm phí. Sửa cuối kỳ thành 1.508.000 phải xác nhận lại rồi mới ra chênh 0. Chưa có đủ dữ liệu đầu và cuối kỳ thì không tính.

Kiểm bằng Chromium 390 px và openpyxl trên Excel đã tải, 12 ca Node/DOM ngân hàng, và hồi quy ba phân hệ đã chốt 682 đạt/1 tùy chọn bỏ qua, 4 ca BCTC năm và 2 VAT đạt. Không có yêu cầu gửi tệp ra mạng trong lần kiểm trình duyệt. Chưa thử dữ liệu thực, ghép một-nhiều, ngoại tệ, hoặc nhập phần mềm kế toán.
