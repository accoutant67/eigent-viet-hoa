# B02-DNN TT133: tách hai chiều TK511 và chiết khấu thanh toán

Nguồn: [Công báo TT133, hướng dẫn B02-DNN mục [01], [02], [10]](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15524?format=pdf#page=35); [Điều 63 TK635](https://congbao.chinhphu.vn/tai-ve-van-ban-so-133-2016-tt-btc-21048-15522?format=pdf#page=74). Trong phạm vi ca thử, bên bán cho khách một khoản chiết khấu thương mại (giảm trừ doanh thu) và một khoản thưởng trả sớm (chi phí tài chính). Không suy bản chất chỉ vì cùng giảm TK131; không lấy mã số thuế gián thu làm giảm trừ doanh thu.

## Đối chứng độc lập, kỳ 2025, VND giả lập
Có 5111 từ bán chịu 12m, Nợ 5111 do chiết khấu thương mại 1m, Nợ 635 do chiết khấu thanh toán 0,5m, cả hai giảm TK131. [01]=12m, [02]=1m, [10]=11m, [22]=0,5m. Nếu giá vốn 6m, quản lý 1m và các khoản trước thuế khác không phát sinh trong ví dụ giấy, lợi nhuận trước thuế 3,5m. Gán nhầm khoản 0,5m vào giảm trừ doanh thu làm [02]=1,5m, [10]=10,5m, [22]=0 dù lợi nhuận không đổi. Không suy [51] hoặc [60].

## Phạm vi tool
`dist/tt133-b02-discount-check.js` là kiểm nội bộ bốn chỉ tiêu từ nhật ký chi tiết đã rà trước kết chuyển, hồ sơ mục đích riêng và bản B02 đối chiếu cùng kỳ/đơn vị/VND. Mỗi dòng chọn trong tập cần một chứng từ riêng cho ca hẹp, mã độc lập không tự chứng minh nguồn độc lập. Mã xác minh khóa, kỳ, hai vế, số tiền và mục đích đã được xác nhận; không tự định khoản, không tách số tổng hợp một dòng, không suy thuế/dữ liệu ngoài tập bao phủ; không ghi đè UI hay bộ khung. Tổ hợp tài khoản, gộp một chứng từ nhiều dòng, điều chỉnh thuế và chế độ khác vẫn ngoài phạm vi.

Kiểm `node --test tests/tt133-b02-discount-check.test.cjs`: dữ liệu giả đọc lại từ Excel thật, 500.000 ghi nhầm dù tổng lợi nhuận không đổi, bản B02 sai ba chỉ tiêu, sai kỳ, thiếu/lặp bằng chứng, số không đúng kiểu. Không xuất báo cáo mới, không phải bộ BCTC hoàn chỉnh hay XML nhập HTKK.
