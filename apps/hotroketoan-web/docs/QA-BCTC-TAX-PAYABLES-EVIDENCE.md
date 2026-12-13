# TT133 B01a/B09 [313]: so riêng tổng dư Có TK333, không cấn số dư Nợ
Nguồn gốc: [Công Báo TT133/2016/TT-BTC trang 19, B01a mã 313](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=18), chỉ tiêu lấy tổng dư Có chi tiết TK333; [Điều 41 TT133 trong bản Công Báo](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15522?format=pdf#page=33) nhận diện 33311 thuế GTGT đầu ra, 3334 TNDN và 3335 TNCN. Không tính thuế phải nộp, dựa vào hồ sơ đã rà trong phạm vi giả hẹp chỉ ba mã chi tiết, xác nhận không tài khoản 333 khác.
Native B01a installer HTKK 5.8.6, kỳ 2025. Sổ chi tiết độc lập đầu kỳ dư Có 2m/2m/1m tổng 5m. Cuối kỳ 33311 dư Nợ 2m, 3334 Có 5m, 3335 Có 3m ⇒ [313] tại 01!R71 là 8m. Bản sai cố cấn sang còn 6m và bù 2m vào [315] (R73), tổng [300]/[500] vẫn khớp. B01a/B09 trước nháp cùng ghi sai vẫn ready; nháp chặn riêng [313], không đề xuất đổi [315] hay xử lý dư Nợ sang ô nào. Giữ phân biệt số thiếu và 0, từ chối nguồn lấy từ chính báo cáo, khác kỳ/phạm vi/đơn vị, mã trùng/mã tổng và hai số dư trái dấu đồng thời trên một dòng.
Kết quả: 11+11 ca trước/sau từ tệp native tổng hợp và 15/15 ca hồi quy; chỉ core, chưa web, không dùng dữ liệu thật, Windows, xuất hoặc nộp pháp định.

## Kiểm lại từ thư mục ứng dụng
```sh
fixture=$(mktemp -d)
node scripts/bctc-tax-payables-native-fixture.cjs "$PWD/dist/mst-vendor/xlsx.full.min.js" "/duong/dan/_33_b01a_dnn_bctc_232.xls" "$fixture"
DATA="$fixture" XLSX="$PWD/dist/mst-vendor/xlsx.full.min.js" CORE="$PWD/dist/bctc-readiness.js" PATCHED=1 node --test scripts/qa-bctc-tax-payables-evidence.cjs
rm -rf "$fixture"
```
Đối chứng ở baseline bằng CORE trỏ mã gốc trước bản vá và bỏ PATCHED.
