# Tra mã HTKK chính xác (5.8.6)

Nguồn là menu trong bản cài Cục Thuế [HTKK 5.8.6](https://gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/d26a7bdf-eb55-48eb-9974-76c575cf6fad), khóa SHA-256 trong script. Truy vấn toàn chữ số dài 3–4 được so sánh với mã khai báo, không ghép chuỗi từ tên, phiên bản và căn cứ. Chuỗi như 01/GTGT tiếp tục đối chiếu như trước.

Trước sửa, mã 892 cho 41 kết quả, kể cả GTGT 2032 do các chữ số trong TT89/2026. Menu gốc cho duy nhất N8, 03/TNDN TT80, XML 2.9.4. Mã 2122 chỉ cho Z4, 05/GTGT TT89 XML 3.0.9; mã 401 vẫn giữ hai bản ghi chính thức. Kiểm tra mã GTGT và QTT-TNCN cặp TT80/TT89, lọc mâu thuẫn, mã không có, tra tên và xóa bộ lọc trong Chromium ở hai cỡ màn hình, dùng menu gốc làm đối chứng.

Chạy: `python scripts/qa-htkk-catalog-exact-code.py dist <menu.xml-gốc-HTKK-5.8.6> <chromium>`. Đây là kiểm tìm mẫu, không thay hiệu lực theo kỳ và không chứng nhận xuất/nhập trên HTKK.
