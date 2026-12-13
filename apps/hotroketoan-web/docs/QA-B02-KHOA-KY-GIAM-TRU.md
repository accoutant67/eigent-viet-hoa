# Đối chứng độc lập kỳ giảm trừ doanh thu — 07/12/2026, 20:30 ICT

Theo [Điều 57 khoản 1.4 TT133, bản Công báo](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15522?format=pdf#page=62), khoản giảm giá hàng bán, hàng bán bị trả lại hoặc chiết khấu thương mại của kỳ trước, nếu phát sinh trước thời điểm phát hành BCTC kỳ trước, được xử lý giảm doanh thu trên BCTC kỳ trước; nếu phát sinh sau phát hành, vào kỳ phát sinh. Đây là quy tắc báo cáo kế toán của ca giả TT133, không suy kỳ hóa đơn và khai thuế. Nếu chỉ biết cùng ngày mà không có thứ tự hoặc thiếu chứng từ xác nhận, không tự kết luận.

Ca giả: bán năm 2024, BCTC 2024 phát hành 15/03/2025; giá bán được giảm 1 triệu, không trả hàng nên không đổi giá vốn. Năm 2025 có doanh thu 12 triệu, giá vốn 6 triệu, chi phí quản lý 1 triệu. Nếu phê duyệt giảm giá 14/03, kỳ 2025 [02] = 0; [10] = 12 triệu, [20] = 6 triệu, [50] = 5 triệu. Nếu phê duyệt 16/03, kỳ 2025 [02] = 1 triệu; [10] = 11 triệu, [20] = 5 triệu, [50] = 4 triệu. Chi phí thuế không có bằng chứng, không xác nhận [60].

Kiểm thử độc lập trên income-review-engine tại e9247e6: hai ca xếp kỳ đúng đạt số trên; đối chứng khác với sổ sai kỳ thì chặn CONTROL_ZERO_CONFLICT; đối chứng chép cùng sai kỳ thì vẫn qua. Engine chỉ kiểm nguồn đã phân kỳ, không có cổng xác minh ngày phát sinh và thời điểm phát hành báo cáo. Đây là giới hạn bản nháp, không phải lỗi trên web công khai. Đầu việc tiếp theo: thu số chứng từ, ngày gốc/điều chỉnh, bằng chứng phát hành và tình huống trở ngại, rồi tính kỳ đối chứng mà không tự ghi vào sổ.

## Cổng soát xét ngày phát sinh, 21:00 ICT

Tùy chọn dữ liệu `tradeReductionCutoff` của `IncomeReview.review` chỉ dùng nội bộ. Khi bật, xác nhận TT133, cùng đơn vị, năm dương lịch theo `YYYY-01-01/YYYY-12-31`, một khoản giảm trừ đủ điều kiện duy nhất thuộc doanh thu năm liền trước, và các ngày trong cùng múi giờ Việt Nam. Chứng từ bán, phát sinh giảm trừ và xác nhận ngày phát hành dùng tham chiếu duyệt riêng, không trùng nhau hoặc trùng tham chiếu sổ/bảng kiểm. Mã không đọc hay xác thực tài liệu chứng từ. Không hỗ trợ mua hàng, chiết khấu thanh toán, nhiều khoản trong cùng nhóm hoặc phân kỳ ngoài phạm vi này.

Số năm đang kiểm kỳ vọng từ bằng chứng riêng: trước ngày phát hành = 0 cho ca này, sau ngày phát hành = số đã xác nhận. Nếu cùng ngày hoặc thiếu ngày hợp lệ, tạm dừng; phiên bản này không phân thứ tự trong cùng ngày. Nếu đã đối chứng và vẫn lệch sổ, chặn, không tự sửa [02] hoặc ghi sổ. Nguồn thuế vẫn do kiểm riêng; không giả định thuế, giá vốn hay số [60]. Không thiết lập bằng mặc định cho những luồng đang dùng.

Tái lập hai ca ngày đúng [50] 5/4 triệu, chặn hai ca mà sổ và bảng tổng hợp cùng sai, ca cùng ngày, sai múi giờ, trùng nguồn, sai kỳ và thiếu bằng chứng. `node --test tests/income-review.test.cjs` đạt 12/12. Đây là API nội bộ nhánh ứng viên; chưa có UI hoặc bản phát hành và không sửa khung Excel/XML.
