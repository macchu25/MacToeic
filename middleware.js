import { NextResponse } from 'next/server';

const PUBLIC_PATHS = [
  '/login',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/me',
  '/api/auth/logout',
  '/api/icon'
];

function isPublic(pathname) {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith('/_next')) return true;
  if (pathname === '/favicon.ico') return true;
  if (pathname.startsWith('/asset')) return true;
  return false;
}

export function middleware(req) {
  const { pathname } = req.nextUrl;

  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get('auth-token');

  // Nếu là API và chưa đăng nhập => trả 401
  if (pathname.startsWith('/api')) {
    if (!token) {
      return NextResponse.json(
        { message: 'Vui lòng đăng nhập để sử dụng API' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // Nếu là page và chưa đăng nhập => redirect /login
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/auth).*)',
  ],
};
