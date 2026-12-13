# 05/QTT-TNCN 2025: bản thử so sánh [31] khi khai bổ sung

**Chỉ đối chiếu số giả**, không có giao diện, tệp đầu ra hoặc nối luồng nộp. Không đọc XML,
không ghi Excel, không kiểm tra thông báo chấp nhận thật và không tính nghĩa vụ thuế.
Không dùng để quyết định có phải lập 01/KHBS. Kết quả không có cột (7), không có tổng
phải nộp và luôn có `canExport: false`.

- [Công báo TT80, Phụ lục II, ghi chú 01-1/KHBS](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37499?format=pdf#page=18):
  [02] lấy mã giao dịch của tờ khai lần đầu, trong khi các chỉ tiêu thay đổi được so với
  tờ khai liền trước cùng kỳ đã được chấp nhận. [04] là lần bổ sung.
- [Thủ tục chính thức 1.008327](https://dichvucong.gdt.gov.vn/tthc/homelogin/chi-tiet-tthc?maTTHC=1.008327):
  chưa kiểm việc chuyển mẫu KHBS theo lộ trình hiện hành của TT89; mô-đun này chỉ làm
  đối chứng cho cấu trúc TT80 lịch sử, không chọn mẫu theo thời điểm nộp.
- Danh mục cài đặt HTKK 5.8.6: tờ chính TT80 ID B9, mã 953, phiên bản 2.9.3; TT89
  2075/3.0.9 không dùng thay. Không suy từ danh mục rằng HTKK nhận XML bổ sung.

Trong phạm vi thử, từng bản ghi phải có cùng loại biểu, mã biểu, phiên bản, kỳ năm 2025
và mã người nộp giả. Yêu cầu đủ dãy bản ghi được gắn trạng thái đã chấp nhận từ lần đầu
(0) đến ngay trước bản nháp; hồ sơ thiếu, bị từ chối, đang chờ hoặc trùng mã đều bị chặn.
Đây là quy tắc giới hạn của bộ thử, không mô phỏng toàn bộ cách hệ thống thuế xếp lần.
Mã giả có dạng `SYN-TAXPAYER-…`, `SYN-RECEIPT-…`; chỉ dùng số kiểm thử.
[31] là tổng thuế đã khấu trừ, nhận dưới dạng chuỗi số nguyên VND không âm. Không
làm tròn. Cột 4/5/6 trả về chuỗi để bảo toàn số lớn. Hai nguồn lịch sử phân biệt:
tờ đầu `SYN-RECEIPT-O` [31] 2.800.000, bổ sung lần 1 `SYN-RECEIPT-S1` [31]
2.900.000. Lần 2 đề nghị 2.850.000: [02] vẫn là mã tờ đầu, [04]=2, chênh lệch
2.850.000 − 2.900.000 = **−50.000**, không phải +50.000.

Chạy từ thư mục chứa ba file: `node --test tests/qtt-tt80-khbs-compare.test.cjs`.
