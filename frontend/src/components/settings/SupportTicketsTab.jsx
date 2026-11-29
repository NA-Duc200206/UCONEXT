import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Plus, MessageCircle } from 'lucide-react';
import { api } from '../../services/api';
import { subscribeToEvent } from '../../services/socket';
import { formatDate, formatTicketCategory, formatTicketStatus } from '../../utils/formatters';

const STATUS_COLORS = {
  open: { bg: 'rgba(36, 84, 244, 0.12)', text: '#2454F4' },
  in_progress: { bg: 'rgba(245, 158, 11, 0.14)', text: '#d97706' },
  resolved: { bg: 'rgba(16, 185, 129, 0.14)', text: '#10b981' },
  closed: { bg: 'rgba(100, 116, 139, 0.14)', text: 'var(--text-muted)' },
};

const SupportTicketsTab = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadTickets = async () => {
    try {
      const res = await api.support.getMyTickets();
      setTickets(res?.tickets || []);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    const unsub = subscribeToEvent('support:ticket_updated', () => {
      loadTickets();
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Phiếu hỗ trợ của tôi</h2>
          <p className="ac-card-sub">Theo dõi tiến độ xử lý và phản hồi từ đội ngũ CSKH UCONEXT.</p>
        </div>
        <Link to="/support#contact" className="ac-primary-btn" style={{ textDecoration: 'none' }}>
          <Plus size={15} />
          <span>Gửi yêu cầu mới</span>
        </Link>
      </div>

      {loading ? (
        <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: '13.5px' }}>
          Đang tải phiếu hỗ trợ...
        </div>
      ) : tickets.length === 0 ? (
        <div className="ac-empty">
          <LifeBuoy size={28} color="var(--text-muted)" />
          <p>Bạn chưa có yêu cầu hỗ trợ nào.</p>
          <Link to="/support#contact" className="ac-primary-btn" style={{ textDecoration: 'none' }}>
            Liên hệ CSKH
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {tickets.map((t) => {
            const palette = STATUS_COLORS[t.status] || STATUS_COLORS.open;
            return (
              <div
                key={t._id || t.id}
                style={{
                  padding: '16px',
                  borderRadius: '14px',
                  border: '1px solid var(--glass-border)',
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: '12.5px', fontWeight: 800, color: '#2454F4' }}>
                      {t.ticketCode}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      · {formatTicketCategory(t.category)}
                    </span>
                    {t.orderCode && (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        · Đơn {t.orderCode}
                      </span>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '999px',
                      background: palette.bg,
                      color: palette.text,
                    }}
                  >
                    {formatTicketStatus(t.status)}
                  </span>
                </div>

                <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {t.subject}
                </div>
                <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {t.message}
                </p>

                {t.adminReply && (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      background: 'var(--bg-primary)',
                      border: '1px solid rgba(36, 84, 244, 0.25)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#2454F4', marginBottom: '4px' }}>
                      <MessageCircle size={13} />
                      <span>Phản hồi từ UCONEXT {t.repliedAt ? `· ${formatDate(t.repliedAt)}` : ''}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                      {t.adminReply}
                    </p>
                  </div>
                )}

                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                  Gửi lúc: {formatDate(t.createdAt)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default SupportTicketsTab;
