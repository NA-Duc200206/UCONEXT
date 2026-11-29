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
          background: 'var(--glass-bg)',
          border: '1px solid',
          borderColor: isHovered ? 'var(--brand, #2454F4)' : 'var(--glass-border)',
          transition:
            'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.25s ease, box-shadow 0.25s ease',
          transform: isHovered ? 'translateY(-3px)' : 'translateY(0)',
          boxShadow: isHovered
            ? '0 14px 28px -10px rgba(36, 84, 244, 0.16)'
            : '0 4px 14px -8px rgba(0,0,0,0.06)',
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
                  background: '#ef4444',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '2px 7px',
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
                  background: 'rgba(15, 23, 42, 0.8)',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: '6px',
                }}
              >
                Hết hàng
              </span>
            ) : isLowStock ? (
              <span
                style={{
                  background: 'rgba(245, 158, 11, 0.92)',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '2px 7px',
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
              background: 'var(--bg-primary)',
              color: wishlisted ? '#ef4444' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 2,
              boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
              transition: 'transform 0.15s ease, color 0.15s ease',
            }}
          >
            <Heart
              size={14}
              fill={wishlisted ? '#ef4444' : 'none'}
              strokeWidth={2}
            />
          </button>
        </div>

        {/* Product Info */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            gap: '5px',
            minWidth: 0,
          }}
        >
          {categoryName && (
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#2454F4',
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
              margin: 0,
              fontSize: '13.5px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              minHeight: '36px',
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
                fontWeight: 600,
              }}
            >
              <Star size={12} fill="#f59e0b" color="#f59e0b" />
              <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                {ratingValue.toFixed(1)}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>({reviewCount})</span>
            </div>
          )}

          {/* Price + Add to Cart */}
          <div
            style={{
              marginTop: 'auto',
              paddingTop: '6px',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '6px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '14.5px',
                  fontWeight: 800,
                  color: hasDiscount ? '#ef4444' : 'var(--text-primary)',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1.2,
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
                    marginTop: '2px',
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
                borderRadius: '9px',
                border: '1px solid',
                borderColor: isAdded
                  ? '#10b981'
                  : isOutOfStock
                    ? 'var(--glass-border)'
                    : 'rgba(36, 84, 244, 0.25)',
                background: isAdded
                  ? '#10b981'
                  : isHovered && !isOutOfStock
                    ? '#2454F4'
                    : 'var(--bg-secondary)',
                color: isAdded
                  ? '#ffffff'
                  : isHovered && !isOutOfStock
                    ? '#ffffff'
                    : isOutOfStock
                      ? 'var(--text-muted)'
                      : 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                flexShrink: 0,
                transition: 'all 0.2s ease',
              }}
            >
              {isAdded ? <Check size={14} strokeWidth={2.5} /> : <ShoppingCart size={14} />}
            </button>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default ProductCard;
