# Soát lãi/lỗ B02 với nhật ký kết chuyển cuối năm

Bản chờ duyệt, dùng dữ liệu giả và chỉ chạy trên thiết bị. Không khóa sổ, không tự sinh bút toán, không đổ vào mẫu pháp định hoặc kết xuất XML. Tài khoản do người dùng chọn theo sổ đã duyệt; không cài 911/4212 thành mặc định chung. Xem [quy trình BCTC](BOT-BCTC.md) và [quy trình hạch toán](BOT-HACH-TOAN.md) trước khi áp dụng một chế độ cụ thể.

Trên `/bctc.html#ket-chuyen`, nhập ba bảng Excel một sheet (B02, đăng ký dòng kết chuyển cuối kỳ, số dư sau kết chuyển); giữ mã và ngày dạng văn bản. Kiểm từng nguồn cùng đơn vị, chế độ, phạm vi và năm tài chính; ba nhãn tham chiếu khác nhau là kiểm tra đầu vào, không chứng minh nguồn độc lập. Người dùng phải đối chiếu với sổ và xác nhận lại khi thay file. Không dùng tệp có công thức chưa dán giá trị. Bảng kết quả chỉ tải được khi số khớp và tài khoản kết quả không còn dư riêng từng bên. Lưu truy vết từng bút toán. Bộ kiểm không phân tích bút toán đảo hoặc tự xác nhận đã ghi sổ.

## Đối chứng và bằng chứng

Đáp án lập trước triển khai: lãi năm 360.000.000 đồng; hai dòng chuyển 200.000.000 và 160.000.000 đồng; chênh 0, dư Nợ 0, dư Có 0. Thay 160.000.000 bằng 159.999.999 thì chênh −1. Đặt dư Nợ và Có cùng bằng 1 vẫn phải chặn, không bù trừ. File lẫn công thức hoặc nhãn nguồn bị lặp không qua. Kiểm bảo toàn mã `0007`, `0008`, `0911`, `04212` dạng văn bản.

- 9 test logic đối chiếu và adapter, 2 test liên biểu BCTC: 11 đạt.
- Chromium 390 px, nhập ba Excel tự tạo bằng openpyxl, bấm tải và mở lại hai sheet bằng openpyxl; kiểm số, mã, nhật ký lỗi và việc hủy xác nhận cũ. Không phát hiện yêu cầu mạng ra ngoài hay lỗi JavaScript trong ca trên.
- Chạy lại kiểm thử tải 8 sheet của bộ sổ 22 chứng từ, 9 dòng sổ tiền: B01/B02/B03 khớp, XML chưa xác minh không mở.
- Mốc 3 phân hệ đã chấp nhận: runner nội bộ kiểm dấu tệp không đổi, 682 đạt và một ca bỏ qua; nhóm BCTC 4 đạt và một ca UI bỏ qua trong runner, GTGT 2 đạt. Ca Chromium trên được chạy riêng.

Lệnh: `node --test tests/bctc-closing*.test.cjs tests/bctc-synthetic-chain.test.cjs`. Phục vụ `dist` ở loopback, cài Playwright/openpyxl trong môi trường QA và chạy `CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-closing-download.py http://127.0.0.1:4791` với thư viện SheetJS đã chốt. Chưa phát hành, chưa thử nhập HTKK, chưa nghiệm thu bộ BCTC pháp định.
