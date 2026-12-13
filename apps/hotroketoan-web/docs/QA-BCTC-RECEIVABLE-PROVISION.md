# TT133 B01a / B09: đối chiếu dự phòng phải thu [136] với Có TK 2293
[Thông tư 133 Công Báo tr.16, chỉ tiêu [136]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=15) xác định số dư Có TK2293 tại thời điểm báo cáo, ghi dấu âm trong ngoặc. Kiểm đúng dấu trong mô hình nội bộ, không xác định đủ điều kiện/trích bao nhiêu dự phòng, không thay thế mẫu B09 chính thức.
B01a native installer 5.8.6, số giả: sổ độc lập Có TK2293 đầu kỳ 1m, cuối kỳ 2m ⇒ [136] −1m/−2m. Ca sạch [134] cuối kỳ 10m và [136] −2m ⇒ [130] 8m. Ca sai [134] 12m và [136] −4m, [130] vẫn 8m và [200]/[500] y hệt, B01a/B09 cùng ghi sai. Bản nền ready-for-review vì hai báo cáo tự khớp; nháp chặn riêng [136] cuối kỳ và dẫn số −2m từ căn cứ; không kết luận lại [134]. Chỉ khi hồ sơ đưa căn cứ hoặc số dư [136]: yêu cầu nguồn đã rà cùng đơn vị/kỳ/chế độ và độc lập với chính báo cáo; phân biệt thiếu, 0 xác nhận và dấu âm nhập sai ở số dư Có nguồn. Không đổi phạm vi cũ không kê trường này.
Từ thư mục ứng dụng, dựng fixture bằng mẫu sạch của bộ cài đã được phép dùng:
```sh
fixture=$(mktemp -d)
node scripts/bctc-receivable-provision-native-fixture.cjs "$PWD/dist/mst-vendor/xlsx.full.min.js" "/duong/dan/_33_b01a_dnn_bctc_232.xls" "$fixture"
DATA="$fixture" XLSX="$PWD/dist/mst-vendor/xlsx.full.min.js" CORE="$PWD/dist/bctc-readiness.js" PATCHED=1 node --test scripts/qa-bctc-receivable-provision.cjs
rm -rf "$fixture"
```
Đối chứng bản gốc bằng CORE trỏ đến mã trước bản vá và bỏ PATCHED. 9+9 ca trước/sau từ workbook native tạo tạm và 15/15 hồi quy readiness. Chỉ core, không thay giao diện, không triển khai, ký/nộp, Windows hoặc dữ liệu thật.
