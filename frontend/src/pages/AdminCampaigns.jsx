import React, { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, Flame, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import AdminNav from '../components/AdminNav';
import { formatDate } from '../utils/formatters';

const DEFAULT_FORM = {
  title: '',
  subtitle: '',
  badgeText: 'FLASH SALE',
  discountLabel: 'Giảm đến 30%',
  accentColor: '#2454F4',
  linkedCouponCode: '',
  startDate: '',
  endDate: '',
  priority: 10,
  isActive: true,
};

function toDateTimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const AdminCampaigns = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await api.campaigns.getAll();
      setCampaigns(res?.campaigns || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể tải danh sách sự kiện.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const openCreate = () => {
    const now = new Date();
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    setEditingId(null);
    setForm({
      ...DEFAULT_FORM,
      startDate: toDateTimeLocal(now),
      endDate: toDateTimeLocal(weekLater),
    });
    setModalOpen(true);
    setFeedback(null);
  };

  const openEdit = (camp) => {
    setEditingId(camp._id || camp.id);
    setForm({
      title: camp.title || '',
      subtitle: camp.subtitle || '',
      badgeText: camp.badgeText || 'FLASH SALE',
      discountLabel: camp.discountLabel || '',
      accentColor: camp.accentColor || '#2454F4',
      linkedCouponCode: camp.linkedCouponCode || '',
      startDate: toDateTimeLocal(camp.startDate),
      endDate: toDateTimeLocal(camp.endDate),
      priority: camp.priority ?? 0,
      isActive: Boolean(camp.isActive),
    });
    setModalOpen(true);
    setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        ...form,
        priority: Number(form.priority) || 0,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      };
      if (editingId) {
        await api.campaigns.update(editingId, payload);
        setFeedback({ type: 'success', text: 'Đã cập nhật sự kiện khuyến mại.' });
      } else {
        await api.campaigns.create(payload);
        setFeedback({ type: 'success', text: 'Đã tạo sự kiện khuyến mại mới.' });
      }
      setModalOpen(false);
      await loadCampaigns();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Lưu sự kiện thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa sự kiện này?')) return;
    try {
      await api.campaigns.delete(id);
      setFeedback({ type: 'success', text: 'Đã xóa sự kiện.' });
      await loadCampaigns();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể xóa sự kiện.' });
    }
  };

  const handleToggleActive = async (camp) => {
    try {
      await api.campaigns.update(camp._id || camp.id, { isActive: !camp.isActive });
      await loadCampaigns();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể cập nhật trạng thái.' });
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '28px 24px 72px' }}>
      <AdminNav />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '22px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Quản lý Sự kiện &amp; Flash Sale
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Tạo banner khuyến mại có đồng hồ đếm ngược hiển thị trên Trang chủ và trang Ưu đãi (/deals).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 16px',
            borderRadius: '10px',
            border: 'none',
            background: '#2454F4',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>Tạo sự kiện mới</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 14px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '13.5px',
            fontWeight: 600,
            background: feedback.type === 'success' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
            color: feedback.type === 'success' ? '#10b981' : '#ef4444',
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải sự kiện...</div>
      ) : campaigns.length === 0 ? (
        <div style={{ padding: '48px 20px', textAlign: 'center', borderRadius: '16px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
          <Flame size={32} color="var(--text-muted)" />
          <p style={{ color: 'var(--text-secondary)' }}>Chưa có sự kiện khuyến mại nào.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
          {campaigns.map((camp) => {
            const cid = camp._id || camp.id;
            const now = Date.now();
            const isRunning =
              camp.isActive &&
              new Date(camp.startDate).getTime() <= now &&
              new Date(camp.endDate).getTime() >= now;

            return (
              <div
                key={cid}
                style={{
                  padding: '18px',
                  borderRadius: '16px',
                  background: 'var(--glass-bg)',
                  border: '1px solid var(--glass-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 800, padding: '3px 9px', borderRadius: '999px', background: camp.accentColor || '#2454F4', color: '#fff' }}>
                    {camp.badgeText || 'SỰ KIỆN'}
                  </span>
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      color: isRunning ? '#10b981' : 'var(--text-muted)',
                    }}
                  >
                    {isRunning ? '● Đang diễn ra' : camp.isActive ? '○ Chờ lịch / Hết hạn' : '○ Đã tắt'}
                  </span>
                </div>

                <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  {camp.title}
                </h3>
                {camp.subtitle && (
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>{camp.subtitle}</p>
                )}

                <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span>Bắt đầu: {formatDate(camp.startDate)}</span>
                  <span>Kết thúc: {formatDate(camp.endDate)}</span>
                  {camp.linkedCouponCode && <span>Mã kèm theo: <strong>{camp.linkedCouponCode}</strong></span>}
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid var(--glass-border)' }}>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(camp)}
                    style={{ flex: 1, height: '34px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    {camp.isActive ? 'Tạm tắt' : 'Bật lại'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(camp)}
                    aria-label="Sửa sự kiện"
                    style={{ padding: '0 12px', height: '34px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', cursor: 'pointer' }}
                  >
                    <Edit3 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cid)}
                    aria-label="Xóa sự kiện"
                    style={{ padding: '0 12px', height: '34px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.3)', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 200 }}
          onClick={() => setModalOpen(false)}
        >
          <div
            style={{ width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto', borderRadius: '18px', background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', padding: '24px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
                {editingId ? 'Chỉnh sửa sự kiện' : 'Tạo sự kiện mới'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Tên sự kiện</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Nhãn (Badge)</label>
                  <input
                    type="text"
                    value={form.badgeText}
                    onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                    style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Nhãn mức giảm</label>
                  <input
                    type="text"
                    value={form.discountLabel}
                    onChange={(e) => setForm({ ...form, discountLabel: e.target.value })}
                    placeholder="Ví dụ: Giảm đến 35%"
                    style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Ngày bắt đầu</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Ngày kết thúc</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 90px', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Mã coupon liên kết</label>
                  <input
                    type="text"
                    value={form.linkedCouponCode}
                    onChange={(e) => setForm({ ...form, linkedCouponCode: e.target.value.toUpperCase() })}
                    placeholder="UCONEXT10"
                    style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Độ ưu tiên</label>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Màu</label>
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    style={{ width: '100%', height: '38px', padding: '2px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)' }}
                  />
                </div>
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Kích hoạt sự kiện ngay
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setModalOpen(false)} style={{ height: '38px', padding: '0 16px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}>
                  Hủy
                </button>
                <button type="submit" disabled={saving} style={{ height: '38px', padding: '0 18px', borderRadius: '9px', border: 'none', background: '#2454F4', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu cập nhật' : 'Tạo sự kiện'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCampaigns;
