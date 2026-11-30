import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Star, Edit3, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';

const EMPTY_FORM = { label: 'Nhà riêng', fullName: '', phone: '', address: '', isDefault: false };

const AddressesTab = ({ user, updateUser }) => {
  const addresses = Array.isArray(user?.savedAddresses) ? user.savedAddresses : [];
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, fullName: user?.name || '', phone: user?.phone || '', isDefault: addresses.length === 0 });
    setShowForm(true);
    setFeedback(null);
  };

  const openEdit = (addr) => {
    setEditingId(addr._id || addr.id);
    setForm({
      label: addr.label || 'Nhà riêng',
      fullName: addr.fullName || '',
      phone: addr.phone || '',
      address: addr.address || '',
      isDefault: Boolean(addr.isDefault),
    });
    setShowForm(true);
    setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = editingId
        ? await api.auth.updateAddress(editingId, form)
        : await api.auth.addAddress(form);
      if (res?.user) updateUser(res.user);
      else if (res?.addresses) updateUser({ savedAddresses: res.addresses });
      setShowForm(false);
      setEditingId(null);
      setFeedback({ type: 'success', text: editingId ? 'Đã cập nhật địa chỉ.' : 'Đã thêm địa chỉ mới.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể lưu địa chỉ.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (addrId) => {
    try {
      const res = await api.auth.deleteAddress(addrId);
      if (res?.user) updateUser(res.user);
      else if (res?.addresses) updateUser({ savedAddresses: res.addresses });
      setFeedback({ type: 'success', text: 'Đã xóa địa chỉ giao hàng.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể xóa địa chỉ.' });
    }
  };

  const handleSetDefault = async (addr) => {
    const addrId = addr._id || addr.id;
    try {
      const res = await api.auth.updateAddress(addrId, { isDefault: true });
      if (res?.user) updateUser(res.user);
      else if (res?.addresses) updateUser({ savedAddresses: res.addresses });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể đặt làm mặc định.' });
    }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Sổ địa chỉ giao hàng</h2>
          <p className="ac-card-sub">Lưu địa chỉ nhận hàng để điền nhanh chỉ với 1 chạm khi thanh toán.</p>
        </div>
        {!showForm && (
          <button type="button" onClick={openAdd} className="ac-primary-btn">
            <Plus size={15} />
            <span>Thêm địa chỉ mới</span>
          </button>
        )}
      </div>

      {feedback && (
        <div role="status" className={`ac-alert ${feedback.type}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          style={{
            padding: '18px',
            borderRadius: '14px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--glass-border)',
            marginBottom: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div className="ac-form-grid">
            <div>
              <label className="ac-label">Nhãn địa chỉ</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="Nhà riêng / Công ty"
                required
                className="ac-input"
              />
            </div>
            <div>
              <label className="ac-label">Người nhận</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
                className="ac-input"
              />
            </div>
            <div>
              <label className="ac-label">Số điện thoại</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
                className="ac-input"
              />
            </div>
            <div>
              <label className="ac-label">Địa chỉ chi tiết</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                required
                className="ac-input"
              />
            </div>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
            />
            Đặt làm địa chỉ mặc định
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={() => setShowForm(false)} className="ac-secondary-btn">
              Hủy
            </button>
            <button type="submit" disabled={submitting} className="ac-primary-btn">
              {submitting ? 'Đang lưu...' : editingId ? 'Cập nhật' : 'Lưu địa chỉ'}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="ac-empty">
          <MapPin size={28} color="var(--text-muted)" />
          <p>Bạn chưa lưu địa chỉ giao hàng nào.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
          {addresses.map((addr) => {
            const addrId = addr._id || addr.id;
            return (
              <div
                key={addrId}
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  border: `1px solid ${addr.isDefault ? '#2454F4' : 'var(--glass-border)'}`,
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {addr.label || 'Địa chỉ'}
                  </span>
                  {addr.isDefault && (
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#2454F4', background: 'rgba(36,84,244,0.1)', padding: '2px 8px', borderRadius: '999px' }}>
                      Mặc định
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {addr.fullName} · {addr.phone}
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {addr.address}
                </div>
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                  {!addr.isDefault && (
                    <button type="button" onClick={() => handleSetDefault(addr)} className="ac-mini-btn">
                      <Star size={12} /> Đặt mặc định
                    </button>
                  )}
                  <button type="button" onClick={() => openEdit(addr)} className="ac-mini-btn">
                    <Edit3 size={12} /> Sửa
                  </button>
                  <button type="button" onClick={() => handleDelete(addrId)} className="ac-mini-btn danger">
                    <Trash2 size={12} /> Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default AddressesTab;
