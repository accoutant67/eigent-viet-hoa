# 01/GTGT TT89: không bỏ qua cột [32b] và [34a] có số

[Thuế tỉnh Gia Lai hướng dẫn mẫu 01/GTGT](https://gialai.gdt.gov.vn/wps/portal/%21ut/p/z0/bY7LCsIwFES_Jsuaq7VN466iiEURFESzkSTGNBrSV1r17424dTlw5sxghk-YOT4Yzb2pHLchn1l6gSldb7LjYVcs5gTWy_02Jys6gW2KC8y0rcQPNfemYTlmsnJevTw-acMtNwg64xUCp54dAtlLX_YhJokgMrneIpnxLJoCJZEYUxnFqUiTKxFUkPhrzZ2IM41Zq26qVe2ob8NY6X3dzRAgCLLBKFeXvLY996PB_SuVVRf-_GHrBxPv2OoPXfhOgA%21%21/) phân biệt
giá đất đã gộp trong giá bán ([32b] giảm [27]) với trường hợp tách dòng không chịu thuế ([26]).
[34a] chỉ nhập cho phạm vi nghiệp vụ có căn cứ, tác động vào [34]. Danh mục bộ cài thử 5.8.6:
menu Z5, XML 2032/3.0.9; mẫu tương ứng có J63/[32b], J64/[34a], J58/[27], J65/[34], L65/[35].
Không suy từ cách ánh xạ đó rằng một bộ hồ sơ nhập được trên Windows.

Đối chứng Q4/2026: giá đã gộp 120 triệu, giá đất được trừ 20 triệu, thuế 10 triệu;
trong ca đã xác minh [27]/[34]/[35] là 100/100/10 triệu nếu không có mục đặc thù khác.
Bản cũ bỏ cột và xuất 120/120/10 triệu. Ca độc lập chỉ thêm [34a] 7 triệu vào bộ bán 100 triệu:
[27]/[34]/[35] là 100/107/10 triệu theo giả định khoản 7 triệu thuộc đúng mục; bản cũ xuất 100/100/10 triệu.

Bản sửa không quyết định hồ sơ có thuộc [32b]/[34a], không hạch toán, không tự điền thẳng.
Nếu tên cột chỉ rõ một trong hai mã và có giá trị khác 0 hoặc khó diễn giải, dừng ở đúng dòng nguồn,
không tạo tổng hoặc file. Cột trống/0 và ghi chú không gắn tên chỉ tiêu không ảnh hưởng bảng kê bình thường.
Không xóa cột để ép xuất, hãy so với tờ khai chính ở HTKK và tài liệu gốc. Chưa phát hành; không kết luận tương thích.

Đối chứng: `node --test tests/vat-tt89-special-columns.test.cjs tests/vat-ledger.test.cjs tests/vat-independent-2025.test.cjs`;
`python scripts/qa-vat-tt89-special-columns.py <dist> <chromium>` chạy 5 ca Chromium riêng;
tùy chọn cuối `baseline` tái hiện Excel sai trên cây production đã ghim. Chỉ dùng số và MST giả.
