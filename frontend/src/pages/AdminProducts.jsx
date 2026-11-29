import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, ChevronLeft, ChevronRight, Eye, DollarSign, ShoppingBag, Package, AlertTriangle, Search } from 'lucide-react';
import { formatVND, getSafeImageUrl, handleImageError } from '../utils/formatters';
import AdminNav from '../components/AdminNav';

const AdminProducts = () => {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Metrics states
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    activeOrders: 0,
    lowStockCount: 0,
    totalProducts: 0,
    pendingOrders: 0
  });

  // Selection & filter states
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Pagination states
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal control states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    originalPrice: '',
    saleEndsAt: '',
    stock: '',
    categoryId: '',
    description: '',
    image: '',
    colorsInput: '',
    sizesInput: ''
  });
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      showToast('Đang tải ảnh lên...', 'info');
      const res = await api.media.upload(file);
      setFormData(prev => ({ ...prev, image: res.imageUrl }));
      showToast('Tải ảnh lên thành công!', 'success');
    } catch (err) {
      showToast(err.message || 'Tải ảnh lên thất bại.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, prodRes, statsRes] = await Promise.all([
        api.categories.getAll(),
        api.products.getAll({
          page,
          limit: 10,
          search: searchQuery.trim() || undefined,
          categoryId: categoryFilter || undefined,
        }),
        api.analytics.getDashboardStats(),
      ]);

      setCategories(catRes.categories || []);
      setProducts(prodRes.products || []);
      setTotalPages(prodRes.totalPages || 1);

      setMetrics({
        totalRevenue: statsRes.stats?.totalRevenue || 0,
        activeOrders: statsRes.stats?.totalOrders || 0,
        lowStockCount: statsRes.stats?.lowStockCount ?? 0,
        totalProducts: statsRes.stats?.totalProducts ?? prodRes.totalProducts ?? 0,
        pendingOrders: statsRes.stats?.statusCounts?.pending || 0,
      });

      setSelectedProductIds([]);
    } catch (err) {
      showToast(err.message || 'Không thể tải dữ liệu sản phẩm.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, categoryFilter, showToast]);

  useEffect(() => {
    if (!isAdmin) {
      showToast('Bạn không có quyền truy cập trang này.', 'error');
      navigate('/');
      return;
    }
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [isAdmin, loadData, navigate, showToast]);

  // Row selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedProductIds(products.map(p => p.id));
    } else {
      setSelectedProductIds([]);
    }
  };

  const handleSelectProduct = (id) => {
    if (selectedProductIds.includes(id)) {
      setSelectedProductIds(selectedProductIds.filter(item => item !== id));
    } else {
      setSelectedProductIds([...selectedProductIds, id]);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setModalMode('add');
    const firstCatId = categories.length > 0 ? String(categories[0].id || categories[0]._id) : '';
    setFormData({
      name: '',
      price: '',
      originalPrice: '',
      saleEndsAt: '',
      stock: '',
      categoryId: firstCatId,
      description: '',
      image: '',
      colorsInput: '',
      sizesInput: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setModalMode('edit');
    setEditingId(product.id);
    const rawCat = product.categoryId;
    const resolvedCatId = typeof rawCat === 'object' && rawCat !== null
      ? String(rawCat.id || rawCat._id || '')
      : String(rawCat || product.category?.id || product.category?._id || '');
    const formattedSaleEnd = product.saleEndsAt
      ? new Date(new Date(product.saleEndsAt).getTime() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16)
      : '';
    setFormData({
      name: product.name,
      price: product.price.toString(),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      saleEndsAt: formattedSaleEnd,
      stock: product.stock.toString(),
      categoryId: resolvedCatId,
      description: product.description || '',
      image: product.image || '',
      colorsInput: product.options?.colors?.join(', ') || '',
      sizesInput: product.options?.sizes?.join(', ') || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const parsedPrice = parseFloat(formData.price);
    const parsedOriginal = formData.originalPrice !== '' ? parseFloat(formData.originalPrice) : null;
    if (parsedOriginal !== null && parsedOriginal <= parsedPrice) {
      showToast('Giá gốc phải lớn hơn giá bán hiện tại.', 'error');
      return;
    }

    const colors = formData.colorsInput
      ? formData.colorsInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];
    const sizes = formData.sizesInput
      ? formData.sizesInput.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      name: formData.name,
      price: parsedPrice,
      originalPrice: parsedOriginal,
      saleEndsAt: formData.saleEndsAt ? new Date(formData.saleEndsAt).toISOString() : null,
      stock: parseInt(formData.stock, 10),
      categoryId: formData.categoryId,
      description: formData.description,
      image: formData.image,
      options: { colors, sizes }
    };

    try {
      if (modalMode === 'add') {
        await api.products.create(payload);
        showToast('Đã thêm sản phẩm mới thành công!', 'success');
      } else {
        await api.products.update(editingId, payload);
        showToast('Đã cập nhật sản phẩm thành công!', 'success');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.message || 'Không thể lưu thông tin sản phẩm.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.products.delete(id);
      showToast('Đã xóa sản phẩm thành công!', 'success');
      setConfirmDeleteId(null);
      loadData();
    } catch (err) {
      showToast(err.message || 'Không thể xóa sản phẩm.', 'error');
    }
  };

  return (
    <div className="admin-page-container">
      
      <AdminNav />

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '30px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
            <span className="ui-icon-box-lg"><Package size={20} strokeWidth={1.75} /></span> Kho sản phẩm
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            Quản lý danh mục hàng hóa, giá bán, biến thể và tồn kho ({metrics.totalProducts} sản phẩm đang bán).
          </p>
        </div>
        <button onClick={openAddModal} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Plus size={16} /> Thêm sản phẩm mới
        </button>
      </div>

      {/* Top Section: Row of 3 Metric Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '28px' }}>
        <div className="admin-surface" style={{ padding: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '600' }}>DOANH THU THUẦN</span>
            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
              {formatVND(metrics.totalRevenue)}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Đơn đã thanh toán và chưa hoàn tiền
            </span>
          </div>
          <div className="ui-icon-box-lg">
            <DollarSign size={20} strokeWidth={1.75} />
          </div>
        </div>

        <div className="admin-surface" style={{ padding: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '600' }}>TỔNG ĐƠN HÀNG</span>
            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
              {metrics.activeOrders} đơn
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {metrics.pendingOrders} đơn đang chờ xác nhận
            </span>
          </div>
          <div className="ui-icon-box-lg">
            <ShoppingBag size={20} strokeWidth={1.75} />
          </div>
        </div>

        <div className="admin-surface" style={{ padding: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '600' }}>CẢNH BÁO TỒN KHO THẤP (≤ 10)</span>
            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
              {metrics.lowStockCount} sản phẩm
            </span>
            <span style={{ fontSize: '12px', color: metrics.lowStockCount > 0 ? '#f59e0b' : 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
              <AlertTriangle size={12} /> {metrics.lowStockCount > 0 ? 'Cần nhập thêm hàng vào kho' : 'Tồn kho ổn định'}
            </span>
          </div>
          <div className="ui-icon-box-lg">
            <AlertTriangle size={20} strokeWidth={1.75} color={metrics.lowStockCount > 0 ? 'var(--color-warning)' : 'var(--text-primary)'} />
          </div>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="admin-surface" style={{ padding: '14px 20px', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 260px' }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            type="search"
            aria-label="Tìm sản phẩm trong kho"
            placeholder="Tìm sản phẩm theo tên..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            style={{ width: '100%', background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '14px' }}
          />
        </div>
        <select
          aria-label="Lọc theo danh mục"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--glass-border)',
            background: 'var(--input-bg)',
            color: 'var(--text-primary)',
            fontSize: '13px',
          }}
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id || c._id} value={c.id || c._id}>
              {c.name} ({c.productCount ?? 0})
            </option>
          ))}
        </select>
      </div>

      {/* Bottom Section: Comprehensive Product Inventory Table */}
      <div className="admin-surface" style={{ padding: '28px', borderRadius: '20px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '20px' }}>Danh sách sản phẩm</h2>
        
        {loading ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 0' }}>Đang tải kho sản phẩm...</p>
        ) : products.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 0' }}>Chưa có sản phẩm nào phù hợp.</p>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--glass-border)', color: 'var(--text-secondary)', fontWeight: '600' }}>
                    <th style={{ padding: '16px 12px', width: '40px' }}>
                      <input
                        type="checkbox"
                        aria-label="Chọn tất cả sản phẩm"
                        onChange={handleSelectAll}
                        checked={selectedProductIds.length === products.length && products.length > 0}
                        style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                    </th>
                    <th style={{ padding: '16px 12px' }}>Ảnh</th>
                    <th style={{ padding: '16px 12px' }}>Tên sản phẩm</th>
                    <th style={{ padding: '16px 12px' }}>Danh mục</th>
                    <th style={{ padding: '16px 12px' }}>Giá bán</th>
                    <th style={{ padding: '16px 12px' }}>Tồn kho</th>
                    <th style={{ padding: '16px 12px' }}>Trạng thái</th>
                    <th style={{ padding: '16px 12px', textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(prod => {
                    const isSelected = selectedProductIds.includes(prod.id);
                    
                    // Stock level badge config
                    let statusLabel = 'Còn hàng';
                    let statusBadgeClass = 'badge-success';
                    if (prod.stock === 0) {
                      statusLabel = 'Hết hàng';
                      statusBadgeClass = 'badge-error';
                    } else if (prod.stock <= 10) {
                      statusLabel = 'Sắp hết';
                      statusBadgeClass = 'badge-warning';
                    }

                    return (
                      <tr 
                        key={prod.id} 
                        className={`table-row-hover ${isSelected ? 'row-selected' : ''}`}
                        style={{ 
                          borderBottom: '1px solid var(--glass-border)', 
                          color: 'var(--text-primary)',
                          background: isSelected ? 'rgba(36, 84, 244, 0.08)' : 'none',
                          transition: 'var(--transition-fast)'
                        }}
                      >
                        <td style={{ padding: '14px 12px' }}>
                          <input
                            type="checkbox"
                            aria-label={`Chọn ${prod.name}`}
                            checked={isSelected}
                            onChange={() => handleSelectProduct(prod.id)}
                            style={{ accentColor: 'var(--brand)', width: '16px', height: '16px', cursor: 'pointer' }}
                          />
                        </td>
                        <td style={{ padding: '14px 12px' }}>
                          {/* Circular/Rounded thumbnail */}
                          <img 
                            src={getSafeImageUrl(prod.image)} 
                            onError={handleImageError}
                            alt={prod.name} 
                            style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--glass-border)' }} 
                          />
                        </td>
                        <td style={{ padding: '14px 12px', fontWeight: '600', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {prod.name}
                        </td>
                        <td style={{ padding: '14px 12px' }}>{prod.category?.name || 'Chưa phân loại'}</td>
                        <td style={{ padding: '14px 12px', fontWeight: '700', color: 'var(--brand)' }}>
                          {formatVND(prod.price)}
                        </td>
                        <td style={{ padding: '14px 12px', fontWeight: '600' }}>{prod.stock} chiếc</td>
                        <td style={{ padding: '14px 12px' }}>
                          {/* Color coded native badges */}
                          <span className={`badge ${statusBadgeClass}`} style={{ fontSize: '11px', padding: '4px 10px', fontWeight: '700' }}>
                            {statusLabel}
                          </span>
                        </td>
                        <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                          {confirmDeleteId === prod.id ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => handleDelete(prod.id)}
                                style={{ padding: '6px 10px', borderRadius: '8px', border: 'none', background: '#ef4444', color: '#fff', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                Xác nhận
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--glass-border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'inline-flex', gap: '8px' }}>
                              <Link to={`/product/${prod.id}`} className="btn btn-secondary action-btn-icon" style={{ padding: '8px', borderRadius: '8px' }} title="Xem chi tiết">
                                <Eye size={14} />
                              </Link>
                              <button onClick={() => openEditModal(prod)} className="btn btn-accent action-btn-icon" style={{ padding: '8px', borderRadius: '8px' }} title="Chỉnh sửa">
                                <Pencil size={14} strokeWidth={1.75} />
                              </button>
                              <button onClick={() => setConfirmDeleteId(prod.id)} className="btn btn-danger action-btn-icon" style={{ padding: '8px', borderRadius: '8px' }} title="Xóa">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination controller bar */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Đang xem trang {page} / {totalPages}
                </span>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button 
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="btn btn-secondary"
                    style={{ padding: '8px 14px', opacity: page === 1 ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    <ChevronLeft size={14} /> Trước
                  </button>
                  <button 
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                    className="btn btn-secondary"
                    style={{ padding: '8px 14px', opacity: page === totalPages ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}
                  >
                    Tiếp <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit & Add Product Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="admin-surface-elevated" style={{ maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '32px', position: 'relative' }}>
            <button 
              onClick={() => setIsModalOpen(false)}
              style={{ position: 'absolute', right: '20px', top: '20px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ fontSize: '22px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '24px' }}>
              {modalMode === 'add' ? 'Thêm sản phẩm mới' : 'Chỉnh sửa sản phẩm'}
            </h2>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              <div>
                <label htmlFor="admin-prod-name" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Tên sản phẩm *</label>
                <input
                  id="admin-prod-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="glass-input"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label htmlFor="admin-prod-price" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Giá bán (VNĐ) *</label>
                  <input
                    id="admin-prod-price"
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    className="glass-input"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="admin-prod-stock" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Số lượng tồn kho *</label>
                  <input
                    id="admin-prod-stock"
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleInputChange}
                    className="glass-input"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label htmlFor="admin-prod-orig-price" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Giá gốc trước giảm (VNĐ)</label>
                  <input
                    id="admin-prod-orig-price"
                    type="number"
                    name="originalPrice"
                    placeholder="Để trống nếu không giảm giá"
                    value={formData.originalPrice}
                    onChange={handleInputChange}
                    className="glass-input"
                  />
                </div>
                <div>
                  <label htmlFor="admin-prod-sale-end" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Kết thúc khuyến mại</label>
                  <input
                    id="admin-prod-sale-end"
                    type="datetime-local"
                    name="saleEndsAt"
                    value={formData.saleEndsAt}
                    onChange={handleInputChange}
                    className="glass-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-prod-category" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Danh mục *</label>
                <select
                  id="admin-prod-category"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleInputChange}
                  className="glass-input"
                  required
                >
                  <option value="" disabled>-- Chọn danh mục --</option>
                  {categories.map(cat => (
                    <option key={cat.id || cat._id} value={cat.id || cat._id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-prod-image" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Ảnh sản phẩm</label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    id="admin-prod-image"
                    type="text"
                    name="image"
                    value={formData.image}
                    onChange={handleInputChange}
                    placeholder="https://example.com/image.jpg hoặc tải tệp lên"
                    className="glass-input"
                    style={{ flex: 1 }}
                  />
                  <label
                    className="btn btn-secondary"
                    style={{
                      padding: '0 14px',
                      height: '42px',
                      fontSize: '12px',
                      cursor: uploadingImage ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {uploadingImage ? 'Đang tải...' : 'Tải ảnh lên'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={uploadingImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                {formData.image && (
                  <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img src={getSafeImageUrl(formData.image)} onError={handleImageError} alt="Xem trước" style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--glass-border)' }} />
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Ảnh xem trước</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label htmlFor="admin-prod-colors" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Tùy chọn màu sắc (phân cách bằng dấu phẩy)</label>
                  <input
                    id="admin-prod-colors"
                    type="text"
                    name="colorsInput"
                    value={formData.colorsInput}
                    onChange={handleInputChange}
                    placeholder="VD: Đen, Trắng, Xanh"
                    className="glass-input"
                  />
                </div>
                <div>
                  <label htmlFor="admin-prod-sizes" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Tùy chọn kích thước (phân cách bằng dấu phẩy)</label>
                  <input
                    id="admin-prod-sizes"
                    type="text"
                    name="sizesInput"
                    value={formData.sizesInput}
                    onChange={handleInputChange}
                    placeholder="VD: S, M, L hoặc 50ml, 100ml"
                    className="glass-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-prod-desc" style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: '600' }}>Mô tả chi tiết</label>
                <textarea
                  id="admin-prod-desc"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="glass-input"
                  style={{ minHeight: '80px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary" style={{ flex: 1 }}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {modalMode === 'add' ? 'Tạo sản phẩm' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .table-row-hover:hover {
          background: rgba(255, 255, 255, 0.02) !important;
        }

        .action-btn-icon:hover {
          transform: scale(1.08);
        }

        .back-link:hover {
          color: var(--text-primary) !important;
          transform: translateX(-4px);
        }
      `}</style>
    </div>
  );
};

export default AdminProducts;
