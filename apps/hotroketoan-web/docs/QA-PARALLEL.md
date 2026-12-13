# Đợt phát triển song song – 04/12/2026

Tất cả kiểm thử dùng dữ liệu giả. Đây là nhánh chờ duyệt, không phải xác nhận đã cập nhật website công khai.

| Phạm vi | Đã kiểm tra | Chưa xác nhận |
|---|---|---|
| Hóa đơn đầu vào (8, 12, 13) | Nguồn: [Cục Thuế Quảng Ninh](https://quangninh.gdt.gov.vn/wps/portal/%21ut/p/z0/JcrRCoIwFIDhp_FynFPN6S6NIpQkKAjdTWxu6UrOkmb0-AnBf_PBDwoaUKQ_vtfRB9Lj4laJG3JZHvPr5VTtthmW-3NdZAe5xlpABaofg_mv_jFNqgDVBYruG6GZZk09eRoSfPvoEhyCtoGsdxTnBNEYvpSylRSOcaEtkxvXsdykmAknUnuX8Hqq9gfq_ZKu/). Cổng tra theo quyền; đối chiếu MST mua trên XML/CSV giả khi yêu cầu, phân biệt thiếu và không khớp. | Không đăng nhập thay, không xác minh trạng thái hay chữ ký với Cục Thuế, không hỗ trợ Excel nguyên bản của cổng. |
| Nhập xuất tồn (9) | Hai CSV → tính theo mã, ngày và đơn vị → mở lại Excel; nhận diện mã trùng, tồn chạy âm, ngày sai và chênh kiểm kê. | Một kho và một tháng, chỉ số lượng, chưa tính giá vốn và chưa chốt sổ. |
| BHXH (15) | Mẫu 600 kiểm ngày sinh thật theo lịch kể cả khi đã có mã BHXH. | Chưa nhập XLSX trên VNPT Windows. |
| Hạch toán (19) | CSV dạng nhiều dòng Nợ/Có; giữ cả chứng từ khi không cân 1 VND; tương thích CSV cũ. | Không tự định khoản hay xuất báo cáo tài chính pháp định. |
| Ngân hàng (20) | Kiểm đủ số dư đầu, thu, chi, phí, dư cuối; báo chênh nếu bỏ phí. | Không xác nhận dữ liệu là sao kê xác thực hoặc đủ chứng từ. |
| Soạn văn bản (31) | Nhập mẫu DOCX, điền và tải; đọc lại bằng python-docx, đối chiếu định dạng và dữ liệu nguồn. | Không thay việc kiểm mẫu pháp định hoặc mở kiểm trên Word Windows. |
| Thuế (3, 4) | Hai tài liệu XML tổng hợp giả hợp XSD HTKK 5.8.6; XSD từ chối trường trống/âm, nhưng vẫn chấp nhận phép cộng sai, cần rà số riêng. | Khác với XML xuất từ web; chưa thử nhập lại HTKK. TNCN và TNDN vẫn ở phạm vi soát xét, chưa phải tờ khai nộp. |

Các mục khác giữ trạng thái trong [bảng 38 mục](QA-38.md). Không tính số trang mở hoặc số bài test thành tỷ lệ hoàn chỉnh.

```sh
# Cài jsdom@26.1.0 và python-docx riêng trong môi trường kiểm thử.
SKILL_TEST_JSDOM=/path/to/node_modules/jsdom node --test tests/*.test.cjs
NODE_PATH=/path/to/node_modules node scripts/qa-document-download.cjs
node scripts/qa-38.cjs --verify
```

### 08/12: Mã tài khoản Excel và khung đối chiếu lương

- /journal: ca độc lập 45.000 đồng cho mã `00111` (cả `00111` và `111` tồn tại trong danh mục) từng bị gán nhầm sang `111` nếu mã lưu số và dùng định dạng `00000`, dù tổng Nợ/Có vẫn cân. Nay giữ hồ sơ và chỉ đúng ô trong nhật ký hai cột, sổ nhiều chân và danh mục. Giữ nguyên mã dạng chữ và số cùng cách hiển thị. Bảy ca sau vá, tải lại XLSX ca hợp lệ.
- /payroll: mẫu một sheet có 24 dòng nhập trống, giữ nguyên tiêu đề và kiểu văn bản của mã/kỳ; hai sheet kết quả có khung, cố định dòng đầu. Lọc chi tiết không giấu dòng tổng. Không đổi kết quả đối chiếu lương, không tạo biểu mẫu nộp thuế. Kiểm Chromium 390 px: điền lại chính mẫu tải được; mở báo cáo thấy 3.440 đồng thực nhận, lệch +1 đồng, hai dòng bị giữ và mã có số 0 đầu. Dữ liệu giả trong kiểm thử riêng, không có nút tạo thử ở bản công khai.

Chạy `scripts/qa-journal-native-account.py <url>` và `scripts/qa-payroll-frames.py <url>` bằng Chromium kiểm thử. Dùng `--draft` cho nhánh nội bộ có kiểm thử demo cũ; không dùng khi kiểm web công khai.

### 08/12 13:30 — Khung Excel ngân hàng, nhật ký và chốt đơn vị VND

- Đối soát ngân hàng: Chromium 390 px mở lại được ba mẫu kẻ sẵn 24 dòng trống và báo cáo lọc theo cột. Giữ tham chiếu có số 0 đầu, số dòng nguồn và tiền dạng số. Kiểm lại số dư 100.000 + 45.000 − 20.000 − 3.000 = 122.000 đồng. Phiên bản nháp giữ sheet truy vết và các ô tham chiếu.
- Lỗi bản công khai trước đó: ô Excel C2 hiển thị 100% nhưng được tính như 1 đồng, có thể báo khớp 1–1 sai. Giữ chặn dòng ẩn và bổ sung đúng kiểm đơn vị đã kiểm ở nhánh: báo ô phần trăm hoặc ngoại tệ; không đổi đơn vị hay tỷ giá. Ca 1 đồng bình thường và 6.500 đồng có định dạng VND vẫn xuất số đúng.
- Nhật ký: mẫu cặp Nợ/Có, nhiều dòng và danh mục có 24 dòng trống kẻ sẵn. Tải và điền chính mẫu mới rồi mở lại báo cáo: hai dòng phát sinh 90.000 đồng mỗi bên có cảnh báo phải rà; khi duyệt, dư cuối 90.010 đồng mỗi bên. Ca nhiều chân 45.000 đồng không có số dư đầu để trống đầu/cuối. Không đổi cổng cảnh báo, số 0 đầu hoặc vị trí ô; tổng nằm ngoài bộ lọc. S03a và sheet truy vết chỉ xác minh trên nhánh thử, không phát hành cùng bản vá.

Chạy `qa-bank-frames.py`, `qa-bank-xlsx-amount-units.py`, `qa-journal-frames.py` và `qa-journal-native-account.py` với URL bản cần kiểm. Dùng `--draft` cho bài thử S03a riêng.

### 08/12 14:00 ICT – Khung Tuổi nợ / Dự báo 13 tuần và kiểm đơn vị B03

- Tuổi nợ và Dự báo 13 tuần: mẫu nhập Excel là 24 hàng trống có viền, giữ đúng tên cột, tên sheet, kiểu mã và ngày. Báo cáo Excel giữ số VND và truy vết, ghim tiêu đề và lọc bảng chi tiết. Không có nút sinh dữ liệu giả. Kiểm Chromium 390px, tải và nhập lại; tuổi nợ 130.000 − 45.000 = 85.000; dự báo tuần 1 là 300 hoặc −200 khi dời lịch, tuần 2 trở lại 300. Đổi đầu vào +1 khớp; ngoại lệ ngày/thiếu dữ liệu/mã lưu nhầm kiểu không cho xuất. Bài kiểm: `scripts/qa-aging-frames.py` và `scripts/qa-cash-forecast-frames.py`, nhận URL máy chủ thử cục bộ; không gửi file lên web công khai. Đây là bảng nghiệp vụ nội bộ, không đổi công thức thuế hay mẫu HTKK.
- B03-DNN trực tiếp TT133 (chỉ nhánh chờ duyệt): số thô 70 triệu của `01-2!R40` [01] khi bị định dạng % hoặc USD trước đây vẫn vượt qua kiểm tổng vì các số thô không đổi. Phép kiểm báo đúng ô thay vì dùng số như VND; VND hợp lệ và kiểm kiểu ngày không đổi. Phép tính riêng 42 − 21 + 54 = 75 triệu và 120 + 75 = 195 triệu. `scripts/qa-b03-unit-formats.py <mẫu BCTC TT133 sạch từ bộ cài HTKK>` sinh XLSX giả trong thư mục tạm và kiểm bằng Chromium/openpyxl; 5 nền + 5 bản vá. Không nhận là XML/nhập HTKK đạt, không phát hành bộ đọc thử B03.

### 08/12 14:30 ICT – Gộp Excel có khung và kiểm đơn vị VND

- Gộp Excel: file gốc trước đây tải được nhưng cả 3 sheet không có viền, cột rộng hoặc ghim tiêu đề. Bản vá đóng khung Dữ liệu, Ngoại lệ và Đối chiếu; lọc chi tiết và độc lập giữ tổng. Khi một sheet không có dòng, ghi rõ thay vì để lại hàng tiêu đề; không thêm dữ liệu giả. Đối chiếu XLSX 3 dòng gộp = 400.000đ, giữ riêng 0007 và 7; tách 2 dòng trùng và 1 dòng sai cấu trúc. Nhập lại cột nghiệp vụ cho ra cùng tổng; workbook kiểm tra không phải mẫu đầu vào. Không đổi kiểu dữ liệu hiện có.
- Dự báo: 100% (lưu thô 1) trước bị cộng như 1đ; tương tự định dạng USD/EUR. Nay báo đúng D2 và khóa xuất. Ba cách định dạng VND hợp lệ vẫn cho kết quả đúng. Tuổi nợ: bảng rỗng có dòng giải thích kẻ viền, không thêm khoản thu hay nợ ngoài kỳ. Bài kiểm Chromium: `scripts/qa-merge-frames.py` và `scripts/qa-cash-units-aging-empty.py`.
- B01a/B02 vẫn chỉ trên nhánh nháp: 01!W40 [110], 01!R66 [200], 01-1!K22 [01], 01-1!J35 [50] không còn nhận ô tiền định dạng %/USD. Đối chứng riêng 195 triệu tiền, 665 triệu tài sản; 15 triệu trước thuế và 17 triệu sau thuế. 24 kiểm tra trước/sau qua bộ đọc thật; giữ B03 và ô kiểu ngày. Dùng `scripts/qa-tt133-b01a-b02-unit-formats.py <mẫu sạch BCTC TT133 từ bộ cài HTKK>` tái hiện trên đầu nhánh, không nhập HTKK Windows, không xuất hồ sơ pháp định.

### 08/12 16:30 ICT — Tuổi nợ theo ngày thu và bằng chứng phân loại B03

- Tuổi nợ: khoản phải thu 100.000đ, đã thu 70.000đ ngày 10/03 và 60.000đ ngày 20/03. Nếu bảng xếp ngày 20 trước, bản cũ chỉ nhầm dòng ngày 10 vì cộng theo thứ tự Excel. Bản vá tìm ngày cộng dồn vượt lần đầu, báo đúng dòng vật lý; nếu có nhiều khoản cùng ngày thì nêu nhóm, không đoán thứ tự hoặc tự phân bổ. Khoản ứng trước vẫn cần rà. Đổi vị trí dòng không đổi kết luận. Ca sạch mở lại XLSX: 100.000đ phải thu, 90.000đ thu trước chốt, còn 10.000đ; giữ thứ tự nguồn và khoản tháng sau chưa tính. Chạy `scripts/qa-aging-chronology.py <bản cũ dạng thư mục> <bản vá dạng thư mục> <Chromium>`.
- B03-DNN (chỉ nhánh nháp): nếu tệp căn cứ có dữ liệu PhanLoaiB03 mà chưa bật cả B03 trực tiếp và đối chiếu mã dòng tiền, không xuất kết quả kiểm thiếu căn cứ. Đối chứng độc lập [02] −12 triệu so với −11 triệu tại R41, [03] −3 triệu so với −4 triệu tại R42; hai sai lệch triệt tiêu ở tổng nhưng phải xuất đúng từng chỉ tiêu. Không có bằng chứng phân loại vẫn chạy chế độ chỉ kiểm công thức. Chạy `scripts/qa-tt133-b03-unused-classifier.py <dist> <XLS TT133 sạch> <Chromium> [--patched]`. Không nhập HTKK, không phát hành B03.

### 08/12 17:00 ICT — Giữ chứng từ khác ngày và phân loại B03

- Kiểm nhật ký (dạng cặp Nợ/Có): cùng khóa chuẩn hóa CT-0007/ct-0007 ngày 09 và 21/07 trước đây vẫn ra mỗi bên 125.000đ. Nay đánh dấu cả hai dòng và không xuất cho đến khi rõ khóa nguồn; không tự kết luận nghiệp vụ trùng. Mã CT-7 và CT-0007 thật sự riêng, cùng ngày nhiều dòng và dạng nhiều chân không đổi. Ca sạch mở lại Excel thấy 126.000đ phát sinh và 146.000đ dư cuối mỗi bên, đúng khung bảng. `scripts/qa-journal-voucher-date.py <bản cũ> <bản ứng viên> <Chromium>`.
- B03-DNN, bản nháp: cặp Nợ 11211/Có 11212 cùng ngày, cùng 70 triệu, đúng hai chân không được tính là thu khách hàng [01], hoặc gán vào [02]/[03]. Bản trước báo khớp dù đây chỉ là chuyển nội bộ. Nay chỉ đúng PhanLoaiB03!2 và NKC!10/11; khoản Nợ 11211/Có 131 vẫn khớp và mở lại được bảng. Không tự phân loại mọi bút toán thanh khoản hay xác nhận hai sao kê, không kết luận tương thích HTKK. Căn cứ đối chiếu [hướng dẫn B03 TT133, mục 2.4.4.1.1](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=41). `scripts/qa-tt133-b03-cash-transfer.py <dist> <mẫu XLS sạch> <Chromium> [--patched]`.

### 08/12 17:30 — Kiểm nguồn hóa đơn và khoản chi mua TSCĐ trên B03

- Hóa đơn: Excel có dữ liệu ở cột không tiêu đề giữa bảng bị giữ ở đúng ô; XML độc lập trong cùng lần kiểm vẫn hiện. Báo cáo thiếu nguồn có tên phân biệt và dòng lỗi, không dùng làm kết luận đã kiểm đủ. Mẫu nhập có 24 dòng kẻ khung thật, báo cáo lọc được, cột ghi chú xuống dòng; giữ kiểu gốc và số 0 trước mã. Kiểm từ XLSX/XML nhập trực tiếp đến tải/mở lại Excel.
- B03 TT133 (nháp): trường hợp hai chân đã đối chiếu, Nợ TK 211/Có TK 112 cùng ngày, cùng tiền, là dấu hiệu cần rà nếu gán chi trả nhà cung cấp [02]. Báo đúng dòng bằng chứng và gợi ý rà [21], không tự chuyển chỉ tiêu. Ca giả lập 11 triệu đối chiếu trên mẫu từ bộ cài HTKK, kèm ca trả khoản công nợ nhà cung cấp giữ nguyên. [Công báo TT133 hướng dẫn B03, mã 02](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=41) và [mã 21](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=50). Không suy ngược cho ca nhiều chân hay xác nhận nhập HTKK Windows.
