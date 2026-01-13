'use client';

import { useState, useEffect } from 'react';
import { speakText } from '@/utils/speech';

export default function Flashcard({ words, currentIndex, onIndexChange }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const current = words[currentIndex];

  useEffect(() => {
    setIsFlipped(false);
  }, [currentIndex]);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleNext = () => {
    if (!words.length) return;
    onIndexChange((currentIndex + 1) % words.length);
  };

  const handlePrev = () => {
    if (!words.length) return;
    onIndexChange((currentIndex - 1 + words.length) % words.length);
  };

  const handleSpeak = (e) => {
    e.stopPropagation();
    if (current?.term) {
      speakText(current.term);
    }
  };

  if (!words.length) {
    return (
      <div className="flashcard-area">
        <div className="flashcard">
          <div className="flashcard-inner">
            <div className="flashcard-face flashcard-front">
              <div className="card-label">MẶT TRƯỚC</div>
              <div className="card-content">
                <p className="card-term">Chưa có từ nào</p>
                <p className="card-extra">Hãy thêm từ ở trang quản lý từ vựng</p>
              </div>
            </div>
          </div>
        </div>
        <p className="status-text"></p>
      </div>
    );
  }

  return (
    <div className="flashcard-area">
      <div
        className={`flashcard ${isFlipped ? 'flipped' : ''}`}
        onClick={handleFlip}
        style={{ cursor: 'pointer' }}
      >
        <div className="flashcard-inner">
          <div className="flashcard-face flashcard-front">
            <button
              className="speaker-btn speaker-btn-card card-speaker-top-right"
              onClick={handleSpeak}
              title="Đọc từ này"
            >
              🔊
            </button>
            <div className="card-label">MẶT TRƯỚC</div>
            <div className="card-content">
              <div className="card-term-wrapper">
                <p className="card-term">{current.term}</p>
              </div>
              <p className="card-extra">{(current.tags || []).join(' · ') || 'Không có tag'}</p>
            </div>
          </div>
          <div className="flashcard-face flashcard-back">
            <button
              className="speaker-btn speaker-btn-card card-speaker-top-right"
              onClick={handleSpeak}
              title="Đọc từ này"
            >
              🔊
            </button>
            <div className="card-label">MẶT SAU</div>
            <div className="card-content">
              <p className="card-phonetic">{current.phonetic}</p>
              <p className="card-stress">Nhấn âm: {current.stress}</p>
              <p className="card-meaning">{current.meaning}</p>
              {current.example && <p className="card-example">{current.example}</p>}
            </div>
          </div>
        </div>
      </div>
      <div className="flashcard-controls">
        <button onClick={handlePrev} className="ghost-button">
          ← Trước
        </button>
        <button onClick={handleFlip} className="primary-button">
          Lật thẻ
        </button>
        <button onClick={handleNext} className="ghost-button">
          Sau →
        </button>
      </div>
      <p className="status-text">
        Thẻ {currentIndex + 1}/{words.length}
      </p>
    </div>
  );
}
