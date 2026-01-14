import connectDB from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { message: 'Vui lòng nhập đầy đủ username và password' },
        { status: 400 }
      );
    }

    // Tìm user
    const user = await User.findOne({ username });
    if (!user) {
      return NextResponse.json(
        { message: 'Username hoặc password không đúng' },
        { status: 401 }
      );
    }

    // Kiểm tra password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Username hoặc password không đúng' },
        { status: 401 }
      );
    }

    // Tạo JWT token
    const token = jwt.sign(
      {
        userId: user._id.toString(),
        username: user.username
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Tạo response với token trong cookie
    const response = NextResponse.json({
      message: 'Đăng nhập thành công',
      user: {
        id: user._id,
        username: user.username,
        displayName: user.displayName
      },
      token
    });

    // Set cookie
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Lỗi server', error: error.message },
      { status: 500 }
    );
  }
}
