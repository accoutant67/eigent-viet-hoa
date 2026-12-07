# Đối chứng theo chứng từ đã rà: B03 trực tiếp [01], [02], [03]

Bản nháp /kiem-bo-raw: ngoài giữ nguyên kiểm công thức/mẫu [B03-DNN TT133](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15526?format=pdf#page=5), chọn sheet PhanLoaiB03 độc lập trong workbook căn cứ. Cần mã sao kê nguyên dạng, số dòng vật lý S03a, số chứng từ, mã dòng tiền, tham chiếu gốc và mã người rà. Phép cộng chỉ dùng số có dấu của dòng đã ghép đúng hướng, số tiền, ngày và khóa; không đọc mô tả để tự gán, không tạo bút toán. Khoản ngoài ba mã vẫn giữ vết chứng từ; không suy đó là chuyển nội bộ.

- Mặc định ghi phần đã đối chứng và không tính chênh lệch toàn đơn vị. Không thấy chứng từ cho mã nào thì để trống phần đã đối chứng, không tự viết 0.
- Chỉ đối chiếu cả ba mã khi người phụ trách xác nhận đầy đủ phạm vi: không có nguồn tiền khác cho ba mã hoặc khoản cần phân bổ; mọi dòng ngân hàng đã ghép và phân loại; không còn sai lệch B01a/ngân hàng. Chưa hỗ trợ chuyển nội bộ ghép hai đầu, tách nhiều khoản, thêm tài khoản ngân hàng, hay chứng nhận [04] trở đi. Bỏ xác nhận là trở về đối chứng một phần. Không lấy một số dư ngân hàng làm tổng tiền B03.
- Đáp số độc lập ca thu 70 triệu, chi nhà cung cấp 11 triệu, chi lương 4 triệu, ngân hàng 100→155 triệu, B03 toàn đơn vị 120→195 triệu. Các lưu chuyển khác lấy từ bộ số liệu ngoài ba mã được chọn. Giữ nguyên tổng khi đổi [02] −11→−12 và [03] −4→−3 triệu nhưng báo chênh −1/+1 triệu ở R41/R42 khi đã có căn cứ đủ. Tắt xác nhận hoặc bỏ căn cứ [03] không báo khớp/chênh toàn đơn vị. Không dùng sao kê thực.
- 35 ca Chromium (9 ca phân loại mới), mở lại 18 báo cáo Excel và mẫu trống. Chuẩn hóa dữ liệu khóa và tận dụng định dạng XLSX gốc, không có CSV; không phát hành chức năng mới, không thử nhập HTKK.


## Chặn loại trừ chưa rõ khi xác nhận toàn kỳ

Nhãn chung `NGOAI_PHAM_VI` chỉ dùng để giữ vết chứng từ ở chế độ một phần. Với phạm vi hiện có, nhãn này không chứng minh được dòng tiền nằm ngoài [01]–[03]. Nếu còn nhãn đó, chế độ toàn kỳ báo lỗi ở dòng nguồn đầu tiên và không xuất báo cáo soát xét của lượt đó; bỏ xác nhận để xuất phần có căn cứ. Đây là giới hạn bản đối chiếu, không phải quy tắc phân loại mới của TT133.

Ca hồi quy: khoản thanh toán nhà cung cấp 11 triệu được chuyển từ [02] sang [07], làm [02] từ −11 về 0 triệu và [07] từ −8 thành −19 triệu. Các tổng không đổi: [20] = 42 triệu, [50] = 75 triệu, [70] = 195 triệu. Nếu dòng nguồn bị ghi `NGOAI_PHAM_VI`, không được kết luận [02] khớp 0. Chế độ một phần vẫn giữ giao dịch −11 triệu trên vết nguồn nhưng không tính chênh lệch toàn kỳ. [Công báo TT133, hướng dẫn chỉ tiêu 02](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=43).

Kết quả thực thi trên ứng viên: 37 ca Chromium, gồm 11 ca phân loại; mở lại 19 báo cáo tải thật và mẫu trống; không có yêu cầu ra mạng. Không thử nhập Windows HTKK.
