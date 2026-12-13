# Soát xét 01/GTGT TT80: giữ riêng doanh thu 0%
08/12/2026 00:00 ICT. [Mẫu 01/GTGT TT80, Công báo tr.19](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37499?format=pdf#page=18): [26] không chịu thuế, [29] thuế suất 0%, [32a] không tính thuế. Tổng doanh thu [34] bằng nhau không chứng minh đã phân đúng.

Bản cũ với 10 triệu bán ra, ô nguồn ghi 0%, tiền thuế 0 cho xuất khi gán [26] hoặc [32a]. Bản sửa chỉ kiểm nhất quán với mã [29] khi có chữ 0% rõ ràng hoặc ô Excel số 0 đúng định dạng phần trăm thật; không suy từ thuế bằng 0, không đoán khi ô trống, số 0 kiểu General, dấu % in theo định dạng chữ hay số khác 0 hiển thị làm tròn. Không tự chuyển mã, không xác minh giao dịch có đủ điều kiện hưởng thuế suất 0%. Chỉ áp dụng nhánh TT80 bên bán.

12 ca Chromium: 4 trường hợp gán sai bị chặn; Excel đúng tải lại số 10 triệu [29], [26]/[32a] = 0; 3 chứng cứ không rõ không bị ép; đổi mã trong Excel rồi chuyển XML nội bộ cũng bị chặn. Hồi quy 5% cũ đạt. Dùng `python tests/qa-vat-zero-declared-rate.py dist /path/to/chromium`. Chưa thử hoặc chứng nhận nhập HTKK Windows.

Cloudflare: bản thử 1598946e, bản chính 0d220995, bản trước f6433279. Chỉ đổi vat-input.js, vat-engine.js, vat-ledger.js và vat.html; luồng BCTC thử không gồm trong gói.
