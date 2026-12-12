# TRỢ LÝ ÔN TẬP ĐỊA LÍ 6–9

Website chat tiếng Việt cho học sinh. Học sinh mở đường link, chọn lớp 6/7/8/9 và hỏi bài; không cần tài khoản ChatGPT. API key chỉ nằm ở máy chủ, không đưa vào trình duyệt.

## Bộ dự án gồm
- Giao diện web dùng được trên điện thoại và máy tính.
- Máy chủ Node.js kết nối OpenAI Responses API + File Search.
- 4 kho kiến thức tách biệt theo khối lớp.
- 4 đề cương Word thầy/cô đã cung cấp trong thư mục `knowledge/`.
- Giới hạn 25 lượt gửi/15 phút cho mỗi địa chỉ IP ở máy chủ.

## Bước 1 – Chuẩn bị API
1. Tạo tài khoản OpenAI API tại https://platform.openai.com/ và tạo API key.
2. Lưu ý: API tính phí riêng theo mức sử dụng; gói ChatGPT Go/Plus không bao gồm chi phí API.
3. Cài Node.js 20 trở lên trên máy tính.

## Bước 2 – Tạo kho tài liệu cho 4 khối
1. Giải nén thư mục này, mở Terminal/PowerShell tại thư mục dự án.
2. Chạy `npm install`.
3. Sao chép `.env.example` thành `.env`, điền `OPENAI_API_KEY`.
4. Chạy `npm run setup:knowledge`.
5. Chờ chương trình tải và lập chỉ mục 4 file Word. Khi hoàn tất, chương trình in ra 4 dòng `VECTOR_STORE_GRADE_6` đến `VECTOR_STORE_GRADE_9`.
6. Sao chép 4 ID đó vào các dòng tương ứng trong file `.env`.
7. Chạy `npm start`, mở `http://localhost:3000` để thử trên máy tính. Dừng máy chủ bằng Ctrl+C khi xong.

## Bước 3 – Đưa website lên mạng bằng Render
1. Tạo tài khoản tại https://render.com/.
2. Đưa thư mục dự án lên một GitHub repository riêng. **Không đưa file `.env` hoặc API key lên GitHub** (file `.gitignore` đã loại `.env`).
3. Trong Render chọn **New → Web Service**, kết nối repository.
4. Chọn Runtime **Node**, Build Command `npm install`, Start Command `npm start`.
5. Vào phần **Environment** của dịch vụ, thêm các biến (không đăng API key lên GitHub hoặc gửi trong nhóm lớp):
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (mặc định `gpt-6-luna`, mô hình tiết kiệm chi phí; có thể đổi sang model khác mà tài khoản API được cấp quyền)
   - `VECTOR_STORE_GRADE_6`
   - `VECTOR_STORE_GRADE_7`
   - `VECTOR_STORE_GRADE_8`
   - `VECTOR_STORE_GRADE_9`
6. Đặt tên dịch vụ là `trolydialy69` nếu Render còn cho phép tên này; nếu tên đã được dùng, chọn một tên gần giống.
7. Bấm **Create Web Service** và chờ triển khai xong. Render cấp URL dạng `https://ten-dich-vu.onrender.com`. Chỉ khi tên `trolydialy69` còn khả dụng thì URL mới có thể là `https://trolydialy69.onrender.com`. Gửi link thực tế được Render cấp cho học sinh. Dịch vụ miễn phí có thể ngủ khi không có lượt truy cập và có thể mất khoảng một phút để khởi động lại; nếu muốn phản hồi ổn định hơn, cân nhắc gói hosting trả phí.

## Cập nhật đề cương
- Thay file Word tương ứng trong `knowledge/` (giữ tên `Dia-6.docx`, `Dia-7.docx`, `Dia-8.docx`, `Dia-9.docx`).
- Chạy lại `npm run setup:knowledge` để tạo 4 kho tài liệu mới.
- Cập nhật 4 biến `VECTOR_STORE_GRADE_*` trong Render và redeploy.
- Không xóa kho cũ trước khi kiểm tra kho mới hoạt động ổn định; sau đó có thể xóa kho cũ trong OpenAI dashboard.

## Lưu ý về độ chính xác, an toàn và chi phí
- Không gửi API key cho học sinh và không đặt API key trong thư mục `public/`.
- Ai có đường link đều có thể dùng chatbot. Hãy đặt giới hạn chi tiêu/usage limits trong OpenAI Platform, theo dõi mức sử dụng và thu hồi API key nếu thấy lưu lượng bất thường.
- Máy chủ giới hạn 25 lượt hỏi trong 15 phút trên mỗi IP. Đây là biện pháp cơ bản; nếu chia sẻ rộng, nên bổ sung CAPTCHA và giám sát sử dụng.
- Lịch sử trò chuyện chỉ giữ trong bộ nhớ trình duyệt; yêu cầu API đặt `store: false`. Không yêu cầu học sinh nhập thông tin cá nhân.
- Chatbot có thể trả lời sai. Giáo viên cần kiểm duyệt tài liệu và đáp án, nhất là câu có lỗi hoặc dữ kiện chưa rõ.
- File Word được đưa vào kho tri thức là bản thầy/cô cung cấp; một số bản có đáp án đánh dấu/hướng dẫn giải. Chatbot được chỉ dẫn không tự ý phát toàn bộ đáp án một lần và phải báo khi tài liệu mâu thuẫn/thiếu căn cứ.

## Kiểm thử trước khi gửi link
- Chọn từng khối 6, 7, 8, 9 và hỏi một câu nằm trong đề cương tương ứng.
- Thử hỏi một câu thuộc khối khác để kiểm tra việc phân tách kho kiến thức.
- Thử câu tính toán, yêu cầu chatbot ghi công thức, thay số và đơn vị.
- Thử câu có dữ kiện mâu thuẫn để kiểm tra chatbot có báo chưa rõ thay vì đoán.
