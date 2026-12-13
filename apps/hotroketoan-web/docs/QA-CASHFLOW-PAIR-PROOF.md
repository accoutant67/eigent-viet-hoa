# Soát xét B03: đối chứng cặp chuyển tiền nội bộ

Phạm vi kiểm này chỉ nhận chuyển tiền VND giữa các tài khoản tiền đã duyệt trong cùng đơn vị và phạm vi tiền, hai chân cùng ngày, cùng số và ngược chiều. Không suy loại giao dịch từ nội dung, không ghép chỉ vì trùng tiền và ngày; chuyển đang đi qua ngày hoặc phí gộp trong chân chuyển nằm ngoài cổng này. Không thay khung HTKK, BCTC pháp định hay sổ.

Tham chiếu [TT133 Phụ lục 2, mục 2.4.1.2–3 và 2.4.2–3](https://sotaichinh.hanoi.gov.vn/sotaichinh/files/files/cgtdt/web/images/upload1/file/133%20TT-BTC_phan2_signed.pdf#page=54) cho phạm vi và chứng từ; [AASB 107 đoạn 9](https://standards.aasb.gov.au/aasb-107-sep-2024) là tham chiếu riêng về chuyển giữa các khoản cấu thành tiền, không thay pháp luật Việt Nam. Cặp cùng ngày là giới hạn của công cụ, không phải kết luận rằng chuyển khác ngày luôn sai.

`cashflow-reconcile.js` giữ kết quả cũ khi chưa có chứng từ cặp, nhưng chỉ bật `transferPairsVerified` khi có ít nhất một cặp và tất cả đối chứng đạt. Sổ đối chiếu đã phân loại cung cấp `transferPairsReviewed: true`, `transferProofRef` riêng, và `transferGroup` ở từng chân nội bộ. Mã cặp của chứng từ không cần giống nhật ký: so đúng hai mã dòng tạo cặp. Không gán mã đó vào dòng bên ngoài. Khi lỗi, kết quả `ok: false`; người gọi không dùng số tính được để xuất như bản đã duyệt.

Ca giả: 2 lượt chuyển 40 triệu cùng ngày, A→B và C→D; phí ngân hàng độc lập 30.000 đồng là dòng kinh doanh đã xác nhận. Số đầu 200 triệu, cuối 199.970.000 đồng. Đảo hai chân nhận vẫn khớp từng dòng và số cuối nhưng bị chặn cả hai cặp. Kiểm 7 ca mới, gồm đọc lại hai bộ XLSX và đầu ra số Excel; cộng 11 hồi quy soát xét có sẵn. Chưa đưa cổng mới lên web hay xác minh bộ BCTC đầy đủ.

```sh
node --test tests/cashflow-reconcile.test.cjs tests/cashflow-pair-proof.test.cjs
```
