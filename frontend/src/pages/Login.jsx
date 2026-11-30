import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Eye, EyeOff, Loader2, AlertCircle, Mail, Check, X } from 'lucide-react';
import GlowLogo from '../components/GlowLogo';
import AuthLayout from '../components/auth/AuthLayout';
import AuthBrandPanel from '../components/auth/AuthBrandPanel';
import AuthInput from '../components/auth/AuthInput';
import { api } from '../services/api';
import { signInWithGooglePopup } from '../utils/firebaseAuth';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const Login = () => {
  const { login, loginWithFirebase } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/';
  const redirectTarget =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : !rawRedirect.includes('://') && !rawRedirect.startsWith('//')
        ? `/${rawRedirect}`
        : '/';

  const [email, setEmail] = useState(() => localStorage.getItem('uconext_remember_email') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('uconext_remember_email')));
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [authError, setAuthError] = useState('');

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState('');

  const isEmailValid = email.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleKeyDown = (e) => {
    setCapsLockActive(Boolean(e.getModifierState && e.getModifierState('CapsLock')));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setAuthError('');
    if (!email || !password) {
      setAuthError('Vui lòng nhập đầy đủ địa chỉ email và mật khẩu.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (rememberMe) {
        localStorage.setItem('uconext_remember_email', email);
      } else {
        localStorage.removeItem('uconext_remember_email');
      }
      navigate(user.role === 'admin' && redirectTarget === '/' ? '/admin' : redirectTarget);
    } catch (error) {
      setAuthError(error.message || 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.');
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    setSubmitting(true);
    try {
      const idToken = await signInWithGooglePopup();
      const user = await loginWithFirebase(idToken);
      navigate(user.role === 'admin' && redirectTarget === '/' ? '/admin' : redirectTarget);
    } catch (error) {
      setAuthError(error.message || 'Đăng nhập bằng Google thất bại. Vui lòng thử lại.');
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotFeedback('');
    if (!forgotEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
      setForgotFeedback('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }

    setForgotLoading(true);
    try {
      await api.auth.forgotPassword(forgotEmail.trim());
      setForgotSent(true);
    } catch (error) {
      setForgotFeedback(error.message || 'Không thể gửi hướng dẫn đặt lại mật khẩu.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <AuthLayout backTo={redirectTarget} backLabel="Quay lại trang chủ" brandPanel={<AuthBrandPanel />}>
      <div style={{ marginBottom: '26px' }}>
        <div style={{ display: 'inline-block', marginBottom: '18px' }}>
          <GlowLogo size={26} fontSize="19px" to="/" />
        </div>
        <h1 style={{ fontSize: '27px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em', margin: '0 0 6px' }}>
          Chào mừng trở lại
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
          Đăng nhập vào tài khoản UCONEXT của bạn.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
            border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca'}`,
            color: isDark ? '#fca5a5' : '#b91c1c',
            fontSize: '13px',
            marginBottom: '18px',
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <AuthInput
          id="login-email"
          name="email"
          label="Địa chỉ email"
          type="email"
          placeholder="ban@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (authError) setAuthError('');
          }}
          required
          autoComplete="email"
          error={!isEmailValid ? 'Vui lòng nhập email hợp lệ' : null}
        />

        <div>
          <AuthInput
            id="login-password"
            name="password"
            label="Mật khẩu"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (authError) setAuthError('');
            }}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyDown}
            required
            autoComplete="current-password"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', display: 'flex' }}
              >
                {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
              </button>
            }
          />
          {capsLockActive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '6px', fontSize: '12px', color: '#f59e0b', fontWeight: 600 }}>
              <AlertCircle size={13} />
              <span>Phím Caps Lock đang bật</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-secondary)', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: '#2454F4', cursor: 'pointer' }}
            />
            <span>Ghi nhớ email</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setForgotEmail(email);
              setForgotSent(false);
              setForgotFeedback('');
              setShowForgotModal(true);
            }}
            style={{ background: 'none', border: 'none', padding: 0, fontSize: '13px', color: '#2454F4', fontWeight: 600, cursor: 'pointer' }}
          >
            Quên mật khẩu?
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting || !email || !password || !isEmailValid}
          style={{
            width: '100%',
            height: '46px',
            borderRadius: '12px',
            backgroundColor: '#2454F4',
            color: '#ffffff',
            border: 'none',
            fontSize: '14px',
            fontWeight: 700,
            cursor: submitting || !email || !password || !isEmailValid ? 'not-allowed' : 'pointer',
            opacity: submitting || !email || !password || !isEmailValid ? 0.55 : 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={17} className="spin" />
              <span>Đang đăng nhập...</span>
            </>
          ) : (
            <span>Đăng nhập</span>
          )}
        </button>
      </form>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '20px 0 16px' }}>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--glass-border)' }} />
        <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>hoặc tiếp tục với</span>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--glass-border)' }} />
      </div>

      <button
        type="button"
        onClick={handleGoogleAuth}
        disabled={submitting}
        style={{
          width: '100%',
          height: '44px',
          borderRadius: '12px',
          border: '1px solid var(--glass-border)',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
          fontSize: '14px',
          fontWeight: 600,
          cursor: submitting ? 'not-allowed' : 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
        }}
      >
        <GoogleIcon />
        <span>Tiếp tục bằng Google</span>
      </button>

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
        Chưa có tài khoản?{' '}
        <Link
          to={redirectTarget !== '/' ? `/register?redirect=${encodeURIComponent(redirectTarget)}` : '/register'}
          style={{ color: '#2454F4', fontWeight: 700, textDecoration: 'none' }}
        >
          Đăng ký ngay
        </Link>
      </p>

      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Khôi phục mật khẩu"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 200,
          }}
          onClick={() => setShowForgotModal(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              borderRadius: '20px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--glass-border)',
              padding: '24px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Quên mật khẩu</h2>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label="Đóng"
                style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            {forgotSent ? (
              <div style={{ textAlign: 'center', padding: '12px 0' }}>
                <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(16,185,129,0.14)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                  <Check size={22} />
                </div>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>
                  Nếu email <strong>{forgotEmail}</strong> tồn tại trong hệ thống, chúng tôi đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư của bạn.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  style={{ width: '100%', height: '40px', borderRadius: '10px', border: 'none', background: '#2454F4', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                >
                  Đóng
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Nhập địa chỉ email đã đăng ký, UCONEXT sẽ gửi liên kết đặt lại mật khẩu cho bạn.
                </p>
                {forgotFeedback && (
                  <div style={{ fontSize: '13px', color: '#ef4444' }}>{forgotFeedback}</div>
                )}
                <AuthInput
                  id="forgot-email"
                  label="Email"
                  type="email"
                  placeholder="ban@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  rightElement={<Mail size={16} color="var(--text-muted)" />}
                />
                <button
                  type="submit"
                  disabled={forgotLoading}
                  style={{
                    width: '100%',
                    height: '42px',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#2454F4',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: forgotLoading ? 'wait' : 'pointer',
                  }}
                >
                  {forgotLoading ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </AuthLayout>
  );
};

export default Login;
