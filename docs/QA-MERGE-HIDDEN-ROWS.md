# Gộp Excel: giữ lại tệp có dòng ẩn chứa dữ liệu
09/12/2026 · Bản nháp, chưa phát hành.

Ẩn dòng không xóa nội dung khỏi workbook. Khi xử lý nhiều nguồn, phần mềm không suy rằng dòng đang ẩn thuộc hay không thuộc phạm vi. [Microsoft Support: sao chép ô/dòng đang hiển thị hoặc toàn bộ vùng](https://support.microsoft.com/en-us/excel/move-or-copy-cells-rows-and-columns#bkmk_copyvisible).

Chromium 390 px với hai tệp Excel giả: nguồn thu có 20.000 VND đang hiện và 700.000 VND ở dòng 3 ẩn; nguồn thứ hai có 40.000 VND đang hiện. Nhánh cũ cho xuất 760.000 như đủ tệp. Bản sửa giữ lại tệp đầu và nêu Doanh thu!3; chỉ xuất bản tạm 40.000, mở lại có số 0 đầu và khung Excel. Không tự loại riêng dòng ẩn rồi dùng phần còn lại của tệp để khớp hoặc chống trùng. Một mình tệp bị chặn không xuất; nếu bỏ ẩn đúng phạm vi, hoặc chỉ ẩn dòng trống, toàn bộ 760.000 vẫn tính. Dòng tiêu đề ẩn cũng bị giữ; kiểm cả khi không chọn cột cộng vì vẫn có thể gộp sai dữ liệu. Không kiểm mọi cơ chế ẩn cột/sheet, không áp vào trang ngân hàng.

Hồi quy theo ca bản địa của Excel: phần trăm, ngày/giờ, ngoại tệ, định dạng hợp lệ và xuất khi không cộng đều không đổi. Hai ca chạy bằng `qa-merge-hidden-rows.py` và `qa-merge-native-percent.py` trên bản sao ứng viên. Không dùng chứng từ thật, không ghi đè nguồn.
