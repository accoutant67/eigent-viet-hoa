# Chặn ghép nhầm chứng từ khi Excel làm mất số 0 đầu

Kiểm thử độc lập ngày 06/12/2026 với dữ liệu giả và Excel thật. Trong nhật ký nhiều dòng, bản cũ vào cùng nhóm số chứng từ nếu một ô lưu số 1 hiển thị `0001`, còn ô kia lưu chữ `1`. Khi một bên có dòng Nợ 156 và bên kia có dòng Có 331 cùng 45.000 đồng, báo “cân” là sai: mỗi chứng từ thực tế vẫn thiếu một vế. Phát lại bằng đúng tệp HTML/JS đang phục vụ 20:56 và mở lại Excel tải từ Chromium: phát sinh giả cân 45.000 mỗi bên, tổng dư cuối 145.000 mỗi bên.

Bản thử giữ nguyên thuật toán hạch toán; xác minh kiểu ô `chung_tu` trước khi gom dòng, cho cả bố cục cặp Nợ/Có và bố cục nhiều dòng. Ô số bị chặn theo đúng địa chỉ Excel (F2/B2 sau đổi thứ tự cột). Khi điền đúng hai mã văn bản `0001` và `1`, hai chứng từ thiếu vế bị báo riêng, không xuất và không giữ kết quả cũ. Đổi định dạng ô không khôi phục mã gốc nếu số 0 đã mất: lấy lại mã từ nguồn rồi nhập văn bản trên bản sao.

Ca hợp lệ hai chứng từ riêng đủ vế: dư đầu 100.000, nhập 45.000, trả 17.000. Đối chứng 112 dư 83.000; 156 dư 45.000; 331 dư Có 28.000; phát sinh 62.000 mỗi bên, dư cuối 128.000 mỗi bên. Mở lại tệp thật bằng openpyxl. Ca mẫu cặp Nợ/Có đúng kiểu văn bản vẫn xuất. Chạy lại bảo vệ đổi kỳ không kéo theo tệp kỳ cũ.

`CHROMIUM_PATH=... python scripts/qa-journal-voucher-identity.py http://127.0.0.1:PORT` trên bản ứng viên; thêm `--baseline` khi kiểm lại đúng bản lỗi. Đây không phải xác nhận chứng từ hợp pháp, đã ghi sổ hoặc đã lập BCTC.
