import React, { useState } from 'react';
import { Lock, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../../services/api';

const SecurityTab = ({ user }) => {
  const isOAuthAccount = Boolean(user?.authProvider && user.authProvider !== 'local');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    setSaving(true);
    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({
        type: 'success',
        text: 'Đã đổi mật khẩu thành công. Các phiên đăng nhập khác đã được thu hồi.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể đổi mật khẩu.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Bảo mật tài khoản</h2>
          <p className="ac-card-sub">Quản lý mật khẩu và phương thức đăng nhập của bạn.</p>
        </div>
      </div>

      {isOAuthAccount ? (
        <div
          style={{
            padding: '18px 20px',
            borderRadius: '14px',
            background: 'rgba(36, 84, 244, 0.08)',
            border: '1px solid rgba(36, 84, 244, 0.22)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <ShieldCheck size={20} color="#2454F4" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Tài khoản đang đăng nhập qua Google
            </div>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Tài khoản của bạn được xác thực trực tiếp qua Google (OAuth) và không sử dụng mật khẩu nội bộ tại UCONEXT. Để thay đổi mật khẩu hoặc bảo mật 2 lớp, vui lòng quản lý trực tiếp trong Tài khoản Google của bạn.
            </p>
          </div>
        </div>
      ) : (
        <>
          {feedback && (
            <div role="status" className={`ac-alert ${feedback.type}`}>
              {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '460px' }}>
            <div>
              <label htmlFor="sec-cur-pw" className="ac-label">
                <Lock size={13} /> Mật khẩu hiện tại
              </label>
              <input
                id="sec-cur-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="ac-input"
              />
            </div>

            <div>
              <label htmlFor="sec-new-pw" className="ac-label">Mật khẩu mới</label>
              <input
                id="sec-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự, gồm chữ hoa, thường và số"
                required
                className="ac-input"
              />
            </div>

            <div>
              <label htmlFor="sec-confirm-pw" className="ac-label">Xác nhận mật khẩu mới</label>
              <input
                id="sec-confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="ac-input"
              />
            </div>

            <div>
              <button type="submit" disabled={saving} className="ac-primary-btn">
                {saving && <Loader2 size={15} className="spin" />}
                <span>{saving ? 'Đang cập nhật...' : 'Đổi mật khẩu'}</span>
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
};

export default SecurityTab;
