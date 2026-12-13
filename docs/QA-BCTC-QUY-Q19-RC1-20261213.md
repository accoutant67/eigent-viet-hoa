# BCTC quý Q19-RC1: nghiệm thu độc lập và lỗi chặn phát hành

Bản ứng viên trên 23ecbbd9, chỉ năm tệp BCTC thay đổi. Đã kiểm áp và hoàn tác về đúng byte cả 359 tệp nền. Hai ca quý I qua giao diện nhập sổ, gồm bộ 18.034 dòng, tải và mở lại Excel 14 sheet: tài sản 2.448 = 106 + 2.342, sau thuế 92, tiền cuối 1.447. Excel giữ 39 dòng chứng cứ tài khoản, 33 đối chứng KQ, B03 theo vế và SHA tệp đã kiểm. Một tài khoản ngân hàng theo tháng được kiểm riêng, 4 tệp Excel tải thật, tất cả ô của 5 sheet khớp bản đang chạy; kiểm sai kỳ và lệch bù 1 đồng vẫn chặn.

## Chặn phát hành RC1

Trong mẫu QAQ128 quý I/2028, duyệt và giữ tháng 1, 2, 3. Đang ở tháng 3, thay tệp chứng cứ bằng tệp có SoDu!F2 lệch (TK 112A); đối chiếu tháng và xuất quý đều bị chặn. Bỏ rồi giữ lại riêng tháng 1; RC1 mở tải quý trở lại dù tháng 3 chưa được kiểm lại. Tệp Excel mở lại vẫn trỏ tệp chứng cứ tháng 3 cũ. Không dùng hành vi này để đồng ý triển khai.

Cần theo dõi phiên bản cần rà theo từng tháng, không cho tháng khác mở khoá, hoặc yêu cầu xác nhận rõ nếu cố ý quay lại bộ cũ. Kiểm toàn hành trình sửa, bỏ, giữ lại, thay nhanh, tải rồi mở Excel. Chưa có B09/HTKK và không triển khai tính năng quý.
