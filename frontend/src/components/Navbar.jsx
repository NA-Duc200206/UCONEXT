import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { useWishlist } from '../context/WishlistContext';
import { api } from '../services/api';
import {
  ShoppingBag,
  Sun,
  Moon,
  Search,
  Heart,
  Menu,
  X,
  ChevronDown,
  ArrowUpRight,
  Package,
  Settings,
  Trash2,
  Shield,
  Ticket,
  LifeBuoy,
  LogOut,
  Flame,
  Clock,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GlowLogo from './GlowLogo';
import {
  formatVND,
  translateCategoryName,
  getCategoryEditorialImage,
  getSafeImageUrl,
  handleImageError,
} from '../utils/formatters';

const RECENT_SEARCH_KEY = 'uconext_recent_searches';

function loadRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  const clean = String(term || '').trim();
  if (!clean) return;
  try {
    const prev = loadRecentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase());
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify([clean, ...prev].slice(0, 5)));
  } catch {
    // Ignore storage errors
  }
}

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const { cart, getCartItemsCount, getCartTotal, removeFromCart } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const { wishlistProducts, wishlistCount, removeFromWishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [activeMega, setActiveMega] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get('search') || '';
  });
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [recentSearches, setRecentSearches] = useState(() => loadRecentSearches());

  const [cartBump, setCartBump] = useState(false);
  const [categories, setCategories] = useState([]);

  const megaMenuTimeout = useRef(null);
  const searchBoxRef = useRef(null);
  const accountMenuRef = useRef(null);

  const cartCount = getCartItemsCount();
  const prevCartCountRef = useRef(cartCount);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlSearch = params.get('search') || '';
    setSearchQuery(urlSearch);
  }, [location.search]);

  useEffect(() => {
    let isMounted = true;
    const loadNavCategories = async () => {
      try {
        const catRes = await api.categories.getAll();
        if (!isMounted) return;
        setCategories(catRes?.categories || []);
      } catch {
        // Fallback silently
      }
    };
    loadNavCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartBump(true);
      const t = setTimeout(() => setCartBump(false), 450);
      prevCartCountRef.current = cartCount;
      return () => clearTimeout(t);
    }
    prevCartCountRef.current = cartCount;
    return undefined;
  }, [cartCount]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setAccountOpen(false);
        setActiveMega(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Live search suggestions (debounced)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!searchFocused || trimmed.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.products.getAll({ search: trimmed, limit: 5 });
        if (!cancelled) {
          setSuggestions(res?.products || []);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, 240);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, searchFocused]);

  const navCategories = useMemo(() => {
    return categories.map((cat) => {
      const id = String(cat._id || cat.id);
      return {
        id,
        rawName: cat.name,
        title: translateCategoryName(cat.name),
        count: Number(cat.productCount) || 0,
        image: getCategoryEditorialImage(cat.name),
        path: `/products?categoryId=${encodeURIComponent(id)}`,
      };
    });
  }, [categories]);

  const handleSearchSubmit = (e, overrideTerm) => {
    if (e) e.preventDefault();
    const term = String(overrideTerm !== undefined ? overrideTerm : searchQuery).trim();
    setSearchFocused(false);
    setMobileOpen(false);
    if (term) {
      saveRecentSearch(term);
      setRecentSearches(loadRecentSearches());
      navigate(`/products?search=${encodeURIComponent(term)}`);
    } else {
      navigate('/products');
    }
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const openMega = () => {
    if (megaMenuTimeout.current) clearTimeout(megaMenuTimeout.current);
    setActiveMega('categories');
  };

  const scheduleCloseMega = () => {
    megaMenuTimeout.current = setTimeout(() => setActiveMega(null), 150);
  };

  const showSearchPopover = searchFocused && (suggestions.length > 0 || recentSearches.length > 0);

  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 90,
          width: '100%',
          background: scrolled
            ? isDark
              ? 'rgba(10, 15, 29, 0.92)'
              : 'rgba(255, 255, 255, 0.94)'
            : 'var(--bg-primary)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--glass-border)',
          transition: 'background-color 0.25s ease, box-shadow 0.25s ease',
          boxShadow: scrolled ? '0 8px 24px -12px rgba(15, 23, 42, 0.14)' : 'none',
        }}
      >
        <div
          className="uc-nav-inner"
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            height: '66px',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
          }}
        >
          {/* Left: Logo + Navigation Links */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
            <GlowLogo size={26} fontSize="19px" to="/" />

            <nav className="uc-desktop-links" aria-label="Điều hướng chính" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Link
                to="/products"
                className={`uc-nav-link ${location.pathname === '/products' ? 'is-active' : ''}`}
              >
                Cửa hàng
              </Link>
              <Link
                to="/deals"
                className={`uc-nav-link uc-nav-deal ${location.pathname === '/deals' ? 'is-active' : ''}`}
              >
                <Flame size={14} />
                <span>Ưu đãi</span>
              </Link>
              <div
                style={{ position: 'relative' }}
                onMouseEnter={openMega}
                onMouseLeave={scheduleCloseMega}
              >
                <button
                  type="button"
                  onClick={() => setActiveMega((prev) => (prev ? null : 'categories'))}
                  className={`uc-nav-link ${activeMega === 'categories' ? 'is-active' : ''}`}
                  aria-expanded={activeMega === 'categories'}
                >
                  <span>Danh mục</span>
                  <ChevronDown size={14} />
                </button>
              </div>
              <Link
                to="/support"
                className={`uc-nav-link ${location.pathname === '/support' ? 'is-active' : ''}`}
              >
                Hỗ trợ
              </Link>
            </nav>
          </div>

          {/* Center: Always-Visible Search Bar */}
          <div
            ref={searchBoxRef}
            className="uc-nav-search-wrap"
            style={{
              flex: 1,
              maxWidth: '460px',
              margin: '0 auto',
              position: 'relative',
            }}
          >
            <form onSubmit={handleSearchSubmit} role="search" style={{ position: 'relative' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '13px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm sản phẩm, thương hiệu, danh mục..."
                aria-label="Tìm kiếm sản phẩm"
                style={{
                  width: '100%',
                  height: '40px',
                  padding: '0 36px 0 38px',
                  borderRadius: '999px',
                  border: `1px solid ${searchFocused ? '#2454F4' : 'var(--glass-border)'}`,
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontSize: '13.5px',
                  outline: 'none',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: searchFocused ? '0 0 0 3px rgba(36, 84, 244, 0.14)' : 'none',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSuggestions([]);
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </form>

            {/* Search Suggestions & Recent Popover */}
            {showSearchPopover && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  left: 0,
                  right: 0,
                  borderRadius: '16px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--glass-border)',
                  boxShadow: '0 20px 44px -12px rgba(15, 23, 42, 0.22)',
                  padding: '10px',
                  zIndex: 120,
                }}
              >
                {suggestions.length > 0 ? (
                  <div>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: 'var(--text-muted)',
                        padding: '4px 8px 6px',
                      }}
                    >
                      Gợi ý sản phẩm
                    </div>
                    {suggestions.map((item) => (
                      <Link
                        key={item._id || item.id}
                        to={`/product/${item._id || item.id}`}
                        onClick={() => setSearchFocused(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '7px 8px',
                          borderRadius: '10px',
                          textDecoration: 'none',
                          color: 'var(--text-primary)',
                        }}
                        className="uc-dropdown-item"
                      >
                        <img
                          src={getSafeImageUrl(item.image)}
                          alt={item.name}
                          onError={handleImageError}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.name}
                          </div>
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#2454F4' }}>
                            {formatVND(item.price)}
                          </div>
                        </div>
                        <ArrowUpRight size={14} color="var(--text-muted)" />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '4px 8px 6px',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Tìm kiếm gần đây
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.removeItem(RECENT_SEARCH_KEY);
                          setRecentSearches([]);
                        }}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          fontSize: '11.5px',
                          cursor: 'pointer',
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleSearchSubmit(null, term)}
                        className="uc-dropdown-item"
                        style={{
                          width: '100%',
                          border: 'none',
                          background: 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '7px 8px',
                          borderRadius: '8px',
                          color: 'var(--text-primary)',
                          fontSize: '13px',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Clock size={13} color="var(--text-muted)" />
                        <span>{term}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Utilities & Account Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={isDark ? 'Giao diện sáng' : 'Giao diện tối'}
              className="uc-icon-btn"
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {/* Wishlist */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => setActiveDropdown('wishlist')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link to="/wishlist" className="uc-icon-btn" title="Danh sách yêu thích" aria-label="Danh sách yêu thích">
                <Heart size={17} />
                {wishlistCount > 0 && (
                  <span className="uc-badge" style={{ background: '#ef4444' }}>
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {activeDropdown === 'wishlist' && (
                <div className="uc-popover-panel" style={{ width: '320px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, marginBottom: '12px', color: 'var(--text-primary)' }}>
                    Yêu thích ({wishlistCount})
                  </div>
                  {!user ? (
                    <div style={{ textAlign: 'center', padding: '16px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                      <p style={{ margin: '0 0 10px' }}>Đăng nhập để xem sản phẩm đã lưu.</p>
                      <Link
                        to="/login"
                        onClick={() => setActiveDropdown(null)}
                        style={{
                          display: 'inline-block',
                          padding: '7px 16px',
                          borderRadius: '8px',
                          background: '#2454F4',
                          color: '#fff',
                          textDecoration: 'none',
                          fontWeight: 700,
                          fontSize: '12.5px',
                        }}
                      >
                        Đăng nhập
                      </Link>
                    </div>
                  ) : wishlistProducts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '18px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                      Chưa có sản phẩm yêu thích nào.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '240px', overflowY: 'auto' }}>
                      {wishlistProducts.map((item) => {
                        const pid = String(item._id || item.id);
                        return (
                          <div key={pid} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <img
                              src={getSafeImageUrl(item.image)}
                              alt={item.name}
                              onError={handleImageError}
                              style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <Link
                                to={`/product/${pid}`}
                                onClick={() => setActiveDropdown(null)}
                                style={{
                                  display: 'block',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  textDecoration: 'none',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {item.name}
                              </Link>
                              <div style={{ fontSize: '12px', color: '#2454F4', fontWeight: 700 }}>
                                {formatVND(item.price)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromWishlist(pid)}
                              aria-label="Xóa khỏi yêu thích"
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {user && (
                    <Link
                      to="/wishlist"
                      onClick={() => setActiveDropdown(null)}
                      style={{
                        display: 'block',
                        marginTop: '12px',
                        textAlign: 'center',
                        padding: '9px',
                        borderRadius: '10px',
                        background: 'var(--bg-secondary)',
                        color: 'var(--text-primary)',
                        fontWeight: 700,
                        fontSize: '12.5px',
                        textDecoration: 'none',
                      }}
                    >
                      Xem tất cả yêu thích
                    </Link>
                  )}
                </div>
              )}
            </div>

            {/* Cart */}
            <div
              style={{ position: 'relative' }}
              onMouseEnter={() => setActiveDropdown('cart')}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <Link
                to="/cart"
                className="uc-icon-btn"
                title="Giỏ hàng"
                aria-label="Giỏ hàng"
                style={{
                  transform: cartBump ? 'scale(1.12)' : 'scale(1)',
                  color: cartBump ? '#2454F4' : undefined,
                }}
              >
                <ShoppingBag size={17} />
                {cartCount > 0 && (
                  <span className="uc-badge" style={{ background: cartBump ? '#10b981' : '#2454F4' }}>
                    {cartCount}
                  </span>
                )}
              </Link>

              {activeDropdown === 'cart' && (
                <div className="uc-popover-panel" style={{ width: '320px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, marginBottom: '12px', color: 'var(--text-primary)' }}>
                    Giỏ hàng ({cartCount})
                  </div>
                  {cart.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '18px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                      Giỏ hàng của bạn đang trống.
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '240px', overflowY: 'auto' }}>
                        {cart.map((item, i) => (
                          <div key={`${item.productId}-${i}`} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <img
                              src={getSafeImageUrl(item.image)}
                              alt={item.name}
                              onError={handleImageError}
                              style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {item.name}
                              </div>
                              <div style={{ fontSize: '12px', color: '#2454F4', fontWeight: 700 }}>
                                {formatVND(item.price)} × {item.quantity}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.productId, item.color, item.size)}
                              aria-label="Xóa sản phẩm"
                              style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--glass-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '13.5px', fontWeight: 700 }}>
                          <span>Tạm tính:</span>
                          <span style={{ color: '#2454F4' }}>{formatVND(getCartTotal())}</span>
                        </div>
                        <Link
                          to="/cart"
                          onClick={() => setActiveDropdown(null)}
                          style={{
                            display: 'block',
                            textAlign: 'center',
                            padding: '9px',
                            borderRadius: '10px',
                            background: '#2454F4',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '13px',
                            textDecoration: 'none',
                          }}
                        >
                          Xem giỏ hàng &amp; Thanh toán
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Auth / Desktop Account Dropdown */}
            {user ? (
              <div ref={accountMenuRef} className="uc-desktop-auth" style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  aria-label="Menu tài khoản"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '3px 10px 3px 4px',
                    borderRadius: '999px',
                    border: '1px solid var(--glass-border)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      background: '#2454F4',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {user.avatar ? (
                      <img
                        src={getSafeImageUrl(user.avatar)}
                        alt={user.name || 'Người dùng'}
                        onError={handleImageError}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      (user.name || 'U').charAt(0).toUpperCase()
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      maxWidth: '96px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user.name?.split(' ').slice(-1)[0] || 'Tài khoản'}
                  </span>
                  <ChevronDown size={13} color="var(--text-muted)" />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="uc-popover-panel"
                    style={{ width: '230px', padding: '8px' }}
                  >
                    <div
                      style={{
                        padding: '8px 10px 10px',
                        borderBottom: '1px solid var(--glass-border)',
                        marginBottom: '6px',
                      }}
                    >
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {user.name}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                        {user.email}
                      </div>
                    </div>

                    <Link to="/settings" onClick={() => setAccountOpen(false)} className="uc-account-item" role="menuitem">
                      <Settings size={15} />
                      <span>Hồ sơ cá nhân</span>
                    </Link>
                    <Link to="/orders" onClick={() => setAccountOpen(false)} className="uc-account-item" role="menuitem">
                      <Package size={15} />
                      <span>Đơn hàng của tôi</span>
                    </Link>
                    <Link to="/settings?tab=vouchers" onClick={() => setAccountOpen(false)} className="uc-account-item" role="menuitem">
                      <Ticket size={15} />
                      <span>Kho voucher</span>
                    </Link>
                    <Link to="/settings?tab=support" onClick={() => setAccountOpen(false)} className="uc-account-item" role="menuitem">
                      <LifeBuoy size={15} />
                      <span>Phiếu hỗ trợ</span>
                    </Link>
                    <Link to="/wishlist" onClick={() => setAccountOpen(false)} className="uc-account-item" role="menuitem">
                      <Heart size={15} />
                      <span>Sản phẩm yêu thích</span>
                    </Link>

                    {(isAdmin || user.role === 'admin') && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="uc-account-item"
                        style={{ color: '#2454F4', fontWeight: 700 }}
                        role="menuitem"
                      >
                        <Shield size={15} />
                        <span>Cổng quản trị (Admin)</span>
                      </Link>
                    )}

                    <div style={{ borderTop: '1px solid var(--glass-border)', margin: '6px 0' }} />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="uc-account-item"
                      style={{ width: '100%', border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                      role="menuitem"
                    >
                      <LogOut size={15} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="uc-desktop-auth" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: '4px' }}>
                <Link
                  to="/login"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    padding: '7px 12px',
                    borderRadius: '10px',
                  }}
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#ffffff',
                    background: '#2454F4',
                    textDecoration: 'none',
                    padding: '8px 15px',
                    borderRadius: '10px',
                  }}
                >
                  Đăng ký
                </Link>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              type="button"
              className="uc-mobile-trigger uc-icon-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Mở menu điều hướng"
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {/* Mega Menu Categories */}
        <AnimatePresence>
          {activeMega === 'categories' && navCategories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onMouseEnter={openMega}
              onMouseLeave={scheduleCloseMega}
              style={{
                position: 'absolute',
                top: '66px',
                left: 0,
                right: 0,
                background: 'var(--bg-primary)',
                borderBottom: '1px solid var(--glass-border)',
                boxShadow: '0 24px 48px -18px rgba(15, 23, 42, 0.2)',
                zIndex: 85,
              }}
            >
              <div
                style={{
                  maxWidth: '1440px',
                  margin: '0 auto',
                  padding: '20px 24px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                  gap: '10px',
                }}
              >
                {navCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={cat.path}
                    onClick={() => setActiveMega(null)}
                    className="uc-dropdown-item"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '12px',
                      textDecoration: 'none',
                      color: 'var(--text-primary)',
                      border: '1px solid transparent',
                    }}
                  >
                    <img
                      src={cat.image}
                      alt={cat.title}
                      style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {cat.title}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {cat.count} sản phẩm
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{
                borderTop: '1px solid var(--glass-border)',
                background: 'var(--bg-primary)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '14px 18px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <form onSubmit={handleSearchSubmit} style={{ position: 'relative', marginBottom: '6px' }}>
                  <Search
                    size={15}
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm kiếm sản phẩm..."
                    style={{
                      width: '100%',
                      height: '38px',
                      padding: '0 14px 0 36px',
                      borderRadius: '10px',
                      border: '1px solid var(--glass-border)',
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      fontSize: '13.5px',
                    }}
                  />
                </form>

                <Link to="/" onClick={() => setMobileOpen(false)} className="uc-account-item">Trang chủ</Link>
                <Link to="/products" onClick={() => setMobileOpen(false)} className="uc-account-item">Cửa hàng</Link>
                <Link to="/deals" onClick={() => setMobileOpen(false)} className="uc-account-item">Ưu đãi &amp; Flash Sale</Link>
                <Link to="/support" onClick={() => setMobileOpen(false)} className="uc-account-item">Chăm sóc khách hàng</Link>
                <Link to="/about" onClick={() => setMobileOpen(false)} className="uc-account-item">Về UCONEXT</Link>

                {user ? (
                  <>
                    <div style={{ borderTop: '1px solid var(--glass-border)', margin: '4px 0' }} />
                    <Link to="/settings" onClick={() => setMobileOpen(false)} className="uc-account-item">
                      <Settings size={15} />
                      <span>Hồ sơ cá nhân</span>
                    </Link>
                    <Link to="/orders" onClick={() => setMobileOpen(false)} className="uc-account-item">
                      <Package size={15} />
                      <span>Đơn hàng của tôi</span>
                    </Link>
                    <Link to="/settings?tab=vouchers" onClick={() => setMobileOpen(false)} className="uc-account-item">
                      <Ticket size={15} />
                      <span>Kho voucher</span>
                    </Link>
                    {(isAdmin || user.role === 'admin') && (
                      <Link to="/admin" onClick={() => setMobileOpen(false)} className="uc-account-item" style={{ color: '#2454F4' }}>
                        <Shield size={15} />
                        <span>Cổng quản trị</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="uc-account-item"
                      style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', textAlign: 'left' }}
                    >
                      <LogOut size={15} />
                      <span>Đăng xuất</span>
                    </button>
                  </>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '6px' }}>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      style={{
                        textAlign: 'center',
                        padding: '9px',
                        borderRadius: '10px',
                        border: '1px solid var(--glass-border)',
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        fontWeight: 700,
                        fontSize: '13px',
                      }}
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      style={{
                        textAlign: 'center',
                        padding: '9px',
                        borderRadius: '10px',
                        background: '#2454F4',
                        color: '#fff',
                        textDecoration: 'none',
                        fontWeight: 700,
                        fontSize: '13px',
                      }}
                    >
                      Đăng ký
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <style>{`
          .uc-nav-link {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 7px 11px;
            border-radius: 9px;
            border: none;
            background: transparent;
            color: var(--text-secondary);
            font-size: 13.5px;
            font-weight: 600;
            text-decoration: none;
            cursor: pointer;
            transition: color 0.18s ease, background-color 0.18s ease;
          }
          .uc-nav-link:hover, .uc-nav-link.is-active {
            color: var(--text-primary);
            background: var(--bg-secondary);
          }
          .uc-nav-deal {
            color: #ef4444;
          }
          .uc-nav-deal:hover, .uc-nav-deal.is-active {
            color: #ef4444;
            background: rgba(239, 68, 68, 0.08);
          }
          .uc-icon-btn {
            position: relative;
            width: 36px;
            height: 36px;
            border-radius: 10px;
            border: 1px solid transparent;
            background: transparent;
            color: var(--text-secondary);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            text-decoration: none;
            cursor: pointer;
            transition: color 0.18s ease, background-color 0.18s ease, transform 0.18s ease;
          }
          .uc-icon-btn:hover {
            color: var(--text-primary);
            background: var(--bg-secondary);
          }
          .uc-badge {
            position: absolute;
            top: 2px;
            right: 2px;
            min-width: 15px;
            height: 15px;
            padding: 0 4px;
            border-radius: 999px;
            color: #ffffff;
            font-size: 10px;
            font-weight: 800;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }
          .uc-popover-panel {
            position: absolute;
            top: calc(100% + 8px);
            right: 0;
            border-radius: 16px;
            background: var(--bg-primary);
            border: 1px solid var(--glass-border);
            box-shadow: 0 20px 44px -12px rgba(15, 23, 42, 0.22);
            padding: 16px;
            z-index: 120;
          }
          .uc-account-item {
            display: flex;
            align-items: center;
            gap: 9px;
            padding: 8px 10px;
            border-radius: 9px;
            font-size: 13px;
            font-weight: 600;
            color: var(--text-primary);
            text-decoration: none;
            transition: background-color 0.15s ease;
          }
          .uc-account-item:hover, .uc-dropdown-item:hover {
            background: var(--bg-secondary);
          }
          .uc-mobile-trigger {
            display: none;
          }
          @media (max-width: 980px) {
            .uc-desktop-links { display: none !important; }
            .uc-desktop-auth { display: none !important; }
            .uc-mobile-trigger { display: inline-flex !important; }
          }
          @media (max-width: 640px) {
            .uc-nav-search-wrap { display: none !important; }
            .uc-nav-inner { padding: 0 14px !important; }
          }
        `}</style>
      </header>
    </>
  );
};

export default Navbar;
