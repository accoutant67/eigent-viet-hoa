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
