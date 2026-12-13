# Hướng dẫn 05/KK-TNCN quý II/2026

Phạm vi: trang chỉ dẫn, không tính hay xuất tờ khai, không tự xác định hồ sơ nào đã được chấp nhận. Nguồn: [Nghị quyết 66.16/2026/NQ-CP](https://vanban.chinhphu.vn/?classid=1&docid=217646&orggroupid=2&pageid=27160) và hướng dẫn chuyển kỳ quý II/2026 của Thuế Gia Lai; đối chiếu thông tin Công văn 4021/CT-NVT ngày 26/06/2026 của Cục Thuế. Chặn dẫn nộp lần đầu riêng tháng 4–6; tháng 4 đã được chấp nhận thì chỉ tổng hợp nghĩa vụ tháng 5–6 cho quý II. Bổ sung tháng 4 đã được chấp nhận là một việc riêng. Không lấy việc có XML làm bằng chứng đã được chấp nhận; không đổi kỳ hay cộng số tự động.

Đối chứng độc lập TT80: tháng 5 và 6 lần lượt khấu trừ 1,4 và 1,6 triệu, đều thuộc quý II, nên [29] = 3 triệu trong tình huống tháng 4 đã được chấp nhận. Gộp lại 1,2 triệu của tháng 4 tạo 4,2 triệu, sai 1,2 triệu. Chỉ để đối chiếu chỉ dẫn, không phải ca web tạo tờ khai; không nhầm với chỉ tiêu trên 05/QTT.

Chạy `node --test tests/tax-filing-pit-q2.test.cjs` và `CHROMIUM_PATH=/path/to/chromium python scripts/qa-pit-q2-guide.py http://127.0.0.1:4831` với dist được phục vụ cục bộ. Xác minh đổi kỳ trên màn hình 390 px, mất nút dẫn nộp lần đầu theo tháng 4–6, giữ tháng 3, nhánh bổ sung tháng 4, cả hai chế độ quý II và không áp dụng nhầm sang GTGT. Không đăng nhập, không thử nhập HTKK hoặc nộp thuế.
