'use client';

import { speakText } from '@/utils/speech';

export default function WordList({ words, onEdit, onDelete, showActions = true }) {
  const handleDelete = async (id) => {
    if (!confirm('Bạn có chắc muốn xóa từ này?')) return;
    try {
      await fetch(`/api/words/${id}`, { method: 'DELETE' });
      onDelete();
    } catch (e) {
      alert(e.message);
    }
  };

  if (!words.length) {
    return (
      <div className="word-list">
        <p className="status-text">Chưa có từ nào. Hãy thêm một từ mới ở form trên.</p>
      </div>
    );
  }

  return (
    <div className="word-list">
      {words.map((w) => (
        <div key={w._id} className="word-row">
          <div className="word-main">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <div className="word-term">{w.term}</div>
              <button
                className="speaker-btn-small"
                onClick={() => speakText(w.term)}
                title="Đọc từ này"
              >
                🔊
              </button>
            </div>
            <div className="word-phonetic">{w.phonetic}</div>
          </div>

          <div>
            <div className="word-meaning">{w.meaning}</div>
            <div className="word-tags">
              {(w.tags || []).map((tag, idx) => (
                <span key={idx} className="tag-pill">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {showActions && (
            <div className="word-actions">
              <button className="ghost-button" onClick={() => onEdit(w)}>
                Sửa
              </button>
              <button
                className="ghost-button"
                style={{ color: '#f97373' }}
                onClick={() => handleDelete(w._id)}
              >
                Xóa
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
