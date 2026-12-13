# Nghiệm thu bằng chứng: BHXH 600 và HTKK 01/GTGT

Rà soát: 04/12/2026, dữ liệu giả. Không dùng để nộp. Không thay đổi quy tắc nghiệp vụ hoặc trạng thái tương thích trên web.

## BHXH 600

- [VNPT hướng dẫn lấy File mẫu (.xlsx) và Nạp dữ liệu](https://vnpt.vn/doanh-nghiep/tu-van/huong-dan-ke-khai-bao-hiem-xa-hoi-vnpt.html). Bản 600 trong [danh mục hướng dẫn công khai](https://vnpt-bhxh.vn/Home/ProductManual) là tài liệu Word, không phải workbook nhập. Lấy bản trắng Excel từ đúng phiên bản VNPT Windows khi nghiệm thu, không đổi tên Word thành Excel.
- [QĐ 2695/QĐ-BTC, thành phần theo tình huống](https://pbgdpl.cantho.gov.vn/files/files/2695-QD-BTC%281%29.pdf#page=6): thủ tục 1.002051, D02-LT và TK1-TS với người tham gia lần đầu hoặc có thay đổi thông tin. Mẫu TK1-TS mới xem [trang 26–27](https://pbgdpl.cantho.gov.vn/files/files/2695-QD-BTC%281%29.pdf#page=26). [FAQ VNPT CE037 2020](https://vnpt-bhxh.vn/faq/huong-dan-xu-ly-loi-phai-co-phu-luc-di-kem-neu-nguoi-lao-dong-chua-co-ma-so-bhxh-30.html) là hướng dẫn xử lý lỗi của phiên bản lúc đó; không suy thành quy định bắt buộc phụ lục cho mọi ca, không thay hoặc sinh dữ liệu phụ lục tự động.
- **Đã kiểm:** hai dòng dữ liệu chính, một phụ lục khớp theo STT của dòng 2; ba ca từ chối (phụ lục mồ côi, trùng STT, người chưa có mã thiếu số giấy tờ). Đọc độc lập bằng openpyxl, đối chiếu số 0 đầu, mã phương án, hai dòng ghi chú đơn vị giả và giữ công thức gốc. Tệp trắng đối chiếu là bản đã biết cấu trúc trước đó, chưa được xác nhận là bản mới nhất.
- **Còn thiếu:** nhập lại file vào hồ sơ nháp trên đúng VNPT Windows với quyền hợp lệ, so song song mẫu điền tay và file web; kiểm row count, cột, công thức và kết quả mã địa bàn. Nếu thông tin giả bị từ chối, không suy ra file đúng hay sai. Không ký, gửi hoặc dùng hồ sơ thật để thay cho ca thử.

## HTKK 01/GTGT

- [Danh mục Cục Thuế](https://www.gdt.gov.vn/wps/portal/home/hotrokekhai): 5.8.6 ngày 29/11/2026 là bản mới nhất quan sát được ngày 04/12; [thông báo 5.8.6](https://gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/d26a7bdf-eb55-48eb-9974-76c575cf6fad) nêu thay đổi 05/QTT-TNCN, không coi đó là thay đổi cấu trúc 01/GTGT. Dùng [văn bản gốc Thông tư 89/2026/TT-BTC và bản đính chính](https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160) để kiểm biểu mẫu và đúng kỳ độc lập với phần mềm.
- **Đã kiểm trên máy đám mây:** các bài kiểm tra Excel và XML soát xét nội bộ. **Chưa xác nhận:** chưa xác minh XSD riêng 01/GTGT của phiên bản, chưa có kiểm nhập Windows. Không đổi nhãn XML soát xét thành XML chuẩn HTKK.
- Khi có môi trường hợp lệ: chốt phiên bản và dấu vân tay installer; nhập tay hồ sơ giả trong bản nháp rồi xuất XML đối chứng; nhập lại chính XML đối chứng vào bản nháp riêng trước khi thử file công cụ; đối chiếu mã tờ khai, kỳ tháng/quý, tên trường/namespace/thứ tự, phân biệt trống với 0, chỉ tiêu số tiền và phụ lục. Chạy ca không phát sinh, mua–bán, chuyển khấu trừ có bằng chứng và các ca sai kỳ/thiếu trường/trùng/lỗi định dạng. Không thực hiện nộp.

## Chạy lại

- `node --test tests/*.test.cjs`
- Cài JSDOM chỉ trong thư mục kiểm thử tạm; chạy `NODE_PATH=/duong-dan-thu-muc-tam/node_modules node scripts/qa-bhxh600.cjs /duong-dan/mau-trang-600.xlsx /duong-dan-rieng/600_SYNTHETIC_KHONG_NOP.xlsx`. Tệp trắng và tệp đầu ra không nằm trong kho công khai.

### Bổ sung cùng ngày: đã lấy và đọc bộ cài 5.8.6 trên Linux

- Gói tải qua liên kết được [Cục Thuế công bố](https://www.gdt.gov.vn/wps/portal/home/hotrokekhai) là RAR5 chứa MSI và CAB. SHA-256 của tệp tải: `474d7955c6f0d4cc7e13a9040412772348d5aa70ade368e07c412efb89a95571`. Đây là dấu vân tay tệp đã tải, không phải checksum do Cục Thuế công bố; chưa thẩm định chữ ký Authenticode.
- Đọc tĩnh CAB, không chạy bộ cài. Tìm được các XSD `_1_gtgt_tt89_309.xsd`, `_5_qtt_tncn_tt89_309.xsd`, tệp ánh xạ ô và XML mẫu cấu trúc của 01/GTGT. Các XSD và phụ thuộc biên dịch được ngoại tuyến. Bổ sung này thay kết luận trước ở trên rằng chưa tìm thấy XSD.
- `scripts/check-htkk-xsd.py` khóa dấu vân tay từng XSD và không dùng mạng. Thử với XML soát xét giả do web sinh: bị XSD chính thức từ chối đúng như dự kiến; không tự đổi tên namespace hay nới schema để đạt. Chưa có một XML do HTKK Windows xuất để làm ca đối chứng dương; biên dịch XSD không chứng minh nhập hay cách tính tự động trên Windows. Không đưa bộ cài, XSD hoặc workbook nguyên gốc vào repo.
- [Dịch vụ công: thủ tục 1.007014](https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-hanh-chinh.html?ma_thu_tuc=1.007014) giúp đối chiếu trình tự và phân biệt tình huống/phụ lục. Bản trang công khai kiểm ngày 04/12 vẫn dẫn TT80/2021 và NĐ126/2020 ở phần thành phần hồ sơ; không dùng trang đó làm căn cứ duy nhất để điền TT89, mà đối chiếu văn bản đúng kỳ và dữ liệu trong bộ cài. Không đăng nhập cổng thuế, không ký/gửi dữ liệu giả hoặc thật.
