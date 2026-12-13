# Soát sáu cột F01-DNN theo sổ đã khóa, TT133 năm 2025

[Phụ lục 2, Công báo trang 32](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15526?format=pdf#page=31) có số dư đầu, phát sinh trong kỳ, số dư cuối; mỗi nhóm gồm Nợ và Có. Bản này là công cụ đối chiếu nội bộ, không phải mẫu HTKK, không tự tạo F01 pháp định. Không đề xuất cấu trúc cấp tài khoản cho doanh nghiệp và không tự cộng gộp số dư theo đối tượng.

Chạy `python scripts/check-f01dnn-balance.py so-da-khoa.xlsx snapshot-f01.xlsx ket-qua-moi.xlsx` với openpyxl. Hai bộ XLSX dùng số tĩnh đã xác nhận và cùng đơn vị/năm dương lịch 2025, VND, báo cáo riêng TT133, cùng danh mục và cấp tổng hợp đã duyệt. Hai mã nguồn khác nhau giúp ghi vết chứ không tự chứng minh sổ đã khóa hoặc nguồn độc lập.

- Mỗi tệp có sheet `PhamVi`, tiêu đề `key,value`: `start,end,currency,regime,form,scope,approved,complete,level,entity,ref,chartRef`. Tham số cố định: 2025-01-01, 2025-12-31, VND, TT133, F01-DNN, RIENG, TRUE, TRUE, ONE-APPROVED-LEVEL. Từng nguồn có mã riêng.
- Tệp sổ có sheet `SoDaKhoa`, bản chụp số cần so có `F01-SoatXet`. Hai sheet dùng các cột theo thứ tự `account,name,openingDebit,openingCredit,periodDebit,periodCredit,closingDebit,closingCredit`. Bản chụp có dòng cuối `TOTAL` / Tổng cộng. Nhập mã dưới dạng văn bản và số tiền nguyên dạng số. Dòng của tài khoản phải bao phủ hết bộ một cấp, không xuất chung tài khoản cha và tài khoản chi tiết đã cộng vào cha.
- Chặn bảng lệch tổng, sai cột, sai danh mục, lệch dù chỉ 1 đồng hoặc bỏ trống. So cả 6 cột từng tài khoản, không chỉ coi hai bên tổng cân là đạt. Đầu ra Excel mới lưu hai dấu vân tay và bảng số đã đối chiếu; không sửa bản nguồn.

Ca đối chứng độc lập: số dư đầu ngân hàng và vốn góp 100 triệu. Bán chịu 20 triệu; một khách khác ứng trước 5 triệu. Bút toán kết chuyển 511 qua 911 rồi qua 4212, mỗi bút toán 20 triệu. Sổ giả lập báo tổng đầu 100 / 100 triệu, phát sinh 65 / 65 triệu, cuối 125 / 125 triệu, trong đó 131 cuối kỳ theo hai cột sổ đã duyệt 20 triệu Nợ và 5 triệu Có. Ca gộp thành 15 / 0 vẫn cho tổng hai bên cân 120 / 120 nhưng không khớp hai cột với sổ. Đây là đối chiếu với biểu hiện gross đã xác nhận riêng trong fixture, không áp một quy tắc trình bày tự động cho mọi hồ sơ. Thử đổi 1 triệu giữa hai tài khoản cũng giữ tổng 6 cột nhưng bị chặn.

`python scripts/qa-f01dnn-balance.py`: 7 ca, tạo và mở lại Excel thật; chưa nối web/HTKK, không xác minh chế độ khác.
