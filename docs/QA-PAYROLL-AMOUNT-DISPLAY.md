# Chặn kiểu hiển thị tỷ lệ và định tỷ số nghìn/triệu trong lương
09/12/2026, lượt 18:00. Chỉ nhánh rà; không đổi nghiệp vụ MST/BHXH hoặc quy tắc tính khấu trừ.

- Chromium 390px, tải mẫu lương gốc rồi điền một hàng tổng hợp giả với mã `0007`, kỳ 2026-12 và tất cả khoản trừ bằng 0. Mẫu cũ đọc và báo khớp khi ô lương cơ bản C2 hiển thị 100% (số thô 1), 1% do dấu phần trăm literal, 12 do làm tỷ số nghìn (12.000), hoặc 12.0M (12.000.000). Khớp số thô không chứng minh được số nguồn theo VND.
- Cổng đọc kiểu ô trong ứng viên báo đúng C2, không cho xuất với định dạng trên, không tự thay đổi số. Không đổi phép đối chiếu, mẫu Excel hay các ngưỡng về tiền.
- Các ca dấu phân nhóm `#,##0`, chữ VND hoặc dấu phẩy literal và số 0 đầu trong mã vẫn đạt. Tổng thực nhận độc lập là 12.000 + 0 − (0 + 0 + 0) = 12.000 đồng. Mở lại XLSX giữ mã dạng chữ, tiền dạng số, đường kẻ và khóa dòng.
- Ca chung MST/BHXH/lương: 29 đạt, 1 bỏ qua vì chưa dùng mẫu HTKK .xls ngoài. Không kiểm nhập lại HTKK/VNPT; không dùng dữ liệu thật.
