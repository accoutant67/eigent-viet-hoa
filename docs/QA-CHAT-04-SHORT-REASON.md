# Chatbot: “Lý do ngắn có soạn được không?” sau 04/SS-HĐĐT
Trước đây sau khi chatbot đang nói về 04/SS-HĐĐT, người dùng hỏi ngắn về lý do thì bị trả về hướng dẫn công văn thường “Dời lịch họp, Bận”. Lượt sau còn mất ngữ cảnh 04. Nay trả lời đúng luồng 04: lý do ngắn không thay phần thông tin hóa đơn và xác nhận; Word chưa ký không thay tệp nộp điện tử. Không phán đoán hồ sơ hoặc thời điểm phải nộp. Nếu chủ động đổi sang công văn thường, lý do ngắn vẫn dùng được.

Chromium 390px: test `scripts/qa-chat-04-short-reason.py dist` (thêm `--baseline` để tái hiện). Đã kiểm bảy lượt hỏi thật, đổi mục BHXH, link /document và không POST. Bản Word công văn thường với lý do ngắn được tải và mở lại trong kiểm thử số văn bản. Không đổi biểu mẫu, màn hình, logic nhập/xuất hoặc API.
