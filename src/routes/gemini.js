const express = require('express');
const axios = require('axios');

const router = express.Router();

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

// Giữ nguyên endpoint cũ, chỉ đổi backend sang OpenAI
router.post('/suggest-word', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(400).json({
      message:
        'Thiếu OPENAI_API_KEY trong .env. Vào trang OpenAI tạo API key rồi thêm OPENAI_API_KEY và khởi động lại server.'
    });
  }

  const modelCandidates = parseListEnv(
    process.env.OPENAI_MODEL,
    // Danh sách model thử lần lượt
    'gpt-4.1-mini,gpt-4o-mini,gpt-4o,gpt-3.5-turbo'
  );

  const { topic } = req.body;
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
}`;

  let lastError = null;

  for (const model of modelCandidates) {
    try {
      const data = await callOpenAI({ apiKey, model, prompt });
      return res.json({ ...data, modelUsed: model, provider: 'openai' });
    } catch (err) {
      const detail = err.response?.data || err.message;
      lastError = { model, detail };

      console.error('OpenAI API error:', detail);

      // Với lỗi 401 / 403 / 429 / 5xx thì trả luôn, không thử tiếp
      const status = err.response?.status;
      if (status && [401, 403, 429, 500, 502, 503, 504].includes(status)) {
        return res.status(500).json({ message: 'Lỗi gọi OpenAI', error: detail });
      }
    }
  }

  return res.status(500).json({
    message:
      'Không gọi được OpenAI với các model đã thử. Kiểm tra lại OPENAI_API_KEY và OPENAI_MODEL trong .env.',
    lastError
  });
});

module.exports = router;
