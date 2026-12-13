# Soát phạm vi nguồn lương 2025 và hai thành phần vốn B01a | 06/12/2026

## Nguồn lương 05/QTT năm 2025

Trang ứng viên `/qtt-2025-nguon-luong.html` từ trang TNCN xử lý tại máy. Hỗ trợ đúng tên sheet tháng theo mẫu đã kiểm; xác nhận kỳ độc lập với cách ghi năm trong tên tổng hợp, không cộng sheet tổng. Cột "thực lãnh" đọc kết quả đã lưu, không dùng thay thu nhập chịu thuế/thuế đã khấu trừ; hai cột này phải còn trống. Không điền hay sửa mẫu tờ khai bổ sung, không xuất XML, không gửi hồ sơ.

Bảng phạm vi tách 12 kỳ thành: không có sheet, có sheet nhưng không có dòng, có dữ liệu, có lỗi cần rà. Bảng theo CCCD phân biệt tháng cùng nguồn nhưng không thấy người đó, tháng có dòng và tháng có lỗi; không tự suy thiếu là 0 hoặc khẳng định đủ cả năm. Nhập XLSX yêu cầu CCCD kiểu văn bản và số thực lãnh không là ngày/giờ, giữ vị trí ô lỗi để rà. Không tính dòng có định danh số thành một người hợp lệ mới. Dấu tích kỳ đổi là hủy kết quả tải cũ.

Đối chứng: tháng 01 và 03 cho người giả A có 1.000.000 + 1.500.000 = 2.500.000 thực lãnh theo nguồn; tháng 02 mất sheet, tháng 04 chỉ có tiêu đề, người B có một ô ngày nên không cộng thiếu. Mở lại Excel thật độc lập, kiểm cột F/G trống, CCCD 0 đầu, số tiền dạng số, 12 dòng phạm vi, các dòng nguồn và không có sheet tổng. Lệnh `CHROMIUM_PATH=/path/to/browser python scripts/qa-qtt-2025-coverage.py http://127.0.0.1:4849`.

## B09 nội bộ: biến động vốn góp và lợi nhuận chưa phân phối

Nguồn [TT133 mục 13(a) B09-DNN](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15526?format=pdf#page=14); [hướng dẫn MISA đối chiếu B01a-DNN 411, 417](https://helpsme.misa.vn/2026/kb/nguyen-tac-va-cach-lay-so-lieu-bao-cao-tai-chinh-theo-tt133-mau-so-b01a-dnn/). Đây là kiểm nội bộ có phạm vi rõ, không dựng lại biểu mẫu.

Khi đầu vào có hai thành phần chi tiết, chỉ kiểm bảng `equityRollforward` đã duyệt đúng kỳ và xác nhận phạm vi chỉ vốn góp/lợi nhuận chưa phân phối. Từng hàng đầu + tăng − giảm = cuối; đối chiếu cả đầu và cuối với [411]/[417] trong B01a và số B09, kiểm cộng [400]. Nếu có quỹ hay các thành phần vốn khác, nhánh riêng này không chứng nhận. Khi phạm vi không khai báo và không có số chi tiết, chưa chạy phép kiểm hai thành phần; không diễn giải trạng thái nội bộ là B09 đầy đủ. Không suy mặc định lợi nhuận B02 luôn bằng biến động 421; chấp nhận lỗ lũy kế có đủ đối chứng.

Ca giả: đúng là vốn góp 100, lợi nhuận chưa phân phối 15. Sửa thành 101 + 14 vẫn tổng 115 nhưng phải chặn. Ca lỗ giữ dấu âm: (−10) + 15 − 10 = −5; giảm bị ghi 9 thì chặn. Chạy `node --test tests/bctc-readiness.test.cjs`. Chưa đổi website đang chạy, chưa nghiệm thu HTKK.
