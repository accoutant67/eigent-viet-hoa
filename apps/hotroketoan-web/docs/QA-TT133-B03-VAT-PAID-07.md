# B03-DNN trực tiếp TT133: khoản thực nộp GTGT không phải chi người bán/lao động

[Công báo TT133, B03 trực tiếp, mục 2.4.4.1.1, tr. 42–44](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=43): [02] là tiền mua hàng/dịch vụ; [03] tiền trả người lao động; [05] riêng thuế TNDN đã nộp; [07] gồm khoản thuế khác thực nộp. Không nhầm thuế GTGT thanh toán trong giá mua với khoản trực tiếp nộp ngân sách; không suy ra đã nộp từ tờ khai.

Đối chứng giả lập: Nợ TK 33311/Có TK 11211, 4.000.000 đồng thực nộp kèm mã giấy nộp. Tiền trả người bán độc lập −11 triệu, chi khác −8 triệu, không có lương trong bộ số này. Đúng: [02] −11 triệu, [03] 0, [05] −3 triệu từ thuế TNDN ngoài bộ sao kê kiểm, [07] −12 triệu. Đẩy sai 4 triệu vào [02] hoặc [03] giữ nguyên [20] 42 triệu và [70] 195 triệu; tổng đúng không làm cho phân loại đúng.

Guard nhỏ: chỉ xét cặp 2 vế đồng ngày, trái bên, bằng VND đã ghép ngân hàng và ghi trực tiếp Nợ TK33311/Có TK112, không áp cho giao dịch nhiều vế hoặc suy từ diễn giải. Nếu người dùng gán [02]/[03] thì báo chính xác dòng PhanLoaiB03 và dòng Nhật ký; không tự chuyển sang [07]. Chọn ngoài phạm vi vẫn lưu vết, không chứng nhận [07].

Tái hiện Chromium: `python scripts/qa-tt133-b03-vat-paid.py <dist> <_33_b01a_dnn_bctc_232.xls> <chromium> --patched`; bỏ cờ với baseline. Dùng khung từ bộ cài 5.8.6; chỉ dữ liệu giả, không đưa fixture vào bản public. Kiểm phép phân loại và XLSX soát xét, không lập cả B03, không xuất XML/kiểm Windows.
