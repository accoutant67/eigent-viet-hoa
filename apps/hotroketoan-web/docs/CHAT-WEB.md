# Hỏi đáp trong web

Nút Hỏi đáp dưới bên phải đọc dữ kiện công khai của 38 mục và một số hướng dẫn chung. Câu người dùng gõ được phân loại trên trình duyệt; không đọc file, hồ sơ hay lưu trữ của các công cụ. Lịch sử hiển thị chỉ tồn tại ở tab đang mở. Hỏi chung theo tên nghiệp vụ, không dùng để nộp tờ khai hay xác nhận pháp lý.

Bấm riêng Nhờ AI giải thích thêm mới gửi mã nghiệp vụ và loại câu hỏi được chọn từ danh sách cố định đến /api/skill-help. Hàm máy chủ nhận đúng hai mã và tạo prompt chỉ bằng thông tin công khai. Không gửi nguyên văn câu người dùng, lịch sử hoặc dữ liệu tệp cho mô hình. Luôn có câu trả lời tra cứu tại máy; AI có thể diễn giải sai, nên giữ liên kết và giới hạn theo nguồn đã duyệt.

Cloudflare Pages giữ trên Workers Free, dùng binding AI và cấu hình SKILL_HELP_AI=free chỉ khi đã xác nhận không có tính phí vượt hạn mức. Nếu chuyển gói thanh toán, tắt AI hoặc xác nhận lại kiểm soát chi phí trước. Hết lượt miễn phí, người dùng vẫn tra tại máy. Nguồn tài liệu mô hình: https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/. Chạy node scripts/build-skill-help.cjs sau khi đổi danh mục hoặc worker. API được giới hạn đúng một tuyến qua _routes.json; không đưa file nghiệp vụ lên bộ triển khai.

## Hỏi cả cách làm và căn cứ

Câu hỏi có yếu tố căn cứ/hiệu lực gợi ý đường dẫn tra luật dựa trên mã chủ đề công khai được cho sẵn, không chép câu hỏi vào URL. Người dùng tự bấm tìm ở trang tra luật; bot không tự gọi Cổng Luật Việt và không cho rằng đã xác minh luật. Cổng Luật Việt mở ở tab ngoài, nguồn cơ quan nhà nước để kiểm bản gốc. Giữ giới hạn khi chạm hạn mức AI; phần tra cục bộ vẫn trả lời.

## Giọng trò chuyện

Các câu chào, cảm ơn, hỏi lại và xin giải thích thêm được xử lý trên thiết bị, kể cả “lô”, “hello” và câu không dấu. Chat giữ mã chủ đề gần nhất trong tab để hiểu câu như “thế cái đó nhập được chưa?”. Không dùng chat để kết luận điều kiện pháp lý hoặc tình trạng nộp; vẫn nêu rõ những phần chưa nghiệm thu. Câu ngoài phạm vi được hỏi lại thay vì bịa. Nút AI vẫn chỉ nhận mã chủ đề và kiểu trợ giúp có sẵn.
