'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function AuthButton() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();

  // Không hiển thị nút fixed trên trang đăng nhập/đăng ký
  if (pathname === '/login') return null;

  return (
    <div className="auth-button-fixed">
      {!loading && (
        <>
          {user ? (
            <div className="fixed-user-section">
              <div className="user-profile">
                <span className="user-info">
                  {user.displayName || user.username}
                </span>
                <button onClick={logout} className="logout-btn" title="Đăng xuất">
                  <span className="logout-icon">🚪</span>
                </button>
              </div>
            </div>
          ) : (
            <Link href="/login" className="ghost-button nav-link">
              Đăng nhập
            </Link>
          )}
        </>
      )}
    </div>
  );
}
