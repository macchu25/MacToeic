import connectDB from '@/lib/db';
import Word from '@/models/Word';
import { NextResponse } from 'next/server';

// Cập nhật từ
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const { id } = params;
    const body = await request.json();
    const { term, meaning, phonetic, stress, example, tags } = body;
    
    const word = await Word.findByIdAndUpdate(
      id,
      { term, meaning, phonetic, stress, example, tags },
      { new: true }
    );
    
    if (!word) {
      return NextResponse.json(
        { message: 'Không tìm thấy từ vựng' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(word);
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}

// Xóa từ
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const { id } = params;
    const word = await Word.findByIdAndDelete(id);
    
    if (!word) {
      return NextResponse.json(
        { message: 'Không tìm thấy từ vựng' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ message: 'Đã xóa từ vựng' });
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
