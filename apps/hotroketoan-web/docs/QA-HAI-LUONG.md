# Hai luồng làm việc · 07/12/2026

Hai lối vào trên trang chủ, chạy tĩnh trong trình duyệt. Không sửa ba nghiệp vụ đã chấp nhận (MST, BHXH, văn bản). Không lấy, tải lên, lưu mặc định hoặc đính kèm hồ sơ doanh nghiệp thật.

## Nhập số → đối chiếu trên khung 01/GTGT

Mẫu TT80 có đối chứng: tháng 03/2025 hoặc quý I/2025, phương pháp khấu trừ, lần đầu, có phát sinh, không bàn giao/điều chỉnh/bù trừ dự án đầu tư/hoàn. Tách 0% khỏi không chịu thuế; giữ giá trị và thuế theo các nhóm 5%, 8%, 10%. Gộp 8% và 10% theo tiền thuế thực tế vào [32]/[33]. Kiểm mức chênh nhập nhanh 5% và 10% không quá 1 đồng với phép nhân trên tổng; ngoài miền thì yêu cầu so từng hóa đơn, không coi tự động là sai luật hay thay số. Ô trống không thay bằng 0. Đổi kỳ xóa số và xác nhận cũ. Khi có 8% chỉ xem sau đối chiếu Phụ lục IV đúng phạm vi, không mở xuất khi chưa kiểm bộ phụ lục ghép.

Bản Excel nội bộ không cần tải mẫu, không phải tờ khai. Có thể lựa chọn đúng bản Excel trống TT80 đã kiểm SHA để điền 13 ô; không phân phối bản trống đó vì metadata chưa được nghiệm thu để phát hành. Tệp điền giữ 10 công thức/kiểu ô đã kiểm; chưa điền đầu mẫu doanh nghiệp và kỳ. Không tạo XML HĐT/HTKK, không tuyên bố nộp được, không hỗ trợ TT89/kỳ khác.

Nguồn: [TT80/2021, Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774.htm) và [NĐ180/2024, Phụ lục IV](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-180-2024-nd-cp-43749.htm).

## Bộ BCTC đã làm → kiểm chênh lệch

Ba loại XLSX đầu vào theo cấu trúc trắng có sẵn ngay trên web: số B01 và số chi tiết TK112 cùng nguồn độc lập, Nhật ký chung cặp Nợ–Có, sao kê một tài khoản VND. Ba phạm vi phải cùng đơn vị, kỳ, ngân hàng và TK 112; web không đoán khi không khớp. Kiểm Tài sản = Nợ + Vốn hai mốc, số dư B01 so với sao kê, dư đầu + thu - chi, và đối chiếu 1–1 theo mã/ngày/chiều/tiền. Ghi rõ tệp, sheet, dòng đối với chênh lệch. Chưa đọc nguyên hồ sơ chưa chuẩn hóa, B02/B03/B09, nhiều tài khoản, hoặc ghép nhiều giao dịch. Kết quả là Excel soát xét, không sửa dữ liệu, không phải chứng nhận đủ bộ.

## Bằng chứng

- Chromium: trang chủ tại 360/390/1366 px; nút mở hai luồng, không cuộn ngang, đường vào các nghiệp vụ đã chấp nhận còn nguyên.
- 01/GTGT: số giả lô tháng, 13 ô nhập số đúng và 10 công thức, các phần khác của OOXML không đổi; mở lại bảng chỉ tiêu Excel nội bộ. Quý I thử 5/8/10 và phụ lục sai; không để số sai tiếp tục xuất.
- Bộ BCTC: 10 ca thật qua tải XLSX trên Chromium, 3 mẫu trắng tải đúng, 4 báo cáo tải xuống mở bằng openpyxl. Ca hoán đổi số tiền của hai giao dịch vẫn khớp tổng nhưng báo hai dòng lệch. Không có trao đổi dữ liệu ra ngoài.
- Lệnh: `python scripts/qa-two-flow-home.py DIST CHROMIUM`; `python tests/qa-kiem-bctc-browser.py DIST CHROMIUM`; `python scripts/qa-two-flow-tt80.py CHROMIUM DIST MAU-TT80-DA-KIEM.xlsx` (mẫu đã kiểm phải có SHA 8ee417250cab8a8bd97d0e4bc9e24213fecbf0ef618270a586d02ec99094913f; không lưu ở GitHub).
