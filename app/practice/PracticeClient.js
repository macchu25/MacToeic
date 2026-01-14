'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { speakText } from '@/utils/speech';

/* ===================== PRACTICE CLIENT ===================== */

export default function PracticeClient() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');

  const [words, setWords] = useState([]);
  const [filteredWords, setFilteredWords] = useState([]);
  const [currentWord, setCurrentWord] = useState(null);
  const [selectedTag, setSelectedTag] = useState('');
  const [practiceType, setPracticeType] = useState(null);
  const [options, setOptions] = useState([]);
  const [correctIndex, setCorrectIndex] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showFlashcard, setShowFlashcard] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  /* ===================== CACHE ===================== */

  function getCacheKey(wordId, practiceType) {
    return `practice_cache_${wordId}_${practiceType}`;
  }

  function getCachedOptions(wordId, practiceType) {
    if (typeof window === 'undefined') return null;
    try {
      const cached = localStorage.getItem(getCacheKey(wordId, practiceType));
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  }

  function saveCachedOptions(wordId, practiceType, data) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(
        getCacheKey(wordId, practiceType),
        JSON.stringify({ ...data, timestamp: Date.now() })
      );
    } catch {}
  }

  /* ===================== EFFECTS ===================== */

  useEffect(() => {
    loadWords();
    if ('speechSynthesis' in window) {
      speechSynthesis.getVoices();
      speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
    }
  }, [userId]);

  useEffect(() => {
    setFilteredWords(
      words.filter(w => !selectedTag || (w.tags || []).includes(selectedTag))
    );
  }, [words, selectedTag]);

  useEffect(() => {
    if (filteredWords.length > 0) loadNewWord();
  }, [filteredWords.length]);

  /* ===================== DATA ===================== */

  async function loadWords() {
    const res = await fetch(userId ? `/api/words?userId=${userId}` : '/api/words');
    setWords(await res.json());
  }

  /* ===================== PRACTICE LOGIC ===================== */

  async function loadNewWord() {
    if (!filteredWords.length) return;

    setIsLoadingOptions(true);
    setShowFlashcard(false);
    setShowResult(false);

    const word = filteredWords[Math.floor(Math.random() * filteredWords.length)];
    const types = ['listen', 'meaning', 'translate'];
    const type = types[Math.floor(Math.random() * types.length)];

    const cached = getCachedOptions(word._id, type);
    if (cached) {
      setCurrentWord(word);
      setPracticeType(type);
      setOptions(cached.options);
      setCorrectIndex(cached.correctIndex);
      setIsLoadingOptions(false);
      return;
    }

    let opts = [];
    let correctIdx = 0;

    if (type === 'translate') {
      const correctMeaning = word.meaning.split(',')[0].trim();
      opts = [
        { label: correctMeaning, id: 'c' },
        ...filteredWords
          .filter(w => w._id !== word._id)
          .slice(0, 3)
          .map((w, i) => ({
            label: w.meaning.split(',')[0],
            id: i
          }))
      ];
    } else {
      opts = [
        { label: word.term, id: 'c' },
        ...filteredWords
          .filter(w => w._id !== word._id)
          .slice(0, 3)
          .map((w, i) => ({
            label: w.term,
            id: i
          }))
      ];
    }

    opts.sort(() => Math.random() - 0.5);
    correctIdx = opts.findIndex(o => o.id === 'c');

    saveCachedOptions(word._id, type, { options: opts, correctIndex: correctIdx });

    setCurrentWord(word);
    setPracticeType(type);
    setOptions(opts);
    setCorrectIndex(correctIdx);
    setIsLoadingOptions(false);
  }

  /* ===================== UI ===================== */

  const allTags = [...new Set(words.flatMap(w => w.tags || []))];

  return (
    <div className="app-shell">
      <Header subtitle="Luyện tập từ vựng" />

      <main className="practice-main">
        {isLoadingOptions && <p>Đang tạo câu hỏi...</p>}

        {currentWord && !isLoadingOptions && (
          <>
            <h3>{practiceType === 'translate' ? currentWord.term : 'Nghe và chọn từ'}</h3>

            {practiceType === 'listen' && (
              <button onClick={() => speakText(currentWord.term)}>🔊 Phát âm</button>
            )}

            <div className="practice-options-grid">
              {options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedOption(idx)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
