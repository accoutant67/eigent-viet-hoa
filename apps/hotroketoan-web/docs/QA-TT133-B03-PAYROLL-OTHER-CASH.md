# B03-DNN [03] – Không xác nhận đủ năm khi nhật ký còn khoản lương ngoài tài khoản rà

[TT133, Công báo, tr.43 (PDF trang 42)](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=42) quy định [03] dùng khoản lương và các khoản tương ứng đã chi, lấy sổ tiền (TK111, 112) đối chiếu với chi tiết TK334, trình bày âm. Không coi một tài khoản ngân hàng là toàn bộ nguồn trả lương.

Đáp số độc lập 2025: có 4 triệu lương qua 11211 đang rà và 3 triệu theo hai ca riêng qua 1111 hoặc 11212. Tổng [03] âm 7 triệu và [07] âm 5 triệu. Biến thể ghi nhầm [03] âm 4 triệu và [07] âm 8 triệu, còn [20] 42 triệu và [70] 195 triệu. Cả sổ và sao kê 11211 vẫn khớp nhưng không nên kết luận toàn kỳ.

Chỉ chặn xác nhận đủ khi đã thấy cặp đối ứng trực tiếp hai vế, đồng ngày, cùng số tiền, Nợ TK334 và Có TK111/112 ngoài tài khoản đã chọn. Không tự cộng phân loại, không xử lý chứng từ nhiều vế, không suy tài khoản đang chọn bao phủ toàn bộ và không thay số. Khi bỏ chọn xác nhận toàn kỳ thì giữ kết quả đã đối chứng trên tài khoản đó; không ghi chênh lệch hoặc báo khớp toàn đơn vị. Chỉ khi chỗ đó đủ nguồn mới được đánh giá tiếp.

Chạy `python scripts/qa-tt133-b03-payroll-other-cash.py <dist> <_33_b01a_dnn_bctc_232.xls> <chromium> --patched`; bỏ cờ ở baseline. Khung cài đặt 5.8.6 đúng SHA (kiểm trong script); không gửi/ghi đè tệp nguồn. Chỉ Excel rà soát; chưa kiểm nhập HTKK trên Windows, không phát hành hồ sơ pháp định.
