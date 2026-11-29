import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Check,
  Minus,
  AlertCircle,
  Loader2,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../services/api';

const AIProductInsights = ({ productId, productName, reviewCount = 0 }) => {
  const [insights, setInsights] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  // Reset local state when navigating to a different product — NEVER auto-fetch on mount
  useEffect(() => {
    setInsights(null);
    setErrorMsg('');
    setLoading(false);
    setVisible(false);
  }, [productId]);

  // Hide completely when fewer than 2 real reviews exist
  if (!productId || Number(reviewCount) < 2) {
    return null;
  }

  const handleToggleSummary = async () => {
    if (visible && insights) {
      setVisible(false);
      return;
    }
    if (insights) {
      setVisible(true);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.ai.getProductSummary(productId);
      setInsights(res);
      setVisible(true);
    } catch (err) {
      setErrorMsg(err.message || 'Không thể tóm tắt đánh giá vào lúc này. Vui lòng thử lại.');
      setVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = (question) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('uconext:open-ai-chat', {
        detail: { prompt: question },
      })
    );
  };

  return (
    <div style={{ marginBottom: visible ? '18px' : '0' }}>
      <button
        type="button"
        onClick={handleToggleSummary}
        disabled={loading}
        aria-expanded={visible}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          height: '36px',
          padding: '0 14px',
          borderRadius: '10px',
          border: '1px solid rgba(36, 84, 244, 0.28)',
          background: visible ? 'rgba(36, 84, 244, 0.12)' : 'var(--bg-secondary)',
          color: '#2454F4',
          fontSize: '13px',
          fontWeight: 700,
          cursor: loading ? 'wait' : 'pointer',
          transition: 'all 0.16s ease',
        }}
      >
        {loading ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
        <span>
          {loading
            ? 'Đang tóm tắt...'
            : visible
              ? 'Ẩn tóm tắt AI'
              : 'Tóm tắt đánh giá bằng AI'}
        </span>
      </button>

      {visible && errorMsg && (
        <div
          role="alert"
          style={{
            marginTop: '12px',
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            background: 'rgba(245, 158, 11, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '13px',
            color: 'var(--text-primary)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={15} color="#f59e0b" />
            <span>{errorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setVisible(false);
            }}
            aria-label="Đóng thông báo"
            style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {visible && insights && !errorMsg && (
        <section
          aria-label={`Tóm tắt AI cho ${productName || 'sản phẩm'}`}
          style={{
            marginTop: '12px',
            padding: '18px 20px',
            borderRadius: '14px',
            border: '1px solid var(--glass-border)',
            background: 'var(--bg-secondary)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#2454F4',
                    background: 'rgba(36, 84, 244, 0.1)',
                    padding: '2px 8px',
                    borderRadius: '6px',
                  }}
                >
                  Tóm tắt AI
                </span>
                {insights.reviewCount > 0 && (
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {insights.sentimentScore}% tích cực · từ {insights.reviewCount} đánh giá
                  </span>
                )}
              </div>
              <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {insights.headline}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setVisible(false)}
              aria-label="Đóng tóm tắt AI"
              style={{
                border: '1px solid var(--glass-border)',
                background: 'var(--bg-primary)',
                color: 'var(--text-secondary)',
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              paddingTop: '10px',
              borderTop: '1px solid var(--glass-border)',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, color: '#10b981', marginBottom: '6px' }}>
                <Check size={13} />
                <span>Điểm nổi bật</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {(insights.pros || []).map((pro, i) => (
                  <li key={i}>{pro}</li>
                ))}
              </ul>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 700, color: '#f59e0b', marginBottom: '6px' }}>
                <Minus size={13} />
                <span>Điểm cần lưu ý</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                {(insights.cons || []).map((con, i) => (
                  <li key={i}>{con}</li>
                ))}
              </ul>
            </div>
          </div>

          {(insights.verdict || insights.bestFor) && (
            <div
              style={{
                marginTop: '12px',
                paddingTop: '10px',
                borderTop: '1px solid var(--glass-border)',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {insights.bestFor && (
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>Phù hợp với:</strong> {insights.bestFor}
                </div>
              )}
              {insights.verdict && (
                <div>
                  <strong style={{ color: 'var(--text-primary)' }}>Nhận định chung:</strong> {insights.verdict}
                </div>
              )}
            </div>
          )}

          {Array.isArray(insights.suggestedQuestions) && insights.suggestedQuestions.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', marginTop: '12px' }}>
              {insights.suggestedQuestions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAskAI(q)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <span>{q}</span>
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default AIProductInsights;
