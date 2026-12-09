# QTT 2025 TT80: 05-2 thử thêm cá nhân cư trú đã khấu trừ

Phạm vi nhánh nháp: 05/QTT-TNCN TT80 lần đầu năm 2025, hai cá nhân giả định riêng biệt. Người A ở 05-1 cư trú có hợp đồng từ 3 tháng; người B ở 05-2, chọn không cư trú như cũ hoặc ca cư trú không có hợp đồng đã khấu trừ. Chỉ lấy số TNCT/khấu trừ được cho, không tính từ bảng lương hay suy nghĩa vụ. Ca B cư trú khấu trừ 0 bị chặn: [28] là thu nhập thuộc diện phải khấu trừ, không được suy từ số đã giữ lại bằng 0 nếu chưa có căn cứ.

Nguồn: [Công báo TT80, tờ chính](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37502?format=pdf#page=47), [Công báo, phụ lục 05-2 và cờ không cư trú](https://congbao.chinhphu.vn/tai-ve-van-ban-so-80-2021-tt-btc-34774-37502?format=pdf#page=51). Cờ I24 của khung X cho B không cư trú; B cư trú để nguyên ô trắng, giữ công thức gốc, cập nhật giá trị lưu đệm theo nhánh: thu nhập cư trú AK, thu nhập thuộc diện khấu trừ AM, số thuế AO, số người AH. Chọn lại nhóm xóa số thuế B cũ và vô hiệu tải; không đổi tên/định dạng hoặc thêm dòng.

Đáp án độc lập A 30.000.000 / 1.200.000, B 8.000.000 / 800.000:
[16–20] = 2/1/2/2/0; [23–25] = 38.000.000/38.000.000/0; [28–30] cùng 38.000.000/38.000.000/0; [31–33] = 2.000.000/2.000.000/0. B tăng TNCT 500.000 và thuế 50.000 thì các tổng cư trú thay đúng các số tương ứng, không phát sinh cột không cư trú.

Chạy `node --test tests/qtt-tt80-frame.test.cjs` và `python scripts/qa-qtt-tt80-frame.py <loopback> <mẫu trắng đã ghim> <chromium>` để tái lập. Không đóng gói workbook riêng tư. Không hỗ trợ nhiều dòng, hồ sơ bổ sung, hồ sơ thật hoặc nhập HTKK. Chỉ Excel trên bộ khung đã kiểm, XML vẫn khóa; không cập nhật bản web công khai.
