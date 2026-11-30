import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from '../src/components/ProductCard';
import Navbar from '../src/components/Navbar';
import Footer from '../src/components/Footer';

const mockAddToCart = vi.fn();
const mockToggleWishlist = vi.fn();
const mockLogout = vi.fn();
let mockUser = { id: 'u1', name: 'Nguyễn Minh Anh', email: 'anh@test.vn', role: 'customer' };

vi.mock('../src/context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false, toggleTheme: vi.fn() }),
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, logout: mockLogout, isAdmin: false }),
}));

vi.mock('../src/context/CartContext', () => ({
  useCart: () => ({
    cart: [],
    addToCart: mockAddToCart,
    removeFromCart: vi.fn(),
    getCartItemsCount: () => 0,
    getCartTotal: () => 0,
  }),
}));

vi.mock('../src/context/WishlistContext', () => ({
  useWishlist: () => ({
    wishlistProducts: [],
    wishlistCount: 0,
    isWishlisted: () => false,
    toggleWishlist: mockToggleWishlist,
    removeFromWishlist: vi.fn(),
  }),
}));

vi.mock('../src/services/api', () => ({
  api: {
    categories: { getAll: vi.fn().mockResolvedValue({ categories: [] }) },
    products: { getAll: vi.fn().mockResolvedValue({ products: [] }) },
  },
}));

describe('Stage 4 UI Core: Compact ProductCard, Centered Navbar, and Wired Footer', () => {
  it('renders compact ProductCard with strikethrough originalPrice, discount badge, and star rating', () => {
    const product = {
      _id: 'prod-1',
      name: 'Tai nghe chống ồn Studio',
      price: 1500000,
      originalPrice: 2000000,
      discountPercent: 25,
      ratingAverage: 4.8,
      reviewCount: 12,
      stock: 10,
      category: { name: 'Audio' },
      image: '/uploads/headphone.webp',
    };

    const { container } = render(
      <MemoryRouter>
        <ProductCard product={product} />
      </MemoryRouter>
    );

    expect(screen.getByText('-25%')).toBeInTheDocument();
    expect(screen.getByText('1.500.000 ₫')).toBeInTheDocument();
    expect(screen.getByText('2.000.000 ₫')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
    expect(screen.getByText('Âm thanh')).toBeInTheDocument();

    const link = container.querySelector('a.product-card-hover');
    expect(link?.style.minHeight).not.toBe('400px');
  });

  it('renders always-visible centered Navbar search and Account Dropdown with /orders link', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    const searchInput = screen.getByRole('searchbox', { name: /tìm kiếm sản phẩm/i });
    expect(searchInput).toBeInTheDocument();

    const accountBtn = screen.getByRole('button', { name: /menu tài khoản/i });
    fireEvent.click(accountBtn);

    const ordersLink = screen.getByRole('menuitem', { name: /đơn hàng của tôi/i });
    expect(ordersLink).toHaveAttribute('href', '/orders');
    expect(screen.getByRole('menuitem', { name: /kho voucher/i })).toHaveAttribute(
      'href',
      '/settings?tab=vouchers'
    );
  });

  it('wires Footer links to About, Support, Terms, Privacy, and Policies pages', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /về uconext/i })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: /trung tâm trợ giúp/i })).toHaveAttribute('href', '/support');
    expect(screen.getByRole('link', { name: /điều khoản sử dụng/i })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: /chính sách bảo mật/i })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: /chính sách vận chuyển/i })).toHaveAttribute('href', '/policies#shipping');
    expect(screen.getByRole('link', { name: /chính sách đổi trả/i })).toHaveAttribute('href', '/policies#returns');
  });
});
