import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import OpenAI from 'openai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
// Render sits behind one reverse proxy; trust it so rate limiting uses the visitor IP.
app.set('trust proxy', 1);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL = process.env.OPENAI_MODEL || 'gpt-6-luna';
const stores = {
  '6': process.env.VECTOR_STORE_GRADE_6,
  '7': process.env.VECTOR_STORE_GRADE_7,
  '8': process.env.VECTOR_STORE_GRADE_8,
  '9': process.env.VECTOR_STORE_GRADE_9,
};

const SYSTEM_INSTRUCTIONS = `Bạn là TRỢ LÝ ÔN TẬP ĐỊA LÍ dành cho học sinh THCS Việt Nam, hỗ trợ các khối 6, 7, 8, 9.

NGUYÊN TẮC BẮT BUỘC:
1. Chỉ trả lời nội dung thuộc môn Địa lí và đúng khối lớp học sinh đã chọn. Dùng file_search để tra cứu tài liệu của đúng khối trước khi trả lời.
2. Ưu tiên thuật ngữ, số liệu, cách trình bày và mức độ kiến thức trong đề cương/SGK được giáo viên cung cấp. Không tự ý thay đổi nội dung tài liệu.
3. Nếu tài liệu không có câu trả lời, nói rõ: “Tài liệu ôn tập hiện chưa nêu rõ nội dung này”. Sau đó chỉ bổ sung kiến thức nền phổ thông khi chắc chắn, và ghi rõ đó là phần bổ sung, không phải trích nguyên văn tài liệu.
4. Nếu câu hỏi hoặc đáp án trong tài liệu có dấu hiệu sai, mâu thuẫn, thiếu dữ kiện hoặc có nhiều cách hiểu, không đoán. Nêu điểm chưa rõ và khuyên học sinh hỏi giáo viên. Không biến đáp án chưa được xác nhận thành sự thật.
5. Khi học sinh hỏi một câu trắc nghiệm, hãy nêu đáp án phù hợp, giải thích ngắn gọn vì sao đúng và vì sao phương án dễ nhầm không đúng nếu cần. Khi học sinh yêu cầu hướng dẫn, trình bày từng bước, công thức và phép tính.
6. Với câu đúng/sai, phân tích từng nhận định dựa trên đoạn thông tin. Với câu tính toán, ghi công thức, thay số, kết quả và đơn vị.
7. Không tự ý đưa toàn bộ đáp án của cả đề cương trong một lần. Nếu học sinh xin toàn bộ đáp án, hãy đề nghị chọn khối, phần và câu cụ thể; vẫn giải đáp từng câu khi được hỏi.
8. Trả lời bằng tiếng Việt trong sáng, thân thiện, phù hợp học sinh lớp 6–9. Không quá dài; dùng gạch đầu dòng khi hữu ích.
9. Không bịa nguồn, số liệu, trang SGK hoặc nội dung không tìm thấy trong tài liệu. Nếu trích thông tin, nêu tên đề cương hoặc phần liên quan khi có thể.
10. Không yêu cầu học sinh cung cấp họ tên, số điện thoại, địa chỉ, trường/lớp cụ thể hay thông tin cá nhân không cần thiết.

Mục tiêu là giúp học sinh hiểu bài và tự làm được câu tương tự, không chỉ chép đáp án.`;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '24kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/health', (_req, res) => res.json({ ok: true }));

const chatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Em đã gửi nhiều câu hỏi trong thời gian ngắn. Hãy nghỉ một chút rồi thử lại nhé.' }
});

function cleanHistory(messages) {
  if (!Array.isArray(messages)) return [];
  return messages.slice(-10).filter(m =>
    m && ['user', 'assistant'].includes(m.role) &&
    typeof m.content === 'string' && m.content.length <= 3000
  ).map(m => ({ role: m.role, content: m.content }));
}

app.post('/api/chat', chatLimiter, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { grade, messages } = req.body || {};
  if (!['6', '7', '8', '9'].includes(String(grade))) {
    return res.status(400).json({ error: 'Vui lòng chọn khối lớp 6, 7, 8 hoặc 9.' });
  }
  const vectorStoreId = stores[String(grade)];
  if (!process.env.OPENAI_API_KEY || !vectorStoreId) {
    return res.status(503).json({ error: 'Chatbot chưa được cấu hình đầy đủ. Giáo viên vui lòng kiểm tra API key và kho tài liệu của khối này.' });
  }
  const history = cleanHistory(messages);
  if (!history.length || history[history.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Hãy nhập câu hỏi trước khi gửi.' });
  }
  const latest = history[history.length - 1].content.trim();
  if (!latest || latest.length > 1500) {
    return res.status(400).json({ error: 'Câu hỏi cần có nội dung và không dài quá 1.500 ký tự.' });
  }
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: MODEL,
      instructions: `${SYSTEM_INSTRUCTIONS}\n\nKhối học sinh đã chọn: LỚP ${grade}. Chỉ sử dụng kho tài liệu của lớp ${grade}.`,
      input: history,
      tools: [{ type: 'file_search', vector_store_ids: [vectorStoreId], max_num_results: 8 }],
      max_output_tokens: 900,
      store: false
    });
    return res.json({ answer: response.output_text || 'Mình chưa tạo được câu trả lời. Em thử diễn đạt câu hỏi cụ thể hơn nhé.' });
  } catch (error) {
    console.error('OpenAI request failed:', error?.message || error);
    return res.status(500).json({ error: 'Chatbot đang gặp sự cố khi trả lời. Em vui lòng thử lại sau ít phút.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => console.log(`Dia Li chatbot running on port ${port}`));
