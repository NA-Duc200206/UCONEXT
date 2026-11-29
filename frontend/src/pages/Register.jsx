import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import GlowLogo from '../components/GlowLogo';
import AuthLayout from '../components/auth/AuthLayout';
import AuthBrandPanel from '../components/auth/AuthBrandPanel';
import AuthInput from '../components/auth/AuthInput';
import { signInWithGooglePopup } from '../utils/firebaseAuth';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const Register = () => {
  const { register, loginWithFirebase } = useAuth();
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

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const isEmailValid = email.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isPasswordMatch = confirmPassword.trim() === '' || password === confirmPassword;

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setAuthError('');

    if (!name.trim()) {
      setAuthError('Vui lòng nhập họ và tên.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (password.length < 8 || !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setAuthError('Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường và chữ số.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (!agreeTerms) {
      setAuthError('Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate(redirectTarget);
    } catch (error) {
      setAuthError(error.message || 'Đăng ký thất bại. Vui lòng thử lại.');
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
      setAuthError(error.message || 'Đăng nhập bằng Google thất bại.');
      setSubmitting(false);
    }
  };

  const isFormValid =
    name.trim().length > 0 &&
    email.trim().length > 0 &&
    isEmailValid &&
    password.length >= 8 &&
    password === confirmPassword &&
    agreeTerms;

  return (
    <AuthLayout backTo={redirectTarget} backLabel="Quay lại trang chủ" brandPanel={<AuthBrandPanel />}>
      <div style={{ marginBottom: '22px' }}>
        <div style={{ display: 'inline-block', marginBottom: '16px' }}>
          <GlowLogo size={26} fontSize="19px" to="/" />
        </div>
        <h1 style={{ fontSize: '26px', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em', margin: '0 0 6px' }}>
          Tạo tài khoản mới
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
          Đăng ký thành viên UCONEXT để nhận ưu đãi và theo dõi đơn hàng dễ dàng.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            padding: '11px 14px',
            borderRadius: '12px',
            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : '#fef2f2',
            border: `1px solid ${isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca'}`,
            color: isDark ? '#fca5a5' : '#b91c1c',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <AuthInput
          id="register-name"
          name="name"
          label="Họ và tên"
          type="text"
          placeholder="Nguyễn Minh Anh"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (authError) setAuthError('');
          }}
          required
          autoComplete="name"
        />

        <AuthInput
          id="register-email"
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

        <AuthInput
          id="register-password"
          name="password"
          label="Mật khẩu"
          type={showPassword ? 'text' : 'password'}
          placeholder="Tối thiểu 8 ký tự, gồm chữ hoa, thường, số"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (authError) setAuthError('');
          }}
          required
          autoComplete="new-password"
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

        <AuthInput
          id="register-confirm"
          name="confirmPassword"
          label="Xác nhận mật khẩu"
          type={showConfirm ? 'text' : 'password'}
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (authError) setAuthError('');
          }}
          required
          autoComplete="new-password"
          error={!isPasswordMatch ? 'Mật khẩu xác nhận chưa khớp' : null}
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '6px', display: 'flex' }}
            >
              {showConfirm ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          }
        />

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: '#2454F4', marginTop: '2px', cursor: 'pointer' }}
          />
          <span>
            Tôi đồng ý với{' '}
            <Link to="/terms" style={{ color: '#2454F4', fontWeight: 600 }}>
              Điều khoản sử dụng
            </Link>{' '}
            và{' '}
            <Link to="/privacy" style={{ color: '#2454F4', fontWeight: 600 }}>
              Chính sách bảo mật
            </Link>{' '}
            của UCONEXT.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting || !isFormValid}
          style={{
            width: '100%',
            height: '46px',
            borderRadius: '12px',
            backgroundColor: '#2454F4',
            color: '#ffffff',
            border: 'none',
            fontSize: '14px',
            fontWeight: 700,
            cursor: submitting || !isFormValid ? 'not-allowed' : 'pointer',
            opacity: submitting || !isFormValid ? 0.55 : 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={17} className="spin" />
              <span>Đang tạo tài khoản...</span>
            </>
          ) : (
            <span>Đăng ký tài khoản</span>
          )}
        </button>
      </form>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', margin: '18px 0 14px' }}>
        <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--glass-border)' }} />
        <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>hoặc</span>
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
        <span>Đăng ký nhanh với Google</span>
      </button>

      <p style={{ textAlign: 'center', marginTop: '18px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
        Đã có tài khoản?{' '}
        <Link to="/login" style={{ color: '#2454F4', fontWeight: 700, textDecoration: 'none' }}>
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
