# B03-DNN trực tiếp: khoản vay không phải tiền thu bán hàng

Ở ca giả lập năm 2025 theo TT133, sổ ghi Nợ 11211/Có 3411 đúng ngày, cùng chứng từ, đúng hai dòng đối ứng, cùng số 70.000.000 đồng. Gán [01] khiến bản cũ báo khớp nếu ô [01] của B03 cũng ghi 70.000.000 đồng. Theo [TT133 Công báo §2.4.4.3, mã [33]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=54), tiền thu đi vay thuộc hoạt động tài chính, không phải tiền thu từ bán hàng. [Hướng dẫn tài khoản 3411](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15522?format=pdf#page=45).

Bản sửa chặn [01] khi sổ có đúng bằng chứng đối ứng này và chỉ ra dòng phân loại lẫn hai dòng nhật ký. Không sửa sổ, không tự chuyển [33] và không suy đoán chứng từ phức hợp. Soát xét một phần vẫn lưu bằng chứng khoản ngoài phạm vi; thu khách hàng Nợ 11211/Có 131 vẫn khớp.

Chạy `scripts/qa-tt133-b03-direct-borrowing.py DIST HTKK_INSTALLER_TEMPLATE CHROMIUM --patched` với thư mục `dist` chứa bản vá; bỏ `--patched` khi dùng bản tái hiện cũ. Kiểm bằng Excel tải xuống từ Chromium, không tương đương nhập HTKK Windows. Không phát hành BCTC từ kiểm thử này.
