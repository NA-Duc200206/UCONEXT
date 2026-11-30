import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Loader2, PackageX } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import ShopFilterBar from '../components/ShopFilterBar';
import { ProductListSkeleton } from '../components/SkeletonLoader';
import { translateCategoryName } from '../utils/formatters';

const PAGE_LIMIT = 20;

const Shop = () => {
  const { user } = useAuth();
  const userId = user?.id || user?._id || null;
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const selectedCategory = searchParams.get('categoryId') || 'all';
  const searchTerm = (searchParams.get('search') || '').trim();
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minRating = Number(searchParams.get('minRating') || 0);
  const onSaleOnly = searchParams.get('onSale') === 'true';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const sortBy = searchParams.get('sort') || 'featured';

  useEffect(() => {
    let active = true;
    api.categories
      .getAll()
      .then((res) => {
        if (active) setCategories(res?.categories || []);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(patch).forEach(([key, val]) => {
        if (
          val === undefined ||
          val === null ||
          val === '' ||
          val === 'all' ||
          val === false ||
          val === 0 ||
          (key === 'sort' && val === 'featured')
        ) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      });
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const fetchProductsPage = useCallback(
    async (pageToLoad, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await api.products.getAll({
          page: pageToLoad,
          limit: PAGE_LIMIT,
          categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
          search: searchTerm || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          minRating: minRating > 0 ? minRating : undefined,
          onSale: onSaleOnly ? 'true' : undefined,
          inStock: inStockOnly ? 'true' : undefined,
          sort: sortBy !== 'featured' ? sortBy : undefined,
        });

        const nextItems = res?.products || [];
        setProducts((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setTotalProducts(Number(res?.totalProducts ?? nextItems.length));
        setTotalPages(Math.max(1, Number(res?.totalPages || 1)));
        setCurrentPage(Number(res?.currentPage || pageToLoad));
      } catch {
        if (!append) {
          setProducts([]);
          setTotalProducts(0);
          setTotalPages(1);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [selectedCategory, searchTerm, minPrice, maxPrice, minRating, onSaleOnly, inStockOnly, sortBy]
  );

  useEffect(() => {
    fetchProductsPage(1, false);
  }, [fetchProductsPage, userId]);

  const handleLoadMore = () => {
    if (loadingMore || currentPage >= totalPages) return;
    fetchProductsPage(currentPage + 1, true);
  };

  const handleClearAll = () => {
    setSearchParams({}, { replace: true });
  };

  const activeCategoryObj = categories.find(
    (c) => String(c._id || c.id) === String(selectedCategory)
  );
  const pageTitle = searchTerm
    ? `Kết quả cho "${searchTerm}"`
    : activeCategoryObj
      ? translateCategoryName(activeCategoryObj.name)
      : onSaleOnly
        ? 'Sản phẩm đang giảm giá'
        : 'Tất cả sản phẩm';

  return (
    <div className="uc-page-wrap" style={{ maxWidth: '1560px', margin: '0 auto', padding: '28px 48px 72px' }}>
      {/* Breadcrumb & Header */}
      <nav
        aria-label="Breadcrumb"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '13px',
          color: 'var(--text-muted)',
          marginBottom: '10px',
        }}
      >
        <Link to="/" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>
          Trang chủ
        </Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Cửa hàng</span>
      </nav>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
        <h1
          style={{
            margin: 0,
            fontSize: 'clamp(24px, 2.5vw, 30px)',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
          }}
        >
          {pageTitle}
        </h1>
        <span style={{ fontSize: '13.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
          {totalProducts} sản phẩm
        </span>
      </div>

      {/* Sticky Horizontal Filter Bar */}
      <ShopFilterBar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => updateParams({ categoryId: cat })}
        minPrice={minPrice}
        maxPrice={maxPrice}
        onApplyPrice={(min, max) => updateParams({ minPrice: min, maxPrice: max })}
        minRating={minRating}
        onSelectRating={(stars) => updateParams({ minRating: stars })}
        onSaleOnly={onSaleOnly}
        onToggleOnSale={(val) => updateParams({ onSale: val ? 'true' : '' })}
        inStockOnly={inStockOnly}
        onToggleInStock={(val) => updateParams({ inStock: val ? 'true' : '' })}
        sortBy={sortBy}
        onChangeSort={(val) => updateParams({ sort: val })}
        searchTerm={searchTerm}
        onClearSearch={() => updateParams({ search: '' })}
        totalProducts={totalProducts}
        onClearAll={handleClearAll}
      />

      {/* Compact 5-Column Product Grid */}
      {loading ? (
        <ProductListSkeleton count={10} />
      ) : products.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '64px 20px',
            borderRadius: '20px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
          }}
        >
          <PackageX size={42} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Không tìm thấy sản phẩm phù hợp
          </h2>
          <p style={{ margin: '0 0 18px', fontSize: '14px', color: 'var(--text-secondary)' }}>
            Hãy thử điều chỉnh khoảng giá, bỏ bớt bộ lọc hoặc tìm bằng từ khóa khác.
          </p>
          <button
            type="button"
            onClick={handleClearAll}
            style={{
              padding: '10px 20px',
              borderRadius: '10px',
              border: 'none',
              background: '#2454F4',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '13.5px',
              cursor: 'pointer',
            }}
          >
            Xóa toàn bộ bộ lọc
          </button>
        </div>
      ) : (
        <>
          <div className="uc-product-grid-5">
            {products.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
          </div>

          {currentPage < totalPages && (
            <div style={{ textAlign: 'center', marginTop: '32px' }}>
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 26px',
                  borderRadius: '12px',
                  border: '1px solid var(--glass-border)',
                  background: 'var(--glass-bg)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: loadingMore ? 'wait' : 'pointer',
                }}
              >
                {loadingMore && <Loader2 size={15} className="spin" />}
                <span>{loadingMore ? 'Đang tải thêm...' : 'Xem thêm sản phẩm'}</span>
              </button>
            </div>
          )}
        </>
      )}

      <style>{`
        .uc-product-grid-5 {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 16px;
        }
        @media (max-width: 1279px) {
          .uc-product-grid-5 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        }
        @media (max-width: 1023px) {
          .uc-product-grid-5 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 639px) {
          .uc-product-grid-5 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        }
      `}</style>
    </div>
  );
};

export default Shop;
