# Nhập xuất tồn: không coi ngày Excel là số dòng chứng từ

Một mã hàng '0001' (giữ số 0 đầu), tồn đầu 12 kg, nhập 5 kg và xuất 3,5 kg: tồn cuối đúng 13,5 kg.
Thêm một hàng nhập trùng và để cột `dong` là số 45000 được Excel trình bày ở dạng ngày, số giờ hoặc phần trăm.
Cả ba biến thể vượt qua bản cũ do số 45000 bị dùng làm khóa dòng mới, dẫn đến tồn 18,5 kg, mặc dù chứng từ chỉ có một dòng nhập.
Bản sửa báo đúng ô C4 và khóa kết quả của lượt đó thay vì tự đoán số dòng. Bản lặp có mã dòng hợp lệ `0001` được nhận ra là trùng với số 1 và giữ lại để rà. Mã hàng và chứng từ vẫn là dạng chữ.

`python scripts/qa-inventory-line-format.py <dist> <chromium>` chạy 6 lần nhập giả và kiểm mở lại hai mẫu trống chỉ có tiêu đề. Thêm `baseline` khi kiểm lại bản công khai cũ được sao từ bản dựng đã ghim. Không có yêu cầu mạng từ luồng nhập, không nút nạp dữ liệu giả. Chỉ soát số lượng một kho trong một tháng; không chốt kho hay tính giá vốn.
