# Ưu tiên BCTC: quy trình nhập tệp và đổ mẫu

Mục tiêu cuối: một màn hình chọn đơn vị và năm tài chính, kéo các nguồn đã xác nhận, xem bảng nhận diện/đối chiếu, xử lý ngoại lệ, rồi điền đúng mẫu trắng. Giao diện tham chiếu có các vùng hóa đơn, hàng hóa, đối tượng, sao kê và lương; bảng và thao tác dùng dữ liệu giả, không sao chép dữ liệu hoặc tài khoản của dịch vụ khác.

## Chọn đúng báo cáo trước khi tính

- Chốt đơn vị, chế độ đang áp dụng, ngày bắt đầu và kết thúc năm tài chính, báo cáo riêng/hợp nhất, năm/giữa niên độ và giả định hoạt động liên tục. Không tự đoán chế độ.
- [TT99/2025 bản ký, Điều 31](https://congbao.chinhphu.vn/tai-ve-van-ban-so-99-2025-tt-btc-46529-59631?format=pdf) áp dụng cho năm tài chính **bắt đầu** từ ngày 01/01/2026; [Phụ lục IV](https://congbao.chinhphu.vn/tai-ve-van-ban-so-99-2025-tt-btc-46529-59652) có B01–DN, B02–DN, B03–DN, B09–DN và lựa chọn khác khi không hoạt động liên tục. Không dùng ngày nộp để suy mẫu.
- Nếu doanh nghiệp áp dụng [TT133](https://vanban.chinhphu.vn/default.aspx?docid=186679&pageid=27160), xác nhận đúng biến thể đang áp dụng và đối chiếu tình trạng pháp lý tại kỳ. Không dùng cấu trúc TT99 cho mẫu của chế độ khác.

## Luồng dữ liệu

1. Kiểm đầu kỳ, sổ chi tiết/hóa đơn và công nợ; khớp sao kê qua mã tham chiếu, ngày và số tiền. Không mặc định khoản thu là doanh thu hay khoản chi là chi phí. Làm riêng tiền lương ghi nhận, bảo hiểm, thuế và lương đã trả.
2. Bảng cân đối phát sinh đã kiểm là đầu vào của bản thử BCTC; chưa lấy trực tiếp hóa đơn, sao kê hoặc bảng lương thô làm báo cáo. Không tự định khoản hay kết chuyển. Cần bảng phân loại đã duyệt, so Nợ/Có đầu kỳ, phát sinh, cuối kỳ và giữ dòng nguồn.
3. Đối chiếu ba tổng: tài sản, nợ phải trả, vốn chủ sở hữu. Chỉ điền bản sao mẫu Excel có nhãn và vị trí sáu ô số trống đã xác nhận; chặn ô đã có số, công thức, ô gộp hoặc nhãn không khớp. Không tự tạo một mẫu “chuẩn”, không ăn theo tổng hợp thiếu.
4. Kiểm lại bản Excel mở được, số gốc không đổi, công thức nguyên vẹn. Bản thử chỉ điền ba tổng đầu/cuối; chưa lập báo cáo tài chính đầy đủ, chưa thử nhập HTKK, không ký/gửi hồ sơ.

## Bài học thực hành cho bot

- B01: bảng cân đối đã khóa + kỳ so sánh, chi tiết theo đối tượng/kỳ hạn và giá trị ghi sổ; không tự bù công nợ.
- B02: doanh thu, giá vốn, chi phí theo sổ đã khóa và kết chuyển; không lấy tổng hóa đơn hoặc tiền thu thay doanh thu.
- B03: chứng từ quỹ/ngân hàng, phân loại hoạt động và loại giao dịch phi tiền; số tiền đầu + biến động = cuối và phải nối với B01.
- B09: chính sách, số chi tiết và thông tin định tính có bằng chứng; không tự suy cam kết. TT133 kiểm riêng bộ biểu và F01 khi áp dụng.
- Bài giả lập (triệu đồng, chưa xét thuế): góp vốn qua ngân hàng 100, mua tồn kho trả 20, bán chịu 30 với giá vốn 12, thu khách 10, chi phí trả 3. Đối chiếu tiền 87, phải thu 20, tồn 8, tài sản 115; lãi trước thuế 15; LCTT hoạt động kinh doanh −13, đầu tư 0, tài chính +100. Các số này là đáp án minh họa, không phải BCTC pháp định.
- Bài ngoại lệ: cùng một tổng trên tờ khai có thể là mua hàng để bán hoặc mua tài sản cố định, tùy chứng từ. Khi thiếu hợp đồng/giao nhận hoặc sổ liên quan, không tự chọn cách ghi nhận hoặc đổ số vào BCTC.

## Ca liên kết đã chạy và mốc tiếp theo

- Bộ kiểm `tests/bctc-synthetic-chain.test.cjs` chạy liên kết B01 soát xét, B02 từ phát sinh đã duyệt và B03 từ bằng chứng dòng tiền, cùng cửa kiểm khóa sổ. Từ bài tập trên, số giả khớp tài sản 115, tiền 87, lợi nhuận trước thuế 15. Nếu bỏ bằng chứng thuế, giữ số trước thuế nhưng chặn đánh dấu đủ bộ. B09 ở ca này chỉ là tín hiệu kiểm tra giả lập, không phải tệp thuyết minh sinh ra.
- [Bằng chứng B09](B09-EVIDENCE.md) và [hạch toán](BOT-HACH-TOAN.md) dành cho các bot xử lý tiếp. Mốc đủ bộ dùng thực tế: đầu vào sổ đã khóa và chứng từ được xác nhận, xác định bộ biểu đúng chế độ/niên độ, ánh xạ số vào từng mẫu và mở lại so với sổ; không gắn nhãn hoàn chỉnh khi B02, B03 hoặc B09 chưa có đầu ra thật, hoặc còn ngoại lệ.
