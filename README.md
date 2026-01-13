## TOEIC Flashcards – Web học từ vựng cá nhân

Ứng dụng web giúp bạn tự học từ vựng TOEIC bằng **thẻ ghi nhớ (flashcard)**, được xây dựng với **Next.js**.

- **Responsive**: hiển thị đẹp trên PC, tablet, điện thoại.
- **CRUD MongoDB**: tự thêm/sửa/xóa từ vựng (từ, nghĩa, phiên âm, nhấn âm, ví dụ, tag).
- **Tích hợp OpenAI**: gợi ý từ mới theo chủ đề, điền sẵn vào form.
- **Flashcard lật qua/lật lại**: mặt trước là từ, mặt sau là nghĩa + phiên âm + nhấn âm.

### 1. Yêu cầu môi trường

- Node.js (khuyến nghị >= 18)
- MongoDB đang chạy trên máy (hoặc connection string đến Mongo Atlas)
- Tài khoản và API key OpenAI (tùy chọn, để sử dụng tính năng gợi ý từ)

### 2. Cài đặt

Trong thư mục dự án:

```bash
npm install
```

Tạo file `.env.local` tại thư mục gốc:

```bash
MONGO_URI=mongodb://127.0.0.1:27017/toeic_flashcards
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini,gpt-4o,gpt-3.5-turbo
```

### 3. Chạy dự án

Development mode:

```bash
npm run dev
```

Production build:

```bash
npm run build
npm start
```

Mở trình duyệt và truy cập: `http://localhost:3000`

### 4. Chức năng chính

- **Trang chủ (/)**:
  - Học bằng flashcard: lật thẻ để xem nghĩa, phiên âm, nhấn âm.
  - Chuyển thẻ trước/sau, trộn thứ tự, lọc theo tag.
  - Text-to-speech: đọc từ vựng bằng giọng nói.

- **Quản lý từ vựng (/vocabulary)**:
  - Thêm mới: Từ, Nghĩa, Phiên âm, Nhấn âm (bắt buộc), Ví dụ, Tag.
  - Sửa/Xóa từ hiện có.
  - Tìm kiếm từ vựng.
  - OpenAI gợi ý: Nhập chủ đề TOEIC (vd: "office, business") và nhấn "Gợi ý & điền vào form".

### 5. API tóm tắt

- `GET /api/words` – lấy danh sách từ.
- `POST /api/words` – thêm từ (body JSON).
- `PUT /api/words/[id]` – sửa từ.
- `DELETE /api/words/[id]` – xóa từ.
- `POST /api/gemini/suggest-word` – gợi ý từ từ OpenAI (body: `{ "topic": "..." }`).

### 6. Cấu trúc dự án

```
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   ├── vocabulary/        # Trang quản lý từ vựng
│   ├── layout.js          # Root layout
│   ├── page.js            # Trang chủ
│   └── globals.css        # Global styles
├── components/            # React components
├── lib/                   # Utilities (DB connection)
├── models/                # Mongoose models
└── hooks/                 # Custom React hooks
```


