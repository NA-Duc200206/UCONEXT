import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import VoucherCard from '../VoucherCard';

const VouchersTab = ({ updateUser }) => {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    let active = true;
    api.auth
      .getVouchers()
      .then((res) => {
        if (active) setVouchers(res?.vouchers || []);
      })
      .catch(() => {
        if (active) setVouchers([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRemove = async (coupon) => {
    const cid = String(coupon._id || coupon.id);
    setRemovingId(cid);
    try {
      const res = await api.auth.removeVoucher(cid);
      setVouchers((prev) => prev.filter((v) => String(v._id || v.id) !== cid));
      if (res?.savedCoupons) updateUser({ savedCoupons: res.savedCoupons });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="ac-card">
      <div className="ac-card-head">
        <div>
          <h2 className="ac-card-title">Kho voucher của tôi</h2>
          <p className="ac-card-sub">Các mã giảm giá đã lưu để áp dụng nhanh tại giỏ hàng.</p>
        </div>
        <Link to="/deals" className="ac-secondary-btn" style={{ textDecoration: 'none' }}>
          <span>Săn thêm ưu đãi</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {loading ? (
        <div style={{ padding: '24px 0', color: 'var(--text-muted)', fontSize: '13.5px' }}>
          Đang tải kho voucher...
        </div>
      ) : vouchers.length === 0 ? (
        <div className="ac-empty">
          <Ticket size={28} color="var(--text-muted)" />
          <p>Bạn chưa lưu mã giảm giá nào.</p>
          <Link to="/deals" className="ac-primary-btn" style={{ textDecoration: 'none' }}>
            Khám phá kho ưu đãi
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px' }}>
          {vouchers.map((cp) => {
            const cid = String(cp._id || cp.id);
            const disabledReason =
              cp.status === 'expired'
                ? 'Đã hết hạn'
                : cp.status === 'exhausted'
                  ? 'Đã hết lượt dùng'
                  : '';
            return (
              <VoucherCard
                key={cid}
                coupon={cp}
                isSaved
                saving={removingId === cid}
                onSave={handleRemove}
                onRemove={handleRemove}
                disabledReason={disabledReason}
              />
            );
          })}
        </div>
      )}
    </section>
  );
};

export default VouchersTab;
