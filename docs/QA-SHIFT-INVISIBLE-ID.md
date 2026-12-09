# Đối chiếu ca: kiểm ký tự không nhìn thấy trong mã nhân viên
09/12/2026, 19:30 ICT · Bản nháp đã chạy Chromium. Không thay đổi MST, BHXH hoặc tính công/lương.

- Cùng một mã nhìn là 0007. Hai thời đoạn 08:00–09:00 (60 phút) và 08:30–10:00 (90 phút) trùng 30 phút. Khi ô A3 có ký tự U+200B, bản cũ coi thành hai người và tổng hợp riêng cả 60 lẫn 90 phút thành hai dòng hợp lệ, không gắn cảnh báo.
- Bản mới kiểm ký tự điều khiển/định dạng trên ô chữ gốc trước khi trim (không tự cắt hoặc gộp mã), chỉ rõ `CaLam!A3` và giữ tải. Kiểm với U+200B, U+2060, BOM cuối ô và tab. Ca nhập lại A3 đúng chữ 0007 phát hiện trùng 30 phút, không điền tổng cá nhân; hai mã thật khác nhau `0007`/`NV-THƯ` vẫn có 60/90 và nguyên dấu.
- Dùng mẫu thật tải qua giao diện cục bộ, dữ liệu giả, tải kết quả và mở lại XLSX độc lập: khung, số dòng nguồn 2/3 và định dạng văn bản giữ nguyên. Hồi quy kiểm mã số Excel và 29 ca MST/BHXH/lương đạt, một mẫu .xls bên ngoài không dùng. Chưa thử HTKK/VNPT Windows và chưa phát hành.
