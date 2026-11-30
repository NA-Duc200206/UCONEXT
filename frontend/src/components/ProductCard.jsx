import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { ShoppingCart, Star, Heart, Check } from 'lucide-react';
import {
  formatVND,
  translateCategoryName,
  getSafeImageUrl,
  handleImageError,
} from '../utils/formatters';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isHovered, setIsHovered] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const timerRef = useRef(null);

  const productId = product._id || product.id;
  const wishlisted = isWishlisted(productId);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock === 0) return;
    const defaultColor = product.options?.colors?.length > 0 ? product.options.colors[0] : null;
    const defaultSize = product.options?.sizes?.length > 0 ? product.options.sizes[0] : null;
    addToCart(product, 1, defaultColor, defaultSize);
    setIsAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setIsAdded(false), 1400);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPercent = hasDiscount
    ? product.discountPercent ||
      Math.max(1, Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100))
    : 0;

  const ratingValue =
    typeof product.ratingAverage === 'number'
      ? product.ratingAverage
      : typeof product.rating === 'number'
        ? product.rating
        : 0;
  const reviewCount = typeof product.reviewCount === 'number' ? product.reviewCount : 0;
  const hasRating = ratingValue > 0 && reviewCount > 0;
  const isOutOfStock = product.stock === 0;
  const isLowStock = typeof product.stock === 'number' && product.stock > 0 && product.stock <= 5;
  const categoryName = translateCategoryName(
    product.category?.name || product.categoryId?.name || ''
  );

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Link
        to={`/product/${productId}`}
        className="product-card-hover"
        style={{
          textDecoration: 'none',
          color: 'inherit',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          padding: '10px',
          position: 'relative',
          borderRadius: '14px',
          background: 'var(--bg-secondary)',
          border: '1px solid',
          borderColor: isHovered ? 'rgba(148, 163, 184, 0.35)' : 'var(--glass-border)',
          transition:
            'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.22s ease, box-shadow 0.22s ease',
          transform: isHovered ? 'translateY(-2px)' : 'translateY(0)',
          boxShadow: isHovered ? 'var(--card-hover-shadow)' : 'none',
          zIndex: isHovered ? 5 : 1,
        }}
      >
        {/* Product Image Container */}
        <div
          style={{
            borderRadius: '10px',
            overflow: 'hidden',
            position: 'relative',
            paddingTop: '100%',
            marginBottom: '10px',
            background: 'var(--bg-secondary)',
          }}
        >
          <img
            src={getSafeImageUrl(product.image)}
            alt={product.name}
            loading="lazy"
            onError={handleImageError}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: isHovered ? 'scale(1.04)' : 'scale(1)',
              transition: 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
              opacity: isOutOfStock ? 0.55 : 1,
            }}
          />

          {/* Top-left badges */}
          <div
            style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              zIndex: 2,
            }}
          >
            {hasDiscount && (
              <span
                style={{
                  background: '#0f172a',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '3px 7px',
                  borderRadius: '6px',
                  letterSpacing: '0.01em',
                }}
              >
                -{discountPercent}%
              </span>
            )}
            {isOutOfStock ? (
              <span
                style={{
                  background: 'rgba(15, 23, 42, 0.78)',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '3px 7px',
                  borderRadius: '6px',
                }}
              >
                Hết hàng
              </span>
            ) : isLowStock ? (
              <span
                style={{
                  background: 'rgba(15, 23, 42, 0.72)',
                  color: '#fbbf24',
                  fontSize: '10.5px',
                  fontWeight: 600,
                  padding: '3px 7px',
                  borderRadius: '6px',
                }}
              >
                Sắp hết
              </span>
            ) : null}
          </div>

          {/* Wishlist Heart */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={wishlisted ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}
            title={wishlisted ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'}
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              border: '1px solid var(--glass-border)',
              background: 'var(--glass-bg)',
              backdropFilter: 'blur(6px)',
              color: wishlisted ? '#ef4444' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 2,
              opacity: isHovered || wishlisted ? 1 : 0,
              transition: 'opacity 0.18s ease, color 0.15s ease',
            }}
          >
            <Heart
              size={14}
              fill={wishlisted ? '#ef4444' : 'none'}
              strokeWidth={1.75}
            />
          </button>
        </div>

        {/* Product Info */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            gap: '6px',
            minWidth: 0,
            padding: '2px 2px 0',
          }}
        >
          {categoryName && (
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {categoryName}
            </span>
          )}

          <h3
            style={{
              margin: '0 0 4px',
              fontSize: '13.5px',
              fontWeight: 500,
              color: 'var(--text-primary)',
              lineHeight: 1.44,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              minHeight: '39px',
            }}
          >
            {product.name}
          </h3>

          {/* Rating row */}
          {hasRating && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11.5px',
                color: 'var(--text-secondary)',
                fontWeight: 400,
                marginBottom: '2px',
              }}
            >
              <Star size={11.5} fill="#f59e0b" color="#f59e0b" />
              <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                {ratingValue.toFixed(1)}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>({reviewCount})</span>
            </div>
          )}

          {/* Price + Add to Cart */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '10px',
              borderTop: '1px solid var(--glass-border)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '15.5px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.25,
                }}
              >
                {formatVND(product.price)}
              </div>
              {hasDiscount && (
                <div
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--text-muted)',
                    textDecoration: 'line-through',
                    fontVariantNumeric: 'tabular-nums',
                    marginTop: '3px',
                  }}
                >
                  {formatVND(product.originalPrice)}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              aria-label={isOutOfStock ? 'Hết hàng' : `Thêm ${product.name} vào giỏ hàng`}
              title={isOutOfStock ? 'Hết hàng' : 'Thêm vào giỏ hàng'}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: '1px solid',
                borderColor: isAdded
                  ? '#10b981'
                  : isHovered && !isOutOfStock
                    ? 'var(--text-primary)'
                    : 'var(--glass-border)',
                background: isAdded
                  ? '#10b981'
                  : isHovered && !isOutOfStock
                    ? 'var(--text-primary)'
                    : 'var(--bg-elevated)',
                color: isAdded
                  ? '#ffffff'
                  : isHovered && !isOutOfStock
                    ? 'var(--bg-primary)'
                    : isOutOfStock
                      ? 'var(--text-muted)'
                      : 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                flexShrink: 0,
                transition: 'all 0.18s ease',
              }}
            >
              {isAdded ? <Check size={14} strokeWidth={2.2} /> : <ShoppingCart size={14} />}
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ProductCard;
