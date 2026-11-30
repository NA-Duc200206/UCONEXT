import React, { useState } from 'react';
import { Ticket, Check, Copy, Bookmark, BookmarkCheck } from 'lucide-react';
import { formatVND, formatShortDate } from '../utils/formatters';

const VoucherCard = ({
  coupon,
  isSaved = false,
  saving = false,
  onSave,
  onRemove,
  onApply,
  disabledReason = '',
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);

  if (!coupon) return null;

  const discountLabel =
    coupon.discountType === 'percentage'
      ? `Giảm ${coupon.discountValue}%`
      : `Giảm ${formatVND(coupon.discountValue)}`;

  const conditionParts = [];
  if (coupon.minOrderAmount > 0) {
    conditionParts.push(`Đơn tối thiểu ${formatVND(coupon.minOrderAmount)}`);
  } else {
    conditionParts.push('Áp dụng mọi đơn hàng');
  }
  if (coupon.discountType === 'percentage' && coupon.maxDiscountAmount) {
    conditionParts.push(`Tối đa ${formatVND(coupon.maxDiscountAmount)}`);
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        borderRadius: '12px',
        background: 'var(--bg-secondary)',
        border: '1px solid var(--glass-border)',
        overflow: 'hidden',
        opacity: disabledReason ? 0.65 : 1,
        transition: 'border-color 0.2s ease',
      }}
    >
      <div
        style={{
          width: compact ? '60px' : '74px',
          background: 'var(--bg-elevated)',
          borderRight: '1px dashed var(--glass-border)',
          color: 'var(--text-secondary)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '10px 6px',
          gap: '4px',
          flexShrink: 0,
          textAlign: 'center',
        }}
      >
        <Ticket size={compact ? 16 : 18} strokeWidth={1.6} />
        <span style={{ fontSize: '9.5px', fontWeight: 600, letterSpacing: '0.06em' }}>
          VOUCHER
        </span>
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          padding: compact ? '10px 12px' : '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '6px',
        }}
      >
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: compact ? '13.5px' : '14.5px',
                fontWeight: 700,
                color: 'var(--text-primary)',
              }}
            >
              {discountLabel}
            </span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                fontFamily: 'monospace',
                color: 'var(--text-primary)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--glass-border)',
                padding: '2px 7px',
                borderRadius: '6px',
              }}
            >
              {coupon.code}
            </span>
          </div>
          <p
            style={{
              margin: '3px 0 0',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              lineHeight: 1.4,
            }}
          >
            {coupon.description || conditionParts.join(' · ')}
          </p>
          {coupon.description && (
            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: 'var(--text-muted)' }}>
              {conditionParts.join(' · ')}
            </p>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginTop: '4px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            {disabledReason
              ? disabledReason
              : coupon.endDate
                ? `HSD: ${formatShortDate(coupon.endDate)}`
                : 'Đang hiệu lực'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {onApply ? (
              <button
                type="button"
                disabled={Boolean(disabledReason)}
                onClick={() => onApply(coupon.code)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '8px',
                  border: 'none',
                  background: disabledReason ? 'var(--bg-secondary)' : '#2454F4',
                  color: disabledReason ? 'var(--text-muted)' : '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: disabledReason ? 'not-allowed' : 'pointer',
                }}
              >
                Áp dụng
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 9px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {copied ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>

                {onSave && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => (isSaved && onRemove ? onRemove(coupon) : onSave(coupon))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '5px 10px',
                      borderRadius: '8px',
                      border: isSaved ? '1px solid rgba(16, 185, 129, 0.35)' : 'none',
                      background: isSaved ? 'rgba(16, 185, 129, 0.12)' : '#2454F4',
                      color: isSaved ? '#10b981' : '#ffffff',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: saving ? 'wait' : 'pointer',
                    }}
                  >
                    {isSaved ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                    <span>{isSaved ? 'Đã lưu' : 'Lưu mã'}</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoucherCard;
