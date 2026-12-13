# Đọc trực tiếp nhật ký chung TT133 S03a-DNN (07/12/2026, bản thử cục bộ)

**Mục tiêu:** Người dùng có bản Excel theo đúng khung S03a-DNN có thể đưa ngay
vào cùng ô nhật ký trên `/journal.html`, không gõ lại từng bút toán. Danh mục
TK riêng vẫn cần. Không đổi đầu vào chuẩn cũ. Không thay đổi BCTC, ngân hàng
hoặc các phân hệ đã chấp nhận.

Căn cứ: [Phụ lục 4, TT133, S03a-DNN, bản của Bộ Tài chính](https://vbpq.mof.gov.vn/DKC.FileManagement/FileStorage/File/19990#page=167).
Phần hướng dẫn nội dung/mẫu ở chính tài liệu, đoạn “Nhật ký chung (Mẫu số 03a-DNN)”
nói cột H ghi từng tài khoản đã định khoản, các dòng Nợ đứng trước Có. Cột 1 và
2 là số tiền phát sinh theo bên. Cột A là ngày ghi sổ, B/C là số/ngày chứng
từ. Bộ đọc không biến cột H thành một cặp TK, cũng không ghép theo số tiền.

Phạm vi đầu vào: một sheet/trang dữ liệu theo 3 hàng tiêu đề A B C D E G H 1 2
của mẫu; đơn vị VND nguyên ghi rõ, giá trị tĩnh, ngày đủ năm dạng Excel/ISO/
ngày-tháng-năm bằng dấu /, nhận đúng lịch Excel 1900/1904. Mã chứng từ ở dạng
văn bản, giữ số 0 đầu. Nếu các ô A/B/C đều trắng, chỉ kế thừa nhóm chứng từ
liền kề đã nhận dạng, có số thứ tự và đúng một bên phát sinh; một phần thiếu,
khối tái xuất hiện, sai thứ tự Nợ/Có hoặc dòng lạ thì dừng. Số nhận từ một
trang khác khác 0, phần đầu/cuối bất thường và dữ liệu ngoài cột đã kiểm không
được lặng lẽ bỏ. Nếu có dòng tổng chuyển trang thì phải khớp chính xác.
Nếu không có tổng chuyển trang, nêu rõ chưa xác minh độc lập số cộng nguồn.

Bằng chứng Chromium 390px tải XLSX gốc giả (không dùng hồ sơ thật) rồi tải
xuống/mở lại qua openpyxl:
- 5 dòng, 2 chứng từ `0007` / `0008`; tổng mỗi bên 440.000 VND,
  dư Nợ 112 cuối kỳ 780.000 VND; phân biệt ngày chứng từ và ngày ghi sổ.
- Sheet **Dong nguon S03a** giữ tên tệp, worksheet, dòng vật lý, dòng mang
  định danh, STT nguồn, số chứng từ đúng dạng text, ngày, TK, bên, VND số,
  diễn giải và trạng thái đánh dấu ghi Sổ Cái.
- Cùng kết quả trong workbook lịch 1904. Vẫn đọc được định dạng chuẩn cũ.
- Từ chối bút toán lệch 1 VND, tổng cuối trang lệch, dữ liệu trước tiêu đề,
  ô số 7 giả hiển thị 0007, ô số định dạng USD, đơn vị USD ở đầu trang,
  ngoài kỳ, dòng thiếu định danh một phần và dữ liệu sau dòng tổng.
- Không lỗi JavaScript, không request ngoài, không cuộn ngang tại 390px.

Chạy: `python scripts/qa-journal-s03a-browser.py CHROMIUM DIST` từ thư mục này; dùng thư mục ứng viên có
tài nguyên từ bản hai luồng. Chỉ đưa 3 file trong `release/` nếu triển khai.
Không gồm XLSX hồ sơ thật; không thử mọi xuất liệu phần mềm. Không nhận PDF,
mẫu nhiều trang, VBA/công thức, ngoại tệ, TT99 hoặc tệp sai bố cục; không ghi
sổ, không làm sạch dữ liệu tự động, không khẳng định đủ sổ hay đúng BCTC.
