# Chuẩn đầu ra của toàn bộ 38 nghiệp vụ

Chủ dự án chốt ngày 08/12/2026: khách nhập hoặc thả dữ liệu, web tự chọn đúng khung đã nghiệm thu, điền, kiểm và giao file đúng nghiệp vụ. Chọn định dạng trước khi xuất; chỉ mở định dạng đã kiểm. Không CSV/TSV/TXT. Không công khai dữ liệu doanh nghiệp, không tạo dữ liệu giả cho khách. Không đụng quy trình đã chốt của MST cá nhân, văn bản và BHXH khi không có lỗi hoặc căn cứ cập nhật.

| Loại đầu ra | Quy tắc |
|---|---|
| Tờ khai, hồ sơ, báo cáo có mẫu chính thức | Chốt cơ quan, mã mẫu, chế độ, phiên bản, kỳ, lần đầu/bổ sung, định dạng trước khi đổ. Giữ công thức, phụ lục, định dạng; quý và tháng không hoán đổi. Nếu có nhiều loại hồ sơ trong một mục, mỗi loại cần bằng chứng riêng. |
| Sổ, bảng nghiệp vụ | Dùng mẫu sổ theo chế độ nếu có hoặc đúng bố cục nghiệp vụ đã duyệt; giữ mã, số dư, công thức, dòng nguồn. |
| Đối chiếu / kiểm tra | Excel truy vết chênh lệch, dữ liệu thiếu và dòng nguồn. Không tự sửa sổ và không biến thành tờ khai. |
| Văn bản | Đúng thể thức và văn cảnh; dùng mẫu hiện hành nếu bắt buộc. Giữ Word/PDF khi phù hợp. |
| Tra cứu / điều phối | Hiển thị căn cứ hoặc kết quả vận hành thật; không tạo Excel tờ khai cho có. |

- `mst` — Đăng ký MST 05ĐK-TH: official.
- `doi-mst` — Đối chiếu danh sách có / chưa có MST: review.
- `to-khai` — Tờ khai thuế: official.
- `quyet-toan` — Quyết toán thuế: official.
- `phap-luat` — Kiểm tra hiệu lực văn bản: reference.
- `nha-thau` — Thuế nhà thầu nước ngoài: official.
- `lich-thue` — Lịch nghĩa vụ thuế: reference.
- `hoa-don` — Kiểm tra hóa đơn: review.
- `kho` — Nhập xuất tồn: records.
- `tao-ma` — Mã hàng và chứng từ: records.
- `ocr` — Trích bảng từ PDF và ảnh: review.
- `doc-xml` — Đọc hóa đơn XML hàng loạt: review.
- `rui-ro-hd` — Rà dấu hiệu rủi ro hóa đơn: review.
- `luong` — Tiền lương và chấm công: records.
- `bhxh` — Hồ sơ BHXH: official.
- `nhan-su` — Hồ sơ nhân sự và CCCD: records.
- `hop-dong` — Hợp đồng và quyết định: documents.
- `phan-ca` — Phân ca làm việc: records.
- `hach-toan` — Hạch toán: records.
- `ngan-hang` — Ngân hàng và công nợ: review.
- `tai-san` — Tài sản và công cụ dụng cụ: records.
- `bctc` — Báo cáo tài chính: official.
- `kiem-tra` — Kiểm tra độc lập: review.
- `ke-toan-truong` — Rà soát cuối kỳ: review.
- `che-do` — Chọn chế độ kế toán: reference.
- `khop-sao-ke` — Ghép sao kê với hóa đơn: review.
- `nhac-no` — Tuổi nợ và nháp nhắc thanh toán: review.
- `gop-excel` — Gộp báo cáo Excel nhiều nguồn: records.
- `doi-mau` — Đối chiếu chỉ tiêu khi đổi chế độ: review.
- `dong-tien` — Dòng tiền 13 tuần và ngân sách: review.
- `van-ban` — Công văn và giải trình: documents.
- `nghiem-thu` — Biên bản nghiệm thu: documents.
- `phieu-chi` — Bảng kê và phiếu chi: records.
- `bieu-mau` — Biểu mẫu và đối chiếu tệp: official.
- `doanh-nghiep` — Hồ sơ pháp lý doanh nghiệp: official.
- `quan-ly` — Quản lý và đóng gói hồ sơ: operations.
- `ho-kinh-doanh` — Chứng từ và sổ hộ kinh doanh: records.
- `mausbot` — Vận hành MausBot: operations.

Phân loại không phải tỷ lệ hoàn thành. Hiện kết nối tự lấy khung trong cơ chế mới chỉ bật cho 01/GTGT TT80 mã HTKK 842, 2.8.3, Quý I/2025 lần đầu, Excel soát xét. Tờ khai thật trong bộ cài không tự mở theo tên gần giống; mẫu lịch sử không thay mẫu hiện hành. Các luồng MST/BHXH/văn bản hiện có không dùng cổng này và không bị tắt.

Ưu tiên sau GTGT: gắn đúng tháng và phụ lục áp dụng khi có đối chứng, 05/KK và 05/QTT từ số nguồn thật đủ điều kiện, sau đó TNDN và BCTC nguyên bộ. 05/QTT nháp hiện ghi sẵn hai người giả, nên tuyệt đối không chuyển nguyên trạng ra công khai.

Nghiệm thu mỗi phần: (1) đầu vào an toàn, thiếu dữ liệu không tính thay bằng 0; (2) đáp án độc lập; (3) mở lại Excel thật, so ô nhập/công thức/số tổng; (4) lỗi mẫu/kỳ/định dạng bị chặn; (5) kiểm hồi quy và xác minh web sau phát hành. XML chỉ gọi tương thích HTKK khi đã nhập thử trên đúng bản Windows.
