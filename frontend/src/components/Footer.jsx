import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import GlowLogo from './GlowLogo';

const Footer = () => {
  const { isDark } = useTheme();
  const linkStyle = {
    color: 'inherit',
    textDecoration: 'none',
    transition: 'opacity 0.2s ease',
  };

  return (
    <footer
      style={{
        borderTop: `1px solid ${isDark ? 'var(--glass-border)' : 'rgba(36, 84, 244, 0.08)'}`,
        background: 'var(--footer-bg)',
        padding: '48px 48px 24px 48px',
        marginTop: 'auto',
        color: isDark ? 'var(--text-secondary)' : 'rgba(255,255,255,0.72)',
        fontSize: '14px',
      }}
    >
      <div
        style={{
          maxWidth: '1560px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '40px',
          marginBottom: '40px',
        }}
      >
        <div>
          <div style={{ marginBottom: '14px' }}>
            <GlowLogo size={30} fontSize="22px" color={isDark ? 'var(--text-primary)' : '#ffffff'} />
          </div>
          <p
            style={{
              lineHeight: '1.7',
              color: isDark ? 'var(--text-secondary)' : 'rgba(255,255,255,0.72)',
              maxWidth: '320px',
              margin: 0,
            }}
          >
            Hệ sinh thái mua sắm đa danh mục chọn lọc — kết nối công nghệ thông minh, thời trang, phụ kiện và mỹ phẩm chính hãng với trải nghiệm thanh toán an toàn.
          </p>
        </div>

        <div>
          <h4 style={{ color: '#ffffff', margin: '0 0 14px', fontSize: '15px', fontWeight: '700' }}>
            Khám phá
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <li><Link to="/" style={linkStyle}>Trang chủ</Link></li>
            <li><Link to="/products" style={linkStyle}>Tất cả sản phẩm</Link></li>
            <li><Link to="/deals" style={linkStyle}>Ưu đãi</Link></li>
            <li><Link to="/about" style={linkStyle}>Về UCONEXT</Link></li>
            <li><Link to="/cart" style={linkStyle}>Giỏ hàng</Link></li>
          </ul>
        </div>

        <div>
          <h4 style={{ color: '#ffffff', margin: '0 0 14px', fontSize: '15px', fontWeight: '700' }}>
            Chính sách
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <li><Link to="/terms" style={linkStyle}>Điều khoản sử dụng</Link></li>
            <li><Link to="/privacy" style={linkStyle}>Chính sách bảo mật</Link></li>
            <li><Link to="/policies#shipping" style={linkStyle}>Chính sách vận chuyển</Link></li>
            <li><Link to="/policies#returns" style={linkStyle}>Chính sách đổi trả</Link></li>
            <li><Link to="/policies#payment" style={linkStyle}>Phương thức thanh toán</Link></li>
          </ul>
        </div>

        <div>
          <h4 style={{ color: '#ffffff', margin: '0 0 14px', fontSize: '15px', fontWeight: '700' }}>
            Chăm sóc khách hàng
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <li><Link to="/support" style={linkStyle}>Trung tâm trợ giúp</Link></li>
            <li><Link to="/support#faq" style={linkStyle}>Câu hỏi thường gặp</Link></li>
            <li><Link to="/support#contact" style={linkStyle}>Gửi yêu cầu hỗ trợ</Link></li>
            <li><Link to="/support#track" style={linkStyle}>Tra cứu phiếu hỗ trợ</Link></li>
            <li><Link to="/orders" style={linkStyle}>Theo dõi đơn hàng</Link></li>
          </ul>
          <p style={{ lineHeight: '1.6', margin: '0 0 4px', fontSize: '13px' }}>Email: support@uconext.vn</p>
          <p style={{ lineHeight: '1.6', margin: '0 0 4px', fontSize: '13px' }}>Tổng đài: 1900 6868 (08:00 – 21:00)</p>
        </div>
      </div>

      <div
        style={{
          maxWidth: '1440px',
          margin: '0 auto',
          textAlign: 'center',
          paddingTop: '18px',
          borderTop: '1px solid var(--footer-border)',
          fontSize: '12px',
          color: isDark ? 'var(--text-muted)' : 'rgba(255,255,255,0.5)',
        }}
      >
        © 2026 UCONEXT • Tiện ích • Kết nối • Xu hướng. Bảo lưu mọi quyền. Thanh toán bảo mật qua VNPAY và COD.
      </div>
    </footer>
  );
};

export default Footer;
