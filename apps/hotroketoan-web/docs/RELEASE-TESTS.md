# Phạm vi kiểm thử bản web nghiệp vụ

- Tất cả dữ liệu thử là giả lập. Không để file Excel, XML, ZIP, dữ liệu đầu vào hoặc kết quả thật trong GitHub hoặc thư mục triển khai.
- Chạy từ thư mục web: `node --test tests/*.cjs`. Hai suite hóa đơn/nhật ký dùng bộ xác nhận có nhiều ca mỗi tệp; số suite Node không bằng tổng ca nghiệp vụ trong nhật ký. Không khẳng định đạt nếu runner hoặc GUI chưa thực sự được chạy.
- Trình duyệt: thử trình chọn nghiệp vụ, mẫu giả, ngoại lệ, xác nhận, tải và mở lại phiên. Kiểm quyền lưu sai mật khẩu và thử lại sau tải trang. Dùng các nút tệp giả tại từng màn hình. Bộ fixture thực tế do người dùng cung cấp chỉ được đọc riêng, không được dùng cho CI công khai.
- Đối chiếu VAT: 4 hóa đơn, 18 chỉ tiêu; [23] 4.000.000, [24] 340.000, [35] 900.000, [36] 660.000 khi [25]=240.000. Kiểm độc lập bằng số nguyên từ từng dòng trước khi xuất.
- Mẫu Excel: kiểm ngoại tuyến đúng 2 bản sao mẫu đã làm sạch theo mã SHA-256. TT80 và TT89 được đối chiếu riêng 13 ô dữ liệu và công thức đọc lại, các phần ngoài sheet chính giữ nguyên. Không công bố byte mẫu nguồn hay dữ liệu doanh nghiệp. Chưa kiểm Excel desktop hoặc nhập HTKK.
- Hóa đơn: CSV và cấu trúc XML HDon đã khai báo; chỉ kiểm dữ liệu, không kiểm chữ ký số, tình trạng pháp lý hoặc schema HTKK.
- Sổ nhật ký: bút toán đã nhập, đối chiếu Nợ/Có 1.000.000 VND hai bên, số dư cuối 1.500.000 VND hai bên trong ví dụ. Không tự định khoản, lập BCTC hoặc ghi sổ.
- Kiểm phiên local: round-trip dữ liệu mã hóa, sai mật khẩu, dữ liệu bị sửa, xóa phiên và kho dữ liệu không khả dụng. Không dùng mật khẩu thực tế. Không upload tệp lên website.
- Các kiểm thử chưa thay thế nghiệm thu native HTKK, 05/QTT-TNCN, 03/TNDN, mẫu 05ĐK-TH, Word/PDF/ảnh, kiểm thử thiết bị iOS/Android thật hoặc kiểm thử phân quyền đa người dùng trên máy chủ (chưa có máy chủ lưu hồ sơ).

## Nhật ký lỗi và retest

- Giao diện hóa đơn và TNCN bị tràn ở khung 375px (viewport thực 360px khi có thanh cuộn). Đã giữ min-width của ô grid ở 0, giới hạn chiều ngang input và để bảng cuộn trong chính bảng. Chạy lại trên Chrome với khung 375px: VAT, TNCN, hóa đơn, nhật ký, tiến độ đều 360px scrollWidth, bằng viewport. Chưa thử thiết bị iOS/Android thật.
- Đã thử trên Chrome: duyệt và tải cặp ZIP 01/GTGT; lưu phiên mẫu mã hóa, tải lại trang, sai mật khẩu bị chặn, mở đúng và bấm rà lại, không khôi phục quyền duyệt; tải CSV tổng hợp TNCN, báo cáo hóa đơn, cân đối và tiến độ. Mẫu tải thử đều giả lập.
- TNCN: 7 dòng, xử lý 2 và giữ lại 5 ngoại lệ; 22.000.000 thu nhập chịu thuế đã xác minh và 1.150.000 thuế đã khấu trừ theo dữ liệu giả. Không suy từ thực lãnh.

## Luồng bổ sung và CI

- TNDN: 8 nhóm Node; bộ giả lập 7 dòng, 6 qua rà và 1 giữ lại, cầu nối 40.000.000 → 43.000.000 → 33.000.000 VND; tạm nộp 4.500.000 theo dõi riêng. Không kết luận thuế phải nộp.
- Công nợ: 8 nhóm Node; bộ giả lập 7 sao kê, 6 hóa đơn; 700.000 VND khớp chắc. Không cộng dòng mơ hồ hoặc ép ghép một-nhiều.
- Gộp bảng: 4 ca Node; CSV/XLSX đảo thứ tự cột, nhóm trùng giữ cả hai dòng, số tiền lỗi không được cộng. Tệp XLSX đọc lại bằng openpyxl: đúng 3 sheet, định danh có số 0 đầu và ô giống công thức được lưu dưới dạng văn bản.
- Tài liệu: đã thêm dòng trắng quanh heading/danh sách để sửa MD022/MD032. Kiểm tra markdown và bộ test web chạy riêng. Lỗi Frontend Guardrails của ChatBox cũng xuất hiện trên nhánh main trước PR; không sửa hay bỏ kiểm đó trong gói web.
- Các mẫu XML/XSD đối chứng và nhập HTKK vẫn chưa được thử trong vòng này.
- Soạn công văn: 4 nhóm test; đã thử trên Chrome mẫu giả, tải DOCX và đọc lại 2 bảng thể thức, nội dung chỉnh được, chữ ký để trống. Thử loại 03/TNDN: công văn chung bị chặn và có đường dẫn cơ quan chính thức.

## Soạn Word: tra nguồn và chuyển yêu cầu riêng

- Mục Soạn Word nhận thêm kỳ/ngày áp dụng. Nút tra nguồn phân nhóm hồ sơ và đưa liên kết đến cổng chính thức.
- Từ khóa tìm kiếm chỉ lấy từ danh mục công khai trong mã; không gửi dữ liệu người dùng đến công cụ tìm kiếm.
- Nút sao chép chuẩn bị yêu cầu đầy đủ ngay trong trình duyệt; người dùng tự dán vào chat riêng. Không tự gửi, lưu hồ sơ hoặc tự chọn mẫu pháp định.
- Kiểm thử bằng dữ liệu giả: chọn nguồn theo nhóm, kiểm nội dung truy vấn, sao chép kỳ và các trường có dữ liệu, chặn thay hồ sơ chuyên ngành bằng công văn chung, kiểm tệp DOCX của công văn chung.

- Định dạng: công văn chung có Word và bản in A4 qua hộp in của trình duyệt (có thể lưu PDF nếu hệ điều hành hỗ trợ). Với Excel hoặc mẫu pháp định, giữ yêu cầu định dạng khi chuyển riêng; không biến công văn thành bảng tính. Đã bỏ nút TXT cũ ở nghiệp vụ soạn văn bản.

## Một nút tạo văn bản

- Hai loại có thể tạo: công văn chung và công văn giải trình chung. So khớp PDF tham khảo công khai trên Cổng Chính phủ với bản đã duyệt trước khi tạo. Đây không phải tìm kiếm hoặc xác minh hiệu lực toàn bộ biểu mẫu chuyên ngành.
- Tên công ty, MST, địa chỉ, nơi nhận, người đại diện và nội dung không đi kèm yêu cầu kiểm PDF. Kết quả xuất trên trình duyệt; không còn chuyển sang chat.
- Nếu không khớp nhóm đã duyệt, nguồn thay đổi hoặc Excel không đúng loại văn bản, không xuất một tệp thay thế.

## Giải trình và ngày lập văn bản

- Ngày lập và địa danh được điền dưới quốc hiệu, tiêu ngữ. Bản soạn dùng dữ liệu giả để kiểm bảo toàn số/ngày, chuẩn hóa một số cách nói thông thường và chỉ liệt kê tài liệu do người dùng khai.
- Mã mẫu/số thông báo hoặc nội dung thể hiện sai sót hóa đơn dẫn đến dừng xuất. Đối chiếu nguồn hóa đơn: Thông tư 91/2026/TT-BTC trên Cổng Chính phủ, có hiệu lực 01/07/2026. Không khẳng định công văn chung thay được hồ sơ điện tử cụ thể.
- Chưa thực hiện truy tìm và xác minh hiệu lực tự động cho mọi thủ tục. Soạn lại câu chữ theo quy tắc chỉ dùng cho nhánh công văn giải trình chung.

## Trạng thái tra mã hóa đơn

- Nút tạo giữ trạng thái đang xử lý khi tải và đối chiếu bản chính thức của Thông tư 91/2026/TT-BTC, không gửi mã hay dữ liệu hồ sơ đến nguồn đó.
- Mã mẫu chưa xác minh được hiển thị rõ. Hồ sơ khai bổ sung và xử lý hóa đơn không được đánh đồng. Không tạo Word chung thay thế mẫu chuyên ngành.

## 100 ca đầu ra hồ sơ

- Dữ liệu giả lập: 100 ca, 10 nhóm. Chạy bằng `node --test tests/*.cjs`. Chạy với biến `DOSSIER_QA_OUT` để giữ ma trận và tệp DOCX giả lập, ngoài thư mục công khai.
- Kết quả: 10 công văn Word dự thảo, 60 bảng rà soát chuyên ngành nội bộ, 10 ca đối chiếu hóa đơn chưa xuất và 20 ca chặn vì thiếu dữ liệu/ngoài phạm vi. Không có bộ hồ sơ pháp định nào đã được nghiệm thu để nộp.
- Sửa 6 ca bản cũ xuất nhầm công văn, thêm nhánh nhận diện thành lập/thay đổi hộ/công ty và không bắt nhập MST đã có cho hồ sơ mới. Có rà soát đăng ký/kê khai thuế và một số thủ tục BHXH.
- Đọc lại cấu trúc gói và XML của 70 file. Mẫu đăng ký tham chiếu Văn bản hợp nhất 28/2026/VBHN-TT-BTC, đối chiếu Nghị định 168/2025 và văn bản sửa đổi 296/2026.
- Cách tái tạo trang báo cáo: chạy suite với `DOSSIER_QA_OUT`, lấy `dist/document-core.js` của bản trước thay đổi từ Git ra tệp riêng, rồi dùng `node scripts/dossier-report.cjs <matrix.json> <baseline.cjs> dist/kiem-thu-ho-so.html`.

## 500 ca, quyết định nội bộ và mẫu tải lên

- Bộ 500 ca giả lập: 34 công văn Word, 20 quyết định nội bộ Word, 220 bảng rà soát Word, 51 đối chiếu hóa đơn không xuất, 127 ca chặn, 8 kiểm điều kiện in PDF, 40 kiểm phản hồi nguồn mô phỏng. Đọc lại cấu trúc và XML của 274 tệp DOCX; không nộp hồ sơ thực.
- Quyết định tăng lương và bổ nhiệm: ngày lập/hiệu lực, mức tiền hoặc nhiệm kỳ, chức danh người ký và căn cứ theo dữ liệu cung cấp. Không đoán mức đóng BHXH hoặc coi quyết định thay thỏa thuận hợp đồng lao động.
- DOCX tải lên: chỉ điền các ô đánh dấu, không sửa bản gốc. PDF/PNG/JPG: trích chữ hoặc OCR tiếng Việt tại thiết bị, cần so lại từng trang; Word chép lại không cam kết khớp bố cục bảng, dấu, chữ ký. Tệp chứa nội dung không đọc được thì không xuất giả.
- Danh mục 28 mục nguồn chính thức; chọn liên kết tham chiếu từ mã, chủ thể và thời điểm đã lập chỉ mục. Không xác nhận tự áp dụng mẫu hoặc giữ mọi mẫu luôn mới.
- Tái chạy: `DOSSIER_QA_500_OUT=/tmp/ketoan-qa500 node --test tests/dossier-500.test.cjs`, rồi `node scripts/dossier-500-report.cjs /tmp/ketoan-qa500/matrix-500.json dist/kiem-thu-500.html`. Các ca tệp tải lên chạy bộ riêng.
- Bản triển khai Sites có thư viện đọc mẫu đã đóng gói. Từ GitHub, dùng `bash scripts/vendor-template-reading.sh` để tái tạo thư viện mở đã ghim phiên bản và hàm băm trước khi kiểm thử PDF/ảnh.
