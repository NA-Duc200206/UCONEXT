import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import AdminNav from '../components/AdminNav';
import { formatVND, formatOrderStatus } from '../utils/formatters';
import { ResponsiveContainer, ComposedChart, AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { DollarSign, ShoppingCart, Users, Package, ArrowRight, Eye, LayoutDashboard } from 'lucide-react';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [activeMainChart, setActiveMainChart] = useState('composed');
  const [data, setData] = useState({
    stats: { totalRevenue: 0, totalUsers: 0, totalOrders: 0, statusCounts: {} },
    bestSellers: [],
    recentOrders: [],
    salesOverTime: []
  });

  // Access control
  useEffect(() => {
    if (!isAdmin) {
      showToast('Bạn không có quyền truy cập trang này.', 'error');
      navigate('/');
      return;
    }

    const loadDashboardStats = async () => {
      try {
        const res = await api.analytics.getDashboardStats();
        setData(res);
      } catch (err) {
        showToast(err.message || 'Không thể tải dữ liệu báo cáo.', 'error');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardStats();
  }, [isAdmin, navigate, showToast]);

  if (loading) {
    return (
      <div className="admin-page-container">
        <DashboardSkeleton />
      </div>
    );
  }

  const composedData = data.salesOverTime?.map(item => {
    const revenue = parseFloat(item.revenue);
    const orders = parseInt(item.ordersCount);
    return {
      name: item.month,
      Revenue: revenue,
      Orders: orders,
      AOV: orders > 0 ? Math.round(revenue / orders) : 0
    };
  }) || [];

  const statusData = [
    { name: 'Chờ xác nhận', value: data.stats?.statusCounts?.pending || 0, color: '#f59e0b' },
    { name: 'Đã xác nhận', value: data.stats?.statusCounts?.confirmed || 0, color: '#3b82f6' },
    { name: 'Đang đóng gói', value: data.stats?.statusCounts?.packaging || 0, color: '#6366f1' },
    { name: 'Đang giao', value: data.stats?.statusCounts?.shipping || 0, color: '#0ea5e9' },
    { name: 'Đã giao', value: data.stats?.statusCounts?.delivered || 0, color: '#10b981' },
    { name: 'Hoàn tất', value: data.stats?.statusCounts?.completed || 0, color: '#2454F4' },
    { name: 'Đã hủy', value: data.stats?.statusCounts?.cancelled || 0, color: '#ef4444' },
    { name: 'Yêu cầu hoàn', value: data.stats?.statusCounts?.refund_requested || 0, color: '#f97316' },
    { name: 'Đã hoàn tiền', value: data.stats?.statusCounts?.refund_completed || 0, color: '#64748b' }
  ].filter(item => item.value > 0);

  const bestSellersData = data.bestSellers?.map(item => ({
    name: item.product?.name ? (item.product.name.length > 15 ? item.product.name.slice(0, 15) + '...' : item.product.name) : 'Sản phẩm',
    Revenue: parseFloat(item.revenue),
    Units: parseInt(item.totalSold)
  })) || [];

  const statCards = [
    { title: 'Tổng doanh thu', value: formatVND(data.stats?.totalRevenue), icon: <DollarSign size={20} strokeWidth={1.75} /> },
    { title: 'Tổng đơn hàng', value: data.stats?.totalOrders, icon: <ShoppingCart size={20} strokeWidth={1.75} /> },
    { title: 'Khách hàng đăng ký', value: data.stats?.totalUsers, icon: <Users size={20} strokeWidth={1.75} /> },
    { title: 'Đơn chờ xác nhận', value: data.stats?.statusCounts?.pending || 0, icon: <Package size={20} strokeWidth={1.75} /> }
  ];

  return (
    <div className="admin-page-container">
      <AdminNav />
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 style={{ fontSize: '32px', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="ui-icon-box-lg"><LayoutDashboard size={20} strokeWidth={1.75} /></span> Tổng quan quản trị
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Xin chào quản trị viên, {user?.name}</p>
        </div>
      </div>

      {/* Key Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        {statCards.map((card, idx) => (
          <div key={idx} className="admin-surface" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px' }}>
            <div>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>{card.title}</span>
              <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)' }}>{card.value}</span>
            </div>
            <div className="ui-icon-box-lg">
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Main Sales Performance Chart */}
      <div className="admin-surface" style={{ padding: '24px', minHeight: '450px', display: 'flex', flexDirection: 'column', marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>Phân tích doanh thu và giao dịch</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Tổng quan doanh thu, số lượng đơn và giá trị trung bình đơn hàng (AOV) theo tháng</p>
          </div>
          <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-elevated)', padding: '4px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
            {[
              { id: 'composed', label: 'Tổng hợp' },
              { id: 'revenue', label: 'Doanh thu' },
              { id: 'orders', label: 'Số đơn' }
            ].map((type) => (
              <button
                key={type.id}
                onClick={() => setActiveMainChart(type.id)}
                style={{
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '600',
                  borderRadius: '6px',
                  border: 'none',
                  background: activeMainChart === type.id ? 'var(--brand)' : 'transparent',
                  color: activeMainChart === type.id ? '#ffffff' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'var(--transition-fast)'
                }}
              >
                {type.label}
              </button>
            ))}
          </div>
        </div>
        
        <div style={{ flex: 1, minHeight: '320px' }}>
          {composedData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              {activeMainChart === 'composed' ? (
                <ComposedChart data={composedData} margin={{ top: 10, right: -5, left: -5, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis yAxisId="left" stroke="var(--text-muted)" fontSize={11} tickFormatter={(val) => `${val/1000000}M`} />
                  <YAxis yAxisId="right" orientation="right" stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip
                    contentStyle={{ background: 'var(--toast-bg)', border: '1px solid var(--glass-border)', borderRadius: '10px' }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 'bold' }}
                    formatter={(value, name) => {
                      if (name === 'Doanh thu') return [formatVND(value), 'Doanh thu'];
                      if (name === 'Giá trị TB/đơn') return [formatVND(value), 'Giá trị TB/đơn'];
                      return [value, name];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Area yAxisId="left" type="monotone" name="Doanh thu" dataKey="Revenue" stroke="var(--color-primary)" fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} />
                  <Bar yAxisId="right" name="Số đơn hàng" dataKey="Orders" barSize={20} fill="var(--color-secondary)" radius={[4, 4, 0, 0]} opacity={0.6} />
                  <Line yAxisId="left" type="monotone" name="Giá trị TB/đơn" dataKey="AOV" stroke="var(--color-accent)" strokeWidth={2.5} activeDot={{ r: 6 }} />
                </ComposedChart>
              ) : activeMainChart === 'revenue' ? (
                <AreaChart data={composedData} margin={{ top: 10, right: -5, left: -5, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenueOnly" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickFormatter={(val) => `${val/1000000}M`} />
                  <Tooltip
                    contentStyle={{ background: 'var(--toast-bg)', border: '1px solid var(--glass-border)', borderRadius: '10px' }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 'bold' }}
                    formatter={(value) => [formatVND(value), 'Doanh thu']}
                  />
                  <Area type="monotone" dataKey="Revenue" stroke="var(--color-accent)" fillOpacity={1} fill="url(#colorRevenueOnly)" strokeWidth={2.5} />
                </AreaChart>
              ) : (
                <LineChart data={composedData} margin={{ top: 10, right: -5, left: -5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip
                    contentStyle={{ background: 'var(--toast-bg)', border: '1px solid var(--glass-border)', borderRadius: '10px' }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 'bold' }}
                  />
                  <Line type="monotone" name="Số đơn hàng" dataKey="Orders" stroke="var(--color-primary)" strokeWidth={2.5} activeDot={{ r: 6 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          ) : (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              Chưa có dữ liệu giao dịch.
            </div>
          )}
        </div>
      </div>

      {/* Auxiliary Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '30px', marginBottom: '40px' }}>
        
        {/* Order Status Distribution (Donut Chart) */}
        <div className="admin-surface" style={{ padding: '24px', height: '400px', display: 'flex', flexDirection: 'column' }}>
          <div>
            <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>Tỷ lệ trạng thái đơn hàng</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Phân bổ trạng thái giao dịch trên toàn cửa hàng</p>
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '260px', position: 'relative' }}>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: 'var(--toast-bg)', border: '1px solid var(--glass-border)', borderRadius: '10px' }}
                    labelStyle={{ color: 'var(--text-primary)', fontWeight: 'bold' }}
                    formatter={(value) => [value, 'Đơn hàng']}
                  />
                  <Legend 
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    iconSize={10}
                    iconType="circle"
                    wrapperStyle={{ fontSize: '12px', right: 0 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Chưa có dữ liệu trạng thái.
              </div>
            )}
          </div>
        </div>

        {/* Best Sellers (Bar Chart) */}
        <div className="admin-surface" style={{ padding: '24px', height: '400px', display: 'flex', flexDirection: 'column' }}>
          <div>
            <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>Sản phẩm bán chạy nhất</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>So sánh doanh thu của 5 sản phẩm bán chạy hàng đầu</p>
          </div>
          <div style={{ flex: 1, minHeight: '260px', paddingTop: '20px' }}>
            {bestSellersData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bestSellersData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-border)" horizontal={false} />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={11} tickFormatter={(val) => `${val/1000000}M`} />
                  <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} width={80} />
                  <Tooltip
                    contentStyle={{ background: 'var(--toast-bg)', border: '1px solid var(--glass-border)', borderRadius: '10px' }}
                    formatter={(value, name) => {
                      if (name === 'Doanh thu') return [formatVND(value), 'Doanh thu'];
                      return [value, name];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar name="Doanh thu" dataKey="Revenue" fill="var(--color-accent)" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Chưa có dữ liệu sản phẩm bán chạy.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders List */}
      <div className="admin-surface" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '18px', color: 'var(--text-primary)' }}>Đơn hàng gần đây</h3>
          <Link to="/admin/orders" style={{ display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none', color: 'var(--brand)', fontSize: '13px', fontWeight: '600' }}>
            Xem tất cả <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '12px 8px' }}>Mã đơn</th>
                <th style={{ padding: '12px 8px' }}>Khách hàng</th>
                <th style={{ padding: '12px 8px' }}>Tổng tiền</th>
                <th style={{ padding: '12px 8px' }}>Thanh toán</th>
                <th style={{ padding: '12px 8px' }}>Trạng thái</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders?.map(order => (
                <tr key={order.id} style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-primary)' }}>
                  <td style={{ padding: '16px 8px', fontWeight: '700' }}>#{String(order.id || order._id).slice(-6)}</td>
                  <td style={{ padding: '16px 8px' }} aria-label={order.user?.name || order.user?.email || 'Khách hàng'}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span>{order.user?.name}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{order.user?.email}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px 8px', fontWeight: '600' }}>{formatVND(order.totalAmount)}</td>
                  <td style={{ padding: '16px 8px' }}>
                    <span className={`badge ${order.paymentStatus === 'paid' ? 'badge-success' : 'badge-warning'}`}>
                      {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                    </span>
                  </td>
                  <td style={{ padding: '16px 8px' }}>
                    <span className={`badge ${
                      order.status === 'pending' || order.status === 'refund_requested' ? 'badge-warning' :
                      order.status === 'delivered' || order.status === 'completed' ? 'badge-success' :
                      order.status === 'cancelled' || order.status === 'refund_completed' ? 'badge-error' :
                      'badge-primary'
                    }`}>
                      {formatOrderStatus(order.status)}
                    </span>
                  </td>
                  <td style={{ padding: '16px 8px', textAlign: 'right' }}>
                    <Link to="/admin/orders" className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '12px', borderRadius: '6px' }} title="Xem chi tiết" aria-label={`Xem đơn hàng ${String(order.id || order._id).slice(-6)}`}>
                      <Eye size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default AdminDashboard;
