const express = require('express');
const Word = require('../models/Word');

const router = express.Router();

// Lấy tất cả từ vựng
router.get('/', async (req, res) => {
  try {
    const words = await Word.find().sort({ createdAt: -1 });
    res.json(words);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Thêm từ mới
router.post('/', async (req, res) => {
  try {
    const { term, meaning, phonetic, stress, example, tags } = req.body;
    if (!term || !meaning || !phonetic || !stress) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ: từ, nghĩa, phiên âm, nhấn âm.' });
    }
    const word = await Word.create({ term, meaning, phonetic, stress, example, tags });
    res.status(201).json(word);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Cập nhật từ
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { term, meaning, phonetic, stress, example, tags } = req.body;
    const word = await Word.findByIdAndUpdate(
      id,
      { term, meaning, phonetic, stress, example, tags },
      { new: true }
    );
    if (!word) {
      return res.status(404).json({ message: 'Không tìm thấy từ vựng' });
    }
    res.json(word);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Xóa từ
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const word = await Word.findByIdAndDelete(id);
    if (!word) {
      return res.status(404).json({ message: 'Không tìm thấy từ vựng' });
    }
    res.json({ message: 'Đã xóa từ vựng' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

module.exports = router;


