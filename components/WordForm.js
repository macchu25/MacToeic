'use client';

import { useState, useEffect } from 'react';

export default function WordForm({ word, onSave }) {
  const [formData, setFormData] = useState({
    term: '',
    meaning: '',
    phonetic: '',
    stress: '',
    example: '',
    tags: '',
    isPublic: true
  });
  const [geminiTopic, setGeminiTopic] = useState('');
  const [geminiStatus, setGeminiStatus] = useState('');

  useEffect(() => {
    if (word) {
      setFormData({
        term: word.term || '',
        meaning: word.meaning || '',
        phonetic: word.phonetic || '',
        stress: word.stress || '',
        example: word.example || '',
        tags: (word.tags || []).join(', '),
        isPublic: word.isPublic !== undefined ? word.isPublic : true
      });
    } else {
      resetForm();
    }
  }, [word]);

  function resetForm() {
    setFormData({
      term: '',
      meaning: '',
      phonetic: '',
      stress: '',
      example: '',
      tags: '',
      isPublic: true
    });
    setGeminiStatus('');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!formData.term || !formData.meaning || !formData.phonetic || !formData.stress) {
      alert('Vui lòng nhập đầy đủ: từ, nghĩa, phiên âm, nhấn âm.');
      return;
    }

    const payload = {
      term: formData.term.trim(),
      meaning: formData.meaning.trim(),
      phonetic: formData.phonetic.trim(),
      stress: formData.stress.trim(),
      example: formData.example.trim(),
      tags: formData.tags
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      isPublic: formData.isPublic
    };

    try {
      if (word?._id) {
        await fetch(`/api/words/${word._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        await fetch('/api/words', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      resetForm();
      onSave();
    } catch (e) {
      alert(e.message);
    }
  }

  async function suggestFromGemini() {
    const topic = geminiTopic.trim();
    setGeminiStatus('Đang gọi Gemini...');
    try {
      const res = await fetch('/api/gemini/suggest-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Lỗi gọi API');
      }

      const data = await res.json();
      setFormData({
        term: data.term || '',
        meaning: data.meaning || '',
        phonetic: data.phonetic || '',
        stress: data.stress || '',
        example: data.example || '',
        tags: formData.tags
      });
      setGeminiStatus('Đã gợi ý xong, bạn có thể chỉnh sửa rồi bấm Lưu từ.');
    } catch (e) {
      setGeminiStatus(e.message);
    }
  }

  return (
    <form id="word-form" className="word-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="term">Từ vựng (English)</label>
        <input
          id="term"
          type="text"
          placeholder="ví dụ: negotiate"
          value={formData.term}
          onChange={(e) => setFormData({ ...formData, term: e.target.value })}
          required
        />
      </div>

      <div className="field">
        <label htmlFor="meaning">Nghĩa (Tiếng Việt)</label>
        <textarea
          id="meaning"
          rows="2"
          placeholder="ví dụ: đàm phán, thương lượng"
          value={formData.meaning}
          onChange={(e) => setFormData({ ...formData, meaning: e.target.value })}
          required
        />
      </div>

      <div className="field-two">
        <div className="field">
          <label htmlFor="phonetic">Phiên âm</label>
          <input
            id="phonetic"
            type="text"
            placeholder="/nɪˈɡoʊʃieɪt/"
            value={formData.phonetic}
            onChange={(e) => setFormData({ ...formData, phonetic: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="stress">Nhấn âm</label>
          <input
            id="stress"
            type="text"
            placeholder="nhấn âm 2"
            value={formData.stress}
            onChange={(e) => setFormData({ ...formData, stress: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="example">Ví dụ câu</label>
        <textarea
          id="example"
          rows="2"
          placeholder="They negotiated a better contract."
          value={formData.example}
          onChange={(e) => setFormData({ ...formData, example: e.target.value })}
        />
      </div>

      <div className="field">
        <label htmlFor="tags">Tag (chủ đề, cách nhau bởi dấu phẩy)</label>
        <input
          id="tags"
          type="text"
          placeholder="office, business, meeting"
          value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
        />
      </div>

      <div className="field">
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={formData.isPublic}
            onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })}
          />
          <span>Công khai (cho phép người khác xem và học từ này)</span>
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="primary-button">
          {word?._id ? 'Cập nhật từ' : 'Lưu từ'}
        </button>
        <button type="button" className="ghost-button" onClick={resetForm}>
          Làm mới
        </button>
      </div>

      <div className="gemini-block">
        <div className="gemini-header">
          <h3>Gợi ý từ mới với Gemini</h3>
          <p className="hint">
            Cần cấu hình <code>OPENAI_API_KEY</code> trong file <code>.env</code> để sử dụng.
          </p>
        </div>
        <div className="field-two">
          <input
            type="text"
            placeholder="chủ đề TOEIC, ví dụ: office, business, meeting"
            value={geminiTopic}
            onChange={(e) => setGeminiTopic(e.target.value)}
          />
          <button
            type="button"
            className="secondary-button"
            onClick={suggestFromGemini}
          >
            Gợi ý & điền vào form
          </button>
        </div>
        <p className="status-text">{geminiStatus}</p>
      </div>
    </form>
  );
}
