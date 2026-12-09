# Nghiệm thu nội bộ từng chứng từ S03a khi bàn giao BCTC

Tổng phát sinh theo tài khoản có thể vẫn đúng trong khi từng chứng từ mất cân hoặc thông tin trong cùng chứng từ không còn nhất quán. Bản sửa giữ kiểm tra tổng cũ, thêm kiểm tra số dòng vật lý/STT tăng, định danh bắt đầu đúng dòng, không lặp số chứng từ ở khối khác, ngày và số hiệu nhất quán, dòng Nợ trước dòng Có, và tổng Nợ/Có cân từng khối. Chỉ áp dụng cho tệp bàn giao S03a ba sheet.

Kiểm Chromium 390px trên tệp thật do Kiểm nhật ký tải xuống nhưng dùng số liệu giả. Sau khi sửa tệp test, năm ca giữ nguyên tổng tài khoản (tách chứng từ mất cân, nhập hai chứng từ thành một khối trái thứ tự, ngày không khớp, STT lặp và đổi hoa/thường số hiệu giữa các dòng) đều lọt bản cũ, đều bị chặn bản sửa. Các ca hợp lệ tiếp tục mở lại Excel có khung: tài sản 1.000.000, nợ 0, vốn 1.000.000; 14 ca lỗi cũ vẫn bị chặn. Hồi quy điền sáu ô thì khung và công thức gốc không đổi.

Chạy `python scripts/qa-bctc-s03a-handoff.py /path/chromium dist`. Dùng `--voucher-baseline` trên bản ngay trước sửa để tái hiện năm ca lọt. Đây không phải xác thực tính nguyên gốc của hồ sơ, khóa sổ, báo cáo pháp định hoặc chứng nhận HTKK.
