# CĐKT: đối chiếu số dư từng tài khoản trong ba khung thử

06/12/2026, 19:00 ICT. Chỉ cho bộ sổ giả TT133 2025 đã cố định; không phải giới hạn cho một bộ sổ doanh nghiệp khác.

- Đáp án so riêng Nợ trừ Có đầu/cuối từng tài khoản đã ánh xạ, không chỉ nhìn tổng hai vế. Ví dụ tồn kho: 200 + 400 mua − 350 giá vốn = 250 triệu; chi phí trả trước: 0 + 120 − 60 phân bổ = 60 triệu. Mọi số từ ca giả lập, không tự ghi sổ.
- Hai ca đối chứng: chuyển một đồng tồn kho sang trả trước ở số dư đầu kỳ, hoặc bằng bút toán phi tiền cuối kỳ. Cả hai giữ tổng tài sản đầu/cuối 1,8/2,83 tỷ, lãi 360 triệu và tiền cuối 1,39 tỷ. Bản trước vẫn cho tải đúng khung nhưng số tồn kho [141] và trả trước [151] sai chi tiết. Bản sửa báo tài khoản 156 và đúng mốc đầu/cuối, chặn tạo kết quả.
- Chromium 390 px: trước/sau tải hoặc bị chặn như kỳ vọng. Luồng đúng tải đủ ba Excel, mở lại bằng openpyxl: D26/E26 = 250/200 triệu, D29/E29 CĐKT = 60/0 triệu; B02 D29 = 360 triệu, B03 D41 = 1,39 tỷ. Công thức mốc và các phần ngoài XML trang điền giữ nguyên; XML nộp vẫn khóa. Không lưu các khung riêng trong GitHub.
- 10/10 test CĐKT và sổ năm. Hồi quy bảo toàn: 682 phân hệ đã chốt, 5 BCTC giả lập, 2 GTGT; 2 ca tùy chọn bỏ qua. Không phát hành và không xác nhận HTKK.

## Bằng chứng tiếp theo, ngoài phạm vi sửa này

B09 chỉ tiến tới một lịch tăng giảm TSCĐ hữu hình khi có sổ TSCĐ độc lập, đơn vị/kỳ/chế độ, mã tài sản và dòng chứng từ đã xác nhận. Không lấy thẳng tiền chi ở B03 làm nguyên giá. Ca thử F01 không được suy từ CĐKT/B09. Mốc B09 đề xuất: nguyên giá 800 + 300 − 0 = 1.100 triệu; hao mòn 200 + 100 − 0 = 300 triệu, giá trị còn lại 600 → 800 triệu. [222]/[223] CĐKT mở lại lần lượt 800/1.100 và −200/−300 triệu, không chỉ đối chiếu [221]. Khoản mua CT12 gồm 30 triệu VAT riêng trong luồng giả lập; [21] LCTT là −330 triệu, không phải nguyên giá. Ca âm: tăng đồng thời nguyên giá và hao mòn một đồng để giá trị ròng không đổi, hoặc thiếu bằng chứng không thanh lý. Đây là việc nối tiếp, chưa có B09 xuất.

```sh
# Với ba khung thử đã được duyệt, không dùng hồ sơ thật.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-bctc-balance-details.py http://127.0.0.1:19501 /private/test-source after
```
