'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { speakText } from '@/utils/speech';

export default function PracticePage() {
  const searchParams = useSearchParams();
  const userId = searchParams.get('userId');
  const [words, setWords] = useState([]);
  const [filteredWords, setFilteredWords] = useState([]);
  const [currentWord, setCurrentWord] = useState(null);
  const [selectedTag, setSelectedTag] = useState('');
  const [practiceType, setPracticeType] = useState(null);
  const [options, setOptions] = useState([]); // Mảng 4 đáp án A, B, C, D
  const [correctIndex, setCorrectIndex] = useState(null); // Index của đáp án đúng
  const [selectedOption, setSelectedOption] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showFlashcard, setShowFlashcard] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  // Cache functions
  function getCacheKey(wordId, practiceType) {
    return `practice_cache_${wordId}_${practiceType}`;
  }

  function getCachedOptions(wordId, practiceType) {
    if (typeof window === 'undefined') return null;
    try {
      const cacheKey = getCacheKey(wordId, practiceType);
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const data = JSON.parse(cached);
        // Kiểm tra cache còn hợp lệ không (có thể thêm timestamp check nếu cần)
        return data;
      }
    } catch (e) {
      console.error('Error reading cache:', e);
    }
    return null;
  }

  function saveCachedOptions(wordId, practiceType, optionsData) {
    if (typeof window === 'undefined') return;
    try {
      const cacheKey = getCacheKey(wordId, practiceType);
      const data = {
        options: optionsData.options,
        correctIndex: optionsData.correctIndex,
        timestamp: Date.now()
      };
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (e) {
      console.error('Error saving cache:', e);
      // Nếu localStorage đầy, xóa cache cũ nhất
      try {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('practice_cache_'));
        if (keys.length > 100) {
          // Xóa 20 cache cũ nhất
          const cacheData = keys.map(k => ({
            key: k,
            timestamp: JSON.parse(localStorage.getItem(k))?.timestamp || 0
          })).sort((a, b) => a.timestamp - b.timestamp);

          cacheData.slice(0, 20).forEach(item => {
            localStorage.removeItem(item.key);
          });
        }
      } catch (cleanError) {
        console.error('Error cleaning cache:', cleanError);
      }
    }
  }

  useEffect(() => {
    loadWords();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, [userId]);

  useEffect(() => {
    const filtered = words.filter((w) => {
      const matchesTag = !selectedTag || (w.tags || []).includes(selectedTag);
      return matchesTag;
    });
    setFilteredWords(filtered);
  }, [words, selectedTag]);

  useEffect(() => {
    if (filteredWords.length > 0) {
      loadNewWord();
    }
  }, [filteredWords.length]);

  async function loadWords() {
    try {
      const url = userId ? `/api/words?userId=${userId}` : '/api/words';
      const res = await fetch(url);
      const data = await res.json();
      setWords(data);
    } catch (e) {
      console.error(e);
    }
  }

  // Tìm các từ đồng âm bằng AI (có cache)
  async function findSimilarPhoneticWordsAI(targetWord, allWords, useCache = true) {
    // Kiểm tra cache trước
    if (useCache) {
      const cacheKey = `ai_phonetic_${targetWord._id}`;
      const cached = getCachedOptions(cacheKey, 'phonetic');
      if (cached && cached.similarWords) {
        return cached.similarWords;
      }
    }

    try {
      const existingTerms = allWords.map(w => ({ term: w.term, phonetic: w.phonetic }));
      const res = await fetch('/api/ai/find-similar-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: targetWord,
          type: 'phonetic',
          existingWords: existingTerms
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.words && data.words.length > 0) {
          const similarWords = data.words.map(w => ({
            _id: `ai_${w.term}`,
            term: w.term,
            phonetic: w.phonetic,
            meaning: '', // AI chỉ trả về term và phonetic
            stress: '',
            example: '',
            tags: []
          }));

          // Lưu cache
          if (useCache) {
            const cacheKey = `ai_phonetic_${targetWord._id}`;
            try {
              localStorage.setItem(cacheKey, JSON.stringify({
                similarWords,
                timestamp: Date.now()
              }));
            } catch (e) {
              console.error('Error caching phonetic words:', e);
            }
          }

          return similarWords;
        }
      }
    } catch (error) {
      console.error('Error calling AI for similar phonetic words:', error);
    }

    // Fallback: tìm trong database nếu AI không hoạt động
    return findSimilarPhoneticWordsFallback(targetWord, allWords, 3);
  }

  // Fallback: Tìm các từ có phiên âm tương tự trong database
  function findSimilarPhoneticWordsFallback(targetWord, allWords, count = 3) {
    const targetPhonetic = targetWord.phonetic.toLowerCase().replace(/[^a-zɪəʊʌæɔː]/g, '');
    const similar = [];

    for (const word of allWords) {
      if (word._id === targetWord._id) continue;

      const wordPhonetic = word.phonetic.toLowerCase().replace(/[^a-zɪəʊʌæɔː]/g, '');

      const targetStart = targetPhonetic.substring(0, 3);
      const targetEnd = targetPhonetic.substring(targetPhonetic.length - 3);
      const wordStart = wordPhonetic.substring(0, 3);
      const wordEnd = wordPhonetic.substring(wordPhonetic.length - 3);

      if (targetStart === wordStart || targetEnd === wordEnd ||
        targetPhonetic.includes(wordStart) || wordPhonetic.includes(targetStart)) {
        similar.push(word);
        if (similar.length >= count) break;
      }
    }

    // Nếu không đủ, lấy ngẫu nhiên
    while (similar.length < count && allWords.length > similar.length + 1) {
      const randomWord = allWords[Math.floor(Math.random() * allWords.length)];
      if (randomWord._id !== targetWord._id && !similar.find(w => w._id === randomWord._id)) {
        similar.push(randomWord);
      }
    }

    return similar.slice(0, count);
  }

  // Tìm các nghĩa tiếng Việt tương tự bằng AI để làm đáp án nhiễu (có cache)
  async function findSimilarMeaningWordsAI(targetWord, allWords, useCache = true) {
    // Kiểm tra cache trước
    if (useCache) {
      const cacheKey = `ai_meaning_${targetWord._id}`;
      const cached = getCachedOptions(cacheKey, 'meaning');
      if (cached && cached.similarMeanings) {
        return cached.similarMeanings;
      }
    }

    try {
      const res = await fetch('/api/ai/find-similar-words', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: targetWord,
          type: 'meaning',
          existingWords: []
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.words && data.words.length > 0) {
          // AI trả về các nghĩa tiếng Việt để làm đáp án nhiễu
          const similarMeanings = data.words.map((w, idx) => ({
            _id: `ai_meaning_${idx}`,
            term: '', // Không cần term cho đáp án nhiễu
            phonetic: '',
            meaning: w.meaning, // Chỉ cần nghĩa tiếng Việt
            stress: '',
            example: '',
            tags: []
          }));

          // Lưu cache
          if (useCache) {
            const cacheKey = `ai_meaning_${targetWord._id}`;
            try {
              localStorage.setItem(cacheKey, JSON.stringify({
                similarMeanings,
                timestamp: Date.now()
              }));
            } catch (e) {
              console.error('Error caching meaning words:', e);
            }
          }

          return similarMeanings;
        }
      }
    } catch (error) {
      console.error('Error calling AI for similar meaning words:', error);
    }

    // Fallback: lấy nghĩa từ các từ khác trong database
    return findSimilarMeaningWordsFallback(targetWord, allWords, 3);
  }

  // Fallback: Tìm các từ có nghĩa tương tự trong database
  function findSimilarMeaningWordsFallback(targetWord, allWords, count = 3) {
    // Lấy nghĩa ngắn gọn đầu tiên
    const targetShortMeaning = targetWord.meaning.split(',')[0].trim().toLowerCase();
    const similar = [];

    for (const word of allWords) {
      if (word._id === targetWord._id) continue;

      // Lấy nghĩa ngắn gọn đầu tiên của từ này
      const wordShortMeaning = word.meaning.split(',')[0].trim().toLowerCase();

      // Kiểm tra có từ nào chung không (chỉ so sánh phần đầu)
      const targetWords = targetShortMeaning.split(/\s+/);
      const wordWords = wordShortMeaning.split(/\s+/);

      const hasCommonWord = targetWords.some(tw =>
        wordWords.some(ww => ww.includes(tw) || tw.includes(ww))
      );

      if (hasCommonWord) {
        // Tạo object với nghĩa ngắn gọn
        similar.push({
          ...word,
          meaning: wordShortMeaning
        });
        if (similar.length >= count) break;
      }
    }

    // Nếu không đủ, lấy ngẫu nhiên và chỉ lấy nghĩa ngắn gọn
    while (similar.length < count && allWords.length > similar.length + 1) {
      const randomWord = allWords[Math.floor(Math.random() * allWords.length)];
      if (randomWord._id !== targetWord._id && !similar.find(w => w._id === randomWord._id)) {
        const shortMeaning = randomWord.meaning.split(',')[0].trim();
        similar.push({
          ...randomWord,
          meaning: shortMeaning
        });
      }
    }

    return similar.slice(0, count);
  }

  async function loadNewWord() {
    if (filteredWords.length < 1) {
      return;
    }

    setIsLoadingOptions(true);
    setCurrentWord(null);
    setOptions([]);

    try {
      const randomIndex = Math.floor(Math.random() * filteredWords.length);
      const word = filteredWords[randomIndex];

      // Chọn ngẫu nhiên 1 trong 3 loại test
      const types = ['listen', 'meaning', 'translate'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      // Kiểm tra cache trước
      const cacheKey = getCacheKey(word._id, randomType);
      const cached = getCachedOptions(word._id, randomType);

      if (cached && cached.options && cached.correctIndex !== null) {
        // Dùng cache
        setCurrentWord(word);
        setPracticeType(randomType);
        setOptions(cached.options);
        setCorrectIndex(cached.correctIndex);
        setSelectedOption(null);
        setShowResult(false);
        setIsCorrect(false);
        setShowFlashcard(false);
        setIsLoadingOptions(false);
        return;
      }

      // Nếu không có cache, tạo mới
      let optionsList = [];
      let correctAnswer;

      if (randomType === 'listen' || randomType === 'meaning') {
        // Tìm các từ đồng âm bằng AI làm đáp án nhiễu
        const similarWords = await findSimilarPhoneticWordsAI(word, filteredWords, true);
        optionsList = [word, ...similarWords.slice(0, 3)];
        correctAnswer = word.term;
      } else {
        // randomType === 'translate'
        // Lấy nghĩa ngắn gọn đầu tiên (trước dấu phẩy)
        const shortCorrectMeaning = word.meaning.split(',')[0].trim();

        // Tìm các nghĩa tiếng Việt tương tự bằng AI làm đáp án nhiễu
        const similarMeanings = await findSimilarMeaningWordsAI(word, filteredWords, true);

        // Tạo options với nghĩa đúng (ngắn gọn) và các nghĩa nhiễu
        optionsList = [
          { _id: word._id, term: word.term, meaning: shortCorrectMeaning, isCorrect: true }, // Đáp án đúng (ngắn gọn)
          ...similarMeanings.slice(0, 3).map((w, idx) => ({ ...w, isCorrect: false })) // Các nghĩa nhiễu
        ];
        correctAnswer = shortCorrectMeaning;
      }

      // Đảo thứ tự ngẫu nhiên
      for (let i = optionsList.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [optionsList[i], optionsList[j]] = [optionsList[j], optionsList[i]];
      }

      // Tìm index của đáp án đúng sau khi đảo
      let correctIdx = 0;
      if (randomType === 'translate') {
        // Với translate, so sánh nghĩa tiếng Việt ngắn gọn
        const normalizeMeaning = (meaning) => {
          // Lấy phần đầu tiên trước dấu phẩy và normalize
          const short = (meaning || '').split(',')[0].trim();
          return short.toLowerCase().replace(/\s+/g, ' ');
        };
        const shortCorrectMeaning = word.meaning.split(',')[0].trim();
        const targetMeaning = normalizeMeaning(shortCorrectMeaning);

        correctIdx = optionsList.findIndex(w => {
          const wMeaning = normalizeMeaning(w.meaning);
          // So sánh chính xác nghĩa ngắn gọn hoặc kiểm tra isCorrect flag hoặc _id
          return wMeaning === targetMeaning || w.isCorrect === true || w._id === word._id;
        });

        // Đảm bảo tìm được đáp án đúng
        if (correctIdx < 0) {
          // Nếu không tìm thấy, tìm lại bằng cách so sánh trực tiếp
          correctIdx = optionsList.findIndex(w => {
            const wMeaning = normalizeMeaning(w.meaning);
            return wMeaning === targetMeaning;
          });
        }
      } else {
        // Với listen/meaning, so sánh từ tiếng Anh
        correctIdx = optionsList.findIndex(w =>
          w._id === word._id || (w._id?.startsWith('ai_') && w.term && w.term.toLowerCase() === word.term.toLowerCase())
        );
      }

      // Format options để hiển thị
      const formattedOptions = optionsList.map((w, idx) => ({
        id: w._id || `opt_${idx}`,
        label: randomType === 'translate' ? w.meaning : w.term,
        word: w,
        originalMeaning: w.meaning // Lưu nghĩa gốc để so sánh
      }));

      // Lưu cache
      saveCachedOptions(word._id, randomType, {
        options: formattedOptions,
        correctIndex: correctIdx >= 0 ? correctIdx : 0
      });

      setCurrentWord(word);
      setPracticeType(randomType);
      setOptions(formattedOptions);
      setCorrectIndex(correctIdx >= 0 ? correctIdx : 0);
      setSelectedOption(null);
      setShowResult(false);
      setIsCorrect(false);
      setShowFlashcard(false);
    } catch (error) {
      console.error('Error loading new word:', error);
    } finally {
      setIsLoadingOptions(false);
    }
  }

  function playAudio() {
    if (!currentWord) return;
    setIsPlaying(true);
    speakText(currentWord.term);
    setTimeout(() => setIsPlaying(false), 2000);
  }

  function handleOptionSelect(index) {
    if (showResult) return;
    setSelectedOption(index);

    const isCorrectAnswer = index === correctIndex;
    setIsCorrect(isCorrectAnswer);
    setShowResult(true);

    if (isCorrectAnswer) {
      setTimeout(() => {
        loadNewWord();
      }, 1500);
    } else {
      setTimeout(() => {
        setShowFlashcard(true);
      }, 1500);
    }
  }

  function handleContinue() {
    loadNewWord();
  }

  const allTags = Array.from(new Set(words.flatMap((w) => w.tags || [])));

  const navLinks = userId
    ? [
        { href: `/public?userId=${userId}`, text: '← Quay lại bộ từ' },
        { href: '/public', text: 'Khám phá' }
      ]
    : [
        { href: '/', text: 'Trang chủ' },
        { href: '/vocabulary', text: 'Quản lý từ vựng' }
      ];

  return (
    <div className="app-shell">
      <div className="app-header-container">
        <Header subtitle={userId ? 'Luyện tập (bộ từ công khai)' : 'Luyện tập từ vựng'} navLinks={navLinks} />
      </div>

      <div className="app-body-wrapper">
        <div className="app-content-wrapper">
          <main className="app-main practice-main">
            <section className="panel practice-panel">
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Luyện tập từ vựng</h2>
                  <p className="panel-desc">Mỗi từ sẽ được kiểm tra ngẫu nhiên bằng 1 trong 3 cách</p>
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
                </div>
              </div>


              {filteredWords.length === 0 ? (
                <div className="practice-empty">
                  <p className="status-text">
                    Chưa có từ nào. Hãy thêm từ vựng ở trang quản lý.
                  </p>
                </div>
              ) : (
                <>
                  {isLoadingOptions && (
                    <div className="practice-loading">
                      <div className="loading-spinner"></div>
                      <p className="status-text">Đang tạo câu hỏi với AI...</p>
                    </div>
                  )}

                  {!isLoadingOptions && currentWord && practiceType && !showFlashcard && (
                    <div className="practice-content-compact">
                      <div className="practice-question-compact">
                        {practiceType === 'listen' && (
                          <div className="question-compact">
                            <p className="question-instruction">Nghe và chọn từ đúng</p>
                            <button
                              className="practice-play-btn-compact"
                              onClick={playAudio}
                              disabled={isPlaying}
                            >
                              {isPlaying ? '🔊 Đang phát...' : '🔊 Phát âm'}
                            </button>
                          </div>
                        )}

                        {practiceType === 'meaning' && (
                          <div className="question-compact">
                            <p className="question-instruction">Chọn từ tiếng Anh phù hợp</p>
                            <div className="question-word-compact">
                              <p className="question-text">{currentWord.meaning}</p>
                              {currentWord.phonetic && (
                                <p className="question-phonetic">{currentWord.phonetic}</p>
                              )}
                            </div>
                          </div>
                        )}

                        {practiceType === 'translate' && (
                          <div className="question-compact">
                            <p className="question-instruction">Chọn nghĩa tiếng Việt phù hợp</p>
                            <div className="question-word-compact">
                              <p className="question-text">{currentWord.term}</p>
                              {currentWord.phonetic && (
                                <p className="question-phonetic">{currentWord.phonetic}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="practice-options-grid">
                        {options.map((option, index) => {
                          const isSelected = selectedOption === index;
                          const isCorrectOption = index === correctIndex;
                          const showCorrect = showResult && isCorrectOption;
                          const showIncorrect = showResult && isSelected && !isCorrectOption;

                          return (
                            <button
                              key={option.id}
                              className={`option-button-grid ${showCorrect ? 'option-correct' : ''
                                } ${showIncorrect ? 'option-incorrect' : ''} ${isSelected && !showResult ? 'option-selected' : ''
                                }`}
                              onClick={() => handleOptionSelect(index)}
                              disabled={showResult}
                            >
                              <span className="option-number">{index + 1}</span>
                              <span className="option-text-grid">{option.label}</span>
                              {showCorrect && <span className="option-check">✓</span>}
                              {showIncorrect && <span className="option-cross">✗</span>}
                            </button>
                          );
                        })}
                      </div>

                      {showResult && (
                        <div className={`practice-result-compact ${isCorrect ? 'correct' : 'incorrect'}`}>
                          {isCorrect ? (
                            <>
                              <span className="result-icon-compact">✅</span>
                              <span className="result-text-compact">Chính xác!</span>
                            </>
                          ) : (
                            <>
                              <span className="result-icon-compact">❌</span>
                              <span className="result-text-compact">
                                Đáp án đúng: <strong>{practiceType === 'translate' ? currentWord.meaning.split(',')[0].trim() : options[correctIndex].label}</strong>
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {showFlashcard && currentWord && (
                    <div className="practice-flashcard-view">
                      <div className="flashcard-review-header">
                        <h3>Xem lại từ vựng</h3>
                        <button className="ghost-button" onClick={handleContinue}>
                          Tiếp tục luyện tập →
                        </button>
                      </div>
                      <div className="practice-flashcard-container">
                        <PracticeFlashcard word={currentWord} />
                      </div>
                    </div>
                  )}
                </>

              )}
            </section>
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}

// Component Flashcard đơn giản cho practice
function PracticeFlashcard({ word }) {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleSpeak = (e) => {
    e.stopPropagation();
    if (word?.term) {
      speakText(word.term);
    }
  };

  return (
    <div className="practice-flashcard-area">
      <div
        className={`practice-flashcard ${isFlipped ? 'flipped' : ''}`}
        onClick={() => setIsFlipped(!isFlipped)}
        style={{ cursor: 'pointer' }}
      >
        <div className="practice-flashcard-inner">
          <div className="practice-flashcard-face practice-flashcard-front">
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
                <p className="card-term">{word.term}</p>
              </div>
              <p className="card-extra">{(word.tags || []).join(' · ') || 'Không có tag'}</p>
            </div>
          </div>
          <div className="practice-flashcard-face practice-flashcard-back">
            <button
              className="speaker-btn speaker-btn-card card-speaker-top-right"
              onClick={handleSpeak}
              title="Đọc từ này"
            >
              🔊
            </button>
            <div className="card-label">MẶT SAU</div>
            <div className="card-content">
              <p className="card-phonetic">{word.phonetic}</p>
              <p className="card-stress">Nhấn âm: {word.stress}</p>
              <p className="card-meaning">{word.meaning}</p>
              {word.example && <p className="card-example">{word.example}</p>}
            </div>
          </div>
        </div>
      </div>
      <p className="practice-flashcard-hint">Nhấn vào thẻ để lật</p>
    </div>
  );
}
