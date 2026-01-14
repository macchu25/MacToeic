'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Flashcard from '@/components/Flashcard';

export default function Home() {
  const [words, setWords] = useState([]);
  const [filteredWords, setFilteredWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTag, setSelectedTag] = useState('');

  useEffect(() => {
    loadWords();
    // Load voices khi trang tải xong
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  useEffect(() => {
    applyFilters();
  }, [words, selectedTag]);

  async function loadWords() {
    try {
      const res = await fetch('/api/words');
      const data = await res.json();
      setWords(data);
    } catch (e) {
      console.error(e);
    }
  }

  function applyFilters() {
    const filtered = words.filter((w) => {
      const matchesTag = !selectedTag || (w.tags || []).includes(selectedTag);
      return matchesTag;
    });

    setFilteredWords(filtered);
    if (currentIndex >= filtered.length) {
      setCurrentIndex(0);
    }
  }

  const allTags = Array.from(new Set(words.flatMap((w) => w.tags || [])));

  const navLinks = [
    { href: '/practice', text: 'Luyện tập' },
    { href: '/vocabulary', text: 'Quản lý từ vựng' }
  ];

  return (
    <div className="app-shell">
      <div className="app-header-container">
        <Header subtitle="Học từ vựng thông minh" navLinks={navLinks} />
      </div>

      <div className="app-body-wrapper">
        <div className="app-content-wrapper">
          <main className="app-main learning-main">
            <section className="panel learning-panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Học bằng thẻ ghi nhớ</h2>
                  <p className="panel-desc">Lật thẻ để xem nghĩa, phiên âm & nhấn âm.</p>
                </div>
                <div className="controls">
                  <select
                    id="filter-tag"
                    className="tag-filter"
                    value={selectedTag}
                    onChange={(e) => setSelectedTag(e.target.value)}
                  >
                    <option value="">Tất cả chủ đề</option>
                    {allTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      const shuffled = [...filteredWords].sort(() => Math.random() - 0.5);
                      setFilteredWords(shuffled);
                      setCurrentIndex(0);
                    }}
                  >
                    Trộn thẻ
                  </button>
                </div>
              </div>

              <Flashcard
                words={filteredWords}
                currentIndex={currentIndex}
                onIndexChange={setCurrentIndex}
              />
            </section>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
