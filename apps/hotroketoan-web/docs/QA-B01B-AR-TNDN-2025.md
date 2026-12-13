# Hai đối chứng nội bộ năm 2025 — 07/12/2026

## B01b-DNN theo TT133: công nợ còn lại thuộc kỳ hạn nào?

Đối chiếu B01b giả lập cho doanh nghiệp hoạt động liên tục, VND, năm dương lịch 2025, chu kỳ kinh doanh đã xác nhận không dài hơn 12 tháng. Không dùng cho B01a-DNN hay B01-DNNKLT. [TT133, Phụ lục 2, mục 2.2.2 về 131](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=22), [211](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=25), [mẫu B01b](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=84).

Dư Nợ chi tiết TK 131 từ sổ đã duyệt, ghép từng khoản đến hạn với hợp đồng, không gộp theo một khách hàng có nhiều kỳ thanh toán, không bù dư Có hoặc áp điều khoản hồi tố. Đầu 2025: 15 triệu đến hạn 11/2025 vào [131], 28 triệu đến hạn 31/12/2026 vào [211]. Cuối 2025: 8 triệu quá hạn và 20 triệu đến hạn đúng 31/12/2026 vào [131], 20 triệu đến hạn 01/01/2027 vào [211]. Đáp án đầu kỳ 15/28 triệu, cuối kỳ 28/20 triệu; phân loại sai 48/0 triệu cùng tổng vẫn bị chặn. Chưa tính dự phòng, chưa xử lý chu kỳ dài, và chưa sinh B01b hoàn chỉnh.

## TNDN: ngưỡng tạm nộp 80% khác với số thuế gốc còn phải nộp

Chỉ kiểm thử đối với nghĩa vụ TNDN thông thường, năm dương lịch 2025, đã xác nhận hạn 30/01/2026 và không gia hạn. Không tự áp cho kỳ khác, doanh nghiệp đặc thù hay kỳ chuyển tiếp. Nguồn: [Nghị định 91/2022/NĐ-CP, khoản 3 Điều 1](https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-91-2022-nd-cp-sua-doi-bo-sung-nghi-dinh-126-2020-nd-cp-quy-dinh-chi-tiet-mot-so-dieu-cua-luat-quan-ly-thue-119221031142642747.htm), [Luật Quản lý thuế 38/2019, Điều 55, 58](https://datafiles.chinhphu.vn/cpp/files/vbpq/2019/07/38.signed.pdf#page=38). Chỉ lấy ngày thanh toán có hiệu lực từ chứng từ thuế: với nộp không tiền mặt, là ngày trích tiền ghi trên chứng từ do tổ chức có thẩm quyền lập. Không thay bằng ngày lên lệnh, ghi sổ, hay hiển thị sau.

Ví dụ: quyết toán 100 triệu, Q1–Q3 nộp 60 triệu, khoản Q4 20 triệu. Nếu có hiệu lực 30/01, tại hạn đã đủ 80 triệu. Nếu lập lệnh 30/01 nhưng trích tiền 02/02, tại hạn thiếu 20 triệu so ngưỡng (không phải 40); sau khi khoản muộn được xác nhận, số thuế gốc còn phải nộp 20 triệu. Không tính tiền chậm nộp. Khoản treo/thất bại không được tính, đối chiếu riêng nguồn đã duyệt, không tự gán 0 khi thiếu bằng chứng; tổng hợp phân bổ của cùng một chứng từ trước khi đưa vào bộ kiểm.

## Bằng chứng

19 ca trọng điểm qua, gồm tám ca mới. Sinh tệp XLSX bằng bộ ghi số và đọc độc lập bằng openpyxl: B01b cuối/đầu [131] 28/15 triệu, [211] 20/28 triệu; TNDN đến hạn 60 triệu so 80 triệu, thiếu 20 triệu. Tệp là bản soát xét giả nội bộ, không phải khung gốc HTKK, không cấp nút xuất/chứng nhận nhập hoặc triển khai web. Tiêu chí giữ nguyên mốc người dùng đã chấp nhận kiểm riêng bằng qa-operations.
