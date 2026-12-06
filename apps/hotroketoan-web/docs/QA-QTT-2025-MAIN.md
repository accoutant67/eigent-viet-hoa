# 05/QTT-TNCN TT80 năm 2025: đối chiếu sáu số đã lưu

Ứng viên PR, không phải xác nhận hồ sơ nộp. Trang `/tncn.html` này thêm khu đọc riêng với ba tệp và không thay luồng tổng hợp bảng lương cũ. Không viết Excel/XML, không đăng nhập, không nộp. Tách khỏi 05/KK định kỳ và hồ sơ bổ sung.

## Khung và phạm vi

Đối chiếu [Phụ lục II TT80 trên Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-80-2021-tt-btc-34774/37502.htm) và khung gốc `_5_qtt_tncn_tt80_293.xls` trong bộ cài [HTKK](https://www.gdt.gov.vn/wps/portal/home/hotrokekhai) 5.8.6, không đưa khung lên mã nguồn. Mã ở R60–R62/R73–R75, số lưu ở cột U, năm trong Header V48 và nhãn số lần U29. Giữ đúng 2025; bản trắng cài đặt mặc định 2026 không được chấp nhận trong luồng 2025. Chỉ so tờ chính lần đầu với hai nguồn cùng đơn vị đã đối chiếu, không điều chuyển, ủy quyền hoặc trường hợp đặc thù. Chặn khi Header nói bổ sung hoặc vùng điều chuyển đã kiểm có giá trị. Xác nhận cùng đơn vị là bước người dùng đọc nguồn, không thể suy từ tên hay số. Không coi bố cục trùng là bằng chứng tệp xuất chính thức. Không kiểm tất cả chỉ tiêu, công thức đang lưu, kỳ chuyển tiếp, định danh chéo MST–CCCD hoặc tính hợp lệ của hồ sơ.

## Đáp án giả lập và bằng chứng

Tính riêng từ 13 dòng 05-1 và sáu dòng 05-2, đối chiếu lần lượt [23]/[24]/[25] = 43.100.000/35.100.000/8.000.000, [31]/[32]/[33] = 3.710.000/2.110.000/1.600.000 đồng. Hai nguồn được mở lại bằng openpyxl và tờ chính bằng xlrd, tách khỏi trình đọc SheetJS. Cộng đúng theo nhóm cư trú; giữ mã văn bản có số 0 đầu. một khoản TNCT nguồn đã xác nhận tăng 10 đồng làm [23]/[24] lệch đúng 10, không tự sửa tờ chính. Thiếu số thuế nguồn, thiếu [33], năm sai hoặc hồ sơ chưa xác nhận thì không trả lại bảng cũ. Lệch 1 đồng [32] hiển thị chính xác. Cả ba tệp chỉ ở phiên hiện tại, không gửi khi thử trang, không xuất bản sao. Thử trong Chromium 390px, không tràn ngang. Không chạy nhập lại HTKK Windows.

## Tái lập nội bộ

- `node --test tests/qtt-main-review.test.cjs tests/tncn.test.cjs` (dùng bản SheetJS do dự án ghim).
- Mở web từ dist trên loopback. Chạy `node scripts/smoke-qtt-main-review.cjs` với `SKILL_TEST_URL`, `CHROMIUM_PATH` và một thư mục tạm mới trong `SKILL_QTT_QA_FILES`. Các fixture được sinh hoàn toàn giả trong lần thử.
- Mở lại ba tệp thử bằng `python scripts/qa-qtt-source-workbooks.py <thư-mục-tạm>` (openpyxl và xlrd). Chỉ dùng ba tệp giả sinh bởi smoke test. Không đính kèm dữ liệu riêng hoặc tờ xuất thật.
- Có đối chiếu công thức tờ chính trên khung bộ cài đã ghim bằng `node scripts/qa-qtt-main-biff.cjs <tệp-khung-bộ-cài>`. Ba ca nội bộ (cơ sở, điều chuyển, cờ cư trú), ba ca từ chối. Đây không phải trình tính Excel/máy xác minh hồ sơ thực tế.
