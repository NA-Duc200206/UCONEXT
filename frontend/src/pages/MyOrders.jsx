import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { subscribeToEvent } from '../services/socket';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatVND, formatOrderStatus, getSafeImageUrl, handleImageError } from '../utils/formatters';
import { Package, Calendar, CreditCard, ShoppingBag, AlertTriangle, Tag, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

const ORDER_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'processing', label: 'Đang xử lý', statuses: ['confirmed', 'packaging', 'paid'] },
  { key: 'shipping', label: 'Đang giao', statuses: ['shipping'] },
  { key: 'delivered', label: 'Đã giao', statuses: ['delivered', 'completed'] },
  { key: 'cancelled', label: 'Đã hủy / Hoàn tiền', statuses: ['cancelled', 'refund_requested', 'refund_completed'] },
];

const MyOrders = () => {
  const { showToast } = useToast();
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id || null;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmRefundId, setConfirmRefundId] = useState(null);
  const [refundingId, setRefundingId] = useState(null);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.orders.getMyOrders();
        setOrders(res.orders || []);
      } catch (err) {
        showToast(err.message || 'Không thể tải danh sách đơn hàng.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();

    // Subscribe to live status updates scoped to this customer
    const unsubscribeUpdate = subscribeToEvent('order:updated', (updatedOrder) => {
      const ownerId =
        updatedOrder?.userId && typeof updatedOrder.userId === 'object'
          ? updatedOrder.userId._id || updatedOrder.userId.id
          : updatedOrder?.userId;
      if (currentUserId && ownerId && String(ownerId) !== String(currentUserId)) {
        return;
      }

      setOrders((prev) => {
        const matched = prev.some((o) => o.id === updatedOrder.id || o._id === updatedOrder._id);
        if (!matched) return prev;
        showToast(
          `Đơn hàng #${String(updatedOrder.id || updatedOrder._id).slice(-6)} vừa cập nhật trạng thái: ${formatOrderStatus(updatedOrder.status)}.`,
          'info'
        );
        return prev.map((o) =>
          o.id === updatedOrder.id || o._id === updatedOrder._id ? { ...o, ...updatedOrder } : o
        );
      });
    });

    return () => {
      unsubscribeUpdate();
    };
  }, [currentUserId, showToast]);

  const filteredOrders = useMemo(() => {
    if (activeTab === 'all') return orders;
    const tab = ORDER_TABS.find((t) => t.key === activeTab);
    if (!tab) return orders;
    const matchStatuses = tab.statuses || [tab.key];
    return orders.filter((order) => matchStatuses.includes(order.status));
  }, [orders, activeTab]);

  const tabCounts = useMemo(() => {
    const counts = { all: orders.length };
    for (const tab of ORDER_TABS) {
      if (tab.key === 'all') continue;
      const matchStatuses = tab.statuses || [tab.key];
      counts[tab.key] = orders.filter((o) => matchStatuses.includes(o.status)).length;
    }
    return counts;
  }, [orders]);

  const formatCurrency = formatVND;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">Chờ xác nhận</span>;
      case 'confirmed':
      case 'packaging':
      case 'paid':
        return <span className="badge badge-secondary">Đang xử lý</span>;
      case 'shipping':
        return <span className="badge badge-primary">Đang giao hàng</span>;
      case 'delivered':
      case 'completed':
        return <span className="badge badge-success">Đã giao</span>;
      case 'cancelled':
        return <span className="badge badge-error">Đã hủy</span>;
      case 'refund_requested':
        return <span className="badge badge-warning">Yêu cầu hoàn tiền</span>;
      case 'refund_completed':
        return <span className="badge badge-secondary">Đã hoàn tiền</span>;
      default:
        return <span className="badge">{formatOrderStatus(status)}</span>;
    }
  };

  const handlePayNow = async (orderId) => {
    try {
      showToast('Đang tạo liên kết thanh toán...', 'info');
      const res = await api.payments.createPaymentUrl(orderId);
      window.location.href = res.paymentUrl;
    } catch (err) {
      showToast(err.message || 'Không thể khởi tạo cổng thanh toán.', 'error');
    }
  };

  const handleConfirmCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      await api.orders.cancelOrder(orderId);
      showToast('Đã hủy đơn hàng thành công.', 'success');
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)));
      setConfirmCancelId(null);
    } catch (err) {
      showToast(err.message || 'Không thể hủy đơn hàng.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const handleConfirmRequestRefund = async (orderId) => {
    setRefundingId(orderId);
    try {
      const res = await api.orders.requestRefund(orderId, refundReason);
      showToast('Đã gửi yêu cầu hoàn tiền thành công.', 'success');
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, ...(res.order || {}), status: 'refund_requested' } : o))
      );
      setConfirmRefundId(null);
      setRefundReason('');
    } catch (err) {
      showToast(err.message || 'Không thể gửi yêu cầu hoàn tiền.', 'error');
    } finally {
      setRefundingId(null);
    }
  };

  if (loading) {
    return (
      <div className="orders-page-container" style={{ textAlign: 'center', paddingTop: '60px' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Đang tải đơn hàng...</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="orders-page-container" style={{ textAlign: 'center', paddingTop: '80px', paddingBottom: '80px' }}>
        <div className="ui-empty-icon">
          <Package size={26} strokeWidth={1.6} />
        </div>
        <h2 style={{ fontSize: '24px', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: '700' }}>
          Bạn chưa có đơn hàng nào
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '15px' }}>
          Lịch sử đặt hàng sẽ hiển thị tại đây ngay sau khi bạn hoàn tất giao dịch đầu tiên.
        </p>
        <Link
          to="/products"
          className="btn btn-primary"
          style={{
            padding: '12px 28px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'var(--brand)',
            color: '#ffffff',
            border: 'none',
          }}
        >
          <ShoppingBag size={16} /> Mua sắm ngay
        </Link>
        <style>{`
          .orders-page-container {
            max-width: 1560px;
            margin: 0 auto;
            padding: 36px 48px 72px;
          }
          @media (max-width: 1024px) {
            .orders-page-container { padding: 28px 28px 56px; }
          }
          @media (max-width: 640px) {
            .orders-page-container { padding: 20px 16px 48px; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="orders-page-container">
      <div style={{ maxWidth: '960px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Đơn hàng của tôi
          </h1>
          <span style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: '600' }}>
            Tổng cộng {orders.length} đơn hàng
          </span>
        </div>

        {/* Status Filter Tabs */}
        <div className="orders-tabs" role="tablist" aria-label="Lọc đơn hàng theo trạng thái">
          {ORDER_TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const count = tabCounts[tab.key] || 0;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTab(tab.key);
                  setConfirmCancelId(null);
                }}
                className={`orders-tab-btn ${isActive ? 'active' : ''}`}
              >
                <span>{tab.label}</span>
                <span className="orders-tab-count">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Filtered Empty State */}
        {filteredOrders.length === 0 ? (
          <div
            className="orders-surface"
            style={{ padding: '48px 24px', borderRadius: '18px', textAlign: 'center', marginTop: '20px' }}
          >
            <p style={{ color: 'var(--text-secondary)', fontSize: '15px', marginBottom: '12px' }}>
              Không có đơn hàng nào ở trạng thái này.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="btn btn-secondary"
              style={{ fontSize: '13px', padding: '8px 18px' }}
            >
              Xem tất cả đơn hàng
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '20px' }}>
            {filteredOrders.map((order) => {
              const isConfirmingCancel = confirmCancelId === order.id;
              const isCancelling = cancellingId === order.id;
              const isConfirmingRefund = confirmRefundId === order.id;
              const isRefunding = refundingId === order.id;
              return (
                <div
                  key={order.id}
                  className="orders-surface"
                  style={{
                    padding: '24px',
                    borderRadius: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  {/* Header info */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      borderBottom: '1px solid var(--glass-border)',
                      paddingBottom: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: '700', fontSize: '15px', color: 'var(--text-primary)' }}>
                        Đơn hàng #{order.id}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '13px' }}>
                      <Calendar size={14} />
                      <span>{formatDate(order.createdAt)}</span>
                    </div>
                  </div>

                  {/* Items list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {order.items.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <img
                          src={getSafeImageUrl(item.product?.image)}
                          onError={handleImageError}
                          alt={item.product?.name || 'Product'}
                          style={{
                            width: '54px',
                            height: '54px',
                            borderRadius: '10px',
                            objectFit: 'cover',
                            border: '1px solid var(--glass-border)',
                            background: 'var(--bg-elevated)',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h4
                            style={{
                              fontSize: '14px',
                              fontWeight: '600',
                              color: 'var(--text-primary)',
                              marginBottom: '4px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {item.product?.name}
                          </h4>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-secondary)' }}>
                            <span>Số lượng: {item.quantity}</span>
                            {item.color && <span>• Màu: {item.color}</span>}
                            {item.size && <span>• Cỡ: {item.size}</span>}
                          </div>
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer Summary info */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '16px',
                      borderTop: '1px solid var(--glass-border)',
                      paddingTop: '16px',
                      marginTop: '4px',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CreditCard size={14} />
                        <span>Thanh toán: {order.paymentMethod === 'vnpay' ? 'VNPAY trực tuyến' : 'COD (Thanh toán khi nhận hàng)'}</span>
                        <span>({order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'})</span>
                      </div>
                      {(order.couponCode || order.discountAmount > 0) && (
                        <div style={{ fontSize: '12px', color: '#10b981', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
                          <Tag size={13} />
                          <span>
                            Mã giảm giá {order.couponCode ? `"${order.couponCode}"` : 'đã áp dụng'}: -{formatCurrency(order.discountAmount || 0)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Tổng thanh toán: </span>
                        <span style={{ fontSize: '16px', fontWeight: '800', color: 'var(--brand)' }}>
                          {formatCurrency(order.totalAmount)}
                        </span>
                      </div>

                      {order.paymentMethod === 'vnpay' && order.paymentStatus === 'pending' && order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handlePayNow(order.id)}
                          className="btn btn-primary"
                          style={{
                            padding: '8px 16px',
                            fontSize: '12px',
                            background: 'var(--brand)',
                            color: '#ffffff',
                            border: 'none',
                          }}
                        >
                          Thanh toán ngay
                        </button>
                      )}

                      {order.status === 'pending' && !isConfirmingCancel && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="btn btn-secondary"
                          style={{
                            padding: '8px 16px',
                            fontSize: '12px',
                            color: '#ef4444',
                            borderColor: 'rgba(239, 68, 68, 0.3)',
                          }}
                        >
                          Hủy đơn hàng
                        </button>
                      )}

                      {(order.status === 'delivered' || order.status === 'completed') && !isConfirmingRefund && (
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRefundId(order.id);
                            setRefundReason('');
                          }}
                          className="btn btn-secondary"
                          style={{
                            padding: '8px 16px',
                            fontSize: '12px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            color: '#f59e0b',
                            borderColor: 'rgba(245, 158, 11, 0.35)',
                          }}
                        >
                          <RotateCcw size={13} /> Yêu cầu hoàn tiền
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Cancel Confirmation */}
                  {isConfirmingCancel && (
                    <div
                      role="alert"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        background: 'rgba(239, 68, 68, 0.08)',
                        border: '1px solid rgba(239, 68, 68, 0.28)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', fontSize: '13px', fontWeight: '600' }}>
                        <AlertTriangle size={16} />
                        <span>Bạn có chắc muốn hủy đơn hàng #{order.id}?</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          disabled={isCancelling}
                          className="btn btn-secondary"
                          style={{ padding: '6px 14px', fontSize: '12px' }}
                        >
                          Giữ đơn hàng
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmCancelOrder(order.id)}
                          disabled={isCancelling}
                          className="btn"
                          style={{
                            padding: '6px 14px',
                            fontSize: '12px',
                            background: '#ef4444',
                            color: '#ffffff',
                            border: 'none',
                            fontWeight: '700',
                          }}
                        >
                          {isCancelling ? 'Đang hủy...' : 'Xác nhận hủy'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Refund Request Confirmation */}
                  {isConfirmingRefund && (
                    <div
                      role="region"
                      aria-label="Yêu cầu hoàn tiền"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        padding: '14px 16px',
                        borderRadius: '12px',
                        background: 'rgba(245, 158, 11, 0.08)',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f59e0b', fontSize: '13px', fontWeight: '600' }}>
                        <RotateCcw size={15} />
                        <span>Gửi yêu cầu hoàn tiền cho đơn hàng #{order.id}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                          placeholder="Lý do hoàn tiền (không bắt buộc)..."
                          disabled={isRefunding}
                          style={{
                            flex: 1,
                            minWidth: '220px',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--glass-border)',
                            background: 'var(--bg-primary)',
                            color: 'var(--text-primary)',
                            fontSize: '13px',
                            outline: 'none',
                          }}
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmRefundId(null);
                              setRefundReason('');
                            }}
                            disabled={isRefunding}
                            className="btn btn-secondary"
                            style={{ padding: '7px 14px', fontSize: '12px' }}
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmRequestRefund(order.id)}
                            disabled={isRefunding}
                            className="btn"
                            style={{
                              padding: '7px 14px',
                              fontSize: '12px',
                              background: '#f59e0b',
                              color: '#ffffff',
                              border: 'none',
                              fontWeight: '700',
                            }}
                          >
                            {isRefunding ? 'Đang gửi...' : 'Gửi yêu cầu hoàn tiền'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <style>{`
        .orders-page-container {
          max-width: 1560px;
          margin: 0 auto;
          padding: 36px 48px 72px;
        }

        .orders-surface {
          background: var(--bg-secondary);
          border: 1px solid var(--glass-border);
        }

        .orders-tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding-bottom: 4px;
        }

        .orders-tab-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 999px;
          background: var(--bg-secondary);
          border: 1px solid var(--glass-border);
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }

        .orders-tab-btn:hover {
          border-color: rgba(36, 84, 244, 0.35);
          color: var(--text-primary);
        }

        .orders-tab-btn.active {
          background: var(--brand);
          border-color: var(--brand);
          color: #ffffff;
        }

        .orders-tab-count {
          font-size: 11px;
          padding: 1px 7px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
        }

        .orders-tab-btn:not(.active) .orders-tab-count {
          background: var(--bg-elevated);
          color: var(--text-muted);
        }

        @media (max-width: 1024px) {
          .orders-page-container { padding: 28px 28px 56px; }
        }

        @media (max-width: 640px) {
          .orders-page-container { padding: 20px 16px 48px; }
        }
      `}</style>
    </div>
  );
};

export default MyOrders;
