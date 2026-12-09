# Dự báo dòng tiền: không tự tính giao dịch đang ẩn

Bộ giả lập thử riêng tiền đầu kỳ 1.000, thu 12.000, chi 2.000 và một khoản 12.000 nằm ở dòng ẩn, ngày gốc tuần 2 nhưng kịch bản đổi về tuần 1. Bản gốc chép khoản ẩn vào tab Nguon và khiến tuần 1 kịch bản tăng từ 11.000 lên 23.000. Bằng chứng Chromium tải Excel thật; openpyxl đọc lại cả nguồn và kết quả.

Bản sửa chưa tính khi dòng có dữ liệu đang ẩn, báo đúng vị trí, không đưa ra tổng thiếu hoặc bảng có giao dịch ẩn. Dòng rỗng ẩn không ảnh hưởng. Khôi phục hiển thị cho ra số gốc/kịch bản 11.000/23.000 ở tuần 1 và 23.000/23.000 ở tuần 2; kiểm các ô nguồn về mã 0008 dạng chữ, ngày kịch bản, tuần gốc/kịch bản, VND số và viền, freeze pane. Cả tiêu đề ẩn cũng bị chặn và thay tệp lỗi xóa kết quả cũ.

Lệnh: python scripts/qa-cash-forecast-hidden-scenario.py dist /path/to/chromium (thêm --baseline ở bản gốc), python scripts/qa-cash-forecast-id-visibility.py dist /path/to/chromium, node --test tests/*cash-forecast*.test.cjs. Chỉ kiểm trên dữ liệu giả lập; chưa phát hành.
