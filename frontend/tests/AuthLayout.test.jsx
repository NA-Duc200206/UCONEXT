import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuthLayout from '../src/components/auth/AuthLayout';

vi.mock('../src/context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false, toggleTheme: vi.fn() }),
}));

describe('AuthLayout minimal header', () => {
  it('omits the Light/Dark theme switcher and uses an icon-only back link', () => {
    render(
      <MemoryRouter>
        <AuthLayout backTo="/" brandPanel={<div>Brand</div>}>
          <div>Form Content</div>
        </AuthLayout>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: /light|dark|sáng|tối/i })).toBeNull();

    const backLink = screen.getByRole('link', { name: /quay lại trang chủ/i });
    expect(backLink).toHaveAttribute('href', '/');
    expect(backLink.textContent.trim()).toBe('');
  });
});
