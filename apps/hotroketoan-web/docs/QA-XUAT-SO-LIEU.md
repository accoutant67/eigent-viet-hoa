# Nghiệm thu file kết xuất

Nút tải và tệp mở được chưa đủ để nghiệm thu. Dùng bộ dữ liệu giả, ghi trước kết quả tính độc lập và mở lại chính tệp tải từ giao diện. Kiểm giá trị, kiểu ô, dòng nguồn, kỳ, phiên bản, công thức giữ nguyên và trường chưa xác nhận. Bổ sung ca sai kỳ, sai nguồn, thiếu dữ liệu và vượt giới hạn kiểu số. Không dùng dữ liệu thật.

## Soát xét 01/GTGT

- Chromium chạy luồng kéo-thả, ghi số, tải XLSX, nhập lại XLSX và tải hai đường XML. Bộ kiểm Python dùng openpyxl và XML ElementTree, đối chiếu đủ 18 chỉ tiêu theo bảng kỳ vọng độc lập, bốn hóa đơn, kiểu ô tiền và số 0 đầu trong mã. Không dùng hàm tổng hợp của website để tính đáp án kỳ vọng.
- Web dừng xuất cả Excel lẫn XML nội bộ nếu một chỉ tiêu tổng hợp hoặc số tiền cần xuất không biểu diễn chính xác dưới giới hạn Excel 15 chữ số. Kiểm ca ngay sát giới hạn và ca mỗi nhóm đạt riêng nhưng tổng [34] vượt giới hạn. Không sửa làm tròn, không bỏ đơn vị. [Giới hạn số Excel](https://support.microsoft.com/en-gb/excel/excel-specifications-and-limits?nochrome=true).
- XML soát xét vẫn mang nhãn không nộp. Kiểm số liệu của XML nội bộ và tệp Excel không tương đương thử nhập XML pháp định vào HTKK đúng phiên bản, đúng kỳ và đúng lần khai.

Chạy `scripts/smoke-vat-browser.cjs` với Playwright và Python có openpyxl; các ca đơn vị nằm trong `tests/vat-audit.test.cjs`.

## Soát xét cân đối B01

- `scripts/qa-bctc-export-values.py` mở lại hai tệp tải từ trang BCTC: soát xét và mẫu giả đã điền. Đối chiếu sáu ô tổng, công thức, số âm tài khoản giảm trừ và dấu vết tài khoản đã kết chuyển.
- Chặn bảng chứa cả tài khoản tổng hợp và tài khoản chi tiết cùng có số liệu, kể cả khi tổng Nợ/Có và hai vế B01 vẫn cân. Tài khoản nhóm có toàn bộ giá trị bằng 0 không làm phát sinh lỗi. Vẫn chặn sai lệch 1 đồng. Đây không phải nghiệm thu đủ bộ báo cáo tài chính.

## Khung Excel là tiêu chí bắt buộc

- Mẫu nhập tự thiết kế: có tên cột rõ, định dạng đúng kiểu dữ liệu, khung cho cả vùng nhập trống (không chỉ kẻ hàng tiêu đề) và chỉ rõ vị trí bắt đầu nhập. Không đưa dòng dữ liệu giả lên web. Với mã định danh, giữ nguyên số 0 đầu khi đọc lại.
- Bảng kết quả tự thiết kế: giữ tiêu đề, đơn vị, khung đến dòng số liệu cuối; phân biệt tổng, chi tiết và ngoại lệ. Sheet không có phát sinh vẫn hiển thị trạng thái rõ trong khung. Nếu chỉ tính được một phần thì ghi rõ phạm vi, không trình bày như kết quả đầy đủ.
- Mẫu chính thức: giữ nguyên khung, kích thước, ô gộp, mã chỉ tiêu, thứ tự sheet, công thức và phiên bản. Chỉ điền vào ô nhập theo đối chứng; không thay bằng bảng tự thiết kế nếu chưa có mẫu đúng.
- Kiểm thử: tải từ giao diện rồi mở lại tệp, kiểm viền ở cuối vùng nhập hoặc bảng kết quả, kiểu ô tiền/mã, và số tổng theo đáp án tính riêng. Với mẫu nhập, điền ít nhất một dòng rồi nhập lại qua cùng giao diện. Giữ nguyên ba luồng Đăng ký MST, BHXH và Văn bản đã được chấp nhận; chỉ bảo trì khi có lỗi tái hiện hoặc quy định mới.
