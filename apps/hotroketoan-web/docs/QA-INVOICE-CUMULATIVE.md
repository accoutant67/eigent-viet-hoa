# Sổ hóa đơn lũy kế qua các đợt

Bản thử soát xét, không phát hành. Chọn MST, tháng/quý; đọc nhiều XML trên thiết bị, hoặc nạp thêm vào Excel đã được xuất từ cùng đơn vị/kỳ. Khi mở lại chỉ đọc nhật ký dữ liệu gốc cùng schema, không đọc lại các ô tổng có thể đã sửa. Bảng sổ không ký hoặc mã hóa; không coi nó thay XML gốc, chữ ký số hoặc dữ liệu cơ quan thuế. Không ghi dữ liệu lên máy chủ.

- Định danh: MST người bán + mẫu số + ký hiệu + số, chỉ số dương, giữ số gốc trong nhật ký. Tách mua/bán theo vai trò MST, không khớp thì giữ để rà. Chỉ coi bản giống hệt nếu băm XML và dữ liệu đọc khớp. Không tự gộp XML khác nội dung cùng mã; giữ từng tệp nguồn. Không suy pháp lý từ tình trạng XML; ngoại tệ, lệch kỳ, mã thuế không xác nhận được và các trạng thái cần rà tách riêng.
- Danh sách đối chứng Excel do kế toán cung cấp đã chuẩn hóa (không tự gọi cổng/không giả lập kết nối). So nhận dạng, ngày và chiều; cần xác nhận trạng thái gốc để tính vào số tạm tính khi có danh sách. Thiếu XML trong danh sách thì hiện mã và giữ tạm tính. Ngay cả khi khớp danh sách đã chọn, không khẳng định cơ quan thuế có đúng chừng đó.
- Chỉ cộng tiền trước thuế, tiền thuế trên XML, tổng thanh toán. Đọc riêng mỗi nhóm ghi trực tiếp trong XML, kể cả hóa đơn có nhiều thuế suất. Không tự chia tiền tổng hoặc nhân lại toàn bộ doanh thu theo một mức. Chỉ đưa vào NhomMaGoc khi các mã gốc không trùng, khớp danh mục chi tiết nếu có và tổng từng nhóm khớp cả tiền trước thuế lẫn thuế trên hóa đơn. Không suy thuế khấu trừ, không đổ tờ khai, không sửa mẫu người dùng. Phụ lục pháp lý và ngày nhận hóa đơn điều chỉnh là bước sau.
- Chromium 390px, dùng XML giả hai ngày: Bán thời điểm đầu 400.000 nhóm 0%; mở lại sổ, thêm 400.000 KTPVDC và 300.000 KCT khác mẫu số; mua 500.000/25.000. Tổng đầu ra 1.100.000/0, đầu vào 500.000/25.000. Nhập lại cùng tệp không đổi, XML đổi tên không cộng lại; thiếu một hóa đơn trong danh sách, lỗi đọc và khác cùng mã đều giữ để rà. Kiểm sai MST khi mở sổ và không có gọi ra ngoài. 4 kiểm logic, gồm 300 hóa đơn qua 7 lượt; không tuyên bố cùng ngưỡng thử thực trên điện thoại.
- Căn cứ cấu trúc: ký hiệu mẫu số không thay bằng ký hiệu hóa đơn (Điều 10 khoản 3 NĐ123 và Điều 5 TT32 ở kỳ áp dụng tương ứng); loại mã không đồng nghĩa tự chọn chỉ tiêu TT89. Xem QA-VAT-XML-RATE-EVIDENCE.md và QA-VAT-USER-FRAMES.md. Nên kiểm danh sách tải trực tiếp đã lọc đúng phạm vi trước kỳ, xử lý hóa đơn điều chỉnh/thay thế bằng chứng gốc. Không đóng gói dữ liệu test vào giao diện.

## 07/12 15:00 ICT — tách các nhóm 5%, 8%, 10% khi nhập nhiều đợt

- Một hóa đơn có thể góp vào nhiều nhóm nhưng chỉ đếm một lần ở tổng hóa đơn. Mã 0%, KCT, KKKNT và KTPVDC giữ riêng theo XML; đây không phải quyết định chỉ tiêu pháp lý. XML thiếu số theo nhóm, trùng nhóm, có bộ mã chi tiết khác hoặc lệch tiền dù 1 đồng được ghi ở NhomCanRa, không gán giá trị vào bất kỳ nhóm nào của hóa đơn đó. Tổng nguyên hóa đơn có thể vẫn được đếm nếu tiền tổng và các bước đối chiếu khác đạt. Do đó NhomMaGoc có thể chưa bao phủ toàn bộ tổng. Đối chiếu danh sách không thay cổng kiểm nhóm.
- Excel ghi ô số thật cho tiền nhóm trong miền tối đa 15 chữ số tính cả phần lẻ; số vượt miền ghi chuỗi để không mất chính xác. Hai bảng kết quả được tính lại từ nhật ký, không đọc ô tổng hoặc nhóm đã bị chỉnh khi nạp lại. Sổ lũy kế chưa có xác thực chống sửa dữ liệu; giữ và so XML gốc khi dùng thực tế.
- Ca giả lập: ngày trước nhóm 0% gồm 400.000; ngày sau một tệp gồm 1.000.000/50.000 ở 5%, 2.000.000/160.000 ở 8%, 3.000.000/300.000 ở 10%. Tổng 2 hóa đơn, 6.400.000 trước thuế, 510.000 thuế. Mở Excel tải từ Chromium bằng openpyxl, kiểm kiểu số và nạp lại không đổi. Đổi một nhóm giảm 1 đồng trong khi tổng XML vẫn như cũ: cách ly toàn bộ các nhóm của hóa đơn, không sửa số. Chưa biết đầu vào nào được khấu trừ; không sinh tờ khai hay XML HTKK.
- Tham chiếu phạm vi mã: [hướng dẫn của Cục Thuế về TT91 và Quyết định 1233/QĐ-CT](https://thuathienhue.gdt.gov.vn/wps/wcm/connect/83ec90bf-459e-4407-9ab6-1a5ca5572013/7813.pdf?MOD=AJPERES#page=2). Luồng chỉ so chứng từ, không xác minh đủ điều kiện 8% hoặc tự dùng khung TT80/TT89. Không lấy số liệu thật hay template có dữ liệu thật làm fixture.

## Kiểm lại khi nạp sổ từ đợt trước

Ca giả lập 07/12: dòng bán 400.000 đồng ghi sai số hóa đơn sau khi mở sổ Excel; XML gốc tải lại bằng tên khác. Bản trước cộng cả hai dòng (800.000 đồng). Bản sửa từ chối xuất sổ cho đến khi xử lý hai dòng cùng dấu SHA-256 nhưng khác dữ liệu. Đổi tên XML mà không đổi dữ liệu vẫn chỉ tính một lần; hai hóa đơn khác thực sự vẫn cộng riêng. Dấu lưu trong Excel chỉ giúp phát hiện mâu thuẫn trong một lượt, không chứng minh sổ Excel chưa bị sửa hoặc XML hợp lệ.

Chạy kiểm thử từ thư mục ứng dụng, với Chromium và các gói Python Playwright/openpyxl đã cài:

```sh
node --test tests/invoice-cumulative.test.cjs
python -m http.server 48917 --bind 127.0.0.1 --directory dist
# Trong terminal khác:
CHROMIUM_PATH=/path/to/chromium python scripts/qa-invoice-cumulative-reopen.py http://127.0.0.1:48917
```

Kiểm thử trình duyệt di động 390 px mở lại nhiều Excel đã tải, chạy đợt 2, thử mã còn thiếu, khác công ty, cùng XML đặt tên mới, thuế theo nhóm và sổ bị sửa. Không gửi dữ liệu ra ngoài máy thử.
