import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Users, Search } from 'lucide-react';
import AdminNav from '../components/AdminNav';

const AdminUsers = () => {
  const { user: currentUser, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [pendingSelfRole, setPendingSelfRole] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.auth.getAllUsers();
      setUsers(res.users || []);
    } catch (err) {
      showToast(err.message || 'Không thể tải danh sách người dùng.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!isAdmin) {
      showToast('Bạn không có quyền quản trị để truy cập trang này.', 'error');
      navigate('/');
      return;
    }
    loadUsers();
  }, [isAdmin, loadUsers, navigate, showToast]);

  const executeRoleChange = async (userId, newRole) => {
    try {
      await api.auth.updateUserRole(userId, newRole);
      showToast('Đã cập nhật vai trò người dùng thành công!', 'success');
      setPendingSelfRole(null);
      loadUsers();
    } catch (err) {
      showToast(err.message || 'Không thể cập nhật vai trò người dùng.', 'error');
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (userId === currentUser?.id || userId === currentUser?._id) {
      setPendingSelfRole({ userId, newRole });
      return;
    }
    await executeRoleChange(userId, newRole);
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadgeStyle = (role) => {
    switch (role) {
      case 'admin':
        return { background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' };
      case 'warehouse':
        return { background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.2)' };
      case 'support':
        return { background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.2)' };
      default:
        return { background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.2)' };
    }
  };

  return (
    <div className="admin-page-container">
      <AdminNav />
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '28px', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span className="ui-icon-box-lg"><Users size={20} strokeWidth={1.75} /></span> Quản lý khách hàng và nhân sự
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              Xem danh sách tài khoản đăng ký, phân quyền vai trò và theo dõi hoạt động ({users.length} người dùng).
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="admin-surface" style={{ padding: '16px 24px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1', minWidth: '260px' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Tìm theo tên khách hàng hoặc email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: '14px'
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Vai trò:</span>
          <select
            aria-label="Lọc người dùng theo vai trò"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid var(--glass-border)',
              background: 'var(--input-bg)',
              color: 'var(--text-primary)',
              fontSize: '13px',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="all">Tất cả vai trò</option>
            <option value="customer">Khách hàng</option>
            <option value="admin">Quản trị viên</option>
            <option value="warehouse">Kho vận</option>
            <option value="support">Chăm sóc KH</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          Đang tải danh sách người dùng...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="admin-surface" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
          <div className="ui-empty-icon">
            <Users size={26} strokeWidth={1.6} />
          </div>
          <p style={{ fontSize: '16px', fontWeight: '500' }}>Không tìm thấy người dùng phù hợp.</p>
        </div>
      ) : (
        <div className="admin-surface" style={{ overflowX: 'auto', padding: '0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', background: 'var(--bg-elevated)' }}>
                <th style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600' }}>Người dùng</th>
                <th style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600' }}>Email</th>
                <th style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600' }}>Vai trò</th>
                <th style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600' }}>Ngày tham gia</th>
                <th style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontWeight: '600', textAlign: 'right' }}>Phân quyền</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const badgeStyle = getRoleBadgeStyle(u.role);
                const isSelf = u.id === currentUser?.id || u._id === currentUser?._id;
                return (
                  <tr key={u.id || u._id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                    <td style={{ padding: '16px 20px' }} aria-label={u.name || u.email || 'Người dùng'}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          background: 'var(--brand)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '700',
                          fontSize: '14px'
                        }}>
                          {(u.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                            {u.name} {isSelf && <span style={{ fontSize: '11px', color: 'var(--brand)', fontWeight: '700' }}>(Bạn)</span>}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Mã: {String(u.id || u._id).slice(-6)}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                      {u.email}
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '100px',
                        fontSize: '12px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        ...badgeStyle
                      }}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '—'}
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                      {pendingSelfRole && (pendingSelfRole.userId === (u.id || u._id)) ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <span style={{ fontSize: '12px', color: '#f59e0b', fontWeight: '600' }}>
                            Đổi quyền của bạn sang "{pendingSelfRole.newRole}"?
                          </span>
                          <button
                            type="button"
                            onClick={() => executeRoleChange(pendingSelfRole.userId, pendingSelfRole.newRole)}
                            style={{ padding: '5px 10px', borderRadius: '6px', border: 'none', background: '#ef4444', color: '#fff', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Xác nhận
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingSelfRole(null)}
                            style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid var(--glass-border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <select
                          aria-label={`Đổi vai trò cho ${u.name || u.email}`}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id || u._id, e.target.value)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid var(--glass-border)',
                            background: 'var(--input-bg)',
                            color: 'var(--text-primary)',
                            fontSize: '12px',
                            cursor: 'pointer',
                            outline: 'none'
                          }}
                        >
                          <option value="customer">Khách hàng</option>
                          <option value="admin">Quản trị viên</option>
                          <option value="warehouse">Kho vận</option>
                          <option value="support">Chăm sóc KH</option>
                        </select>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;

