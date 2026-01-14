import connectDB from '@/lib/db';
import User from '@/models/User';
import Word from '@/models/Word';
import { NextResponse } from 'next/server';

// Lấy danh sách users có từ vựng public
export async function GET() {
  try {
    await connectDB();
    
    // Tìm các user có từ vựng public
    const usersWithPublicWords = await Word.distinct('userId', { isPublic: true });
    
    const users = await User.find({
      _id: { $in: usersWithPublicWords }
    }).select('username displayName').limit(50);
    
    // Thêm số lượng từ vựng public cho mỗi user
    const usersWithCount = await Promise.all(
      users.map(async (user) => {
        const wordCount = await Word.countDocuments({
          userId: user._id,
          isPublic: true
        });
        return {
          id: user._id,
          username: user.username,
          displayName: user.displayName || user.username,
          wordCount
        };
      })
    );
    
    return NextResponse.json(usersWithCount.filter(u => u.wordCount > 0));
  } catch (error) {
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
