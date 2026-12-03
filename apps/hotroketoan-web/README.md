# Hỗ trợ kế toán: ứng dụng web độc lập

Bản nguồn đọc được của website Skill Kế Toán, tách khỏi Electron/React và backend của Eigent. Dùng CSS, HTML, các mã nghiệp vụ và route riêng, không thay primitives, design tokens, contract dự án hay bản nháp PR khác. Website được triển khai qua Sites, không phải GitHub Pages.

## Chạy để kiểm
- Node 20+; không cần cài gói Node. `node --test tests/*.cjs`.
- Chạy `python3 -m http.server 8000 --directory dist`, mở localhost:8000. Một số khả năng (mã hóa/đọc folder) cần HTTPS hoặc localhost.
- `/vat.html`: một bảng CSV/XLSX có mã chỉ tiêu được xác nhận. Tệp mẫu giả có trên giao diện. Chọn đúng mẫu/kỳ, rà và duyệt trước khi tải. Tải cặp soát xét XML + Excel từ cùng dữ liệu và có đối chiếu riêng. Tùy chọn điền 13 ô vào bản sao mẫu Excel đã được pin ở phía khách; không đưa file mẫu vào repo.
- `/invoice.html`: kiểm CSV/XML hóa đơn theo kỳ và ghi CSV ngoại lệ.
- `/journal.html`: CSV bút toán Nợ/Có và danh mục tài khoản, cho cân đối phát sinh và số dư nếu đủ.
- `/htkk.html`: danh mục tệp, chỉ xem folder trên thiết bị khi được cấp quyền cho tab. Không tự tải tệp lên hay đồng bộ lúc tab đóng.
- `/progress.html`: bảng 38 mục và CSV tiến độ. Các mục dùng chung processor (hóa đơn, đối soát, định danh, văn bản) vẫn giữ tên nghiệp vụ riêng.
- Tạo tài liệu Word, PDF/OCR, nộp thuế, thuế suất pháp lý tự động, tenant server, đồng bộ nền và XML chính thức HTKK chưa được công bố là sẵn sàng.

## Bảo mật và lưu phiên
Mã công khai, tệp và kết quả không gửi lên máy chủ. Trang nghiệp vụ chặn kết nối mạng từ JavaScript bằng CSP; không dùng CDN hay script bên thứ ba. Phiên VAT có thể lưu mã hóa AES-GCM và PBKDF2 bằng lựa chọn rõ ràng trên IndexedDB, chỉ trên cùng trình duyệt và tên miền. Việc mở phiên không khôi phục quyền duyệt; phải rà lại. Không lưu khi dùng thiết bị dùng chung. Quên mật khẩu hoặc xóa dữ liệu trình duyệt không thể khôi phục. Không có tài khoản dùng chung, cơ chế cấp quyền nhóm hay máy chủ lưu hồ sơ.
Đổi sang tên miền riêng tạo origin mới: phiên cũ không tự chuyển. Hãy tải và giữ kết quả cần thiết trước khi chuyển, không đồng bộ bản mã hay tệp kế toán qua GitHub.
Nếu cần đồng bộ nền: lựa chọn bật một thư mục chỉ đọc qua chương trình Windows được chủ máy cài/chấp nhận, hoặc kết nối Drive/OneDrive riêng với quyền tối thiểu và backend cách ly từng người, kiểm quyền và có thể hủy cấp phép. Chưa bật cả hai và không lưu đường dẫn máy cá nhân.

## Tái sử dụng có kiểm chứng
- [MausBot / PR #2](https://github.com/accoutant67/eigent-viet-hoa/pull/2), head `ac7019831e553d64ff925e92e794f31fb33172f4`: cách rà MST, chiều nghiệp vụ, trùng, kỳ, mã chỉ tiêu tường minh, kiểm độc lập. Không bê mẫu nháp XML hoặc code Windows sang chạy web.
- [Kiểm workbook / PR #1](https://github.com/accoutant67/eigent-viet-hoa/pull/1): truy ngược dòng nguồn và soát tỷ lệ/giá trị. Các PR #3–#5 vẫn là bản nháp, không lấy phát biểu về hỗ trợ sản xuất.
- [DuyAI Lab](https://duyailab.com/nghe/ke-toan/) và [bộ skill tham chiếu](https://github.com/nguyenvansuai/skill-ketoan-tai-chinh): học mẫu thao tác, diễn giải lại theo nhu cầu, không cài script hoặc dùng mức thuế từ prompt.
- [Cục Thuế – Hỗ trợ kê khai](https://www.gdt.gov.vn/wps/portal/home/hotrokekhai): kiểm phiên bản, biểu mẫu và kỳ. Ghi nhận căn cứ và thử nghiệm trước khi áp dụng thay đổi; không suy từ tên file.
- Tất cả các module thuế xuất dưới nhãn nội bộ khi chưa đủ căn cứ pháp định. Cần XML kết xuất/nhập đối chứng cùng phiên bản/kỳ và kiểm XSD. Không nộp, ký số hoặc ghi sổ.

## Luồng soát xét bổ sung

- `/tndn.html`: cầu nối nguồn kế toán theo năm, với điều chỉnh, lỗ và tạm nộp do người dùng xác nhận. Không xác định thuế phải nộp hoặc lập 03/TNDN.
- `/bank.html`: khớp sao kê và hóa đơn một-một theo tham chiếu và số tiền, cùng phạm vi đã xác nhận. Không suy thanh toán từ số tiền, không ghi sổ.
- `/merge.html`: gộp CSV/XLSX dạng giá trị, giữ truy vết tệp/sheet/dòng, giữ nhóm trùng trong ngoại lệ; xuất Excel có ba sheet. Không dùng để sửa mẫu gốc.
- `/document.html`: công văn và giải trình chung từ thông tin nhập trực tiếp, xuất DOCX chỉnh được và không cần mẫu tải lên. Tham khảo [mẫu trình bày 1.5, Phụ lục III Nghị định 30/2020/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf#page=48). Với hồ sơ theo biểu mẫu bắt buộc, không sinh công văn thay thế; tra nguồn chính thức theo thủ tục, cơ quan nhận và kỳ. Đây không phải tổ hợp mẫu pháp định mọi hồ sơ.
