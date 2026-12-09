# Gộp Excel: số hiển thị phần trăm không phải tiền VND

Tệp giả a.xlsx S!C2 lưu giá trị số 1 và hiển thị 100%; tệp b.xlsx là tiền
VND thật 50.000. Trước bản vá, báo cáo cộng thành 50.001 VND. Sau bản vá,
giữ tệp a để rà ở đúng địa chỉ ô, chỉ tổng hợp tạm tính 50.000 ở tệp b;
không cho xuất nếu chỉ có tệp bị giữ. Số 1 VND thật vẫn cộng đúng.
Giữ cột mã dạng văn bản, khung ô, tiêu đề và dòng tổng. Ký tự phần trăm
literal, phần định dạng không dùng, phần trăm ngoài cột được chọn và
chế độ không cộng tiền không bị giữ. Lỗi ngày/giờ và ngoại tệ vẫn được giữ.

Chạy `CHROMIUM_PATH=/path/to/chromium python scripts/qa-merge-native-percent.py dist`.
Đây là kiểm tải → chọn cột → đối chiếu → mở lại XLSX; không phải tờ khai thuế.
