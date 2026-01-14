import connectDB from '@/lib/db';
import Word from '@/models/Word';
import { getUserIdFromRequest } from '@/lib/auth';
import { NextResponse } from 'next/server';

// Cập nhật từ (chỉ owner mới được sửa)
export async function PUT(request, { params }) {
  try {
    await connectDB();
    const userId = getUserIdFromRequest(request);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Vui lòng đăng nhập' },
        { status: 401 }
      );
    }
    
    const { id } = params;
    const word = await Word.findById(id);
    
    if (!word) {
      return NextResponse.json(
        { message: 'Không tìm thấy từ vựng' },
        { status: 404 }
      );
    }
    
    // Kiểm tra ownership
    if (word.userId.toString() !== userId) {
      return NextResponse.json(
        { message: 'Bạn không có quyền sửa từ vựng này' },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const { term, meaning, phonetic, stress, example, tags, isPublic } = body;
    
    const updatedWord = await Word.findByIdAndUpdate(
      id,
      { term, meaning, phonetic, stress, example, tags, isPublic },
      { new: true }
    );
    
    return NextResponse.json(updatedWord);
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}

// Xóa từ (chỉ owner mới được xóa)
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const userId = getUserIdFromRequest(request);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Vui lòng đăng nhập' },
        { status: 401 }
      );
    }
    
    const { id } = params;
    const word = await Word.findById(id);
    
    if (!word) {
      return NextResponse.json(
        { message: 'Không tìm thấy từ vựng' },
        { status: 404 }
      );
    }
    
    // Kiểm tra ownership
    if (word.userId.toString() !== userId) {
      return NextResponse.json(
        { message: 'Bạn không có quyền xóa từ vựng này' },
        { status: 403 }
      );
    }
    
    await Word.findByIdAndDelete(id);
    
    return NextResponse.json({ message: 'Đã xóa từ vựng' });
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
