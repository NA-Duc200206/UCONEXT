import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Star, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { formatShortDate, getSafeImageUrl, handleImageError } from '../../utils/formatters';

const ReviewsTab = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let active = true;
    api.reviews
      .getMine()
      .then((res) => {
        if (active) setReviews(res?.reviews || []);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (reviewId) => {
    setDeletingId(reviewId);
    try {
      await api.reviews.delete(reviewId);
      setReviews((prev) => prev.filter((r) => String(r._id || r.id) !== String(reviewId)));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Đánh giá của tôi</h2>
          <p className="ac-card-sub">Quản lý tất cả nhận xét bạn đã viết trên UCONEXT.</p>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: '13.5px' }}>
          Đang tải danh sách đánh giá...
        </div>
      ) : reviews.length === 0 ? (
        <div className="ac-empty">
          <MessageSquare size={28} color="var(--text-muted)" />
          <p>Bạn chưa viết đánh giá sản phẩm nào.</p>
          <Link to="/orders" className="ac-primary-btn" style={{ textDecoration: 'none' }}>
            Xem đơn hàng đã mua
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {reviews.map((rev) => {
            const revId = rev._id || rev.id;
            const prod = rev.product;
            return (
              <div
                key={revId}
                style={{
                  padding: '14px 16px',
                  borderRadius: '14px',
                  border: '1px solid var(--glass-border)',
                  background: 'var(--bg-secondary)',
                  display: 'flex',
                  gap: '14px',
                  alignItems: 'flex-start',
                }}
              >
                {prod && (
                  <Link to={`/product/${prod._id || prod.id}`} style={{ flexShrink: 0 }}>
                    <img
                      src={getSafeImageUrl(prod.image)}
                      alt={prod.name}
                      onError={handleImageError}
                      style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover' }}
                    />
                  </Link>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {prod ? (
                      <Link
                        to={`/product/${prod._id || prod.id}`}
                        style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none' }}
                      >
                        {prod.name}
                      </Link>
                    ) : (
                      <span style={{ fontSize: '14px', fontWeight: 700 }}>Sản phẩm</span>
                    )}
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {formatShortDate(rev.createdAt)}
                    </span>
                  </div>

                  <div style={{ display: 'inline-flex', gap: '2px', margin: '5px 0' }}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        fill={s <= rev.rating ? '#f59e0b' : 'none'}
                        color={s <= rev.rating ? '#f59e0b' : 'var(--text-muted)'}
                      />
                    ))}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {rev.comment}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === revId}
                  onClick={() => handleDelete(revId)}
                  aria-label="Xóa đánh giá"
                  className="ac-mini-btn danger"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ReviewsTab;
