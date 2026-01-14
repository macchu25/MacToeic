'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WordForm from '@/components/WordForm';
import WordList from '@/components/WordList';

export default function VocabularyPage() {
  const [words, setWords] = useState([]);
  const [filteredWords, setFilteredWords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingWord, setEditingWord] = useState(null);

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
  }, [words, searchTerm]);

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
    const keyword = searchTerm.trim().toLowerCase();
    const filtered = words.filter((w) => {
      const matchesKeyword =
        !keyword ||
        w.term.toLowerCase().includes(keyword) ||
        w.meaning.toLowerCase().includes(keyword);
      return matchesKeyword;
    });
    setFilteredWords(filtered);
  }

  const handleSave = async () => {
    await loadWords();
    setEditingWord(null);
  };

  const handleEdit = (word) => {
    setEditingWord(word);
    // Scroll to form
    document.getElementById('word-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = async () => {
    await loadWords();
  };

  const navLinks = [
    { href: '/', text: 'Trang chủ' },
    { href: '/practice', text: 'Luyện tập' }
  ];

  return (
    <div className="app-shell">
      <div className="app-header-container">
        <Header subtitle="Quản lý từ vựng" navLinks={navLinks} />
      </div>

      <div className="app-body-wrapper">
        <div className="app-content-wrapper">
          <main className="app-main vocabulary-main">
            <section className="panel vocabulary-panel">
              <h2 className="panel-title">Thêm / chỉnh sửa từ vựng</h2>
              <WordForm word={editingWord} onSave={handleSave} />

              <div className="list-area vocabulary-list">
                <div className="list-header">
                  <h3>Danh sách từ vựng</h3>
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Tìm theo từ tiếng Anh hoặc nghĩa..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <WordList
                  words={filteredWords}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              </div>
            </section>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}
