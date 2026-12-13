# Kiểm thử Excel đối chiếu lương và kho

Phạm vi: hai phân hệ soát xét nội bộ, dữ liệu giả lập, không nộp hồ sơ và không chạy trên web công khai. Báo cáo lương đối chiếu dữ liệu đã nhập, không tự tính nghĩa vụ thuế/BHXH; báo cáo kho kiểm số lượng một tháng, một kho, không tính giá vốn.

## Cách tái chạy

Từ thư mục mô-đun, chạy `sh scripts/vendor-mst-sheetjs.sh` nếu chưa có SheetJS trong `dist/mst-vendor`. Script hiện có lấy 0.20.3 và kiểm checksum cả JS lẫn giấy phép. Các lượt dưới đây dùng bản có SHA-256 đúng như script. Trình duyệt và bộ đọc Excel đặt trong môi trường QA; dữ liệu không rời trình duyệt.

```sh
python -m http.server 4791 --bind 127.0.0.1 -d dist
# Terminal QA riêng, cần playwright, openpyxl và Chromium.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-payroll-download.py http://127.0.0.1:4791
CHROMIUM_PATH=/path/to/chromium python scripts/qa-inventory-keys.py http://127.0.0.1:4791
SKILL_TEST_JSDOM=/path/to/node_modules/jsdom node --test tests/payroll-ui.test.cjs tests/payroll-reconcile.test.cjs tests/inventory.test.cjs
node scripts/qa-operations.cjs /tmp/skill-regression
```

## Kết quả 06/12/2026

- Lương: đổi kỳ hủy xác nhận và kết quả cũ; dữ liệu minh họa không chuyển theo kỳ. Mã nhân viên lưu ở ô số, dù định dạng hiển thị `0007`, không được nhận là mã gốc. Hai dòng hợp lệ cộng đúng thực nhận 3.440 đồng, chênh +1 đồng; dòng ngoài kỳ và thiếu phụ cấp không được cộng. Mở lại tệp thật lấy từ nút tải bằng openpyxl, kiểm mã gốc dạng chuỗi, cột tổng và sai lệch.
- Kho: từ chối cả mã hàng và số chứng từ dạng số tô định dạng đệm 0, chỉ rõ dòng. Hai mã văn bản `0004` và `4` vẫn riêng. Mở lại Excel tải từ Chromium: mã `0004` tồn cuối 4 + 1,125 − 1,5 = 3,625, lệch kiểm kê −0,035; mã `4` tồn cuối 10; giữ số chứng từ.
- 15 ca kiểm thử kho/lương qua, bao gồm jsdom; hai luồng browser tải Excel và mở lại đạt. Hồi quy các phân hệ đã chấp nhận: 682 đạt, 1 bỏ qua; BCTC nội bộ 4 đạt, 1 bỏ qua; VAT nội bộ 2 đạt. Không thay hồ sơ MST, soạn văn bản, BHXH hoặc quy tắc pháp lý.
