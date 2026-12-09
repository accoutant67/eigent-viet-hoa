# Dự báo dòng tiền: không cộng mã nhìn như trùng
09/12/2026 · Bản nháp, chưa phát hành.

Mã dạng Văn bản như `0007` và `0007<U+200B>` có thể hiện giống hệt nhau nhưng so sánh theo chuỗi cho kết quả khác nhau. Bản dự báo cũ chấp nhận hai khoản thu 12.000 VND thuộc hai dòng nhìn cùng mã. Từ đầu kỳ 1.000, trừ chi 2.000, web cũ xuất 23.000 VND và ghi hai mã vào bảng Nguon mà không đặt cờ. Không có cơ sở cho rằng hai dòng đó là hai giao dịch độc lập, cũng không được tự gộp hay loại một dòng.

Bổ sung kiểm ký tự mặc định không hiển thị trong mã gốc và ký tự điều khiển còn trong mã sau trim. Giữ dòng để rà, báo đúng số dòng và khóa tính/xuất đến khi người dùng kiểm lại. Tra cứu thuộc tính theo [Unicode UAX #44](https://www.unicode.org/reports/tr44/#Default_Ignorable_Code_Point). Không từ chối tên tiếng Việt có dấu; giữ riêng `0007` và `7`, đồng thời vẫn giữ quy tắc mã trùng hiện có. Đây không phải kiểm mọi ký tự đồng hình hay xác định thật/giả chứng từ.

Chromium 390px với tệp Excel giả: tái hiện số 23.000 từ hai mã nhìn giống nhau; bản sửa chặn năm dạng U+200B, U+200D, U+00AD, U+FE0F và U+FEFF đúng dòng 3, mã trùng hẳn vẫn bị giữ. Mã rõ ràng `0007`, `7`, `KH-Đ` cho xuất lại, số dư đúng 23.000 ở ngày/kịch bản gốc, giữ số 0 đầu và khung trong tệp Excel mở lại. Không có tác động đến Đối soát ngân hàng, BCTC hoặc web chính.
