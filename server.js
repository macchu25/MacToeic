const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./src/config/db');
const wordRoutes = require('./src/routes/words');
const geminiRoutes = require('./src/routes/gemini');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Kết nối MongoDB
connectDB();

// API routes
app.use('/api/words', wordRoutes);
app.use('/api/gemini', geminiRoutes);

// Serve frontend tĩnh
const publicPath = path.join(__dirname, 'public');
app.use(express.static(publicPath));

// Fallback cho SPA (nếu cần sau này)
app.get('*', (req, res) => {
  res.sendFile(path.join(publicPath, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});


