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
