# 01/GTGT TT80 842/2.8.3: nhập số giả, tự tính và thử đúng cây XML

Ứng viên `/vat-842-trial.html` liên kết từ VAT, không sửa luồng đang dùng. Chọn kỳ tháng/quý, điền 11 chỉ tiêu bằng số giả, xác nhận phạm vi, tính [27]/[28]/[34]/[35]/[36]/[40a]/[40] và xem riêng phần nhập/tính. Chọn định dạng trước khi tải. Chỉ xuất XML không ký, mã dịch vụ SKILL-DEMO, nhận diện giả, có chữ KHONG NOP; **không phải file HTKK đã nghiệm thu**. Với Excel đúng khung, xem mục kiểm riêng phía dưới.

Nguồn tham chiếu: [Công báo TT80](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37499.htm), [ghi chú chọn mẫu và đối chứng](BOT-HTKK.md), [cảnh báo [22] từ [43] kỳ trước của cơ quan thuế](https://danang.gdt.gov.vn/wps/wcm/connect/DaNang/site/news/economy/4f09b288-8c1a-4cbd-8c93-6e9e8ec6a85f?presentationTemplate=Lib%2Fpt_new_detail_print). Cây XML 842/2.8.3 theo bản khung được đối chiếu trước đây và ghim XSD HTKK 5.8.6. Không đọc hồ sơ thật ở lượt này. Tháng 03/quý I 2025 và tháng 09/quý III 2026 là bốn kỳ thử; kỳ 2026 chỉ kiểm cấu trúc, không kết luận hiệu lực TT80 hay thay TT89 cho đơn vị thực.

Giới hạn: chỉ ca lần đầu, có phát sinh mua hoặc bán trong nước; không điều chỉnh, dự án, hoàn, phân bổ hoặc thuế 8% kèm phụ lục. Ca kỳ khác quý I/2025 vẫn chỉ thử số phải nộp dương. Thuế các nhóm 5% và 10% ở bộ giả phải khớp phép nhân chính xác, không tự suy làm tròn theo tổng trong hồ sơ thật. Chỉ các mã bất khả dụng theo phạm vi xác nhận mới cố định 0, các ô nhập bỏ trống bị chặn.

**Đáp án giấy:** mua 60 triệu/6 triệu, đủ khấu trừ 6 triệu; [22] 1 triệu. Bán 0% 20 triệu, 5% 40 triệu thuế 2 triệu, 10% 100 triệu thuế 10 triệu. [27]/[34] 160 triệu, [28]/[35] 12 triệu, [36] 6 triệu, [40a]/[40] 5 triệu. Nếu [25] còn 5,5 triệu, [40] tăng lên 5,5 triệu. Không lấy tổng tính từ chính chức năng làm đáp án.

**Kiểm:** 6 unit; Chromium 390 px, bấm tải 4 XML, mở lại, qua XSD ghim với phụ thuộc offline, so mã/kỳ/dòng nguồn/chỉ tiêu và tổng. Đổi ô hủy kết quả, bỏ chỉ tiêu chặn, hộp chọn hủy được và không lỗi JS/yêu cầu ngoài. Hồi quy nền sạch 682 + 4 + 2 đạt, 2 bỏ qua; không sửa ba phân hệ đã chốt. Chưa xác minh nhập, hiển thị hoặc tái kết xuất trong HTKK Windows. Chưa deploy/merge.

```sh
node --test tests/vat-tt80-842-demo.test.cjs
python -m http.server 4798 --bind 127.0.0.1 --directory dist
# Terminal khác. XSD tách từ bộ cài chính chủ, không nằm trong repo.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-vat-842-trial.py http://127.0.0.1:4798 /private/htkk-586/xsd
```

## Kiểm riêng Excel đúng khung TT80

Chỉ nhận đúng bản trắng TT80 được duyệt theo SHA-256, tải tệp từ thiết bị; không đóng gói workbook trong repo. Ghi 13 ô chỉ tiêu vào Tờ khai và quý/năm vào đúng Header (sheet 11), ghi tên đơn vị giả; giữ nguyên công thức gốc và lưu kết quả tính để kiểm đọc ngay. Không điền dữ liệu thật, ngày ký, người ký, phụ lục, điều chỉnh hoặc đề nghị hoàn. [Công báo TT80](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37499.htm) là căn cứ mẫu; vị trí vật lý đối chiếu trực tiếp trên bản trắng đã làm sạch.

Đáp án độc lập: trên bộ mẫu, [36] = 12 − 6 = 6 triệu, [40] = 6 − 1 = 5 triệu; giảm [25] xuống 5,5 triệu thì [36] = 6,5 triệu và [40] = 5,5 triệu. Khung trắng có chỉ tiêu tháng V46 là công thức trống gốc; chưa kiểm bản trắng dành cho tháng và không ghi đè công thức để ép dùng chung mẫu. Excel chặn kỳ tháng, XML không đổi. Kiểm hai Excel thực tải từ nút chọn định dạng, đọc hai chế độ dữ liệu/công thức và so mọi phần ZIP ngoài vùng cho phép. Chặn mẫu sai, thiếu mẫu, kỳ tháng dùng sai khung hoặc thiếu [29]. Không phải hồ sơ nộp và chưa kiểm nhập HTKK.

```sh
python scripts/qa-vat-842-excel.py http://127.0.0.1:4760 /path/to/TT80.clean.xlsx /path/to/chromium
```

## Bổ sung 14:30 ICT: quý I/2025 cân bằng và còn khấu trừ

Giữ đúng mẫu Excel quý đã ghim. Khi đã có mua/bán và không có điều chỉnh hoặc hoàn trong bộ giả, lấy số chênh [36] − [22]. [40a]/[40] nhận phần dương, [41]/[43] nhận phần âm đổi dấu. Trong Excel để các công thức gốc ở L57/L59/L60/L62 nguyên vẹn; chỉ ghi số lưu đệm tương ứng. Các ô điều chỉnh và đề nghị hoàn vẫn trống, không suy từ dữ liệu chưa nhập. Không mở ca không phát sinh [21], hồ sơ thật hoặc kỳ ngoài phạm vi mới.

Đối chứng riêng: [36] = 6 triệu. [22] = 6 triệu thì [40]/[43] cùng 0; [22] = 10 triệu thì [40] = 0 và [41]/[43] = 4 triệu; thử đơn vị ±1 quanh điểm cân bằng. Bốn Excel quý thực tải giữ nhãn quý, công thức, kiểu ô và phần ngoài ánh xạ; sáu XML giả qua XSD đã ghim, so cả [40a]/[40]/[41]/[42]/[43]. Kỳ tháng vẫn khóa Excel; bộ bảy mẫu trắng chỉ có một tệp TT80 01/GTGT, không có bộ tháng riêng đã kiểm. Chưa nhập Windows/HTKK, chưa triển khai công khai.

## Đối chiếu chuyển kỳ ở bản thử quý I/2025

Tùy chọn so [22] với số [43] nhập độc lập từ tờ khai chính thức quý IV/2024 cùng đơn vị/cùng phạm vi. [43] để trống hoặc lệch 1 đồng thì chặn tải nếu người dùng bật đối chiếu; không tự thay [22], không lấy 0 thay ô trống; 0 là số hợp lệ nếu được nhập rõ. Đổi kỳ xóa số đối chiếu và kết quả cũ, chỉ hiển thị tùy chọn ở quý thử đã kiểm. Nếu không bật, kết quả ghi rõ chưa đối chiếu [43]. Nguồn: [hướng dẫn của cơ quan thuế Đà Nẵng về [22], [43] và điều chỉnh](https://danang.gdt.gov.vn/wps/wcm/connect/DaNang/site/news/economy/4f09b288-8c1a-4cbd-8c93-6e9e8ec6a85f?presentationTemplate=Lib%2Fpt_new_detail_print). Không đọc tờ khai kỳ trước, xác thực nguồn/tư cách người nộp hay suy [37]/[38] từ chênh lệch.

Đáp án đối chứng: [43] kỳ trước 10.000.000 và [22] 10.000.000 thì Excel giữ nguyên 100% byte so với cùng bộ số đã kiểm, [40] = 0 và [43] kỳ này = 4.000.000. Số kỳ trước 9.999.999 chặn; [43] và [22] cùng 0 thì [40] = 6.000.000. Kiểm hộp chọn tải và mở lại Excel gốc; kiểm riêng các ca quý I bật đối chiếu bằng XML với XSD ngoại tuyến. Không cập nhật site công khai, không thử HTKK Windows.

## 20:00 ICT: XML giả tháng 03/2025, không mượn khung quý

[Công báo TT80, 01/GTGT](https://congbao.cdnchinhphu.vn/CongBaoCP/VanBan/2021/9/34774/37499-1-2021969-97080-2021-tt-btc.pdf#page=18) dùng cùng mã biểu với tháng/quý ở [01b]. Điều này không chứng minh bảng Excel xuất chính thức của HTKK dùng cùng công thức/khung cho cả hai. Tìm trong nguồn công bố 5.8.6 chưa thấy Excel xuất gốc cho tháng 03/2025. Không lấy mẫu quý, không sửa công thức V46 để ép biểu. Chỉ mở nút Excel cho Q1/2025 đã kiểm; các kỳ còn lại báo chưa có đúng khung trong hộp định dạng.

Đối chứng cùng bộ giả lập trong phạm vi không điều chỉnh/hoàn: [36] = 6.000.000, [22] lần lượt 5.999.999 / 6.000.000 / 6.000.001 / 10.000.000 đồng. Kết quả [40]/[43] lần lượt 1/0, 0/0, 0/1, 0/4.000.000; [42] đều 0. XML điều chỉnh đầu vào chứ không dùng file Excel có sẵn; khớp kỳ M, 03/2025, 01/03–31/03, mã 842/2.8.3, lần đầu. Không mở ca không phát sinh [21], bằng 0/còn khấu trừ cho các kỳ mô phỏng 2026, TT89 hoặc bộ có phụ lục. Chưa kiểm [43] tháng trước nhập từ hồ sơ chính thức và chưa xác minh nhập HTKK.

Kiểm thực tế Chromium 390 px: 10 tệp XML tải, qua 3 XSD ghim và mở lại đúng cấu trúc, ngày và 5 chỉ tiêu đầu ra; khóa Excel kỳ ngoài phạm vi và thiếu đầu vào. Kiểm riêng trang vẫn tải bốn Excel quý, mở lại so đúng khung/phần XML được đụng, công thức và số. 7/7 unit; kiểm nền bảo toàn 682 + 4 BCTC ở snapshot này + 2 GTGT, 2 tùy chọn bỏ qua. Không phát hành.
