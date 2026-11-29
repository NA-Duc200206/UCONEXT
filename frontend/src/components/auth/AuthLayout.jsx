import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { motion } from 'framer-motion';

const AuthLayout = ({
  children,
  brandPanel,
  backTo = '/',
  backLabel = 'Quay lại trang chủ',
}) => {
  const { isDark } = useTheme();

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: isDark ? '#060913' : '#f4f7fb',
        color: 'var(--text-primary)',
        position: 'relative',
        overflowX: 'hidden',
        transition: 'background-color 0.3s ease',
      }}
    >
      {/* Subtle Ambient Light Background */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          overflow: 'hidden',
        }}
        aria-hidden="true"
      >
        <div
          style={{
            position: 'absolute',
            top: '-14%',
            left: '10%',
            width: '620px',
            height: '620px',
            borderRadius: '50%',
            background: isDark
              ? 'radial-gradient(circle, rgba(36, 84, 244, 0.16) 0%, rgba(36, 84, 244, 0.03) 50%, transparent 72%)'
              : 'radial-gradient(circle, rgba(36, 84, 244, 0.08) 0%, rgba(147, 197, 253, 0.05) 50%, transparent 72%)',
            filter: 'blur(80px)',
          }}
        />
      </div>

      <style>{`
        .auth-header {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          padding: 20px 32px 0 32px;
          display: flex;
          justify-content: flex-start;
          align-items: center;
          position: relative;
          z-index: 10;
        }
        .auth-back-icon-btn {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-decoration: none;
          color: ${isDark ? 'var(--text-secondary)' : '#334155'};
          background-color: ${isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.92)'};
          border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.08)'};
          box-shadow: ${isDark ? 'none' : '0 2px 8px rgba(15, 23, 42, 0.04)'};
          transition: color 0.18s ease, background-color 0.18s ease, transform 0.15s ease;
        }
        .auth-back-icon-btn:hover {
          color: ${isDark ? '#ffffff' : '#0f172a'};
          transform: translateX(-2px);
        }
        .auth-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          max-width: 1120px;
          margin: auto;
          padding: 20px 32px 32px 32px;
          flex: 1;
          position: relative;
          z-index: 2;
        }
        .auth-master-card {
          display: grid;
          grid-template-columns: 1fr 1fr;
          width: 100%;
          padding: 12px;
          gap: 12px;
          border-radius: 28px;
          overflow: hidden;
          background-color: ${isDark ? '#0e1322' : '#ffffff'};
          border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.06)'};
          box-shadow: ${
            isDark
              ? '0 32px 80px -20px rgba(0, 0, 0, 0.75)'
              : '0 32px 80px -24px rgba(15, 23, 42, 0.1)'
          };
          position: relative;
        }
        .auth-brand-side {
          display: flex;
          width: 100%;
          height: 100%;
        }
        .auth-form-side {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 44px 48px;
          width: 100%;
          background-color: ${isDark ? '#0e1322' : '#ffffff'};
        }
        .auth-footer {
          width: 100%;
          max-width: 1120px;
          margin: 0 auto;
          padding: 0 32px 24px 32px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          color: ${isDark ? 'rgba(255, 255, 255, 0.45)' : '#64748b'};
          position: relative;
          z-index: 10;
        }
        @media (max-width: 960px) {
          .auth-header { padding: 18px 20px 0 20px; }
          .auth-wrapper { max-width: 560px; padding: 18px 20px 28px 20px; }
          .auth-master-card { grid-template-columns: 1fr; padding: 10px; border-radius: 22px; }
          .auth-form-side { padding: 28px 24px; }
          .auth-footer { max-width: 560px; padding: 0 20px 20px 20px; }
        }
      `}</style>

      {/* Minimal Top Bar: icon-only '<' back button, no theme toggle */}
      <header className="auth-header">
        <Link
          to={backTo}
          className="auth-back-icon-btn"
          aria-label={backLabel}
          title={backLabel}
        >
          <ChevronLeft size={20} strokeWidth={2.2} />
        </Link>
      </header>

      <main className="auth-wrapper">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="auth-master-card"
        >
          <section className="auth-brand-side" aria-label="Thương hiệu UCONEXT">
            {brandPanel}
          </section>
          <section className="auth-form-side" aria-label="Biểu mẫu xác thực">
            {children}
          </section>
        </motion.div>
      </main>

      <footer className="auth-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={14} color="#10b981" />
          <span>Kết nối mã hóa &amp; bảo mật</span>
        </div>
        <div>
          <span>© 2026 UCONEXT</span>
        </div>
      </footer>
    </div>
  );
};

export default AuthLayout;
