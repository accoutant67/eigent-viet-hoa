# BCTC: thử trực tiếp trên ba khung người dùng đã duyệt

Trang ứng viên `/bctc-frame-trial.html` nối từ BCTC. Đây là bản thử trên web của quy trình riêng đã bàn giao, **không phải hồ sơ thật hoặc bản phát hành**. Chọn ba Excel giả lập KHONG-NOP đã bàn giao (CĐKT, KQKD, LCTT), chạy bộ sổ giả 22 chứng từ → chọn Excel hoặc hủy → tải đúng ba tệp đã điền. Không gửi tệp lên máy chủ. XML khóa, B09 chưa thuộc luồng. Không tự điền kỳ so sánh B02/B03.

- Nhận đúng tệp giả lập đã khử dữ liệu hoặc bản khung trắng thử cùng quy cách (ghim SHA-256, không nhúng tệp). Bản chuyển đổi không nhận tệp doanh nghiệp gốc, mẫu tự sửa, bộ khác chế độ hoặc số liệu thực.
- Ghi các ô đã xác minh và số tính lại làm giá trị lưu của công thức; không đổi công thức, mã chỉ tiêu, nhãn, kiểu ô, trang phụ và bố cục. 176 vị trí trên CĐKT, 18 KQKD, 27 LCTT. Việc đóng gói lại ZIP không bảo đảm giống từng byte cả tệp, nhưng các phần trong ZIP ngoài sheet được điền phải giống từng byte.
- Đối chứng giả độc lập: tài sản 2.830.000.000, phải trả 470.000.000, vốn 2.360.000.000; lợi nhuận sau thuế 360.000.000; tiền cuối kỳ 1.390.000.000, dòng tiền đầu tư -330.000.000. Kiểm cả số mở đầu 1.800.000.000. Định dạng và công thức chi tiết là từ khung đã duyệt, không tự thiết kế lại.

## Đã kiểm

Chromium 390 px chạy cả hai nhóm nguồn: mỗi nhóm tải 3 Excel và mở lại bằng openpyxl. So toàn bộ ô kết quả với bản thử đã bàn giao, so tất cả công thức/kiểu ô/các vùng gộp với mẫu đầu vào, so nguyên byte phần ZIP không ghi, giữ nguyên dấu băm tệp nguồn. Tệp thay một chuỗi byte bị chặn, thay tệp thu hồi nút/liên kết cũ; hủy hộp chọn không tạo download; XML khóa; không có request ra ngoài hay lỗi JavaScript. Lượt đầu phát hiện mất dấu BOM trong các phần không sửa, đã chuyển sang giữ byte gốc và kiểm lại đạt.

Hồi quy nền sạch: 682 + 4 + 2 đạt, 2 bỏ qua theo điều kiện cũ; không sửa ba phân hệ đã chốt. Chưa thử native Excel Windows hoặc HTKK. Không đưa biểu mẫu, dữ liệu doanh nghiệp hay kết quả số của người dùng vào repo. Không deploy/merge.

```sh
python -m http.server 4794 --bind 127.0.0.1 --directory dist
# Terminal khác, dùng tệp thử được chủ dự án cho phép và playwright/openpyxl.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-frame-trial.py http://127.0.0.1:4794 /private/test-source /private/reviewed-output
```

## Đối chiếu trước khi cho xuất · 06/12 14:00 ICT

- Chốt mã bộ sổ giả, chế độ mô phỏng, VND, năm 2025 và bộ ba khung riêng. Kiểm đủ tài khoản được ánh xạ và đúng nhóm; chặn công nợ ngược chiều để không tự chuyển/bù qua đối tượng. Không áp danh mục thử cho dữ liệu thật.
- Ca đối chứng thêm một bút toán giả Nợ 1331/Có 1332 cùng 1 đồng. Bộ sổ vẫn cân và cả tổng tài sản, nợ, vốn không đổi. Bản trước tạo cả ba tệp giống từng byte dù có số dư chưa ánh xạ. Cửa kiểm mới ngừng trước khi điền và chỉ rõ tài khoản 1331; không mặc định không phát sinh chỉ vì hai số bù nhau.
- CĐKT so riêng nợ/vốn đầu kỳ và cuối kỳ, cả hai vế, tiền đầu/cuối với LCTT. KQKD so thêm doanh thu thuần, lãi gộp và lợi nhuận hoạt động; LCTT so thêm biến động và tiền đầu kỳ. Dùng trực tiếp ô/công thức của ba khung đã duyệt, không đổi biểu.
- Hiện ba kết quả kiểm trước khi chọn định dạng, thu hồi khi thay tệp. Ba Excel tải thật ở 390px đều mở lại khớp bộ số giả đã duyệt, công thức và khung không đổi; ca 1 đồng bị chặn trên trình duyệt. Ba unit đạt; 682 + 4 + 2 hồi quy đạt, 2 tùy chọn bỏ qua. Chưa có B09, bộ nộp pháp định hoặc xác nhận Windows/HTKK.
