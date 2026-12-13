# Hai ca đối chiếu TNDN và B02 | 06/12/2026

## /tndn: phân biệt số VND và định dạng ngày/giờ

Trên tệp giả lập, ô D6 được ghi 45000 với định dạng ngày hoặc giờ. Bản đang chạy bỏ kiểu hiển thị, đưa 45.000 vào điều chỉnh tăng và tính 40.045.000 trước lỗ, 30.045.000 sau lỗ. Bản ứng viên kiểm kiểu ô tại nguồn sau bước xác minh XLSX, loại đúng D6 khỏi phần cộng và để trống hai kết quả dẫn xuất. Nhật ký Excel chỉ đúng ô. Nguồn đã được đối chiếu giữ số 40.000.000; ca chứng từ xác nhận 45.000 đồng dạng Number khôi phục 40.045.000 và 30.045.000. Không coi kết quả soát xét là thu nhập tính thuế pháp định, không sinh 03/TNDN hay gửi hồ sơ.

Chạy `CHROMIUM_PATH=/path/to/browser python scripts/qa-tndn-amount-style.py http://127.0.0.1:4845 after` trên bản ứng viên. Dùng `before` với snapshot công khai để tái hiện. Ca trình duyệt xác minh hai kiểu dữ liệu sai và hai đối chứng đúng, mở lại Excel bằng openpyxl; hồi quy ca nguồn thiếu, tệp lỗi, khóa trùng, giảm bằng 0 và sửa lại đều thực hiện riêng.

## B02: tài khoản chi phí thuế giả lập

Theo [mẫu và hướng dẫn B02-DNN của TT133, chỉ tiêu 51](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=37), ca giả lập dùng TK 821 và đối chứng chi phí thuế 90 triệu. Lợi nhuận gộp 850 triệu trừ quản lý 400 triệu = 450 triệu trước thuế, còn 360 triệu sau thuế. Nếu nhầm TK 821 thành chi phí quản lý, trước thuế thành 360 triệu và thuế 0 dù số sau thuế và sổ kết chuyển không đổi. CT19 nộp 50 triệu là dòng tiền và thanh toán nghĩa vụ, không phải chỉ tiêu chi phí thuế 90 triệu. Kiểm riêng số dư Có 3334 40 triệu.

`node --test tests/annual-book.test.cjs` chặn hai chiều gán nhóm sai trong ca ghim `TT133-SYNTHETIC`. Không áp quy tắc ghim này cho sổ thực tế, chế độ khác hoặc khẳng định dùng nộp. Không đổi thành phần phát hành.
