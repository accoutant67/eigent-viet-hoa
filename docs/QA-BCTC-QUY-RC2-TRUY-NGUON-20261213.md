# BCTC quý RC2: nghiệm thu độc lập phiên bản nguồn dù tổng không đổi

Bản soát xét nội bộ, chưa phát hành. Ca mới trên RC2, ba tháng Q1/2028 qua widget /bctc, một đơn vị giả, VND và hai tài khoản ngân hàng. Hai bút toán phi tiền đối nghịch trong sổ giả tháng 02 reclass 131 và 156 cùng ngày. Chỉ là tình huống kiểm phần mềm, không phải hướng dẫn định khoản thực tế.

1. Nhật ký, cân đối ngoài và sổ khóa lần đầu cùng ghi mỗi dòng 17 VND: lưu tháng, tải và mở lại thật 14 sheet, có cả hai dòng gốc 13/14 và bằng chứng SoKhoa 9/10.
2. Thay bằng nhật ký và cân đối ngoài cùng nâng lên 18 VND, giữ nguyên kết quả tổng và vẫn khớp sáu cột. Nếu SoKhoa giữ 17 VND, web chặn tại Nhật ký dòng 13 / SoKhoa dòng 9 và tháng 02 cần rà; không tải quý cũ.
3. Đổi SoKhoa đúng 18 VND và duyệt lại đúng tháng: Excel 14 sheet mở lại có cả hai dòng 18, hash mới của Nhật ký, SoKhoa và cân đối ngoài. B01/B02/B03, bảng cầu nối và SHA của các nguồn tháng Một, tháng Ba không đổi. Kết quả vẫn 2.448 = 106 + 2.342, sau thuế 92, tiền cuối 1.447.

Bằng chứng chỉ xác nhận luồng soát xét và nhận diện phiên bản. Không xác thực chữ ký, không có B09/HTKK và không triển khai tính năng quý ở lượt nền.
