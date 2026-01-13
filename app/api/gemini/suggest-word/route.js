import axios from 'axios';
import { NextResponse } from 'next/server';

// Helper: tách list model từ ENV
const parseListEnv = (value, fallback) =>
  (value || fallback)
    .split(',')
    .map((token) => token.trim())
    .filter(Boolean);

// Gọi OpenAI (chat completions) để sinh JSON
async function callOpenAI({ apiKey, model, prompt }) {
  const url = 'https://api.openai.com/v1/chat/completions';

  const response = await axios.post(
    url,
    {
      model,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a TOEIC vocabulary assistant. Always reply with ONLY valid JSON, no markdown, no extra text.'
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const text = response.data?.choices?.[0]?.message?.content || '';

  let data;
  try {
    data = JSON.parse(text);
  } catch (parseErr) {
    const cleaned = text.replace(/```json/gi, '').replace(/```/g, '');
    data = JSON.parse(cleaned);
  }

  return data;
}

export async function POST(request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        message:
          'Thiếu OPENAI_API_KEY trong .env. Vào trang OpenAI tạo API key rồi thêm OPENAI_API_KEY và khởi động lại server.'
      },
      { status: 400 }
    );
  }

  const modelCandidates = parseListEnv(
    process.env.OPENAI_MODEL,
    'gpt-4.1-mini,gpt-4o-mini,gpt-4o,gpt-3.5-turbo'
  );

  const body = await request.json();
  const { topic } = body;
  const prompt = `Hãy gợi ý 1 từ vựng tiếng Anh TOEIC (ưu tiên chủ đề: ${
    topic || 'business/office'
  }).
Trả về đúng JSON:
{
  "term": "",
  "meaning": "",
  "phonetic": "",
  "stress": "",
  "example": ""
}

Lưu ý QUAN TRỌNG về trường "meaning":
- "meaning" phải là nghĩa tiếng Việt NGẮN GỌN, chỉ 1-3 từ (ví dụ: "vui vẻ", "xin chào", "đàm phán")
- KHÔNG được là câu mô tả dài bằng tiếng Anh như "a polite word or sign used when meeting"
- KHÔNG được là câu mô tả dài bằng tiếng Việt như "một từ hoặc dấu hiệu lịch sự được sử dụng khi gặp mặt"
- Ví dụ đúng: "hello" → meaning: "xin chào" (KHÔNG phải "a polite word...")
- Ví dụ đúng: "happy" → meaning: "vui vẻ" (KHÔNG phải "feeling or showing pleasure...")
- Ví dụ đúng: "negotiate" → meaning: "đàm phán" hoặc "đàm phán, thương lượng" (có thể có 2 nghĩa ngắn cách nhau bởi dấu phẩy)`;

  let lastError = null;

  for (const model of modelCandidates) {
    try {
      const data = await callOpenAI({ apiKey, model, prompt });
      
      // Đảm bảo nghĩa ngắn gọn: chỉ lấy phần đầu trước dấu phẩy, tối đa 30 ký tự
      if (data.meaning) {
        let shortMeaning = data.meaning.split(',')[0].trim();
        
        // Nếu vẫn quá dài (có thể AI không tuân thủ), cắt bớt
        if (shortMeaning.length > 30) {
          // Cắt đến từ cuối cùng trong 30 ký tự đầu
          const words = shortMeaning.split(/\s+/);
          let result = '';
          for (const word of words) {
            if ((result + ' ' + word).length <= 30) {
              result = result ? result + ' ' + word : word;
            } else {
              break;
            }
          }
          shortMeaning = result || shortMeaning.substring(0, 30).trim();
        }
        
        // Loại bỏ các ký tự đặc biệt không cần thiết ở cuối
        shortMeaning = shortMeaning.replace(/[.,;:!?]+$/, '').trim();
        
        data.meaning = shortMeaning;
      }
      
      return NextResponse.json({ ...data, modelUsed: model, provider: 'openai' });
    } catch (err) {
      const detail = err.response?.data || err.message;
      lastError = { model, detail };

      console.error('OpenAI API error:', detail);

      // Với lỗi 401 / 403 / 429 / 5xx thì trả luôn, không thử tiếp
      const status = err.response?.status;
      if (status && [401, 403, 429, 500, 502, 503, 504].includes(status)) {
        return NextResponse.json(
          { message: 'Lỗi gọi OpenAI', error: detail },
          { status: 500 }
        );
      }
    }
  }

  return NextResponse.json(
    {
      message:
        'Không gọi được OpenAI với các model đã thử. Kiểm tra lại OPENAI_API_KEY và OPENAI_MODEL trong .env.',
      lastError
    },
    { status: 500 }
  );
}
