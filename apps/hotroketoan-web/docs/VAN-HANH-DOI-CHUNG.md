# Bàn giao theo bằng chứng, không theo hoạt hình

Mốc chủ dự án chấp nhận hiện tại: Đăng ký MST cá nhân, soạn văn bản và BHXH. Giữ nguyên mã, quy trình và kiểm thử; không tự nâng trạng thái nhập HTKK/VNPT. Bản gốc lưu theo mã nguồn 4fc6e41, dấu kiểm ở `accepted-baseline.json`.

- KTT01: chốt mẫu, chế độ, kỳ và đáp án độc lập trước khi giao lập trình.
- KTT02: chạy `node scripts/qa-operations.cjs /tmp/skill-ops` trên bản ứng viên sạch, lưu nhật ký TAP, thời gian và dấu kiểm. Bất cứ thay đổi ngoài phạm vi ở mốc đã chấp nhận hoặc lỗi kiểm thử đều chặn.
- KTT03: kiểm riêng tệp xuất, sai lệch chỉ tiêu, điều kiện liên biểu và nguyên nhân các ca bỏ qua. Ở đợt đầu, đối chứng BCTC và GTGT do hai lượt nghiên cứu độc lập từ công thức/mẫu chính thức, không lấy đáp án từ tính năng đang được kiểm. Không đồng nhất phân vai với dịch vụ tự chạy 24/7.
- Trạng thái: chờ; đang thực thi khi tiến trình thật được kích hoạt; bị chặn; kiểm thử không đạt; đạt trong phạm vi ghi rõ; nghiệm thu phát hành khi đủ bằng chứng cần thiết. Báo cáo tĩnh chỉ phản ánh thời điểm chạy ghi trong nhật ký.
- Cổng phát hành không dùng điểm trung bình. Đúng 19 chỉ tiêu đang hỗ trợ không bù được chỉ tiêu còn thiếu. Cục Thuế công bố chức năng nhập XML không thay thế kiểm tra tệp đã nhập và xuất lại trên HTKK.

## Đối chứng BCTC nội bộ v1

**Phạm vi:** năm tài chính giả lập 2025, mô phỏng TT133, VND, bộ nhật ký đã được định khoản và một sổ tiền đối chứng riêng. 22 chứng từ gồm góp vốn, mua/bán, công nợ, hàng tồn, lương và BHXH, TSCĐ, khấu hao, phân bổ, VAT, TNDN và kết chuyển. Thuế/lương/BHXH đã cho theo tình huống, không dùng để tính mức thuế thực. Các tên dẫn chiếu định khoản chỉ là dữ liệu giả.

Đáp án độc lập: tài sản 2,83 tỷ, nợ 470 triệu, vốn 2,36 tỷ; lợi nhuận sau thuế 360 triệu; tiền đầu kỳ 1 tỷ, tăng 390 triệu, cuối kỳ 1,39 tỷ. LCTT chi tiết dựa trên B03-DNN trực tiếp: thu khách hàng 990 triệu, trả nhà cung cấp 450 triệu, trả người lao động 180 triệu, nộp TNDN 50 triệu, chi khác 90 triệu, mua tài sản 330 triệu, góp vốn 500 triệu. Mã dòng tiền được ghi ở cả nhật ký và sổ tiền độc lập rồi so khớp, không suy từ nội dung chứng từ. Chuyển tiền nội bộ không làm tăng hai nhóm thu/chi.

**Sản phẩm:** trang BCTC bản thử → Chạy bộ sổ giả lập → tải Excel 8 sheet. Báo cáo có chi tiết chỉ tiêu LCTT thử và lịch số liệu B09, nhưng chưa phải bộ báo cáo pháp định. Chưa có nhập nhật ký doanh nghiệp trên màn hình này; chưa lập chính sách/chú thích thuyết minh, chưa hỗ trợ tách doanh thu gộp và hàng trả lại cùng tài khoản 511 theo TT133. Nguồn: [TT133, Phụ lục 2](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf), [TT99, bộ mẫu năm cho kỳ áp dụng](https://congbao.chinhphu.vn/tai-ve-van-ban-so-99-2025-tt-btc-46529-59652).

## Đối chứng 01/GTGT TT80 v1

Hai đơn vị giả riêng, tháng 03 và quý I/2025; mỗi đơn vị có mua 60 triệu + 6 triệu VAT, bán 100 triệu + 10 triệu VAT, khấu trừ kỳ trước 1 triệu. Độc lập tính [35] 10 triệu, [36] 4 triệu, [40] 3 triệu nếu không có điều chỉnh. Kiểm thử hiện chỉ chấp nhận nhóm 19 mã [22]–[36] đang xuất được; [40] có đáp án nhưng đầu ra chưa hỗ trợ. Không công bố tương thích hoàn toàn. Nguồn: [mẫu 01/GTGT TT80](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37499?format=pdf#page=18). Với TT89, cần tách điều kiện áp dụng thực tế, mẫu và kiểm nhập; thông báo nâng cấp không tự thân cho biết mọi kỳ hồi tố.

### Đọc lại bộ sổ từ nút tải trên web

Tải Excel soát xét ngay tại trang `/bctc.html` sau bước chọn định dạng, dùng bộ sổ giả lập. Từ tệp đã tải, kiểm riêng 22 chứng từ, 9 dòng sổ tiền, phát sinh và số dư từng tài khoản; nối lợi nhuận B02 với kết chuyển và số dư tiền B03 với B01. So trực tiếp với đáp án ở trên. Kiểm cả khi hủy chọn định dạng và không mở XML chưa xác minh.

```sh
# Serve the tracked dist directory on loopback; install playwright and openpyxl in the QA environment.
CHROMIUM_PATH=/path/to/chromium python scripts/qa-annual-book-download.py http://127.0.0.1:4791
```

### 08/12 · khung soát nguồn TNCN, danh mục và kiểm chứng BCTC

- Mẫu nhập và kết quả Excel của Soát nguồn TNCN và Mã hàng/đối tượng có khung ô
  thật, dòng tiêu đề cố định và giữ mã số 0 đầu. Mẫu không chứa dữ liệu giả.
  Soát nguồn TNCN giữ dòng có định dạng ngoại tệ khỏi tổng VND và chỉ đúng ô
  Excel trong nhật ký; không quy đổi, không xuất 05/QTT. Kiểm lại file tải xuống
  qua Chromium/openpyxl bằng dữ liệu giả, gồm dòng sai và ca mọi dòng bị giữ.
- Ở bộ đọc BCTC TT133 trong nhánh thử, sáu thử nghiệm ẩn riêng hàng/cột
  chứa chỉ tiêu tiền từng vẫn báo chênh lệch 0. Nay báo đúng ô trên 01,
  01-1, 01-2 và yêu cầu hiện lại; không chặn các dòng ghi chú/cột không dùng.
  Xem `scripts/qa-tt133-hidden-evidence.py <mẫu sạch từ bộ cài>`. Không phải
  nghiệm thu màn hình công khai, XML hay HTKK Windows.

### 08/12 · khung bảng GTGT/TNDN và công thức thiếu nội dung B01a

- Ba mẫu nhập GTGT và bảng kê soát xét có khung, định dạng giữ mã số dưới
  dạng văn bản; tab không phát sinh có ô trống kẻ khung, không thêm dòng hóa
  đơn. Excel tải xuống và chuyển lại XML nội bộ cho cùng bytes. Không đổi mẫu
  pháp định, chỉ tiêu, công thức hay phạm vi được phép xuất.
- Mẫu nhập và hai đầu ra TNDN có khung; phép tính, mã 0 đầu và ngoại lệ giữ
  nguyên. Các tệp này để soát xét, không phải 03/TNDN dùng để nộp.
- B01a TT133: không chấp nhận ô có khai báo công thức trống như nguồn nhập tay,
  kể cả Excel còn lưu số hiển thị; năm ca sai bị chặn. Thử:
  `scripts/qa-tt133-empty-formula.py <mẫu sạch từ bộ cài>`. Chỉ decoder
  thử nghiệm, không chạy công thức Excel, chưa nghiệm thu nhập HTKK Windows.

### 08/12 · Đơn vị tiền trên Excel và sổ chứng minh B02

- Luồng đối chiếu BCTC/NKC/sao kê một tài khoản và bảng lương chặn ô tiền
  có định dạng ngoại tệ, có địa chỉ ô và không tự quy đổi. Đã mở lại đầu ra
  từ ca kiểm VND thường/VND có định dạng và mã có số 0 đầu.
- Luồng thử đọc bộ TT133 gốc không được bỏ qua bảng `SoDoiChieuB02` đã
  có dữ liệu. Phải bật kiểm B02 và xác nhận đối chiếu sổ, hoặc chọn lại bản
  sao không có sheet này. Có đối chứng riêng tại B02 [23]: 8 triệu trên
  báo cáo, 3 triệu theo sổ. Không thay đổi công thức, không nghiệm thu HTKK.
