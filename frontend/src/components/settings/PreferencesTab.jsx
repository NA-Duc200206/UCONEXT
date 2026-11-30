import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import { formatVND, translateCategoryName, getSafeImageUrl, handleImageError } from '../../utils/formatters';

const PreferencesTab = ({ user, updateUser }) => {
  const { isDark, toggleTheme } = useTheme();
  const [categories, setCategories] = useState([]);
  const [selected, setSelected] = useState(() =>
    (user?.preferredCategories || []).map((id) => String(id?._id || id))
  );
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.categories.getAll(), api.auth.getRecentlyViewed()]).then(
      ([catRes, recRes]) => {
        if (!active) return;
        if (catRes.status === 'fulfilled') setCategories(catRes.value?.categories || []);
        if (recRes.status === 'fulfilled') setRecentlyViewed(recRes.value?.products || []);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const toggleCat = (cid) => {
    setSavedNotice(false);
    setSelected((prev) => {
      if (prev.includes(cid)) return prev.filter((id) => id !== cid);
      if (prev.length >= 5) return prev;
      return [...prev, cid];
    });
  };

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      const res = await api.auth.updatePreferences(selected);
      if (res?.user) updateUser(res.user);
      else updateUser({ preferredCategories: selected });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleClearRecent = async () => {
    await api.auth.clearRecentlyViewed();
    setRecentlyViewed([]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <section className="ac-card">
        <div className="ac-card-head">
          <div>
            <h2 className="ac-card-title">Sở thích mua sắm</h2>
            <p className="ac-card-sub">Chọn tối đa 5 danh mục yêu thích để cá nhân hóa gợi ý trên Trang chủ và Trợ lý AI.</p>
          </div>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#2454F4' }}>
            {selected.length} / 5 đã chọn
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {categories.map((cat) => {
            const cid = String(cat._id || cat.id);
            const active = selected.includes(cid);
            return (
              <button
                key={cid}
                type="button"
                onClick={() => toggleCat(cid)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? '#2454F4' : 'var(--glass-border)'}`,
                  background: active ? '#2454F4' : 'var(--bg-secondary)',
                  color: active ? '#ffffff' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {translateCategoryName(cat.name)}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          {savedNotice ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#10b981' }}>
              <CheckCircle2 size={15} /> Đã lưu sở thích mua sắm!
            </span>
          ) : (
            <span />
          )}
          <button type="button" onClick={handleSavePrefs} disabled={saving} className="ac-primary-btn">
            {saving ? 'Đang lưu...' : 'Lưu sở thích'}
          </button>
        </div>
      </section>

      <section className="ac-card">
        <div className="ac-card-head">
          <div>
            <h2 className="ac-card-title">Giao diện hiển thị</h2>
            <p className="ac-card-sub">Chuyển đổi giữa chế độ Sáng và Tối cho toàn bộ cửa hàng.</p>
          </div>
          <button type="button" onClick={toggleTheme} className="ac-secondary-btn">
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            <span>{isDark ? 'Chuyển sang Sáng' : 'Chuyển sang Tối'}</span>
          </button>
        </div>
      </section>

      <section className="ac-card">
        <div className="ac-card-head">
          <div>
            <h2 className="ac-card-title">Sản phẩm đã xem gần đây</h2>
            <p className="ac-card-sub">Đồng bộ trên tài khoản để bạn dễ dàng quay lại xem tiếp.</p>
          </div>
          {recentlyViewed.length > 0 && (
            <button type="button" onClick={handleClearRecent} className="ac-mini-btn danger">
              <Trash2 size={13} /> Xóa lịch sử
            </button>
          )}
        </div>

        {recentlyViewed.length === 0 ? (
          <div className="ac-empty">
            <p>Chưa có lịch sử sản phẩm đã xem.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '10px' }}>
            {recentlyViewed.map((item) => (
              <Link
                key={item._id || item.id}
                to={`/product/${item._id || item.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  borderRadius: '12px',
                  border: '1px solid var(--glass-border)',
                  background: 'var(--bg-secondary)',
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <img
                  src={getSafeImageUrl(item.image)}
                  alt={item.name}
                  onError={handleImageError}
                  style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.name}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#2454F4' }}>
                    {formatVND(item.price)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default PreferencesTab;
