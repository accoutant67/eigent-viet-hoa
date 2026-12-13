# 01/GTGT TT80: soát tùy chọn Phụ lục IV Mục I [05]/[06]

08/12/2026 ICT. Nguồn [Công báo NĐ 180/2024, mẫu trang in 83–84](https://congbao.chinhphu.vn/tai-ve-van-ban-so-180-2024-nd-cp-43749-54046?format=pdf#page=82): [05] là giá trị mua vào chưa thuế, [06] là thuế GTGT mua vào của nhóm được giảm. Cục Thuế HTKK 5.7.1 §1 công bố cảnh báo khi điền Mục I mà [06] không nhỏ hơn [05]. Trong nhánh đã rà, cả hai số bằng 0 chỉ là xác nhận rõ không có nhóm mua vào; không lấy ô bỏ trống làm 0.

Chỉ đối chiếu hồ sơ lần đầu theo phương pháp khấu trừ của tháng 03/2025 hoặc quý I/2025 đã có doanh thu bán ra thuộc nhóm giảm và đã qua soát Mục II. Dữ liệu mua lấy từ nguồn đã rà độc lập, không chép lại số từ phụ lục và không lấy toàn bộ [23]/[24]. Không kết luận đủ điều kiện giảm hoặc [25] được khấu trừ; không suy hồ sơ chỉ phát sinh mua vào. Thiếu nguồn có thể không bật bước này, bản xem Mục II giữ nguyên và ghi “Chưa đối chiếu Mục I”. Hai đường xuất vẫn khóa nếu có 8%; không tạo tờ khai/phụ lục mới, không xác minh HTKK Windows.

Oracle nội bộ: mua đủ điều kiện 10 triệu +800.000, mua 10% 20 triệu +2 triệu; tổng [23]=30 triệu, [24]/[25]=2,8 triệu (xác nhận đủ khấu trừ ở tình huống), [05]/[06]=10 triệu/800.000. Bán 8% 50 triệu +4 triệu, [07]/[08]=50 triệu/1 triệu; nếu [22]=0 và không điều chỉnh thì [40]=1,2 triệu. Chuyển 1 đồng từ thuế mua 10% sang 8% giữ tổng 2,8 triệu, vẫn phải báo sai [06]. Nhánh vẫn chặn thiếu chứng cứ, số không phải tiền nguyên và [05]/[06] vượt [23]/[24].

Chạy `node --test tests/vat-annex4-purchase.test.cjs` và `python scripts/qa-vat-annex4-purchase.py <dist> <chromium>`. Chỉ bản nháp; test mở lại Excel quý ở ca không có phần giảm để kiểm đường cũ. Chưa có khung xuất Excel gốc tháng đã nghiệm thu riêng.
