# Excel đối chiếu hóa đơn lũy kế giữ số lẻ — 07/12/2026, 20:00 ICT

Chỉ sửa bản nháp PR #6. Lỗi được tái hiện trong Chromium 390 px: hai XML giả cho tiền hàng 300,25 và tiền thuế 25,01; màn hình tính đúng, nhưng tạo Excel thất bại vì bộ ghi chung không chấp nhận JavaScript Number có phần thập phân. Không thay quy tắc nghiệp vụ hoặc bộ ghi dùng chung. Xuất số có lẻ dạng văn bản chính xác, giữ số nguyên trong giới hạn an toàn là số; không làm tròn. Hóa đơn lũy kế vẫn chỉ để đối chiếu, không xác nhận đủ hồ sơ hoặc đưa vào tờ khai.

Sau sửa: tải Excel thật và mở lại bằng openpyxl, giữ tổng 300,25/25,01/325,26; mở tiếp lũy kế và bổ sung hóa đơn giả 99,75/4,99, tổng thành 400/30/430, nhóm cùng mức giữ 200/10 dạng số. Ca rất lớn 9.999.999.999.999.999,99 giữ đúng dưới dạng văn bản. Mười bài kiểm thử Node đạt, gồm ca lũy kế đi qua bộ ghi Excel. Không triển khai hoặc sử dụng chứng từ thật.
