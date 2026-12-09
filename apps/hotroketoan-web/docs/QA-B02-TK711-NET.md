# B02-DNN TT133 [31]: đối chiếu thu nhập khác với sổ đã rà

08/12/2026 ICT. [Công báo TT133, trang in 37–38](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=36): [31] dựa trên Nợ 711 đối ứng Có 911 sau loại phần thu gộp thanh lý/nhượng bán TSCĐ; riêng thanh lý chỉ cộng phần lãi sau giá trị còn lại và chi phí thanh lý, không lấy lỗ vào [31]. Loại trừ nội bộ khi phạm vi báo cáo yêu cầu. Số từ sổ là số đã rà, không tự ghi sổ, suy tỷ lệ, tách VAT hay bổ sung số thiếu. Chỉ nhận số VND nguyên không âm, cả hai năm, nguồn và người rà riêng. Không mặc định 0.

Đối chứng không dựa vào mã: phần thu thanh lý 15 triệu, giá trị còn lại và chi phí 10 triệu, lãi ròng 5 triệu; chi phí khác ngoài thanh lý 11 triệu. B02 đúng [31]=5, [32]=11, [40]=-6, LNST 5 triệu. Nếu ghi gộp thành [31]=15 và [32]=21, 12 phép kiểm công thức và 18 phép đối chiếu sổ cũ vẫn đúng. Cổng [31] mới phát hiện J32 thừa 10 triệu, dẫn nguồn tới SoDoiChieuB02 dòng 16. Không tuyên bố đã kiểm [32]. Năm trước [31]=1 triệu.

Dùng `tests/qa-b02-515-net-browser.py` trên tệp khung chính thức HTKK 5.8.6 ngoại tuyến, tệp giả, 390 px; chạy ca cả khi không bật mục này, thiếu năm, âm, đúng và lệch. Không khẳng định nhập HTKK Windows, không phát hành BCTC.
