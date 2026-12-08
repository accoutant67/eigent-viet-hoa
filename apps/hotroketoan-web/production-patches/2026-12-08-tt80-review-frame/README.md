# Patch trực tiếp: khung Excel đối chiếu 01/GTGT TT80
Overlay giới hạn cho snapshot Cloudflare Pages 513181de đang chạy, **không chép ba tệp vào toàn bộ dist của PR #6**. Các tệp của trang hướng dẫn riêng chưa có trong dist PR #6. Không trộn phần BCTC đang duyệt vào gói Pages.

Mục tiêu: bảng Excel nội bộ có viền, cột đủ rộng, dòng tiêu đề cố định và lọc mã chỉ tiêu; tab Phạm vi có chú thích rõ, không gọi là tờ khai. Giữ nguyên tất cả giá trị tệp. Không đổi tài sản mẫu cùng các tệp ghi khung gốc HTKK. Quý I/2025 dùng đúng khung hiện hành đã gắn; tệp xuất đối chiếu vẫn chưa được nghiệm thu để nộp hoặc nhập HTKK.

Kiểm thử từ thư mục ứng dụng: `python scripts/qa-tt80-review-frame.py --base /path/to/verified-513181de-root --chromium /path/to/chromium`. Tệp được tải trong Chromium và mở lại bằng openpyxl. Khi đối chiếu trước/sau, so **toàn bộ nội dung ZIP của tệp kết quả theo khung gốc**, gồm 382 công thức thực. Kiểm thêm loại ô, giá trị [40] là 3.000.000, đầu vào sai, đổi kỳ, không phát sinh và tình huống 8% chỉ xem. Không chứa dữ liệu doanh nghiệp hay tệp kiểm thử công khai.

Xem trước: https://00a02750.skillketoan.pages.dev · Phát hành: https://6bc83a91.skillketoan.pages.dev · Bản dự phòng: https://513181de.skillketoan.pages.dev.
