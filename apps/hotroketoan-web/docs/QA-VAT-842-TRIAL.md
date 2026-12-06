# 01/GTGT TT80 842/2.8.3: nhập số giả, tự tính và thử đúng cây XML

Ứng viên `/vat-842-trial.html` liên kết từ VAT, không sửa luồng đang dùng. Chọn kỳ tháng/quý, điền 11 chỉ tiêu bằng số giả, xác nhận phạm vi, tính [27]/[28]/[34]/[35]/[36]/[40a]/[40] và xem riêng phần nhập/tính. Chọn định dạng trước khi tải. Chỉ xuất XML không ký, mã dịch vụ SKILL-DEMO, nhận diện giả, có chữ KHONG NOP; **không phải file HTKK đã nghiệm thu**. Excel đúng mẫu chưa mở tại luồng này.

Nguồn tham chiếu: [Công báo TT80](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37499.htm), [ghi chú chọn mẫu và đối chứng](BOT-HTKK.md), [cảnh báo [22] từ [43] kỳ trước của cơ quan thuế](https://danang.gdt.gov.vn/wps/wcm/connect/DaNang/site/news/economy/4f09b288-8c1a-4cbd-8c93-6e9e8ec6a85f?presentationTemplate=Lib%2Fpt_new_detail_print). Cây XML 842/2.8.3 theo bản khung được đối chiếu trước đây và ghim XSD HTKK 5.8.6. Không đọc hồ sơ thật ở lượt này. Tháng 03/quý I 2025 và tháng 09/quý III 2026 là bốn kỳ thử; kỳ 2026 chỉ kiểm cấu trúc, không kết luận hiệu lực TT80 hay thay TT89 cho đơn vị thực.

Giới hạn: chỉ ca lần đầu, hàng trong nước, còn số phải nộp; không điều chỉnh, dự án, hoàn, phân bổ hoặc thuế 8% kèm phụ lục. Không mô phỏng khấu trừ bằng 0 hoặc chuyển tiếp (khóa đầu ra). Thuế các nhóm 5% và 10% ở bộ giả phải khớp phép nhân chính xác, không tự suy làm tròn theo tổng trong hồ sơ thật. Chỉ các mã bất khả dụng theo phạm vi xác nhận mới cố định 0, các ô nhập bỏ trống bị chặn.

**Đáp án giấy:** mua 60 triệu/6 triệu, đủ khấu trừ 6 triệu; [22] 1 triệu. Bán 0% 20 triệu, 5% 40 triệu thuế 2 triệu, 10% 100 triệu thuế 10 triệu. [27]/[34] 160 triệu, [28]/[35] 12 triệu, [36] 6 triệu, [40a]/[40] 5 triệu. Nếu [25] còn 5,5 triệu, [40] tăng lên 5,5 triệu. Không lấy tổng tính từ chính chức năng làm đáp án.

**Kiểm:** 6 unit; Chromium 390 px, bấm tải 4 XML, mở lại, qua XSD ghim với phụ thuộc offline, so mã/kỳ/dòng nguồn/chỉ tiêu và tổng. Đổi ô hủy kết quả, bỏ chỉ tiêu chặn, hộp chọn hủy được và không lỗi JS/yêu cầu ngoài. Hồi quy nền sạch 682 + 4 + 2 đạt, 2 bỏ qua; không sửa ba phân hệ đã chốt. Chưa xác minh nhập, hiển thị hoặc tái kết xuất trong HTKK Windows. Chưa deploy/merge.

```sh
node --test tests/vat-tt80-842-demo.test.cjs
python -m http.server 4798 --bind 127.0.0.1 --directory dist
# Terminal khác. XSD tách từ bộ cài chính chủ, không nằm trong repo.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-vat-842-trial.py http://127.0.0.1:4798 /private/htkk-586/xsd
```
