import connectDB from '@/lib/db';
import Word from '@/models/Word';
import { NextResponse } from 'next/server';

// Lấy tất cả từ vựng
export async function GET() {
  try {
    await connectDB();
    const words = await Word.find().sort({ createdAt: -1 });
    return NextResponse.json(words);
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}

// Thêm từ mới
export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    const { term, meaning, phonetic, stress, example, tags } = body;
    
    if (!term || !meaning || !phonetic || !stress) {
      return NextResponse.json(
        { message: 'Vui lòng nhập đầy đủ: từ, nghĩa, phiên âm, nhấn âm.' },
        { status: 400 }
      );
    }
    
    const word = await Word.create({ term, meaning, phonetic, stress, example, tags });
    return NextResponse.json(word, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
