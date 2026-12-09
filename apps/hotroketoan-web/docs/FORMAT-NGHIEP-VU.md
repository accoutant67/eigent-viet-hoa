# Tệp nghiệp vụ: chỉ Excel hoặc XML
- Đầu vào, mẫu tải và kết quả số liệu dùng Excel thật (.xlsx, hoặc .xls khi luồng hỗ trợ đúng định dạng) hoặc XML đúng chức năng. Không yêu cầu chuyển định dạng sang tệp văn bản hay đổi đuôi tệp.
- Màn hình phải tự hiển thị lỗi/chênh lệch và dòng nguồn. Không yêu cầu tải thêm một tệp văn bản để rà. Khi cần tải bảng soát xét hoặc kết quả, xuất Excel; XML chỉ dành cho luồng có cấu trúc XML rõ.
- Giữ mã có số 0 đầu dưới dạng Văn bản; không làm tròn số lớn. Từ chối công thức trong bảng nguồn nếu chưa chốt giá trị ở bản sao. Mẫu có công thức xuất hiện ở đầu ra chỉ được điền ô đã kiểm, không ghi đè công thức.
- Excel→XML chung và XML soát xét VAT không phải XML tờ khai nộp cơ quan thuế. Soạn văn bản hành chính là luồng riêng theo yêu cầu Word/PDF, không phải bảng nhập số liệu.

## Kiểm khung trước khi giao tệp
- Excel soát xét phải có tiêu đề cột rõ, viền thật ở ô dữ liệu và dòng tổng, cố định tiêu đề khi thích hợp; ô số giữ kiểu số (trừ cột mã hoặc luồng lưu nguyên văn được ghi rõ). Trang không có dữ liệu phải nói rõ thay vì chỉ để vài dòng tiêu đề.
- Với mẫu nộp chính thức, giữ đúng khung, chỉ tiêu và công thức của mẫu gốc. Không dùng khung bảng soát xét thay tờ khai chuẩn.
- Mở lại bằng một bộ đọc Excel độc lập sau khi tải qua giao diện và kiểm số, công thức, viền, tiêu đề, dòng nguồn. Các ca đã chạy: Tuổi nợ, Gộp Excel, Dự báo dòng tiền, Kiểm nhật ký. Đây không phải kết quả nghiệm thu đủ 38 nghiệp vụ.
