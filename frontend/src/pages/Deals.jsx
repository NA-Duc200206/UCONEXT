import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Ticket, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import CountdownTimer from '../components/CountdownTimer';
import VoucherCard from '../components/VoucherCard';
import { ProductListSkeleton } from '../components/SkeletonLoader';

const Deals = () => {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [campaigns, setCampaigns] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [saleProducts, setSaleProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const savedCouponIds = new Set((user?.savedCoupons || []).map((id) => String(id)));

  useEffect(() => {
    let active = true;
    const loadDeals = async () => {
      setLoading(true);
      try {
        const [campRes, coupRes, prodRes] = await Promise.all([
          api.campaigns.getActive().catch(() => ({ campaigns: [] })),
          api.coupons.getActive().catch(() => ({ coupons: [] })),
          api.products.getAll({ onSale: 'true', sort: 'discount_desc', limit: 25 }).catch(() => ({ products: [] })),
        ]);
        if (!active) return;
        setCampaigns(campRes?.campaigns || []);
        setCoupons(coupRes?.coupons || []);
        setSaleProducts(prodRes?.products || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDeals();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveVoucher = async (coupon) => {
    if (!user) {
      navigate('/login?redirect=/deals');
      return;
    }
    const cid = String(coupon._id || coupon.id);
    setSavingId(cid);
    try {
      const res = await api.auth.saveVoucher(cid);
      updateUser({ savedCoupons: res.savedCoupons });
      showToast(`Đã lưu mã ${coupon.code} vào Kho voucher!`, 'success');
    } catch (err) {
      showToast(err.message || 'Không thể lưu mã giảm giá.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveVoucher = async (coupon) => {
    const cid = String(coupon._id || coupon.id);
    setSavingId(cid);
    try {
      const res = await api.auth.removeVoucher(cid);
      updateUser({ savedCoupons: res.savedCoupons });
      showToast(`Đã bỏ lưu mã ${coupon.code}.`, 'info');
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật kho voucher.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 24px 72px' }}>
      <nav
        aria-label="Breadcrumb"
        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}
      >
        <Link to="/" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Trang chủ</Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>Ưu đãi và Flash Sale</span>
      </nav>

      {/* Hero Header */}
      <section
        style={{
          padding: '28px 32px',
          borderRadius: '18px',
          background: '#0f172a',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          color: '#ffffff',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.05em', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', padding: '4px 10px', borderRadius: '999px', marginBottom: '12px' }}>
            <Flame size={13} strokeWidth={1.7} />
            <span>SỰ KIỆN VÀ KHUYẾN MẠI ĐANG DIỄN RA</span>
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, letterSpacing: '-0.025em' }}>
            Săn ưu đãi chính hãng tại UCONEXT
          </h1>
          <p style={{ margin: 0, fontSize: '14.5px', opacity: 0.9, maxWidth: '640px', lineHeight: 1.55 }}>
            Lưu sẵn mã giảm giá vào ví tài khoản để áp dụng chỉ với 1 chạm tại giỏ hàng, và đừng bỏ lỡ các đợt Flash Sale giới hạn thời gian.
          </p>
        </div>
        <Link
          to="/products?onSale=true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 20px',
            borderRadius: '12px',
            background: '#ffffff',
            color: '#1d4ed8',
            fontWeight: 800,
            fontSize: '13.5px',
            textDecoration: 'none',
          }}
        >
          <span>Xem tất cả sản phẩm giảm giá</span>
          <ArrowRight size={15} />
        </Link>
      </section>

      {/* Active Campaigns */}
      {campaigns.length > 0 && (
        <section style={{ marginBottom: '36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Sparkles size={18} color="#2454F4" />
            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Chương trình đang diễn ra
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {campaigns.map((camp) => (
              <div
                key={camp._id || camp.id}
                style={{
                  padding: '22px',
                  borderRadius: '18px',
                  background: 'var(--glass-bg)',
                  border: '1px solid var(--glass-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: '999px',
                          background: camp.accentColor || '#2454F4',
                          color: '#ffffff',
                        }}
                      >
                        {camp.badgeText || 'SỰ KIỆN'}
                      </span>
                      {camp.discountLabel && (
                        <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#ef4444' }}>
                          {camp.discountLabel}
                        </span>
                      )}
                    </div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {camp.title}
                    </h3>
                    {camp.subtitle && (
                      <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
                        {camp.subtitle}
                      </p>
                    )}
                  </div>
                  <CountdownTimer endDate={camp.endDate} />
                </div>

                {Array.isArray(camp.featuredProducts) && camp.featuredProducts.length > 0 && (
                  <div className="uc-deals-grid-5">
                    {camp.featuredProducts.slice(0, 5).map((prod) => (
                      <ProductCard key={prod._id || prod.id} product={prod} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Claimable Vouchers */}
      {coupons.length > 0 && (
        <section style={{ marginBottom: '36px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Ticket size={18} color="#2454F4" />
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
                Kho mã giảm giá đang mở
              </h2>
            </div>
            {user && (
              <Link to="/settings?tab=vouchers" style={{ fontSize: '13px', fontWeight: 700, color: '#2454F4', textDecoration: 'none' }}>
                Xem ví voucher của tôi →
              </Link>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '14px',
            }}
          >
            {coupons.map((cp) => {
              const cid = String(cp._id || cp.id);
              return (
                <VoucherCard
                  key={cid}
                  coupon={cp}
                  isSaved={savedCouponIds.has(cid)}
                  saving={savingId === cid}
                  onSave={handleSaveVoucher}
                  onRemove={handleRemoveVoucher}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* All On-Sale Products */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Sản phẩm đang giảm giá sâu
          </h2>
          <Link to="/products?onSale=true&sort=discount_desc" style={{ fontSize: '13px', fontWeight: 700, color: '#2454F4', textDecoration: 'none' }}>
            Xem thêm tại Cửa hàng →
          </Link>
        </div>

        {loading ? (
          <ProductListSkeleton count={10} />
        ) : saleProducts.length === 0 ? (
          <div
            style={{
              padding: '48px 20px',
              textAlign: 'center',
              borderRadius: '16px',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
              color: 'var(--text-secondary)',
            }}
          >
            Hiện chưa có sản phẩm giảm giá nào. Bạn có thể áp dụng các mã voucher phía trên cho toàn bộ cửa hàng!
          </div>
        ) : (
          <div className="uc-deals-grid-5">
            {saleProducts.map((prod) => (
              <ProductCard key={prod._id || prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      <style>{`
        .uc-deals-grid-5 {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 16px;
        }
        @media (max-width: 1279px) {
          .uc-deals-grid-5 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        @media (max-width: 1023px) {
          .uc-deals-grid-5 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 639px) {
          .uc-deals-grid-5 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        }
      `}</style>
    </div>
  );
};

export default Deals;
