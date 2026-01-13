export function speakText(text, lang = 'en-US') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    alert('Trình duyệt của bạn không hỗ trợ tính năng đọc thành tiếng.');
    return;
  }

  // Dừng bất kỳ phát âm nào đang chạy
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.volume = 1;

  // Tìm giọng tiếng Anh tốt nhất
  const voices = window.speechSynthesis.getVoices();
  const englishVoice =
    voices.find((voice) => voice.lang.startsWith('en') && voice.localService === false) ||
    voices.find((voice) => voice.lang.startsWith('en'));

  if (englishVoice) {
    utterance.voice = englishVoice;
  }

  window.speechSynthesis.speak(utterance);
}
