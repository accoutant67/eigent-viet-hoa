# 05/QTT-TNCN TT80 năm 2025: so số người phụ thuộc [22]

**Phạm vi hẹp:** soát xét hồ sơ lần đầu, mẫu gốc 953/2.9.3 từ bộ cài 5.8.6. 05-1 dạng ba vị trí dòng 23–25 trong bố cục gốc (ít nhất một người có MST văn bản); 05-3 rời tối đa năm dòng, một đối tượng theo CCCD một dòng, không phân đoạn hoặc chuyển người đăng ký. Nguồn phải cùng đơn vị/kỳ, định danh và khoảng thời gian áp dụng đã được xác nhận đủ. Bảng 05-3 rời không ghi công ty nên chương trình không tự xác minh thuộc cùng hồ sơ. Không xét đủ điều kiện giảm trừ, không so giá trị tiền, không tạo tờ khai/Excel HTKK để nộp, không XML, không dùng cho 2026/TT89 hoặc bản bổ sung.

Nguồn: [Công báo mẫu 05/QTT TT80](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37502?format=pdf#page=46), [mẫu 05-3 trang 52](https://congbaocdn.chinhphu.vn/CongBaoCP/VanBan/2021/9/34774/37502-1-2021971-97280-2021-tt-btc.pdf#page=52), [Cổng Chính phủ về người đứng tên trong năm](https://chinhsachonline.chinhphu.vn/dang-ky-tinh-giam-tru-gia-canh-cho-nguoi-phu-thuoc-the-nao-71603.htm). Mẫu BIFF trong bộ cài (SHA-256 `eb948994ab364965b6545cda88294e011605a643a88bb9c5cf5412bdd6008e11`): [22] ở `05!U59` lấy `'05-1'!U26`; `U26 = SUM(U23:V25)` cộng [16]. Không xóa/sửa công thức hoặc tự làm mới số lưu. Trong phạm vi một cột U đã hỗ trợ, cột V có dữ liệu thì giữ để so riêng. Có dữ liệu nhân thân trong 05-3 nhúng thì không so phụ lục rời song song.

Đối chứng độc lập: A có hai người đã xác minh (01–12 và 07–12), B khai rõ 0. [22] phải là **2**, không phải một người đăng ký hay 18 tháng-người. Gán nhầm một người phụ thuộc sang B vẫn có hai dòng và 18 tháng, nhưng A/B không còn khớp 2/0 và phải chặn. Khi thiếu [16], dữ liệu không được thay bằng 0. Tệp 05-3 trắng chỉ được dùng khi xác nhận không có NPT và các [16] cùng [22] đã nhập/lưu số 0. Không sử dụng số tham chiếu trên người thật để thử.

```sh
node scripts/check-qtt22-native.cjs --audit-template _5_qtt_tncn_tt80_293.xls
node scripts/check-qtt22-native.cjs --complete main.xlsx annex.xlsx soat-xet-moi.xlsx
node scripts/qa-qtt22-native.cjs _5_qtt_tncn_tt80_293.xls bang_ke_05_3_qtt_tt80.xlsx
```

Dùng `--none` thay `--complete` nếu và chỉ nếu nguồn đã xác nhận không có người phụ thuộc (vẫn cung cấp phụ lục đúng khung, trống). CLI đọc cục bộ Excel `.xls` hoặc `.xlsx` ở tờ chính, `.xlsx` cho phụ lục rời, chỉ dùng tệp tin cậy. Tệp soát xét chỉ ghi vị trí dòng, số lượng và dấu vân tay, không ghi thông tin nhân thân hay đụng tệp gốc.

10 ca trên Excel thật: tờ chính giả lập chuyển sang XLSX từ mô hình BIFF để giữ công thức; phụ lục được điền trong đúng file nhập rời đã ghim; chặn gán nhầm người, số lưu sai trong phạm vi hoặc 18 tháng, thiếu số 0, kỳ sai, bản nhúng có dữ liệu, bảng trống chưa xác nhận và trạng thái không nhất quán. Số Excel kết quả mở lại bằng SheetJS và openpyxl; đây không phải nghiệm thu hồ sơ đã xuất/nhập lại trên Windows HTKK. Chưa tích hợp giao diện web.
