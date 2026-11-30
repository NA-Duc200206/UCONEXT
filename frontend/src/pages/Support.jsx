import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  Phone,
  Mail,
  Clock,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  FileSearch,
  Loader2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTicketStatus, formatTicketCategory } from '../utils/formatters';

const FAQ_ITEMS = [
  {
    category: 'Đơn hàng và Theo dõi',
    q: 'Làm sao để theo dõi trạng thái đơn hàng của tôi?',
    a: 'Sau khi đăng nhập, bạn mở menu tài khoản ở góc phải thanh điều hướng và chọn "Đơn hàng của tôi" (/orders). Mọi thay đổi từ Chờ xác nhận, Đóng gói đến Đang giao hàng đều được cập nhật theo thời gian thực.',
  },
  {
    category: 'Thanh toán VNPAY và COD',
    q: 'Thanh toán VNPAY bị gián đoạn thì giỏ hàng của tôi có bị mất không?',
    a: 'Không. Nếu giao dịch VNPAY bị hủy hoặc thất bại, hệ thống sẽ tự động khôi phục giỏ hàng cho bạn và tự hủy đơn treo sau 15 phút để hoàn lại tồn kho.',
  },
  {
    category: 'Vận chuyển',
    q: 'Thời gian giao hàng toàn quốc mất bao lâu?',
    a: 'Nội thành TP.HCM và Hà Nội nhận hàng trong 1–2 ngày làm việc. Các tỉnh thành khác từ 2–4 ngày làm việc kể từ khi đơn được xác nhận.',
  },
  {
    category: 'Đổi trả và Hoàn tiền',
    q: 'Chính sách đổi trả 30 ngày áp dụng như thế nào?',
    a: 'Bạn có thể yêu cầu đổi trả hoặc hoàn tiền trong vòng 30 ngày kể từ ngày nhận hàng nếu sản phẩm còn nguyên tem mác, chưa qua sử dụng hoặc phát sinh lỗi từ nhà sản xuất.',
  },
  {
    category: 'Tài khoản và Bảo mật',
    q: 'Tôi quên mật khẩu thì khôi phục bằng cách nào?',
    a: 'Tại trang Đăng nhập, nhấn "Quên mật khẩu?" và nhập email đã đăng ký. Hệ thống sẽ gửi liên kết đặt lại mật khẩu có hiệu lực trong 15 phút.',
  },
];

const Support = () => {
  const { user } = useAuth();
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Contact form state
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    orderId: '',
    category: 'order',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState(null);
  const [formError, setFormError] = useState('');

  // Guest / ticket lookup state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupEmail, setLookupEmail] = useState(user?.email || '');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
      }));
      setLookupEmail((prev) => prev || user.email || '');
      api.orders
        .getMyOrders()
        .then((res) => setOrders(res?.orders || []))
        .catch(() => setOrders([]));
    }
  }, [user]);

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.q.toLowerCase().includes(q) ||
      item.a.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    setFormError('');
    setCreatedTicket(null);
    setSubmitting(true);
    try {
      const res = await api.support.createTicket({
        name: form.name.trim(),
        email: form.email.trim(),
        orderId: form.orderId || undefined,
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setCreatedTicket(res.ticket);
      setForm((prev) => ({ ...prev, subject: '', message: '', orderId: '' }));
    } catch (err) {
      setFormError(err.message || 'Không thể gửi yêu cầu hỗ trợ. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    setLookupLoading(true);
    try {
      const res = await api.support.lookupTicket(lookupCode.trim(), lookupEmail.trim());
      setLookupResult(res.ticket);
    } catch (err) {
      setLookupError(err.message || 'Không tìm thấy phiếu hỗ trợ khớp với mã phiếu và email đã nhập.');
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '1560px', margin: '0 auto', padding: '28px 48px 72px' }}>
      {/* Editorial Support Header */}
      <section
        style={{
          paddingBottom: '24px',
          borderBottom: '1px solid var(--glass-border)',
          marginBottom: '32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '24px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#2454F4', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Chăm sóc khách hàng UCONEXT
          </span>
          <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(24px, 2.8vw, 32px)', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            Chúng tôi có thể giúp gì cho bạn?
          </h1>
          <p style={{ margin: 0, fontSize: '14.5px', color: 'var(--text-secondary)', maxWidth: '620px', lineHeight: 1.55 }}>
            Tìm câu trả lời nhanh trong mục Câu hỏi thường gặp, gửi phiếu hỗ trợ trực tiếp cho đội ngũ CSKH hoặc tra cứu trạng thái phiếu đã gửi.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Phone size={15} color="var(--text-muted)" /> <strong>Tổng đài:</strong> 1900 6868
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mail size={15} color="var(--text-muted)" /> <strong>Email:</strong> support@uconext.vn
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={15} color="var(--text-muted)" /> 08:00 – 21:00 (Thứ 2 – Chủ nhật)
          </div>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('uconext:open-ai-chat', { detail: { prompt: 'Tôi cần hỗ trợ về đơn hàng và chính sách đổi trả' } })
              )
            }
            style={{
              marginTop: '4px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid var(--glass-border)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <MessageCircle size={15} />
            <span>Hỏi Trợ lý AI ngay</span>
          </button>
        </div>
      </section>

      {/* FAQ Section */}
      <section style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '14px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Câu hỏi thường gặp (FAQ)
          </h2>
          <div style={{ position: 'relative', width: 'min(320px, 100%)' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Tìm trong câu hỏi thường gặp..."
              aria-label="Tìm câu hỏi thường gặp"
              style={{
                width: '100%',
                height: '38px',
                padding: '0 12px 0 36px',
                borderRadius: '10px',
                border: '1px solid var(--glass-border)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredFaqs.length === 0 ? (
            <div style={{ padding: '20px', borderRadius: '14px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)', fontSize: '13.5px' }}>
              Không tìm thấy câu hỏi phù hợp. Hãy gửi yêu cầu hỗ trợ ở biểu mẫu bên dưới để được giải đáp trực tiếp.
            </div>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  style={{
                    borderRadius: '14px',
                    background: 'var(--glass-bg)',
                    border: '1px solid var(--glass-border)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    style={{
                      width: '100%',
                      padding: '15px 18px',
                      border: 'none',
                      background: 'transparent',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#2454F4', display: 'block', marginBottom: '2px' }}>
                        {item.category}
                      </span>
                      <span style={{ fontSize: '14.5px', fontWeight: 700 }}>{item.q}</span>
                    </div>
                    {isOpen ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 18px 16px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Contact Ticket Form & Guest Lookup */}
      <div className="sup-two-col" style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: '24px', alignItems: 'start' }}>
        <section
          id="contact"
          style={{
            padding: '24px',
            borderRadius: '18px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <h2 style={{ margin: '0 0 6px', fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Gửi yêu cầu hỗ trợ
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Điền thông tin bên dưới — hệ thống sẽ cấp mã phiếu hỗ trợ để bạn theo dõi tiến trình xử lý.
          </p>

          {createdTicket && (
            <div
              role="status"
              style={{
                padding: '14px 16px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#10b981',
                marginBottom: '16px',
                fontSize: '13.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, marginBottom: '4px' }}>
                <CheckCircle2 size={16} />
                <span>Đã tiếp nhận phiếu hỗ trợ thành công!</span>
              </div>
              <div style={{ color: 'var(--text-primary)' }}>
                Mã phiếu của bạn: <strong>{createdTicket.ticketCode}</strong>. Lưu mã này để tra cứu phản hồi tại mục Tra cứu bên cạnh{user ? ' hoặc trong Tài khoản → Phiếu hỗ trợ' : ''}.
              </div>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              style={{
                padding: '11px 14px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#ef4444',
                marginBottom: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
              }}
            >
              <AlertCircle size={15} />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitTicket} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label htmlFor="sup-name" className="sup-label">Họ và tên</label>
                <input
                  id="sup-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="sup-input"
                />
              </div>
              <div>
                <label htmlFor="sup-email" className="sup-label">Email liên hệ</label>
                <input
                  id="sup-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="sup-input"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label htmlFor="sup-category" className="sup-label">Chủ đề hỗ trợ</label>
                <select
                  id="sup-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="sup-input"
                >
                  <option value="order">Đơn hàng</option>
                  <option value="payment">Thanh toán / VNPAY</option>
                  <option value="shipping">Vận chuyển</option>
                  <option value="return">Đổi trả và Hoàn tiền</option>
                  <option value="account">Tài khoản</option>
                  <option value="other">Vấn đề khác</option>
                </select>
              </div>

              <div>
                <label htmlFor="sup-order" className="sup-label">Đơn hàng liên quan (tùy chọn)</label>
                {orders.length > 0 ? (
                  <select
                    id="sup-order"
                    value={form.orderId}
                    onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                    className="sup-input"
                  >
                    <option value="">-- Không chọn đơn hàng --</option>
                    {orders.map((ord) => {
                      const oid = ord._id || ord.id;
                      return (
                        <option key={oid} value={oid}>
                          #{String(oid).slice(-8).toUpperCase()}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    id="sup-order"
                    type="text"
                    placeholder="Không bắt buộc"
                    disabled
                    className="sup-input"
                    style={{ opacity: 0.65 }}
                  />
                )}
              </div>
            </div>

            <div>
              <label htmlFor="sup-subject" className="sup-label">Tiêu đề</label>
              <input
                id="sup-subject"
                type="text"
                required
                minLength={3}
                placeholder="Ví dụ: Cần hỗ trợ đổi địa chỉ giao hàng"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="sup-input"
              />
            </div>

            <div>
              <label htmlFor="sup-message" className="sup-label">Nội dung chi tiết</label>
              <textarea
                id="sup-message"
                rows={4}
                required
                minLength={10}
                placeholder="Mô tả chi tiết vấn đề bạn đang gặp phải..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="sup-input"
                style={{ height: 'auto', padding: '10px 12px', resize: 'vertical' }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                height: '42px',
                borderRadius: '10px',
                border: 'none',
                background: '#2454F4',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '14px',
                cursor: submitting ? 'wait' : 'pointer',
              }}
            >
              {submitting ? <Loader2 size={16} className="spin" /> : <Send size={15} />}
              <span>{submitting ? 'Đang gửi yêu cầu...' : 'Gửi phiếu hỗ trợ'}</span>
            </button>
          </form>
        </section>

        {/* Track Support Ticket Lookup */}
        <section
          id="track"
          style={{
            padding: '24px',
            borderRadius: '18px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <FileSearch size={19} color="#2454F4" />
            <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Tra cứu phiếu hỗ trợ
            </h2>
          </div>
          <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Nhập mã phiếu (ví dụ <code>UC-SUP-AB12CD</code>) và email đã dùng để xem trạng thái và phản hồi của CSKH.
          </p>

          <form onSubmit={handleLookup} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label htmlFor="lookup-code" className="sup-label">Mã phiếu hỗ trợ</label>
              <input
                id="lookup-code"
                type="text"
                required
                placeholder="UC-SUP-XXXXXX"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                className="sup-input"
              />
            </div>

            <div>
              <label htmlFor="lookup-email" className="sup-label">Email đã gửi phiếu</label>
              <input
                id="lookup-email"
                type="email"
                required
                placeholder="ban@example.com"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                className="sup-input"
              />
            </div>

            <button
              type="submit"
              disabled={lookupLoading}
              style={{
                height: '40px',
                borderRadius: '10px',
                border: '1px solid var(--glass-border)',
                background: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: lookupLoading ? 'wait' : 'pointer',
              }}
            >
              {lookupLoading ? 'Đang tra cứu...' : 'Tra cứu phiếu'}
            </button>
          </form>

          {lookupError && (
            <div role="alert" style={{ marginTop: '14px', fontSize: '13px', color: '#ef4444', fontWeight: 600 }}>
              {lookupError}
            </div>
          )}

          {lookupResult && (
            <div
              style={{
                marginTop: '16px',
                padding: '14px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--glass-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#2454F4', fontFamily: 'monospace' }}>{lookupResult.ticketCode}</strong>
                <span style={{ fontWeight: 700, color: '#10b981' }}>{formatTicketStatus(lookupResult.status)}</span>
              </div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{lookupResult.subject}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                {formatTicketCategory(lookupResult.category)} · {formatDate(lookupResult.createdAt)}
              </div>
              <p style={{ margin: '4px 0', color: 'var(--text-secondary)' }}>{lookupResult.message}</p>
              {lookupResult.adminReply ? (
                <div style={{ marginTop: '6px', padding: '10px', borderRadius: '8px', background: 'var(--bg-primary)', border: '1px solid rgba(36, 84, 244, 0.25)' }}>
                  <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#2454F4', marginBottom: '4px' }}>
                    Phản hồi từ UCONEXT
                  </div>
                  <div style={{ color: 'var(--text-primary)' }}>{lookupResult.adminReply}</div>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Đội ngũ CSKH đang tiếp nhận và sẽ sớm phản hồi phiếu này.
                </div>
              )}
            </div>
          )}

          {user && (
            <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--glass-border)', fontSize: '13px' }}>
              <Link to="/settings?tab=support" style={{ color: '#2454F4', fontWeight: 700, textDecoration: 'none' }}>
                Xem toàn bộ lịch sử phiếu hỗ trợ của tôi →
              </Link>
            </div>
          )}
        </section>
      </div>

      <style>{`
        .sup-label {
          display: block;
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text-secondary);
          margin-bottom: 5px;
        }
        .sup-input {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 13.5px;
        }
        @media (max-width: 900px) {
          .sup-two-col { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

export default Support;
