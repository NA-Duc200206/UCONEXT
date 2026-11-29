import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const LegalPageLayout = ({
  badge = 'Thông tin UCONEXT',
  title,
  subtitle,
  updatedAt = '29/11/2026',
  sections = [],
  children,
}) => {
  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '32px 24px 72px' }}>
      <nav
        aria-label="Breadcrumb"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '13px',
          color: 'var(--text-muted)',
          marginBottom: '20px',
        }}
      >
        <Link to="/" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>
          Trang chủ
        </Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{title}</span>
      </nav>

      <header
        style={{
          padding: '28px 32px',
          borderRadius: '20px',
          background: 'var(--glass-bg)',
          border: '1px solid var(--glass-border)',
          marginBottom: '28px',
        }}
      >
        <span
          style={{
            display: 'inline-block',
            fontSize: '11px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#2454F4',
            background: 'rgba(36, 84, 244, 0.1)',
            padding: '4px 10px',
            borderRadius: '999px',
            marginBottom: '12px',
          }}
        >
          {badge}
        </span>
        <h1
          style={{
            margin: '0 0 8px',
            fontSize: 'clamp(24px, 3vw, 34px)',
            fontWeight: 800,
            letterSpacing: '-0.025em',
            color: 'var(--text-primary)',
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              margin: '0 0 10px',
              fontSize: '15px',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              maxWidth: '780px',
            }}
          >
            {subtitle}
          </p>
        )}
        <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
          Cập nhật lần cuối: {updatedAt}
        </div>
      </header>

      <div
        className="legal-layout-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: sections.length > 0 ? '250px minmax(0, 1fr)' : '1fr',
          gap: '28px',
          alignItems: 'start',
        }}
      >
        {sections.length > 0 && (
          <aside
            className="legal-toc"
            aria-label="Mục lục"
            style={{
              position: 'sticky',
              top: '96px',
              padding: '18px',
              borderRadius: '16px',
              background: 'var(--glass-bg)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-muted)',
                marginBottom: '12px',
              }}
            >
              Nội dung chính
            </div>
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    style={{
                      display: 'block',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      textDecoration: 'none',
                    }}
                  >
                    {sec.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}

        <article
          style={{
            padding: '28px 32px',
            borderRadius: '20px',
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-secondary)',
            fontSize: '14.5px',
            lineHeight: 1.75,
          }}
        >
          {children}
        </article>
      </div>

      <style>{`
        .legal-toc a:hover {
          background: var(--bg-secondary);
          color: var(--brand);
        }
        @media (max-width: 900px) {
          .legal-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .legal-toc {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
};

export default LegalPageLayout;
