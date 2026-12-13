# B03-DNN TT133 trực tiếp: kiểm phân bổ một lần trả nhiều hóa đơn
Căn cứ: [TT133, Công báo](https://congbao.chinhphu.vn/van-ban/thong-tu-so-133-2016-tt-btc-21048/15524.htm), phần hướng dẫn [02] thanh toán cho nhà cung cấp hàng hóa/dịch vụ và [21] thanh toán mua TSCĐ/tài sản dài hạn. Không suy nội dung từ TK331, tên nhà cung cấp hay giá trị còn phải trả. Vật tư dùng chung chưa xác định mục đích cuối kỳ là tình huống khác; không dùng ngoại lệ ấy để gộp hai khoản đã có chứng từ phân bổ riêng.

## Đối chứng độc lập, dữ liệu giả kỳ 2025
Một giao dịch N331/C112 ra 45.000.000; trả 15.000.000 trên hóa đơn hàng 40.000.000 và 30.000.000 trên hóa đơn thiết bị đủ điều kiện 75.000.000. Đáp án: [02]/[20] −15.000.000, [21]/[30] −30.000.000; tổng lưu chuyển −45.000.000, đầu kỳ 100.000.000, cuối kỳ 55.000.000. Phần chưa trả 70.000.000 không phải dòng tiền. Chuyển [21] thành [23] giữ nguyên nhóm và số cuối kỳ nhưng sai chỉ tiêu. Cả sổ và bảng phân bổ ghi cùng sai 29 triệu cũng không khớp giao dịch ngân hàng.

## Công cụ và giới hạn
`dist/cashflow-allocation-check.js` so sánh sổ chi tiết với phân bổ đã rà và khoản chi nguyên gốc. Cùng kỳ/phạm vi/VND, ba nguồn phải khác nhau, mỗi dòng con mang mã và gắn với chứng từ đúng; tổng con bằng khoản chi, từng khoản khớp số, tài khoản, ngày, chiều, nhóm và chỉ tiêu. Chỉ hỗ trợ nhóm khoản **chi được chọn để soát** [02], [05], [21], [23], nội bộ; chưa nối UI/chưa xuất tệp, không phải bộ B03 đầy đủ hay xác nhận HTKK. Không tự phân loại. BCTC vẫn theo cửa kiểm riêng.

Chạy `node --test tests/cashflow-allocation-check.test.cjs tests/cashflow-reconcile.test.cjs`. So riêng luồng VAT hàng tháng/quý bằng bộ giả `tests/vat-tt80-842-demo.test.cjs` và `tests/vat-groups.test.cjs`; không đồng nghĩa TT89 nhập HTKK được.
