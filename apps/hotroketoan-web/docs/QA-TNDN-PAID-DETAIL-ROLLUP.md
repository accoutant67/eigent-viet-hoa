# Soát xét TNDN: tách chứng từ tạm nộp và số lũy kế

Dữ liệu hoàn toàn giả. Hai chứng từ 2,8 và 3 triệu đồng cho số tạm nộp 5,8 triệu; nếu thêm một dòng lũy kế 5,8 triệu, phiên bản trước xuất 11,6 triệu. Tách hồ sơ ra hai tệp và dùng mã bình thường cho dòng lũy kế 4,1 triệu (ghi rõ trong cột Loại dòng tạm nộp) cũng từng ra 9,9 triệu. Bản sửa giữ nhóm tạm nộp khỏi tổng năm, chỉ nguồn cần rà trong nhật ký, để tổng tạm nộp trống và không tự suy số 0. Thu chi đã xác minh vẫn cho kết quả kế toán nguồn độc lập 63 triệu; đối chiếu sau điều chỉnh còn giữ khi bộ hồ sơ chưa đủ. Bỏ dòng tổng rồi chạy lại trả 5,8 triệu; hai chứng từ thật cùng ngày vẫn được cộng riêng. Ngày ngoài năm không khóa nhóm tạm nộp năm đang kiểm.

Cột phân loại không bắt buộc với tệp cũ. Nếu có, dữ liệu thiếu/mâu thuẫn không mặc định là chi tiết. Không suy mã thông thường không có nhãn là dòng tổng, không tự trừ số lũy kế, không tính thuế pháp định. Cần loại dòng tổng không nhận diện được ngay ở nguồn trước khi đối chiếu.

Kiểm 10 luồng Chromium với 20 Excel mở lại gồm bảng tổng hợp và nhật ký; thêm 7 ca hồi quy MST nguồn (công ty, chi nhánh, thiếu, định dạng). Kiểm riêng khung Excel 01/GTGT TT89 quý IV: chỉ 13 ô đầu vào đã ghim thay đổi, công thức/kiểu và thông tin kỳ/chủ thể còn nguyên; ba cửa thiếu dữ liệu hoặc chọn sai mẫu bị giữ. Không coi đây là bằng chứng XML nhập HTKK, nộp, hoặc ký.
