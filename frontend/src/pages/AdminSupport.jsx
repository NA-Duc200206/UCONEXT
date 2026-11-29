import React, { useEffect, useState, useCallback } from 'react';
import { LifeBuoy, Search, MessageSquare, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import AdminNav from '../components/AdminNav';
import { formatDate, formatTicketCategory, formatTicketStatus } from '../utils/formatters';

const STATUS_TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'open', label: 'Mới tiếp nhận' },
  { id: 'in_progress', label: 'Đang xử lý' },
  { id: 'resolved', label: 'Đã giải quyết' },
  { id: 'closed', label: 'Đã đóng' },
];

const AdminSupport = () => {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [nextStatus, setNextStatus] = useState('in_progress');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.support.getAllTickets({
        status: statusFilter,
        search: search.trim() || undefined,
        limit: 50,
      });
      setTickets(res?.tickets || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Không thể tải danh sách phiếu hỗ trợ.' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(loadTickets, 200);
    return () => clearTimeout(t);
  }, [loadTickets]);

  const openTicket = (ticket) => {
    setActiveTicket(ticket);
    setReplyText(ticket.adminReply || '');
    setNextStatus(ticket.status === 'open' ? 'resolved' : ticket.status);
    setFeedback(null);
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    setSaving(true);
    setFeedback(null);
    try {
      await api.support.updateTicket(activeTicket._id || activeTicket.id, {
        status: nextStatus,
        adminReply: replyText.trim(),
      });
      setFeedback({ type: 'success', text: `Đã cập nhật và gửi phản hồi cho phiếu ${activeTicket.ticketCode}.` });
      setActiveTicket(null);
      await loadTickets();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Cập nhật phiếu thất bại.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '28px 24px 72px' }}>
      <AdminNav />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '18px' }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Quản lý Hỗ trợ Khách hàng (CSKH)
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Tiếp nhận, phân loại và phản hồi phiếu hỗ trợ từ khách hàng.
          </p>
        </div>

        <div style={{ position: 'relative', width: 'min(300px, 100%)' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã phiếu, email, tiêu đề..."
            style={{ width: '100%', height: '38px', padding: '0 12px 0 36px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '13px' }}
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                border: `1px solid ${active ? '#2454F4' : 'var(--glass-border)'}`,
                background: active ? '#2454F4' : 'var(--bg-secondary)',
                color: active ? '#ffffff' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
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
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải danh sách phiếu...</div>
      ) : tickets.length === 0 ? (
        <div style={{ padding: '48px 20px', textAlign: 'center', borderRadius: '16px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
          <LifeBuoy size={32} color="var(--text-muted)" />
          <p style={{ color: 'var(--text-secondary)' }}>Không có phiếu hỗ trợ nào trong mục này.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto', borderRadius: '16px', border: '1px solid var(--glass-border)', background: 'var(--glass-bg)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', textAlign: 'left', color: 'var(--text-muted)', fontSize: '12px' }}>
                <th style={{ padding: '12px 14px' }}>Mã phiếu</th>
                <th style={{ padding: '12px 14px' }}>Khách hàng</th>
                <th style={{ padding: '12px 14px' }}>Chủ đề</th>
                <th style={{ padding: '12px 14px' }}>Trạng thái</th>
                <th style={{ padding: '12px 14px' }}>Thời gian</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t._id || t.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 800, color: '#2454F4' }}>
                    {t.ticketCode}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{t.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.email}</div>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.subject}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {formatTicketCategory(t.category)}{t.orderCode ? ` · Đơn ${t.orderCode}` : ''}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>
                    {formatTicketStatus(t.status)}
                  </td>
                  <td style={{ padding: '12px 14px', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                    {formatDate(t.createdAt)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => openTicket(t)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#2454F4',
                        color: '#ffffff',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <MessageSquare size={13} />
                      <span>Xử lý</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reply Modal */}
      {activeTicket && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 200 }}
          onClick={() => setActiveTicket(null)}
        >
          <div
            style={{ width: '100%', maxWidth: '560px', borderRadius: '18px', background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', padding: '24px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <span style={{ fontFamily: 'monospace', fontSize: '12.5px', fontWeight: 800, color: '#2454F4' }}>
                  {activeTicket.ticketCode}
                </span>
                <h2 style={{ margin: '2px 0 0', fontSize: '18px', fontWeight: 800 }}>{activeTicket.subject}</h2>
              </div>
              <button type="button" onClick={() => setActiveTicket(null)} style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '10px', background: 'var(--bg-secondary)', marginBottom: '16px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Từ: <strong>{activeTicket.name}</strong> ({activeTicket.email}) · {formatTicketCategory(activeTicket.category)}
              </div>
              <p style={{ margin: 0, color: 'var(--text-primary)', lineHeight: 1.55 }}>{activeTicket.message}</p>
            </div>

            <form onSubmit={handleSaveReply} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Trạng thái phiếu</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                >
                  <option value="open">Mới tiếp nhận</option>
                  <option value="in_progress">Đang xử lý</option>
                  <option value="resolved">Đã giải quyết</option>
                  <option value="closed">Đã đóng</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Nội dung phản hồi khách hàng</label>
                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Nhập hướng dẫn hoặc câu trả lời cho khách hàng..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setActiveTicket(null)} style={{ height: '38px', padding: '0 16px', borderRadius: '9px', border: '1px solid var(--glass-border)', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontWeight: 600, cursor: 'pointer' }}>
                  Đóng
                </button>
                <button type="submit" disabled={saving} style={{ height: '38px', padding: '0 18px', borderRadius: '9px', border: 'none', background: '#2454F4', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {saving ? 'Đang gửi...' : 'Lưu và Gửi phản hồi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSupport;
