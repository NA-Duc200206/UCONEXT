import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  User,
  MapPin,
  Ticket,
  MessageSquare,
  LifeBuoy,
  SlidersHorizontal,
  Lock,
  Package,
  Heart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProfileTab from '../components/settings/ProfileTab';
import AddressesTab from '../components/settings/AddressesTab';
import VouchersTab from '../components/settings/VouchersTab';
import ReviewsTab from '../components/settings/ReviewsTab';
import SupportTicketsTab from '../components/settings/SupportTicketsTab';
import PreferencesTab from '../components/settings/PreferencesTab';
import SecurityTab from '../components/settings/SecurityTab';
import { getSafeImageUrl, handleImageError } from '../utils/formatters';

const TABS = [
  { id: 'profile', label: 'Hồ sơ cá nhân', icon: User },
  { id: 'addresses', label: 'Sổ địa chỉ', icon: MapPin },
  { id: 'vouchers', label: 'Kho voucher', icon: Ticket },
  { id: 'reviews', label: 'Đánh giá của tôi', icon: MessageSquare },
  { id: 'support', label: 'Phiếu hỗ trợ', icon: LifeBuoy },
  { id: 'preferences', label: 'Sở thích và Giao diện', icon: SlidersHorizontal },
  { id: 'security', label: 'Bảo mật', icon: Lock },
];

const Settings = () => {
  const { user, updateUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = (searchParams.get('tab') || 'profile').toLowerCase();
  const activeTab = TABS.some((t) => t.id === rawTab) ? rawTab : 'profile';

  const selectTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'profile') next.delete('tab');
    else next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  return (
    <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '28px 24px 72px' }}>
      <div style={{ marginBottom: '22px' }}>
        <h1 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
          Tài khoản của tôi
        </h1>
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-secondary)' }}>
          Quản lý hồ sơ cá nhân, sổ địa chỉ, kho voucher, đánh giá và yêu cầu hỗ trợ tại một nơi.
        </p>
      </div>

      <div className="ac-layout">
        {/* Left Navigation Sidebar */}
        <aside className="ac-sidebar" aria-label="Điều hướng tài khoản">
          <div className="ac-user-summary">
            <div className="ac-avatar-sm">
              {user?.avatar ? (
                <img
                  src={getSafeImageUrl(user.avatar)}
                  alt={user?.name || 'Người dùng'}
                  onError={handleImageError}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                (user?.name || 'U').charAt(0).toUpperCase()
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'Khách hàng'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email}
              </div>
            </div>
          </div>

          <nav className="ac-tab-list" role="tablist">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(tab.id)}
                  className={`ac-tab-btn ${isActive ? 'is-active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="ac-quick-links">
            <Link to="/orders" className="ac-tab-btn" style={{ textDecoration: 'none' }}>
              <Package size={16} />
              <span>Đơn hàng của tôi</span>
            </Link>
            <Link to="/wishlist" className="ac-tab-btn" style={{ textDecoration: 'none' }}>
              <Heart size={16} />
              <span>Sản phẩm yêu thích</span>
            </Link>
          </div>
        </aside>

        {/* Right Active Tab Panel */}
        <div role="tabpanel" style={{ minWidth: 0 }}>
          {activeTab === 'profile' && <ProfileTab user={user} updateUser={updateUser} />}
          {activeTab === 'addresses' && <AddressesTab user={user} updateUser={updateUser} />}
          {activeTab === 'vouchers' && <VouchersTab updateUser={updateUser} />}
          {activeTab === 'reviews' && <ReviewsTab />}
          {activeTab === 'support' && <SupportTicketsTab />}
          {activeTab === 'preferences' && <PreferencesTab user={user} updateUser={updateUser} />}
          {activeTab === 'security' && <SecurityTab user={user} />}
        </div>
      </div>

      <style>{`
        .ac-layout {
          display: grid;
          grid-template-columns: 270px minmax(0, 1fr);
          gap: 24px;
          align-items: start;
        }
        .ac-sidebar {
          padding: 16px;
          border-radius: 18px;
          background: var(--glass-bg);
          border: 1px solid var(--glass-border);
          position: sticky;
          top: 86px;
        }
        .ac-user-summary {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 14px;
          margin-bottom: 12px;
          border-bottom: 1px solid var(--glass-border);
        }
        .ac-avatar-sm {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          overflow: hidden;
          background: #2454F4;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          flex-shrink: 0;
        }
        .ac-tab-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .ac-quick-links {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid var(--glass-border);
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .ac-tab-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          text-align: left;
          white-space: nowrap;
          transition: background-color 0.15s ease, color 0.15s ease;
        }
        .ac-tab-btn:hover {
          background: var(--bg-secondary);
          color: var(--text-primary);
        }
        .ac-tab-btn.is-active {
          background: rgba(36, 84, 244, 0.12);
          color: #2454F4;
          font-weight: 700;
        }
        .ac-card {
          padding: 24px;
          border-radius: 18px;
          background: var(--glass-bg);
          border: 1px solid var(--glass-border);
        }
        .ac-card-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }
        .ac-card-title {
          margin: 0 0 4px;
          font-size: 18px;
          font-weight: 800;
          color: var(--text-primary);
        }
        .ac-card-sub {
          margin: 0;
          font-size: 13.5px;
          color: var(--text-secondary);
        }
        .ac-provider-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          color: #10b981;
          background: rgba(16, 185, 129, 0.12);
          border: 1px solid rgba(16, 185, 129, 0.25);
        }
        .ac-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .ac-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 700;
          color: var(--text-secondary);
          margin-bottom: 6px;
        }
        .ac-input {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 13.5px;
        }
        .ac-primary-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 16px;
          border-radius: 10px;
          border: none;
          background: #2454F4;
          color: #ffffff;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
        }
        .ac-secondary-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 38px;
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        }
        .ac-mini-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 5px 10px;
          border-radius: 8px;
          border: 1px solid var(--glass-border);
          background: var(--bg-primary);
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .ac-mini-btn.danger {
          color: #ef4444;
          border-color: rgba(239, 68, 68, 0.25);
        }
        .ac-alert {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 14px;
        }
        .ac-alert.success {
          background: rgba(16, 185, 129, 0.12);
          color: #10b981;
          border: 1px solid rgba(16, 185, 129, 0.28);
        }
        .ac-alert.error {
          background: rgba(239, 68, 68, 0.12);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.28);
        }
        .ac-empty {
          text-align: center;
          padding: 36px 16px;
          color: var(--text-secondary);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }
        @media (max-width: 900px) {
          .ac-layout { grid-template-columns: 1fr; }
          .ac-sidebar { position: static; }
          .ac-tab-list {
            flex-direction: row;
            overflow-x: auto;
            scrollbar-width: none;
          }
          .ac-tab-btn { width: auto; }
          .ac-quick-links { display: none; }
          .ac-form-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
};

export default Settings;
