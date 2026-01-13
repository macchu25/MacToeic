const apiBase = '/api';

let words = [];
let filteredWords = [];

const el = (id) => document.getElementById(id);

const wordForm = el('word-form');
const wordIdInput = el('word-id');
const termInput = el('term');
const meaningInput = el('meaning');
const phoneticInput = el('phonetic');
const stressInput = el('stress');
const exampleInput = el('example');
const tagsInput = el('tags');

const wordList = el('word-list');
const searchInput = el('search-term');

const geminiTopicInput = el('gemini-topic');
const geminiBtn = el('gemini-suggest');
const geminiStatus = el('gemini-status');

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
  } catch (e) {
    console.error(e);
  }
}

function applyFilters() {
  const keyword = searchInput.value.trim().toLowerCase();

  filteredWords = words.filter((w) => {
    const matchesKeyword =
      !keyword ||
      w.term.toLowerCase().includes(keyword) ||
      w.meaning.toLowerCase().includes(keyword);
    return matchesKeyword;
  });

  renderWordList();
}

// Text-to-Speech function
function speakText(text, lang = 'en-US') {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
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

function renderWordList() {
  wordList.innerHTML = '';
  if (!filteredWords.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Chưa có từ nào. Hãy thêm một từ mới ở form trên.';
    empty.className = 'status-text';
    wordList.appendChild(empty);
    return;
  }

  filteredWords.forEach((w, idx) => {
    const row = document.createElement('div');
    row.className = 'word-row';

    const main = document.createElement('div');
    main.className = 'word-main';
    const termWrapper = document.createElement('div');
    termWrapper.style.display = 'flex';
    termWrapper.style.alignItems = 'center';
    termWrapper.style.gap = '0.3rem';
    const term = document.createElement('div');
    term.className = 'word-term';
    term.textContent = w.term;
    const speakerBtn = document.createElement('button');
    speakerBtn.className = 'speaker-btn-small';
    speakerBtn.innerHTML = '🔊';
    speakerBtn.title = 'Đọc từ này';
    speakerBtn.onclick = (e) => {
      e.stopPropagation();
      speakText(w.term);
    };
    termWrapper.appendChild(term);
    termWrapper.appendChild(speakerBtn);
    const phon = document.createElement('div');
    phon.className = 'word-phonetic';
    phon.textContent = w.phonetic;
    main.appendChild(termWrapper);
    main.appendChild(phon);

    const meaning = document.createElement('div');
    meaning.className = 'word-meaning';
    meaning.textContent = w.meaning;

    const tagsWrap = document.createElement('div');
    tagsWrap.className = 'word-tags';
    (w.tags || []).forEach((tag) => {
      const pill = document.createElement('span');
      pill.className = 'tag-pill';
      pill.textContent = tag;
      tagsWrap.appendChild(pill);
    });

    const textCol = document.createElement('div');
    textCol.appendChild(meaning);
    textCol.appendChild(tagsWrap);

    const actions = document.createElement('div');
    actions.className = 'word-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'ghost-button';
    editBtn.textContent = 'Sửa';
    editBtn.onclick = () => fillFormForEdit(w);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'ghost-button';
    deleteBtn.style.color = '#f97373';
    deleteBtn.textContent = 'Xóa';
    deleteBtn.onclick = () => deleteWord(w._id);

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(main);
    row.appendChild(textCol);
    row.appendChild(actions);
    wordList.appendChild(row);
  });
}

// Form
function resetForm() {
  wordIdInput.value = '';
  termInput.value = '';
  meaningInput.value = '';
  phoneticInput.value = '';
  stressInput.value = '';
  exampleInput.value = '';
  tagsInput.value = '';
  el('save-word').textContent = 'Lưu từ';
}

function fillFormForEdit(word) {
  wordIdInput.value = word._id;
  termInput.value = word.term;
  meaningInput.value = word.meaning;
  phoneticInput.value = word.phonetic;
  stressInput.value = word.stress;
  exampleInput.value = word.example || '';
  tagsInput.value = (word.tags || []).join(', ');
  el('save-word').textContent = 'Cập nhật từ';
  termInput.focus();
  
  // Scroll to form
  wordForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function saveWord(e) {
  e.preventDefault();
  const payload = {
    term: termInput.value.trim(),
    meaning: meaningInput.value.trim(),
    phonetic: phoneticInput.value.trim(),
    stress: stressInput.value.trim(),
    example: exampleInput.value.trim(),
    tags: tagsInput.value
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
  };

  if (!payload.term || !payload.meaning || !payload.phonetic || !payload.stress) {
    alert('Vui lòng nhập đầy đủ: từ, nghĩa, phiên âm, nhấn âm.');
    return;
  }

  try {
    const id = wordIdInput.value;
    if (id) {
      await fetchJSON(`${apiBase}/words/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } else {
      await fetchJSON(`${apiBase}/words`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }
    await loadWords();
    resetForm();
  } catch (e) {
    alert(e.message);
  }
}

async function deleteWord(id) {
  if (!confirm('Bạn có chắc muốn xóa từ này?')) return;
  try {
    await fetchJSON(`${apiBase}/words/${id}`, { method: 'DELETE' });
    await loadWords();
  } catch (e) {
    alert(e.message);
  }
}

// Gemini
async function suggestFromGemini() {
  const topic = geminiTopicInput.value.trim();
  geminiStatus.textContent = 'Đang gọi Gemini...';
  try {
    const data = await fetchJSON(`${apiBase}/gemini/suggest-word`, {
      method: 'POST',
      body: JSON.stringify({ topic })
    });
    termInput.value = data.term || '';
    meaningInput.value = data.meaning || '';
    phoneticInput.value = data.phonetic || '';
    stressInput.value = data.stress || '';
    exampleInput.value = data.example || '';
    geminiStatus.textContent = 'Đã gợi ý xong, bạn có thể chỉnh sửa rồi bấm Lưu từ.';
  } catch (e) {
    geminiStatus.textContent = e.message;
  }
}

// Events
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadWords();
  
  // Load voices khi trang tải xong
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  wordForm.addEventListener('submit', saveWord);
  el('reset-form').addEventListener('click', resetForm);

  searchInput.addEventListener('input', applyFilters);

  geminiBtn.addEventListener('click', suggestFromGemini);

  toggleThemeBtn.addEventListener('click', toggleTheme);
});
