# Đối chứng tuổi nợ tại ngày chốt

Ứng viên `/aging.html`. Chỉ đối chiếu nội bộ theo mã công nợ đã xác nhận, không đề xuất bút toán, không tính dự phòng hoặc tự bù số dư. Nguồn nghiệp vụ: [luồng đối chiếu công nợ trước BCTC](BOT-HACH-TOAN.md). Quy tắc nhóm ngày là phục vụ rà soát, không phải quy định thuế hay kết luận pháp định.

- Thay ngày chốt hoặc đổi một trong hai Excel sẽ xóa kết quả và xác nhận cũ. Mỗi khoản thu đã phân bổ chỉ khớp một mã công nợ; không tự ghép theo tên. Nếu không có khoản thu, cần tệp có tiêu đề đã xác nhận, không lấy thiếu tệp làm 0.
- Excel có bảng tuổi nợ, phạm vi và số tổng theo ngày chốt, danh sách từng khoản thu có dòng nguồn, ngày thu, mã gốc và mã khớp, số đã tính vào tổng. Giữ riêng nợ ghi nhận sau ngày chốt và khoản thu sau ngày chốt để so chéo. File thử ghi rõ giả lập ngay trong sheet Phạm vi. Mã dạng Văn bản giữ số 0 đầu; không suy lại số 0 từ định dạng ô số.

## Đáp án và các lần thử

Bộ dữ liệu hoàn toàn giả. Đến 31/03, phải thu 1.550.000 − đã thu 700.000 = còn 850.000. Giữ ngoài kỳ một khoản nợ 120.000 và hai khoản thu, cộng riêng các khoản đã tính. Khoản 0007 còn 600.000 và quá 30 ngày. Sang 01/04 có thêm khoản thu 100.000, tổng đã thu 800.000, còn 750.000; dòng 0007 sang nhóm 31–60 ngày. Đổi ngày hoặc tệp phải xác nhận mới; thêm khoản thu trùng thì không xuất. Tệp thu chỉ có tiêu đề đã xác nhận → tổng thu 0, còn 1.550.000. Kiểm mã 0007/0004 ở dạng text, quan hệ mã gốc `cn03` và mã khớp `CN03`, các nhóm và dấu ngày chốt. Không gửi yêu cầu mạng khi xử lý và không có lỗi JS.

Đã thử bằng Chromium 390px, mở lại bốn tệp tải thực tế bằng openpyxl. Dùng SheetJS đã ghim của dự án, không thêm vendor binary, dữ liệu hoặc tệp thử vào GitHub. Chưa phát hành, chưa kiểm với chứng từ/doanh nghiệp thật.

```sh
# Serve dist only on loopback. Python dependencies: playwright, openpyxl.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-aging-trace-xlsx.py http://127.0.0.1:4836
node --test tests/aging.test.cjs
```
