'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WordList from '@/components/WordList';
import Flashcard from '@/components/Flashcard';

function PublicPageContent() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');
  const [users, setUsers] = useState([]);
  const [words, setWords] = useState([]);
  const [filteredWords, setFilteredWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTag, setSelectedTag] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'flashcard'

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (userId) {
      loadUserWords(userId);
    } else {
      setWords([]);
      setFilteredWords([]);
    }
  }, [userId]);

  useEffect(() => {
    applyFilters();
  }, [words, selectedTag, searchTerm]);

  async function loadUsers() {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data);
    } catch (e) {
      console.error('Error loading users:', e);
    }
  }

  async function loadUserWords(targetUserId) {
    setLoading(true);
    try {
      const res = await fetch(`/api/words?userId=${targetUserId}`);
      const data = await res.json();
      setWords(data);
      setCurrentIndex(0);
    } catch (e) {
      console.error('Error loading words:', e);
      setWords([]);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    const keyword = searchTerm.trim().toLowerCase();
    const filtered = words.filter((w) => {
      const matchesTag = !selectedTag || (w.tags || []).includes(selectedTag);
      const matchesKeyword =
        !keyword ||
        (w.term || '').toLowerCase().includes(keyword) ||
        (w.meaning || '').toLowerCase().includes(keyword);
      return matchesTag && matchesKeyword;
    });

    setFilteredWords(filtered);
    if (currentIndex >= filtered.length) {
      setCurrentIndex(0);
    }
  }

  const allTags = Array.from(new Set(words.flatMap((w) => w.tags || [])));

  if (userId) {
    // Hiển thị từ vựng của user cụ thể
    const currentUser = users.find((u) => u.id === userId);
    return (
      <div className="app-shell">
        <Header
          subtitle={`Bộ từ vựng của ${currentUser?.displayName || currentUser?.username || 'người dùng'}`}
          navLinks={[
            { href: '/public', text: '← Về danh sách' },
            { href: '/', text: 'Trang chủ →' }
          ]}
        />

        <main className="app-main vocabulary-main">
          <section className="panel vocabulary-panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">
                  {currentUser?.displayName || currentUser?.username || 'Người dùng'} - {words.length} từ vựng
                </h2>
                <p className="panel-desc">Xem và học từ vựng công khai của người dùng này</p>
              </div>
              <div className="controls">
                <Link href={`/practice?userId=${userId}`} className="secondary-button nav-link">
                  Luyện tập bộ này →
                </Link>
                <button
                  className={`ghost-button ${viewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setViewMode('list')}
                >
                  Danh sách
                </button>
                <button
                  className={`ghost-button ${viewMode === 'flashcard' ? 'active' : ''}`}
                  onClick={() => setViewMode('flashcard')}
                >
                  Flashcard
                </button>
              </div>
            </div>

            {loading ? (
              <p className="status-text">Đang tải...</p>
            ) : words.length === 0 ? (
              <p className="status-text">Người dùng này chưa có từ vựng công khai nào.</p>
            ) : viewMode === 'list' ? (
              <>
                <div className="list-area vocabulary-list">
                  <div className="list-header">
                    <h3>Danh sách từ vựng</h3>
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Tìm theo từ hoặc nghĩa..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <select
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
                  </div>
                  <WordList words={filteredWords} onEdit={() => { }} onDelete={() => { }} showActions={false} />
                </div>
              </>
            ) : (
              <div className="learning-panel">
                <div className="panel-header">
                  <div>
                    <h3>Học bằng flashcard</h3>
                    <p className="panel-desc">Lật thẻ để xem nghĩa, phiên âm & nhấn âm.</p>
                  </div>
                  <div className="controls">
                    <select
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
              </div>
            )}
          </section>
        </main>

        <Footer />
      </div>
    );
  }

  // Hiển thị danh sách users
  return (
    <div className="app-shell">
      <Header
        subtitle="Khám phá bộ từ vựng"
        navLinks={[
          { href: '/', text: '← Về trang chủ' },
          { href: '/vocabulary', text: 'Từ vựng của tôi →' }
        ]}
      />

      <main className="app-main vocabulary-main">
        <section className="panel vocabulary-panel">
          <h2 className="panel-title">Khám phá bộ từ vựng công khai</h2>
          <p className="panel-desc">
            Xem và học từ vựng TOEIC được chia sẻ công khai bởi các thành viên khác
          </p>

          {users.length === 0 ? (
            <p className="status-text">Chưa có bộ từ vựng công khai nào.</p>
          ) : (
            <div className="word-list" style={{ marginTop: '2rem' }}>
              {users.map((user) => (
                <div
                  key={user.id}
                  className="word-row"
                  style={{ cursor: 'pointer', marginBottom: '1rem' }}
                  onClick={() => {
                    window.location.href = `/public?userId=${user.id}`;
                  }}
                >
                  <div className="word-main">
                    <div className="word-term">{user.displayName || user.username}</div>
                    <div className="word-phonetic">@{user.username}</div>
                  </div>
                  <div>
                    <div className="word-meaning">{user.wordCount} từ vựng công khai</div>
                  </div>
                  <div className="word-actions">
                    <button
                      className="primary-button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.location.href = `/public?userId=${user.id}`;
                      }}
                    >
                      Xem →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function PublicPage() {
  return (
    <Suspense fallback={
      <div className="app-shell">
        <Header subtitle="Khám phá bộ từ vựng" />
        <main className="app-main vocabulary-main">
          <section className="panel vocabulary-panel">
            <p className="status-text">Đang tải...</p>
          </section>
        </main>
        <Footer />
      </div>
    }>
      <PublicPageContent />
    </Suspense>
  );
}
