import React, { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal, ChevronDown, X } from 'lucide-react';
import { formatVND, translateCategoryName } from '../utils/formatters';

const PRICE_PRESETS = [
  { label: 'Dưới 500K', min: '', max: '500000' },
  { label: '500K – 1.5TR', min: '500000', max: '1500000' },
  { label: '1.5TR – 5TR', min: '1500000', max: '5000000' },
  { label: 'Trên 5TR', min: '5000000', max: '' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Nổi bật' },
  { value: 'newest', label: 'Mới nhất' },
  { value: 'discount_desc', label: 'Giảm giá nhiều nhất' },
  { value: 'rating_desc', label: 'Đánh giá cao nhất' },
  { value: 'price_asc', label: 'Giá: Thấp đến cao' },
  { value: 'price_desc', label: 'Giá: Cao đến thấp' },
];

const ShopFilterBar = ({
  categories = [],
  selectedCategory,
  onSelectCategory,
  minPrice,
  maxPrice,
  onApplyPrice,
  minRating,
  onSelectRating,
  onSaleOnly,
  onToggleOnSale,
  inStockOnly,
  onToggleInStock,
  sortBy,
  onChangeSort,
  searchTerm,
  onClearSearch,
  totalProducts = 0,
  onClearAll,
}) => {
  const [openPopover, setOpenPopover] = useState(null); // 'price' | 'rating' | null
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftMin, setDraftMin] = useState(minPrice || '');
  const [draftMax, setDraftMax] = useState(maxPrice || '');
  const barRef = useRef(null);

  useEffect(() => {
    setDraftMin(minPrice || '');
    setDraftMax(maxPrice || '');
  }, [minPrice, maxPrice]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenPopover(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpenPopover(null);
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const activeChips = [];
  if (searchTerm) {
    activeChips.push({
      key: 'search',
      label: `Tìm kiếm: "${searchTerm}"`,
      onRemove: onClearSearch,
    });
  }
  if (selectedCategory && selectedCategory !== 'all') {
    const catObj = categories.find((c) => String(c._id || c.id) === String(selectedCategory));
    activeChips.push({
      key: 'category',
      label: `Danh mục: ${translateCategoryName(catObj?.name || 'Đã chọn')}`,
      onRemove: () => onSelectCategory('all'),
    });
  }
  if (minPrice || maxPrice) {
    const label =
      minPrice && maxPrice
        ? `Giá: ${formatVND(Number(minPrice))} – ${formatVND(Number(maxPrice))}`
        : minPrice
          ? `Giá từ ${formatVND(Number(minPrice))}`
          : `Giá đến ${formatVND(Number(maxPrice))}`;
    activeChips.push({
      key: 'price',
      label,
      onRemove: () => onApplyPrice('', ''),
    });
  }
  if (minRating > 0) {
    activeChips.push({
      key: 'rating',
      label: `Đánh giá: Từ ${minRating} sao`,
      onRemove: () => onSelectRating(0),
    });
  }
  if (onSaleOnly) {
    activeChips.push({
      key: 'onSale',
      label: 'Đang giảm giá',
      onRemove: () => onToggleOnSale(false),
    });
  }
  if (inStockOnly) {
    activeChips.push({
      key: 'inStock',
      label: 'Còn hàng',
      onRemove: () => onToggleInStock(false),
    });
  }

  const priceActive = Boolean(minPrice || maxPrice);
  const ratingActive = minRating > 0;

  return (
    <div
      ref={barRef}
      style={{
        position: 'sticky',
        top: '66px',
        zIndex: 40,
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--glass-border)',
        padding: '4px 0 14px',
        marginBottom: '24px',
      }}
    >
      {/* Row 1: Flat Underline Category Tabs */}
      <div className="sf-category-rail" role="tablist" aria-label="Danh mục sản phẩm">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => onSelectCategory('all')}
          className={`sf-cat-tab ${selectedCategory === 'all' ? 'is-active' : ''}`}
        >
          Tất cả
        </button>
        {categories.map((cat) => {
          const cid = String(cat._id || cat.id);
          const active = String(selectedCategory) === cid;
          return (
            <button
              key={cid}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cid)}
              className={`sf-cat-tab ${active ? 'is-active' : ''}`}
            >
              <span>{translateCategoryName(cat.name)}</span>
              {typeof cat.productCount === 'number' && cat.productCount > 0 && (
                <span className="sf-cat-count">{cat.productCount}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Row 2: Horizontal Filter Controls + Sort */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          paddingTop: '12px',
        }}
      >
        {/* Desktop Controls */}
        <div className="sf-desktop-filters" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Price Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenPopover((p) => (p === 'price' ? null : 'price'))}
              className={`sf-ctrl-btn ${priceActive ? 'is-active' : ''}`}
            >
              <span>Khoảng giá</span>
              <ChevronDown size={14} />
            </button>

            {openPopover === 'price' && (
              <div className="sf-popover" style={{ width: '290px' }}>
                <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-primary)' }}>
                  Chọn khoảng giá (VNĐ)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                  {PRICE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        onApplyPrice(preset.min, preset.max);
                        setOpenPopover(null);
                      }}
                      className="sf-preset-btn"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="number"
                    min="0"
                    placeholder="Từ (₫)"
                    value={draftMin}
                    onChange={(e) => setDraftMin(e.target.value)}
                    className="sf-input"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Đến (₫)"
                    value={draftMax}
                    onChange={(e) => setDraftMax(e.target.value)}
                    className="sf-input"
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftMin('');
                      setDraftMax('');
                      onApplyPrice('', '');
                      setOpenPopover(null);
                    }}
                    className="sf-secondary-btn"
                  >
                    Đặt lại
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPrice(draftMin, draftMax);
                      setOpenPopover(null);
                    }}
                    className="sf-primary-btn"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Rating Popover */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setOpenPopover((p) => (p === 'rating' ? null : 'rating'))}
              className={`sf-ctrl-btn ${ratingActive ? 'is-active' : ''}`}
            >
              <span>{ratingActive ? `Từ ${minRating} sao` : 'Đánh giá'}</span>
              <ChevronDown size={13} />
            </button>

            {openPopover === 'rating' && (
              <div className="sf-popover" style={{ width: '210px' }}>
                {[0, 4, 3].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => {
                      onSelectRating(stars);
                      setOpenPopover(null);
                    }}
                    className={`sf-option-row ${minRating === stars ? 'is-selected' : ''}`}
                  >
                    {stars === 0 ? 'Tất cả đánh giá' : `Từ ${stars} sao trở lên`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* On Sale Toggle */}
          <button
            type="button"
            onClick={() => onToggleOnSale(!onSaleOnly)}
            aria-pressed={onSaleOnly}
            className={`sf-ctrl-btn ${onSaleOnly ? 'is-sale-active' : ''}`}
          >
            <span>Đang giảm giá</span>
          </button>

          {/* In Stock Toggle */}
          <button
            type="button"
            onClick={() => onToggleInStock(!inStockOnly)}
            aria-pressed={inStockOnly}
            className={`sf-ctrl-btn ${inStockOnly ? 'is-active' : ''}`}
          >
            <span>Còn hàng</span>
          </button>
        </div>

        {/* Mobile Filter Trigger */}
        <button
          type="button"
          className="sf-mobile-filter-btn sf-ctrl-btn"
          onClick={() => setDrawerOpen(true)}
        >
          <SlidersHorizontal size={14} />
          <span>Bộ lọc{activeChips.length > 0 ? ` (${activeChips.length})` : ''}</span>
        </button>

        {/* Right: Count + Sort */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: 'auto' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>
            {totalProducts} sản phẩm
          </span>
          <select
            aria-label="Sắp xếp sản phẩm"
            value={sortBy}
            onChange={(e) => onChangeSort(e.target.value)}
            className="sf-sort-select"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sắp xếp: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 3: Active Filter Chips */}
      {activeChips.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginTop: '12px',
          }}
        >
          {activeChips.map((chip) => (
            <span key={chip.key} className="sf-chip">
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Bỏ lọc ${chip.label}`}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'inherit',
                  display: 'inline-flex',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <X size={13} />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            style={{
              border: 'none',
              background: 'transparent',
              color: '#2454F4',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
              padding: '4px 6px',
            }}
          >
            Xóa tất cả
          </button>
        </div>
      )}

      {/* Mobile Slide-Over Filter Drawer */}
      {drawerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            zIndex: 200,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setDrawerOpen(false)}
        >
          <div
            style={{
              width: 'min(340px, 90vw)',
              height: '100%',
              background: 'var(--bg-primary)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Bộ lọc sản phẩm</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng bộ lọc"
                style={{ border: 'none', background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>Khoảng giá (VNĐ)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="number"
                  placeholder="Từ"
                  value={draftMin}
                  onChange={(e) => setDraftMin(e.target.value)}
                  className="sf-input"
                />
                <input
                  type="number"
                  placeholder="Đến"
                  value={draftMax}
                  onChange={(e) => setDraftMax(e.target.value)}
                  className="sf-input"
                />
              </div>
            </div>

            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>Đánh giá tối thiểu</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[0, 4, 3].map((stars) => (
                  <button
                    key={stars}
                    type="button"
                    onClick={() => onSelectRating(stars)}
                    className={`sf-ctrl-btn ${minRating === stars ? 'is-active' : ''}`}
                  >
                    {stars === 0 ? 'Tất cả' : `Từ ${stars} sao`}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={onSaleOnly}
                  onChange={(e) => onToggleOnSale(e.target.checked)}
                />
                Chỉ hiện sản phẩm đang giảm giá
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => onToggleInStock(e.target.checked)}
                />
                Chỉ hiện sản phẩm còn hàng
              </label>
            </div>

            <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setDrawerOpen(false);
                }}
                className="sf-secondary-btn"
              >
                Đặt lại
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPrice(draftMin, draftMax);
                  setDrawerOpen(false);
                }}
                className="sf-primary-btn"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .sf-category-rail {
          display: flex;
          align-items: center;
          gap: 22px;
          overflow-x: auto;
          scrollbar-width: none;
          border-bottom: 1px solid var(--glass-border);
        }
        .sf-category-rail::-webkit-scrollbar { display: none; }
        .sf-cat-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 2px 10px;
          border: none;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 13.5px;
          font-weight: 500;
          white-space: nowrap;
          cursor: pointer;
          transition: color 0.16s ease, border-color 0.16s ease;
        }
        .sf-cat-tab:hover {
          color: var(--text-primary);
        }
        .sf-cat-tab.is-active {
          color: var(--text-primary);
          border-bottom-color: var(--text-primary);
          font-weight: 600;
        }
        .sf-cat-count {
          font-size: 11.5px;
          color: var(--text-muted);
          font-weight: 400;
        }
        .sf-ctrl-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          height: 34px;
          padding: 0 11px;
          border-radius: 6px;
          border: 1px solid var(--glass-border);
          background: transparent;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: border-color 0.16s ease, background-color 0.16s ease;
        }
        .sf-ctrl-btn:hover {
          border-color: var(--text-secondary);
          background: var(--bg-secondary);
        }
        .sf-ctrl-btn.is-active {
          border-color: var(--text-primary);
          background: var(--bg-elevated);
          color: var(--text-primary);
          font-weight: 600;
        }
        .sf-ctrl-btn.is-sale-active {
          border-color: var(--text-primary);
          background: var(--text-primary);
          color: var(--bg-primary);
          font-weight: 600;
        }
        .sf-popover {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          padding: 14px;
          border-radius: 10px;
          background: var(--bg-primary);
          border: 1px solid var(--glass-border);
          box-shadow: 0 14px 32px -10px rgba(15, 23, 42, 0.18);
          z-index: 60;
        }
        .sf-preset-btn {
          padding: 5px 10px;
          border-radius: 6px;
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
        }
        .sf-preset-btn:hover { border-color: var(--text-primary); color: var(--text-primary); }
        .sf-input {
          width: 100%;
          height: 34px;
          padding: 0 10px;
          border-radius: 6px;
          border: 1px solid var(--glass-border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          font-size: 13px;
        }
        .sf-option-row {
          width: 100%;
          text-align: left;
          padding: 8px 10px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }
        .sf-option-row:hover, .sf-option-row.is-selected {
          background: var(--bg-elevated);
          color: var(--text-primary);
          font-weight: 600;
        }
        .sf-primary-btn {
          flex: 1;
          height: 34px;
          border-radius: 6px;
          border: none;
          background: var(--text-primary);
          color: var(--bg-primary);
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
        }
        .sf-secondary-btn {
          flex: 1;
          height: 34px;
          border-radius: 6px;
          border: 1px solid var(--glass-border);
          background: transparent;
          color: var(--text-primary);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
        }
        .sf-sort-select {
          height: 34px;
          padding: 0 10px;
          border-radius: 6px;
          border: 1px solid var(--glass-border);
          background: transparent;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }
        .sf-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          border-radius: 6px;
          background: var(--bg-elevated);
          border: 1px solid var(--glass-border);
          color: var(--text-primary);
          font-size: 12px;
          font-weight: 500;
        }
        .sf-mobile-filter-btn { display: none; }
        @media (max-width: 768px) {
          .sf-desktop-filters { display: none !important; }
          .sf-mobile-filter-btn { display: inline-flex !important; }
        }
      `}</style>
    </div>
  );
};

export default ShopFilterBar;
