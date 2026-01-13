const apiBase = '/api';

let words = [];
let filteredWords = [];
let currentIndex = 0;
let isFlipped = false;

const el = (id) => document.getElementById(id);

const flashcard = el('flashcard');
const cardTerm = el('card-term');
const cardMeaning = el('card-meaning');
const cardPhonetic = el('card-phonetic');
const cardStress = el('card-stress');
const cardExample = el('card-example');
const cardTags = el('card-tags');
const cardIndexText = el('card-index');

const filterTagSelect = el('filter-tag');
const shuffleBtn = el('shuffle-cards');
const prevBtn = el('prev-card');
const nextBtn = el('next-card');
const flipBtn = el('flip-card');

const toggleThemeBtn = el('toggle-theme');

// Theme
function loadTheme() {
  const saved = localStorage.getItem('toeic-theme');
  if (saved === 'light') {
    document.documentElement.classList.add('light-theme');
  }
}

function toggleTheme() {
  document.documentElement.classList.toggle('light-theme');
  const isLight = document.documentElement.classList.contains('light-theme');
  localStorage.setItem('toeic-theme', isLight ? 'light' : 'dark');
}

// Fetch helpers
async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json'
    },
    ...options
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `Lỗi HTTP ${res.status}`);
  }
  return res.json();
}

// Load words
async function loadWords() {
  try {
    const data = await fetchJSON(`${apiBase}/words`);
    words = data;
    applyFilters();
    updateTagFilterOptions();
  } catch (e) {
    console.error(e);
  }
}

function applyFilters() {
  const tag = filterTagSelect.value;

  filteredWords = words.filter((w) => {
    const matchesTag = !tag || (w.tags || []).includes(tag);
    return matchesTag;
  });

  if (currentIndex >= filteredWords.length) {
    currentIndex = 0;
  }
  renderCurrentCard();
}

function updateTagFilterOptions() {
  const allTags = new Set();
  words.forEach((w) => (w.tags || []).forEach((t) => allTags.add(t)));
  const current = filterTagSelect.value;

  filterTagSelect.innerHTML = '<option value="">Tất cả chủ đề</option>';
  Array.from(allTags).forEach((tag) => {
    const opt = document.createElement('option');
    opt.value = tag;
    opt.textContent = tag;
    filterTagSelect.appendChild(opt);
  });

  if (current) {
    filterTagSelect.value = current;
  }
}

// Text-to-Speech function
function speakText(text, lang = 'en-US') {
  if ('speechSynthesis' in window) {
    // Dừng bất kỳ phát âm nào đang chạy
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9; // Tốc độ đọc (0.1 - 10)
    utterance.pitch = 1; // Cao độ (0 - 2)
    utterance.volume = 1; // Âm lượng (0 - 1)
    
    // Tìm giọng tiếng Anh tốt nhất
    const voices = window.speechSynthesis.getVoices();
    const englishVoice = voices.find(voice => 
      voice.lang.startsWith('en') && voice.localService === false
    ) || voices.find(voice => voice.lang.startsWith('en'));
    
    if (englishVoice) {
      utterance.voice = englishVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  } else {
    alert('Trình duyệt của bạn không hỗ trợ tính năng đọc thành tiếng.');
  }
}

function renderCurrentCard() {
  if (!filteredWords.length) {
    cardTerm.textContent = 'Chưa có từ nào';
    cardMeaning.textContent = '';
    cardPhonetic.textContent = '';
    cardStress.textContent = '';
    cardExample.textContent = '';
    cardTags.textContent = 'Hãy thêm từ vựng ở panel bên trái.';
    cardIndexText.textContent = '';
    // Xóa nút speaker nếu có
    const existingSpeaker = document.getElementById('card-speaker-btn');
    if (existingSpeaker) existingSpeaker.remove();
    return;
  }

  const current = filteredWords[currentIndex];
  cardTerm.textContent = current.term;
  cardMeaning.textContent = current.meaning;
  cardPhonetic.textContent = current.phonetic;
  cardStress.textContent = `Nhấn âm: ${current.stress}`;
  cardExample.textContent = current.example || '';
  cardTags.textContent = (current.tags || []).join(' · ') || 'Không có tag';

  cardIndexText.textContent = `Thẻ ${currentIndex + 1}/${filteredWords.length}`;
  
  // Thêm nút speaker vào góc trên bên phải của card
  const existingSpeaker = document.getElementById('card-speaker-btn');
  if (existingSpeaker) existingSpeaker.remove();
  
  // Tìm flashcard-face để đặt speaker button
  const flashcardFace = flashcard.querySelector('.flashcard-front');
  if (flashcardFace) {
    const speakerBtn = document.createElement('button');
    speakerBtn.id = 'card-speaker-btn';
    speakerBtn.className = 'speaker-btn speaker-btn-card card-speaker-top-right';
    speakerBtn.innerHTML = '🔊';
    speakerBtn.title = 'Đọc từ này';
    speakerBtn.onclick = (e) => {
      e.stopPropagation(); // Ngăn lật thẻ khi click
      speakText(current.term);
    };
    flashcardFace.appendChild(speakerBtn);
  }
  
  // Cũng thêm vào mặt sau
  const flashcardBack = flashcard.querySelector('.flashcard-back');
  if (flashcardBack) {
    const existingBackSpeaker = flashcardBack.querySelector('#card-speaker-btn-back');
    if (existingBackSpeaker) existingBackSpeaker.remove();
    
    const speakerBtnBack = document.createElement('button');
    speakerBtnBack.id = 'card-speaker-btn-back';
    speakerBtnBack.className = 'speaker-btn speaker-btn-card card-speaker-top-right';
    speakerBtnBack.innerHTML = '🔊';
    speakerBtnBack.title = 'Đọc từ này';
    speakerBtnBack.onclick = (e) => {
      e.stopPropagation();
      speakText(current.term);
    };
    flashcardBack.appendChild(speakerBtnBack);
  }
}


// Flashcard controls
function flipCard() {
  isFlipped = !isFlipped;
  flashcard.classList.toggle('flipped', isFlipped);
}

function nextCard() {
  if (!filteredWords.length) return;
  currentIndex = (currentIndex + 1) % filteredWords.length;
  isFlipped = false;
  flashcard.classList.remove('flipped');
  renderCurrentCard();
}

function prevCard() {
  if (!filteredWords.length) return;
  currentIndex = (currentIndex - 1 + filteredWords.length) % filteredWords.length;
  isFlipped = false;
  flashcard.classList.remove('flipped');
  renderCurrentCard();
}

function shuffleCards() {
  for (let i = filteredWords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [filteredWords[i], filteredWords[j]] = [filteredWords[j], filteredWords[i]];
  }
  currentIndex = 0;
  isFlipped = false;
  flashcard.classList.remove('flipped');
  renderCurrentCard();
}

// Events
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadWords();
  
  // Load voices khi trang tải xong (cần cho một số trình duyệt)
  if ('speechSynthesis' in window) {
    // Một số trình duyệt cần đợi voices load
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  filterTagSelect.addEventListener('change', applyFilters);

  flipBtn.addEventListener('click', flipCard);
  nextBtn.addEventListener('click', nextCard);
  prevBtn.addEventListener('click', prevCard);
  shuffleBtn.addEventListener('click', shuffleCards);

  toggleThemeBtn.addEventListener('click', toggleTheme);

  flashcard.addEventListener('click', (e) => {
    // click mặt thẻ cũng lật, trừ khi là click nút
    if (e.target.tagName.toLowerCase() === 'button') return;
    flipCard();
  });
});


