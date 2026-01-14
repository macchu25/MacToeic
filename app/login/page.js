'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    displayName: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password
          })
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || 'Đăng nhập thất bại');
        }

        // Redirect về trang chủ
        router.push('/');
        router.refresh();
      } else {
        // Register
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password,
            displayName: formData.displayName
          })
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || 'Đăng ký thất bại');
        }

        // Tự động đăng nhập sau khi đăng ký
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password
          })
        });

        if (loginRes.ok) {
          router.push('/');
          router.refresh();
        } else {
          setIsLogin(true);
          setError('Đăng ký thành công. Vui lòng đăng nhập.');
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <div className="app-header-container">
        <Header subtitle={isLogin ? 'Đăng nhập' : 'Đăng ký'} />
      </div>

      <div className="app-body-wrapper">
        <div className="app-content-wrapper">
          <div className="auth-container">
            <div className="auth-card">
              <div className="auth-header">
                <h2 className="auth-title">{isLogin ? 'Đăng nhập' : 'Đăng ký tài khoản'}</h2>
                <p className="auth-subtitle">
                  {isLogin
                    ? ' Đăng nhập để tiếp tục học từ vựng TOEIC'
                    : 'Bắt đầu hành trình học từ vựng TOEIC của bạn ngay hôm nay'}
                </p>
              </div>

              <form className="auth-form" onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label htmlFor="username" className="auth-label">
                    <span className="label-icon">👤</span>
                    Tên đăng nhập
                  </label>
                  <input
                    id="username"
                    type="text"
                    className="auth-input"
                    placeholder="Nhập tên đăng nhập của bạn"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                    minLength={3}
                    maxLength={20}
                    disabled={loading}
                  />
                  <span className="input-hint">3-20 ký tự</span>
                </div>

                {!isLogin && (
                  <div className="auth-field">
                    <label htmlFor="displayName" className="auth-label">
                      <span className="label-icon">✨</span>
                      Tên hiển thị <span className="optional">(tùy chọn)</span>
                    </label>
                    <input
                      id="displayName"
                      type="text"
                      className="auth-input"
                      placeholder="Tên sẽ hiển thị công khai"
                      value={formData.displayName}
                      onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                      disabled={loading}
                    />
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="password" className="auth-label">
                    <span className="label-icon">🔒</span>
                    Mật khẩu
                  </label>
                  <input
                    id="password"
                    type="password"
                    className="auth-input"
                    placeholder={isLogin ? 'Nhập mật khẩu của bạn' : 'Tạo mật khẩu mạnh'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={isLogin ? 1 : 6}
                    disabled={loading}
                  />
                  {!isLogin && (
                    <span className="input-hint">Ít nhất 6 ký tự</span>
                  )}
                </div>

                {error && (
                  <div className="auth-error">
                    <span className="error-icon">⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                <button 
                  type="submit" 
                  className="auth-submit-button" 
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="loading-spinner-small"></span>
                      Đang xử lý...
                    </>
                  ) : (
                    <>
                      {isLogin ? '🚀 Đăng nhập' : '✨ Đăng ký'}
                    </>
                  )}
                </button>

                <div className="auth-divider">
                  <span></span>
                  <span>hoặc</span>
                  <span></span>
                </div>

                <button
                  type="button"
                  className="auth-toggle-button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                    setFormData({ username: '', password: '', displayName: '' });
                  }}
                  disabled={loading}
                >
                  {isLogin ? (
                    <>
                      <span>Chưa có tài khoản?</span>
                      <strong>Đăng ký ngay</strong>
                    </>
                  ) : (
                    <>
                      <span>Đã có tài khoản?</span>
                      <strong>Đăng nhập</strong>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
          <Footer />
        </div>
      </div>
    </div>
  );
}
