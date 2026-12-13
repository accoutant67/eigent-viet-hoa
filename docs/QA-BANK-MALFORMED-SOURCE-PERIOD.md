# Đối soát thu tiền: không bỏ qua kỳ bị gõ sai

File sao kê và công nợ đều có tham chiếu CK-0007, số tiền 270.000, nhưng công nợ ghi kỳ 2026-10 và sao kê ghi 2026-13, 2026-Q5 hoặc 2026-9. Bản gốc hiểu kỳ sai là không khai báo, xuất ba báo cáo «Khớp 1–1». Chromium tải file thật; openpyxl mở lại từng bản.

Bản sửa chỉ chặn nhãn kỳ có dạng có chủ đích như «Kỳ: YYYY-MM» hoặc «Kỳ: YYYY-Qn» nhưng không hợp lệ. Thông báo chỉ dòng Excel và giá trị phải sửa. Kiểm lại phạm vi thực trước khi thay nhãn; việc sửa hình thức không chứng minh hai nguồn cùng kỳ. Nhãn viết tự do vẫn không bị suy diễn/hạch toán.

Đối chứng độc lập: sửa về 2026-09 vẫn không đối soát với 2026-10; sửa đúng 2026-10 mới xuất «Khớp 1–1». Nếu 269.999 thay vì 270.000, file ra «Chuyển thiếu, cần rà». Sau thay tệp, xác nhận phải đánh dấu lại. Báo cáo mở lại giữ khung, bộ lọc, tham chiếu ô B3, mã 0007 dạng chữ, số VND đúng kiểu. Không có dữ liệu thật hay thay đổi production.

Chạy: python scripts/qa-bank-malformed-period.py dist /path/to/chromium (thêm --red trên bản gốc); node --test tests/bank*.test.cjs (17 pass, 2 optional skip).
