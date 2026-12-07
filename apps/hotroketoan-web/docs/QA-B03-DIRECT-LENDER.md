# B03-DNN TT133: bên cho vay thanh toán thẳng

Phạm vi kiểm nội bộ: đơn vị riêng áp dụng TT133, năm 2025, VND, chỉ nhóm giao dịch vay trả thẳng đã xác nhận, một chứng từ giải ngân khớp một chứng từ đối ứng. Không suy khoản vay từ thiếu dòng sao kê. Không xử lý khoản vay quay vòng ngắn trình bày thuần, ngoại tệ, thanh toán gộp, lãi/phí, hay phần còn lại của B03.

[Căn cứ TT133 bản ký, Phụ lục 2 mục 2.4.1.10](https://sotaichinh.hanoi.gov.vn/sotaichinh/files/files/cgtdt/web/images/upload1/file/133%20TT-BTC_phan2_signed.pdf#page=42): bên cho vay chuyển thẳng cho nhà cung cấp/nhà thầu không qua tài khoản doanh nghiệp thì trình bày cả dòng tiền vào tài chính và dòng ra kinh doanh hoặc đầu tư theo giao dịch. Dùng mã theo [mẫu B03-DNN](https://vbpq.mof.gov.vn/DKC.FileManagement/FileStorage/File/19990#page=14).

Ca giả ngân hàng trả nhà cung cấp hàng 70 triệu và nhà thầu tài sản 50 triệu. Doanh nghiệp không có biến động tài khoản cho hai khoản này; [02]/[20] −70 triệu, [21]/[30] −50 triệu, [33]/[40] +120 triệu, [50] 0. Kê cả nhóm thành 0 hoặc đảo hai nhóm chi vẫn khớp thay đổi tiền ròng nhưng không đúng chỉ tiêu. Không tạo bút toán tiền ảo và không đổi nguồn sổ.

Đầu vào ba Excel giá trị tĩnh: xác nhận giải ngân, chứng từ đối ứng đã duyệt phân loại, số trên bản B03 của **riêng nhóm này**; cùng phạm vi, không chấp nhận thiếu mã, sai ngày/số/nhà cung cấp hoặc chưa có phân loại. Đầu ra Excel soát xét có dấu vết và hai mã cho từng giao dịch; không phải BCTC pháp định và không chỉnh giao diện. 10 ca đọc Excel thật, đối chiếu lại kết quả và kiểu ô số; không thử nhập HTKK.

```sh
python scripts/qa-b03-direct-lender.py
```
