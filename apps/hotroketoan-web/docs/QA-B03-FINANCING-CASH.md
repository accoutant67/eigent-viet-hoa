# Đối chứng B03-DNN trực tiếp: tiền vay, trả gốc và giao dịch phi tiền

Chỉ kiểm nội bộ FY2025, TT133, báo cáo riêng, VND, bộ sổ đầy đủ chỉ có vay và trả gốc bằng tiền, có thể kèm chuyển nợ thành vốn không dùng tiền. Không áp dụng cho lãi trộn gốc, công cụ nợ khác, thuê tài chính, các dòng hoạt động khác hay ngoại tệ. Không xuất tờ khai, không ghi sổ, không đánh dấu bộ BCTC hoàn chỉnh.

**Căn cứ:** [Phụ lục 2 TT133 bản ký, hướng dẫn B03-DNN mục 2.4](https://sotaichinh.hanoi.gov.vn/sotaichinh/files/files/cgtdt/web/images/upload1/file/133%20TT-BTC_phan2_signed.pdf#page=54), trang in 168–169, và [khung B03-DNN từ Bộ Tài chính](https://vbpq.mof.gov.vn/DKC.FileManagement/FileStorage/File/19990#page=14). Thu vay và trả gốc xét theo khoản thực thu/chi; chuyển nợ thành vốn không đưa vào lưu chuyển tiền. Không suy tổng tiền vay hay trả nợ từ chênh số dư tài khoản.

Ba Excel riêng, đã xác nhận phạm vi và đủ nguồn: (1) sổ tiền và số dư đầu/cuối kỳ; (2) chi tiết vay có tham chiếu chứng từ, dòng tiền và số dư từng khoản vay; (3) bản số B03 để đối chiếu. Cùng đơn vị, kỳ, mẫu, tiền tệ, phạm vi tiền. Từ chối số dạng chữ, lỗi Excel, công thức chưa chốt, sai kỳ, mã trùng, dòng tiền chưa đối chiếu, và số dư lệch. Các chỉ tiêu không phát sinh vẫn phải có số 0 rõ ràng trong bản soát; không coi ô trống là 0. Đầu ra là XLSX mới, không ghi đè, có dấu vết SHA-256 và chi tiết từng sự kiện; không xác thực nguồn hay thẩm định tính pháp lý của chứng từ.

Đáp án giả lập độc lập: đầu kỳ tiền 200 triệu, dư vay 90 triệu; thực nhận vay 120 triệu, thực trả gốc 90 triệu, chuyển 15 triệu nợ thành vốn. [31] 0, [33] +120 triệu, [34] −90 triệu, [40] và [50] +30 triệu, [60] 200 triệu, [61] 0, [70] 230 triệu; dư vay 105 triệu. Gộp ròng +30 triệu vào [33], hoặc ghi 15 triệu vào [31] và tăng [34] tương ứng, vẫn khớp tổng, nhưng đều bị chặn. Ca đổi tiền vay lên 125 triệu đổi tiền cuối kỳ lên 235 triệu, dư vay lên 110 triệu.

```sh
python scripts/qa-b03-financing-cash.py
```

15 ca, mỗi ca tạo 3 XLSX và chạy CLI. Ca dương mở lại XLSX bằng openpyxl, kiểm kiểu số và các chỉ tiêu/số dư, thử ghi đè bị chặn. Không dùng Windows HTKK, không có thay đổi giao diện hay phát hành.
