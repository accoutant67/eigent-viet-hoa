# 08/12/2026 — VAT Review không đọc định dạng phần trăm thành VND

Baseline công khai xác minh `be93e0dd`; preview `304a270d`; phát hành `dcb656b1`. Chỉ bốn tệp đặt ở thư mục gốc khi áp dụng vào baseline đó, không ghi đè toàn bộ dist nháp. Không thay quy tắc thuế hoặc thêm tờ khai. Không đưa file thử ra web.

Một ô tiền Excel có giá trị số 1 nhưng hiển thị 100% từng nhập 1 vào [23]. Dữ liệu định dạng được đọc từ bộ đọc OOXML có giới hạn sẵn, theo tuỳ chọn riêng của VAT Review. Cột tiền hàng, VAT và tổng chỉ ra đúng ô và chặn đầu ra; ô thuế suất đúng vẫn nhận dạng 5%. Dấu % ghi dạng chữ trong định dạng tùy chỉnh không bị coi là định dạng phần trăm. Excel vẫn giữ bốn bảng có khung, mã dạng văn bản, VND dạng số. Excel đã xuất chuyển lại XML nội bộ bình thường; bảng kê bị đổi ô tiền thành % thì không. Hồ sơ mã hóa vẫn chỉ lưu và mở lại bộ file đã chọn, không cộng dồn giữa các đợt. XML là soát xét nội bộ, không phải XML HTKK.

Chạy bằng Chrome cục bộ, dùng bảng giả: `python scripts/qa-vat-percent-amount.py --base <archived-baseline> --candidate <full-tree-with-patch> --chromium <chromium-binary>`.
