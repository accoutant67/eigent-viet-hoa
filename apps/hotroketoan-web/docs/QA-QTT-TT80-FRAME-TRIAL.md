# 05/QTT-TNCN TT80 2025: thử điền hai phụ lục và đối chiếu sáu ô tờ chính

Bản nháp tại /qtt-tt80-frame.html. Chỉ nhận bản trắng đã làm sạch đúng dấu SHA-256 `4387bed3977dfd8a1b2ee59e1c0ffabd64c498cbe261248b0824e09f5255c494`. Bản trắng không đóng gói vào repository. Căn cứ hình thức: [Thông tư 80/2021/TT-BTC và biểu mẫu Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37499.htm), xác định vị trí trực tiếp trong bản trắng. Đây là thử làm đúng khung Excel, không phải xác nhận quy trình nộp DVC, tương thích HTKK hay quy định với kỳ khác.

Ca duy nhất: lần đầu năm 2025, một cá nhân cư trú ở 05-1 và một cá nhân không cư trú ở 05-2. Đầu vào là TNCT và thuế **đã khấu trừ** giả định, không suy từ thực lãnh, không tính lại thuế từng cá nhân, không chọn phân loại cư trú từ hồ sơ thật. Ghi đúng D/E và M/AG ở 05-1, D/E/I/K/T ở 05-2, C3 và V48 ở Header; giữ công thức liên biểu nguyên vẹn, ghi số đã kiểm vào cache của sáu chỉ tiêu và mắt xích liên quan. Tờ chính có cờ không nộp; MST nhân sự chỉ là hai chuỗi thử. Để nguyên những phần khác, không mặc định đầy đủ nhóm số người, thuế tính/miễn/giảm/ủy quyền, điều chuyển, phụ thuộc hoặc hồ sơ bổ sung. Không mở XML.

**Đối chứng độc lập:** TNCT 30.000.000 + 8.000.000 = 38.000.000; thuế 1.200.000 + 1.600.000 = 2.800.000. Ca thứ hai tăng TNCT cư trú 10 và đưa thuế cư trú đã khấu trừ về 0, cho tổng 38.000.010 và 1.600.000. Đọc hai XLSX thực tải ở máy mô phỏng 390px: kiểm 6 chỉ tiêu, công thức, văn bản 0 đầu, đúng năm, chỉ ô đã ghim thay đổi. Khung sai, ô thiếu và tax vượt thu nhập bị chặn. Không kiểm tính lại trên Excel Windows hay nhập HTKK.

```sh
node --test tests/qtt-tt80-frame.test.cjs
python scripts/qa-qtt-tt80-frame.py <loopback-url> <ban-trang-da-kiem> <chromium-path>
```
