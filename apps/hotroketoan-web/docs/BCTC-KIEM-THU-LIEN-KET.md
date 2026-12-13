# Kiểm thử liên kết BCTC

Đây là đối chiếu nội bộ, không xác nhận bộ báo cáo đủ điều kiện ký hoặc nộp. Chọn đúng chế độ của kỳ, đối chiếu mã theo mẫu chính thức, rồi kiểm số. Tệp thật chỉ xử lý riêng; ví dụ và kiểm thử của kho mã chỉ dùng số giả.

1. Nhật ký chung: kiểm mỗi chứng từ cân Nợ/Có, cộng dòng hạch toán theo tài khoản chi tiết; không cộng lại dòng tiêu đề chứng từ hoặc tài khoản mẹ đã bao gồm tài khoản con.
2. Sổ tài khoản → bảng cân đối phát sinh: kiểm đầu kỳ, phát sinh Nợ/Có, cuối kỳ và phạm vi sổ; kiểm tra độc lập cả từng tài khoản và tổng.
3. Bảng cân đối phát sinh → B01/B02: nối số dư và phát sinh gốc theo bản đồ chỉ tiêu đúng mẫu. So tài sản với nợ cộng vốn; kiểm thuế TNDN từ hồ sơ riêng; giải thích chênh lệch giữa LNST và biến động lợi nhuận chưa phân phối bằng bút toán hoặc chứng từ.
4. Sổ tiền → B03: kiểm từng dòng thu/chi, không chỉ số dư cuối. Kiểm dòng tiền theo ba hoạt động bằng chứng từ; ghép và loại chuyển nội bộ; đối chiếu tiền đầu/cuối độc lập với B01 và sổ tiền.
5. B09: kiểm thuyết minh theo kỳ, regime và bằng chứng; thiếu thuyết minh không thể coi là đủ bộ. Sau cùng kiểm mã, kỳ, số so sánh và kiểu dữ liệu trong tệp đích.

CashflowReconcile nhận thêm `register` đã duyệt gồm `sourceRef,start,end,currency,cashScopeRef,approved,rows`. Mỗi dòng sổ có `id,date,cashAccount,direction,amount`; giữ chuyển nội bộ dưới dạng các chân dòng tiền thật. Sổ phải cùng kỳ/phạm vi, có tham chiếu khác nguồn phân loại và B01. `registerVerified` chỉ đúng khi đối chiếu từng dòng và số dư cùng đạt. Kết quả cũ không nhập sổ vẫn dùng để xem số sơ bộ, không được xem là đã đối chiếu sổ tiền.

Ca hồi quy bắt buộc: bỏ một dòng chi dù B03 tự cộng đúng; bỏ hai dòng thu/chi bù trừ khiến tiền cuối không đổi; đổi tài khoản, chiều, ngày hoặc số tiền; trùng mã, sai kỳ hoặc dùng cùng nguồn thay cho đối chiếu độc lập.
