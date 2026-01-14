import connectDB from '@/lib/db';
import Word from '@/models/Word';
import { getUserIdFromRequest } from '@/lib/auth';
import { NextResponse } from 'next/server';

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Lấy từ vựng: nếu có userId thì lấy của user đó, nếu không thì lấy public
export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId'); // Để xem từ vựng của user khác
    
    let query = {};
    
    if (userId) {
      // Xem từ vựng của user cụ thể (public)
      query = { userId, isPublic: true };
    } else {
      // Lấy từ vựng của user hiện tại hoặc public
      const currentUserId = getUserIdFromRequest(request);
      if (currentUserId) {
        query = { userId: currentUserId };
      } else {
        // Nếu chưa đăng nhập, chỉ lấy public
        query = { isPublic: true };
      }
    }
    
    const words = await Word.find(query).sort({ createdAt: -1 });
    return NextResponse.json(words);
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}

// Thêm từ mới (chỉ user đã đăng nhập)
export async function POST(request) {
  try {
    await connectDB();
    const userId = getUserIdFromRequest(request);
    
    if (!userId) {
      return NextResponse.json(
        { message: 'Vui lòng đăng nhập để thêm từ vựng' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { term, meaning, phonetic, stress, example, tags, isPublic } = body;
    const cleanedTerm = term?.trim();
    const cleanedMeaning = meaning?.trim();
    const cleanedPhonetic = phonetic?.trim();
    const cleanedStress = stress?.trim();
    
    if (!cleanedTerm || !cleanedMeaning || !cleanedPhonetic || !cleanedStress) {
      return NextResponse.json(
        { message: 'Vui lòng nhập đầy đủ: từ, nghĩa, phiên âm, nhấn âm.' },
        { status: 400 }
      );
    }

    // Chặn thêm trùng từ cho chính user (so sánh không phân biệt hoa thường)
    const existing = await Word.findOne({
      userId,
      term: { $regex: `^${escapeRegExp(cleanedTerm)}$`, $options: 'i' }
    });

    if (existing) {
      return NextResponse.json(
        { message: 'Từ này đã có trong danh sách của bạn.' },
        { status: 409 }
      );
    }
    
    const word = await Word.create({
      userId,
      term: cleanedTerm,
      meaning: cleanedMeaning,
      phonetic: cleanedPhonetic,
      stress: cleanedStress,
      example,
      tags,
      isPublic: isPublic !== undefined ? isPublic : true
    });
    
    return NextResponse.json(word, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
