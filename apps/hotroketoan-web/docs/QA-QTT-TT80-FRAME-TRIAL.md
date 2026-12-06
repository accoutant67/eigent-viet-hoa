# 05/QTT-TNCN TT80 2025: thử điền hai phụ lục và đối chiếu sáu ô tờ chính

Bản nháp tại /qtt-tt80-frame.html. Chỉ nhận bản trắng đã làm sạch đúng dấu SHA-256 `4387bed3977dfd8a1b2ee59e1c0ffabd64c498cbe261248b0824e09f5255c494`. Bản trắng không đóng gói vào repository. Căn cứ hình thức: [Thông tư 80/2021/TT-BTC và biểu mẫu Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37499.htm), xác định vị trí trực tiếp trong bản trắng. Đây là thử làm đúng khung Excel, không phải xác nhận quy trình nộp DVC, tương thích HTKK hay quy định với kỳ khác.

Ca duy nhất: lần đầu năm 2025, một cá nhân cư trú ở 05-1 và một cá nhân không cư trú ở 05-2. Đầu vào là TNCT và thuế **đã khấu trừ** giả định, không suy từ thực lãnh, không tính lại thuế từng cá nhân, không chọn phân loại cư trú từ hồ sơ thật. Ghi đúng D/E và M/AG ở 05-1, D/E/I/K/T ở 05-2, C3 và V48 ở Header; giữ công thức liên biểu nguyên vẹn, ghi số đã kiểm vào cache của sáu chỉ tiêu và mắt xích liên quan. Tờ chính có cờ không nộp; MST nhân sự chỉ là hai chuỗi thử. Để nguyên những phần khác, không mặc định đầy đủ nhóm số người, thuế tính/miễn/giảm/ủy quyền, điều chuyển, phụ thuộc hoặc hồ sơ bổ sung. Không mở XML.

**Đối chứng độc lập:** TNCT 30.000.000 + 8.000.000 = 38.000.000; thuế 1.200.000 + 1.600.000 = 2.800.000. Ca thứ hai tăng TNCT cư trú 10 và đưa thuế cư trú đã khấu trừ về 0, cho tổng 38.000.010 và 1.600.000. Đọc hai XLSX thực tải ở máy mô phỏng 390px: kiểm 6 chỉ tiêu, công thức, văn bản 0 đầu, đúng năm, chỉ ô đã ghim thay đổi. Khung sai, ô thiếu và tax vượt thu nhập bị chặn. Không kiểm tính lại trên Excel Windows hay nhập HTKK.

```sh
node --test tests/qtt-tt80-frame.test.cjs
python scripts/qa-qtt-tt80-frame.py <loopback-url> <ban-trang-da-kiem> <chromium-path>
```

## Bổ sung 13:30 ICT: số người và TNCT theo nhóm có khấu trừ

Cùng khung trắng, cùng kỳ TT80 2025, chỉ hai bản ghi nhân sự giả đã biết từ đầu. Giả định A là lao động cư trú có hợp đồng, B không cư trú. Hai ô nhập của tờ chính [16]/[17] là 2/1, không suy số người từ việc có khấu trừ. Các ô [18]–[20] và [28]–[30] giữ đúng công thức của khung và lấy từ các ô hỗ trợ 05-1/05-2 đã đối chiếu trực tiếp; chỉ kiểm kịch bản hai người có TNCT dương và số đã khấu trừ được cung cấp. Không dùng tỷ lệ pháp lý để tự tính số thuế.

| Ca | [16]/[17] | [18]/[19]/[20] | [28]/[29]/[30], VND |
|---|---|---|---|
| A và B có số đã khấu trừ dương | 2/1 | 2/1/1 | 38.000.000/30.000.000/8.000.000 |
| A ghi rõ 0, B có khấu trừ | 2/1 | 1/0/1 | 8.000.000/0/8.000.000 |
| A có khấu trừ, B ghi rõ 0 | 2/1 | 1/1/0 | 30.000.000/30.000.000/0 |
| Hai người ghi rõ 0 | 2/1 | 0/0/0 | 0/0/0 |

Đối chứng bốn tệp từ trình duyệt, 14 ô tờ chính, các ô hỗ trợ và quy tắc phần chưa xét vẫn không có giá trị lưu đệm ([21]/[22]/[26]/[27]). Dạng XML nội tại của công thức giữ nguyên, gồm ký tự `&gt;`; lần chạy trình duyệt đầu đã từ chối thay vì ghi vào ô khi so sai biểu diễn XML, sau đó sửa phép đối chiếu và chạy lại. Cỡ điện thoại 390px, chặn ô thiếu và tệp sai dấu, không gọi mạng ngoài. Chưa kiểm tính lại trên Excel/HTKK Windows, chưa mở XML, chưa đủ mọi chỉ tiêu hay nhiều người.
