import 'server-only';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

export function getUserIdFromRequest(request) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  
  const decoded = verifyToken(token);
  return decoded?.userId || null;
}
