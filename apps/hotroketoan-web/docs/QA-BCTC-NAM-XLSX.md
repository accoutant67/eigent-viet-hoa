# Tự kiểm BCTC giả lập từ nhật ký đến Excel

## Phạm vi

Bản thử trên PR #6, đường dẫn `/bctc.html#bo-so-gia-lap`. Bộ giả lập 2025 mô phỏng theo chế độ TT133, VND. Không nhận tệp thật ở panel này, không dùng tệp người dùng chọn ở phần soát xét số dư, không gửi dữ liệu ra mạng. Căn cứ và giới hạn chế độ theo [Bot BCTC](BOT-BCTC.md) và [Phụ lục 2 Thông tư 133](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf).

Ba tình huống: đủ 22 chứng từ giả lập, sổ tiền lệch đúng một đồng ở CT01/1, và sổ tiền thiếu một dòng. Đổi tình huống thì xóa trạng thái đạt và nút tải cũ. Chọn định dạng trước khi tạo tệp: chỉ mở Excel, giữ XML tắt. B01/B02/B03 là các bảng soát xét, B09 mới có lịch số liệu. Không phải các mẫu pháp định hoặc xác nhận nhập HTKK. Nghiệp vụ có hồ sơ pháp định riêng theo chế độ và kỳ; sổ đối chứng này không phải tờ khai thuế.

## Đáp án độc lập

- B01: 2.830.000.000 tài sản = 470.000.000 nợ + 2.360.000.000 vốn chủ.
- B02: 1.200.000.000 doanh thu − 350.000.000 giá vốn − 400.000.000 chi phí quản lý − 90.000.000 chi phí thuế = 360.000.000 lợi nhuận sau thuế. Đối chiếu với kết chuyển TK 4212.
- B03 trực tiếp: thu khách 990.000.000, trả nhà cung cấp 450.000.000, trả lao động 180.000.000, nộp TNDN 50.000.000, chi khác 90.000.000, mua TSCĐ 330.000.000, góp vốn 500.000.000. Dòng tiền thuần +390.000.000; đầu kỳ 1.000.000.000, cuối kỳ 1.390.000.000, khớp tiền trên B01.

## Kiểm lại

Chạy thử trên bản ứng viên sạch, dùng SheetJS 0.20.3 kiểm SHA-256 theo script vendor; cài Playwright và openpyxl trong môi trường test. Phục vụ `dist` trên loopback và chạy:

```sh
node --test tests/annual-book.test.cjs
CHROMIUM_PATH=/path/to/chromium python scripts/qa-annual-book-download.py http://127.0.0.1:4793
CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-journal-handoff.py http://127.0.0.1:4793
```

Kết quả 06:00 ICT 06/12/2026: đã mở lại Excel tám sheet tải thực tế từ Chromium (màn hình 390 px), kiểm từng chứng từ cân Nợ/Có và chín dòng sổ tiền khớp, nối B01/B02/B03 và khóa 911. Hai ca lỗi chặn tải, không giữ nút của lần thử trước. Hủy hộp chọn thì không sinh file, XML chưa mở, không có yêu cầu tới máy chủ ngoài. Luồng nhận bảng cân đối hai sheet từ Nhật ký vẫn tải được Excel soát xét theo bộ đối chứng riêng. Hồi quy từ bản ứng viên sạch: 682 đạt, một ca tùy chọn bỏ qua cho ba phân hệ đã chốt; bốn kiểm sổ năm và hai kiểm GTGT đạt. Chưa thử hồ sơ thật, chưa kiểm HTKK trên Windows, chưa merge hoặc deploy.
