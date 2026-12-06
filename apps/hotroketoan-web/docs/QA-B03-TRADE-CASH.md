# Đối chiếu tiền thu/chi thương mại B03-DNN trực tiếp, TT133 năm 2025

**Phạm vi:** soát hai chỉ tiêu năm nay của báo cáo riêng bằng ba Excel có bố cục kiểm soát. Không phải mẫu B03 chính thức, không lập B03 hoàn chỉnh, không xác nhận [21] hay nhập HTKK. Không phân loại tự động, không áp vào chế độ/kỳ khác.

## Nguồn nghiệp vụ và đáp án độc lập

[TT133, Phụ lục 2, Công báo trang 42–43](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=41): [01] theo tiền thực thu từ bán hàng/dịch vụ; [02] theo tiền thực chi trả người cung cấp hàng hóa/dịch vụ, ghi âm. Dùng số đã thanh toán gồm thuế trong khoản thực thu/thực chi, không suy thuế suất. [Trang 51–52](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=50): tiền mua máy thuộc đầu tư khi đúng điều kiện, không nhập chung vào [02]. Các bù trừ đặc biệt, người khác trả/thu trực tiếp, phần chưa thực thanh toán và các luồng tiền phức tạp không được suy từ tệp này.

Ca giả lập, VND: tồn tiền đầu 200 triệu; thu khách 100 + 10 = **110 triệu** [01]; trả nhà cung cấp hàng 100 + 10 = **−110 triệu** [02]; tiền mua máy **−33 triệu** thuộc [21] ngoài hai chỉ tiêu đang kiểm; hóa đơn 22 triệu chưa thu / 44 triệu chưa trả không có dòng ngân hàng. Tồn tiền cuối 167 triệu. Ghi 100 và −100 triệu thay số thực thu/chi vẫn cân tiền và không đổi lưu chuyển kinh doanh nhưng cả hai dòng đều sai.

## Cách chạy

Chạy với Python và openpyxl. Mỗi Excel có sheet `PhamVi` với tiêu đề `key,value` (hai cột) và một sheet nghiệp vụ. Phạm vi gồm `entity,cashScope,ref,start,end,form,currency,scope,approved,coverageConfirmed`. Phải là 01/01–31/12/2025 (ngày ISO), `B03-DNN-TT133-DIRECT`, VND, RIENG, hai xác nhận kiểu Boolean. Mã nguồn riêng cho sổ tiền, sổ phân loại do người khác duyệt từ chứng từ và bản chụp hai chỉ tiêu năm nay. Xác nhận sổ tiền bao quát phạm vi áp dụng và không dùng các tình huống nằm ngoài giới hạn trên.

- `SoTien`: id, date, account, direction, grossVND. Một dòng tiền thực tế (IN/OUT) cho mỗi mã nguồn, không gồm hóa đơn chưa thanh toán.
- `PhanLoai`: các cột trên, thêm indicator và voucherRef. Chứng từ khớp từng dòng rồi phân loại `01`, `02` hoặc `OTHER_CASH_REVIEWED` khi đã xác định nằm ngoài hai chỉ tiêu này. Mã nguồn khác nhau không tự chứng minh sự độc lập; cần kiểm chứng người lập và chứng từ.
- `ChiTieu`: indicator (văn bản 01 hoặc 02), currentVND (số nguyên có dấu). Dùng bản chụp giá trị đã soát, không dùng công thức, không thay file mẫu gốc.

```sh
python scripts/check-b03-trade-cash.py so-tien.xlsx phan-loai.xlsx chi-tieu.xlsx ket-qua-moi.xlsx
python scripts/qa-b03-trade-cash.py
```

7 ca bằng Excel thật: mở lại kết quả đúng ±110 triệu, công nợ chưa thanh toán không được cộng, mua máy gộp vào [02] bị chặn, bù sai giữ nguyên tổng bị chặn, thiếu chứng từ hoặc sai kỳ bị chặn, ô phần trăm không được đọc thành VND. Kết quả giữ mã chỉ tiêu và từng dòng chứng từ, dấu vân tay ba nguồn, không ghi đè tệp. Chưa nối với web và không phát hành trong lượt kiểm thử.
