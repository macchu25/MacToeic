import axios from 'axios';
import { NextResponse } from 'next/server';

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
        message: 'Thiếu OPENAI_API_KEY trong .env'
      },
      { status: 400 }
    );
  }

  const modelCandidates = ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'];

  const body = await request.json();
  const { word, type, existingWords } = body; // type: 'phonetic' hoặc 'meaning'

  let prompt = '';
  if (type === 'phonetic') {
    // Tìm các từ đồng âm hoặc có phát âm tương tự
    prompt = `Từ tiếng Anh "${word.term}" có phiên âm "${word.phonetic}".
Hãy tìm 3 từ tiếng Anh khác có phát âm TƯƠNG TỰ hoặc ĐỒNG ÂM với từ này (có thể gây nhầm lẫn khi nghe).
Trả về đúng JSON:
{
  "words": [
    {"term": "từ1", "phonetic": "phiên âm1"},
    {"term": "từ2", "phonetic": "phiên âm2"},
    {"term": "từ3", "phonetic": "phiên âm3"}
  ]
}
Lưu ý: Các từ phải là từ vựng TOEIC phổ biến, không được trùng với từ gốc.`;
  } else {
    // type === 'meaning'
    // Tìm các nghĩa tiếng Việt ngắn gọn tương tự hoặc liên quan để làm đáp án nhiễu
    // Lấy nghĩa ngắn gọn đầu tiên (trước dấu phẩy nếu có)
    const shortMeaning = word.meaning.split(',')[0].trim();
    
    prompt = `Từ tiếng Anh "${word.term}" có nghĩa tiếng Việt ngắn gọn: "${shortMeaning}".
Hãy tìm 3 nghĩa tiếng Việt NGẮN GỌN (chỉ 1-3 từ, không phải câu mô tả dài) có thể gây nhầm lẫn với nghĩa "${shortMeaning}".
Trả về đúng JSON:
{
  "words": [
    {"meaning": "nghĩa ngắn gọn 1"},
    {"meaning": "nghĩa ngắn gọn 2"},
    {"meaning": "nghĩa ngắn gọn 3"}
  ]
}
Lưu ý QUAN TRỌNG: 
- Các nghĩa phải NGẮN GỌN, chỉ 1-3 từ tiếng Việt (ví dụ: "xin chào", "vui vẻ", "buồn bã")
- KHÔNG được là câu mô tả dài như "a polite word or sign used when..."
- Các nghĩa phải có thể gây nhầm lẫn với nghĩa gốc "${shortMeaning}"
- Không được trùng với nghĩa gốc
- Ví dụ: nếu từ là "hello" nghĩa là "xin chào", có thể trả về: "tạm biệt", "chào hỏi", "gặp mặt"
- Ví dụ: nếu từ là "happy" nghĩa là "vui vẻ", có thể trả về: "buồn bã", "tức giận", "lo lắng"`;
  }

  let lastError = null;

  for (const model of modelCandidates) {
    try {
      const data = await callOpenAI({ apiKey, model, prompt });
      
      if (data.words && Array.isArray(data.words)) {
        if (type === 'meaning') {
          // Với type meaning, chỉ cần lọc nghĩa trùng với nghĩa gốc
          const targetMeaning = word.meaning.toLowerCase();
          const filteredWords = data.words.filter(w => {
            const wMeaning = (w.meaning || '').toLowerCase();
            return wMeaning !== targetMeaning && wMeaning.trim() !== '';
          });
          
          return NextResponse.json({ 
            words: filteredWords.slice(0, 3),
            modelUsed: model 
          });
        } else {
          // Với type phonetic, lọc các từ đã có trong database
          const filteredWords = data.words.filter(w => {
            if (existingWords && existingWords.length > 0) {
              return !existingWords.some(ew => ew.term.toLowerCase() === w.term.toLowerCase());
            }
            return true;
          });
          
          return NextResponse.json({ 
            words: filteredWords.slice(0, 3),
            modelUsed: model 
          });
        }
      }
      
      return NextResponse.json({ 
        words: [],
        modelUsed: model,
        message: 'Không tìm thấy từ phù hợp'
      });
    } catch (err) {
      const detail = err.response?.data || err.message;
      lastError = { model, detail };

      console.error('OpenAI API error:', detail);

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
      message: 'Không gọi được OpenAI',
      lastError
    },
    { status: 500 }
  );
}
