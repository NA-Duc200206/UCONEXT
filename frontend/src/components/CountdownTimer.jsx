import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

function calcRemaining(endDate) {
  const target = new Date(endDate).getTime();
  if (Number.isNaN(target)) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = Math.max(0, target - Date.now());
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { expired: false, days, hours, minutes, seconds };
}

const pad = (n) => String(n).padStart(2, '0');

const CountdownTimer = ({ endDate, onExpire, compact = false, label = 'Kết thúc sau' }) => {
  const [timeLeft, setTimeLeft] = useState(() => calcRemaining(endDate));

  useEffect(() => {
    setTimeLeft(calcRemaining(endDate));
    const timer = setInterval(() => {
      const next = calcRemaining(endDate);
      setTimeLeft(next);
      if (next.expired) {
        clearInterval(timer);
        if (typeof onExpire === 'function') onExpire();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [endDate, onExpire]);

  if (timeLeft.expired) {
    return (
      <span
        style={{
          fontSize: '12px',
          fontWeight: 600,
          color: 'var(--text-muted)',
        }}
      >
        Đã kết thúc
      </span>
    );
  }

  const boxStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: compact ? '24px' : '28px',
    height: compact ? '22px' : '26px',
    padding: '0 5px',
    borderRadius: '6px',
    background: 'var(--bg-elevated)',
    border: '1px solid var(--glass-border)',
    color: 'var(--text-primary)',
    fontSize: compact ? '11.5px' : '12.5px',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        flexWrap: 'wrap',
      }}
      aria-label="Đồng hồ đếm ngược khuyến mại"
    >
      {label && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: compact ? '11.5px' : '12.5px',
            fontWeight: 600,
            color: 'var(--text-secondary)',
          }}
        >
          <Clock size={compact ? 12 : 14} />
          <span>{label}</span>
        </span>
      )}
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        {timeLeft.days > 0 && (
          <>
            <span style={boxStyle}>{timeLeft.days}N</span>
            <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>:</span>
          </>
        )}
        <span style={boxStyle}>{pad(timeLeft.hours)}</span>
        <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>:</span>
        <span style={boxStyle}>{pad(timeLeft.minutes)}</span>
        <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>:</span>
        <span style={boxStyle}>{pad(timeLeft.seconds)}</span>
      </div>
    </div>
  );
};

export default CountdownTimer;
