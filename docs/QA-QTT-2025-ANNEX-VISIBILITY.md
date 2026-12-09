# 05/QTT-TNCN 2025: chặn nguồn đối chứng phụ lục có phạm vi bị ẩn
Đây là kiểm soát chứng cứ trong luồng so sáu chỉ tiêu TT80 kỳ 2025, lần đầu. Không đổi mẫu hoặc công thức, không mở xuất XML hay xác nhận hồ sơ nộp HTKK. Danh mục ghim HTKK 5.8.6: 260 mục, TT80 B9 mã 953/XML 2.9.3; mẫu Excel tham chiếu gốc SHA256 eb948994ab364965b6545cda88294e011605a643a88bb9c5cf5412bdd6008e11.

- Bản cũ báo khớp 6/6 khi nguồn 05-1/05-2 có dòng số liệu, cột dữ liệu, một cụm cột hoặc dòng tiêu đề bị ẩn.
- Bản sửa kiểm thông tin ẩn của sheet/cột/dòng trước khi đọc số. Bốn ca có dữ liệu bị ẩn giữ nguyên nguồn và yêu cầu hiện lại ô xác định: Nguon!A2, Nguon!D1, Nguon!E1, Nguon!A1. Dòng ẩn không có dữ liệu không cản luồng. Không áp quy tắc mới lên sheet Header hoặc cấu trúc ẩn hợp lệ của tờ mẫu.
- Chromium 390px: thử cả tệp .xls BIFF8 trên bộ khung chính xác, tệp .xlsx và dữ liệu hoàn toàn giả lập. openpyxl mở lại số nguồn, mã có số 0 đầu và tổng độc lập [23]/[24]/[25]/[31]/[32]/[33] = 140m/100m/40m/5,2m/3,3m/1,9m. Ca lệch thật 1 VND tiếp tục bị báo. Không dùng dữ liệu thật, không gửi dữ liệu khỏi localhost, không thử nhập HTKK Windows.
