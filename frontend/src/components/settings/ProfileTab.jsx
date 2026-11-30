import React, { useState, useEffect } from 'react';
import { User, Upload, Loader2, CheckCircle2, AlertCircle, Calendar, Phone, Mail, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';
import { formatShortDate, getSafeImageUrl, handleImageError } from '../../utils/formatters';

const PROVIDER_LABELS = {
  local: 'Email và Mật khẩu',
  google: 'Google',
  firebase: 'Google / Firebase',
  facebook: 'Facebook',
  apple: 'Apple',
  github: 'GitHub',
  phone: 'Số điện thoại',
};

const ProfileTab = ({ user, updateUser }) => {
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(() =>
    user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().slice(0, 10) : ''
  );
  const [gender, setGender] = useState(user?.gender || 'prefer_not_to_say');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setName(user?.name || '');
    setAvatar(user?.avatar || '');
    setPhone(user?.phone || '');
    setDateOfBirth(user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().slice(0, 10) : '');
    setGender(user?.gender || 'prefer_not_to_say');
  }, [user]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const res = await api.media.uploadAvatar(file);
      if (res?.url) {
        setAvatar(res.url);
        setFeedback({ type: 'success', text: 'Đã tải ảnh đại diện mới. Nhấn "Lưu thay đổi" để cập nhật.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Tải ảnh đại diện thất bại.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await api.auth.updateProfile({
        name: name.trim(),
        avatar: avatar.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth || null,
        gender,
      });
      if (res?.user) {
        updateUser(res.user);
      }
      setFeedback({ type: 'success', text: 'Đã cập nhật thông tin hồ sơ thành công.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể cập nhật hồ sơ.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Hồ sơ cá nhân</h2>
          <p className="ac-card-sub">Cập nhật thông tin cá nhân, số điện thoại và ảnh đại diện của bạn.</p>
        </div>
        <span className="ac-provider-pill">
          <ShieldCheck size={13} />
          <span>{PROVIDER_LABELS[user?.authProvider] || 'Tài khoản UCONEXT'}</span>
        </span>
      </div>

      {feedback && (
        <div role="status" className={`ac-alert ${feedback.type}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Avatar Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#2454F4',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              fontWeight: 800,
              flexShrink: 0,
              border: '2px solid var(--glass-border)',
            }}
          >
            {avatar ? (
              <img
                src={getSafeImageUrl(avatar)}
                alt={name || 'Ảnh đại diện'}
                onError={handleImageError}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              (name || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label className="ac-secondary-btn" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
              {uploading ? <Loader2 size={14} className="spin" /> : <Upload size={14} />}
              <span>{uploading ? 'Đang tải lên...' : 'Đổi ảnh đại diện'}</span>
              <input type="file" accept="image/*" onChange={handleAvatarUpload} style={{ display: 'none' }} />
            </label>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Thành viên từ: {user?.createdAt ? formatShortDate(user.createdAt) : 'Gần đây'}
            </span>
          </div>
        </div>

        <div className="ac-form-grid">
          <div>
            <label htmlFor="profile-name" className="ac-label">
              <User size={13} /> Họ và tên
            </label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={80}
              className="ac-input"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="ac-label">
              <Mail size={13} /> Email (cố định)
            </label>
            <input
              id="profile-email"
              type="email"
              value={user?.email || ''}
              disabled
              className="ac-input"
              style={{ opacity: 0.7, cursor: 'not-allowed' }}
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="ac-label">
              <Phone size={13} /> Số điện thoại
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ví dụ: 0912345678"
              className="ac-input"
            />
          </div>

          <div>
            <label htmlFor="profile-dob" className="ac-label">
              <Calendar size={13} /> Ngày sinh
            </label>
            <input
              id="profile-dob"
              type="date"
              value={dateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="ac-input"
            />
          </div>

          <div>
            <label htmlFor="profile-gender" className="ac-label">Giới tính</label>
            <select
              id="profile-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="ac-input"
            >
              <option value="prefer_not_to_say">Không tiết lộ</option>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
              <option value="other">Khác</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" disabled={saving} className="ac-primary-btn">
            {saving && <Loader2 size={15} className="spin" />}
            <span>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};

export default ProfileTab;
