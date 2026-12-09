# Cửa đối chứng dòng tiền cho bộ ba khung BCTC giả lập

Phạm vi: đúng ba tệp Excel khung gốc đã xác minh của bài thử 2025, VND. Không áp bảng ghim mã chứng từ cho doanh nghiệp khác; không chứng nhận bộ BCTC pháp định hoặc nhập HTKK. Nền tham khảo: [TT133 trên Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-133-2016-tt-btc-21048/15524.htm). Mã và ô kiểm đọc từ khung thử đã xác nhận, số và ý nghĩa lấy từ bộ chứng từ đối chứng.

## Ca độc lập

CT19/2 là chi thuế TNDN 50 triệu trong bộ giả nên [05] −50 triệu; [07] −90 triệu, [34] 0, [21] −330 triệu. Nếu cả nhật ký và sổ tiền đồng ý với mã sai, chỉ kiểm hai nguồn khớp ký hiệu không bắt được sai. Kiểm toán độc lập từng dòng phát sinh tiền, chiều, số tiền và mã trước khi điền, sau đó kiểm tổng từng nhóm và giá trị theo mã được tính.

| Tình huống | [05] | [07] | [34] | HĐKD | HĐTC | Tiền cuối |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Đúng | −50 | −90 | 0 | 220 | 500 | 1.390 |
| Hai nguồn cùng chuyển sang [34] | 0 | −90 | −50 | 270 | 450 | 1.390 |
| Hai nguồn cùng chuyển sang [07] | 0 | −140 | 0 | 220 | 500 | 1.390 |

Đơn vị triệu đồng. HĐĐT −330, tổng lưu chuyển +390 không thay đổi ở cả ba.

## Kiểm thử

- A, trước sửa: cả hai ca sai đều tải được. Mở lại Excel xác nhận D17 mất −50 triệu, D34 hoặc D19 sai, D41 vẫn 1,39 tỷ.
- B, sau sửa: xác định CT19/2 và mã cần [05], dừng trước bước chọn định dạng; sau ca đúng rồi chạy ca sai, thu hồi liên kết tệp lượt trước. Sửa về nguồn gốc chạy lại được.
- Ca đúng tải ba Excel thực qua Chromium rồi mở lại. Giữ nguyên công thức, kiểu ô, vùng gộp và các phần ngoài sheet được điền; chỉ điền giá trị đã đối chứng. Không có lưu lượng ngoài loopback; XML khóa.
- Unit kiểm thêm sai sang [21], thiếu chứng từ, và sai cache [05] dù dòng đối chứng còn đủ. Hồi quy bảo toàn 682 + 5 + 2 đạt, hai ca tùy môi trường bỏ qua. Chưa phát hành, không sửa ba phân hệ đã chốt.
