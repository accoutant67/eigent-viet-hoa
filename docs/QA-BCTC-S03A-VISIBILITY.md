# Soát xét BCTC: kiểm dữ liệu ẩn sau khi bàn giao S03a

Kiểm nhật ký xuất một tệp S03a gồm `Can doi`, `Pham vi`, `Dong nguon S03a`. Sau khi xuất, tệp có thể được mở lại và ẩn dòng, cột hoặc cả sheet. Trước sửa, Soát BCTC vẫn xác nhận đã đối chiếu và xuất kết quả dù người rà không thể thấy phần dữ liệu đang tham gia tính. Sau sửa, chỉ đối với bộ handoff ba sheet S03a được nhận dạng, bộ đọc soát các sheet ẩn, và dòng/cột ẩn có nội dung; yêu cầu hiện lại, không âm thầm gộp và cũng không bỏ sót giao dịch. Dòng/cột ẩn chỉ có định dạng, không có nội dung, không chặn. Luồng rời và hai sheet không đổi.

Chromium 390px, dữ liệu nội bộ giả lập: bản cũ cả năm ca đều xuất nhầm; bản sửa chặn dòng trace, dòng phạm vi, dòng cân đối, nhóm cột ẩn chứa số tiền, sheet trace veryHidden. Ba ca hợp lệ mở lại được Excel có khung, tài sản 1.000.000 = vốn 1.000.000, nợ 0; chín ca lỗi handoff cũ vẫn chặn. Không phải nghiệm thu pháp định hay HTKK.

Cùng test `scripts/qa-bctc-s03a-handoff.py /path/chromium dist`; cờ `--visibility-baseline` tái hiện năm false pass trên bản ngay trước sửa.
