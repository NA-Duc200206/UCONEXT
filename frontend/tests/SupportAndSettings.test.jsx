import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Settings from '../src/pages/Settings';
import Support from '../src/pages/Support';

const mockUpdateProfile = vi.fn();
const mockGetVouchers = vi.fn();
const mockGetMyReviews = vi.fn();
const mockGetMyTickets = vi.fn();
const mockCreateTicket = vi.fn();
const mockLookupTicket = vi.fn();
const mockUpdateUser = vi.fn();

let mockAuthUser = {
  id: 'user-1',
  name: 'Nguyễn Minh Anh',
  email: 'anh@uconext.vn',
  phone: '0912345678',
  gender: 'female',
  dateOfBirth: '1999-05-15T00:00:00.000Z',
  authProvider: 'google',
  createdAt: '2026-01-10T00:00:00.000Z',
  savedAddresses: [],
  preferredCategories: [],
};

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({ user: mockAuthUser, updateUser: mockUpdateUser }),
}));

vi.mock('../src/context/ThemeContext', () => ({
  useTheme: () => ({ isDark: false, toggleTheme: vi.fn() }),
}));

vi.mock('../src/services/socket', () => ({
  subscribeToEvent: () => () => {},
}));

vi.mock('../src/services/api', () => ({
  api: {
    auth: {
      updateProfile: (...args) => mockUpdateProfile(...args),
      getVouchers: (...args) => mockGetVouchers(...args),
      removeVoucher: vi.fn(),
      getRecentlyViewed: vi.fn().mockResolvedValue({ products: [] }),
    },
    categories: {
      getAll: vi.fn().mockResolvedValue({ categories: [] }),
    },
    reviews: {
      getMine: (...args) => mockGetMyReviews(...args),
      delete: vi.fn(),
    },
    orders: {
      getMyOrders: vi.fn().mockResolvedValue({ orders: [] }),
    },
    support: {
      getMyTickets: (...args) => mockGetMyTickets(...args),
      createTicket: (...args) => mockCreateTicket(...args),
      lookupTicket: (...args) => mockLookupTicket(...args),
    },
  },
}));

describe('Stage 5: Tabbed Account Hub (Settings) & Customer Support', () => {
  beforeEach(() => {
    mockUpdateProfile.mockReset();
    mockGetVouchers.mockReset().mockResolvedValue({ vouchers: [] });
    mockGetMyReviews.mockReset().mockResolvedValue({ reviews: [] });
    mockGetMyTickets.mockReset().mockResolvedValue({ tickets: [] });
    mockCreateTicket.mockReset();
    mockLookupTicket.mockReset();
    mockUpdateUser.mockReset();
  });

  it('renders extended Profile fields and shows Google OAuth notice on Security tab', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Settings />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/số điện thoại/i)).toHaveValue('0912345678');
    expect(screen.getByLabelText(/ngày sinh/i)).toHaveValue('1999-05-15');
    expect(screen.getByLabelText(/giới tính/i)).toHaveValue('female');

    // Switch to Security tab -> Google user sees OAuth notice instead of password form
    fireEvent.click(screen.getByRole('tab', { name: /bảo mật/i }));
    expect(screen.getByText(/tài khoản đang đăng nhập qua google/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/mật khẩu hiện tại/i)).toBeNull();
  });

  it('filters FAQ, submits a support ticket, and looks up ticket status with admin reply', async () => {
    mockCreateTicket.mockResolvedValueOnce({
      ticket: { ticketCode: 'UC-SUP-8899AA', status: 'open' },
    });
    mockLookupTicket.mockResolvedValueOnce({
      ticket: {
        ticketCode: 'UC-SUP-8899AA',
        status: 'resolved',
        category: 'shipping',
        subject: 'Kiểm tra vận chuyển',
        message: 'Cho mình hỏi đơn bao giờ giao.',
        adminReply: 'Đơn của bạn sẽ giao trong sáng mai.',
        createdAt: '2026-11-29T10:00:00.000Z',
      },
    });

    render(
      <MemoryRouter initialEntries={['/support']}>
        <Support />
      </MemoryRouter>
    );

    // Search FAQ
    fireEvent.change(screen.getByLabelText(/tìm câu hỏi thường gặp/i), {
      target: { value: 'VNPAY' },
    });
    expect(screen.getByText(/thanh toán vnpay bị gián đoạn/i)).toBeInTheDocument();

    // Submit support ticket
    fireEvent.change(screen.getByLabelText(/tiêu đề/i), {
      target: { value: 'Kiểm tra vận chuyển' },
    });
    fireEvent.change(screen.getByLabelText(/nội dung chi tiết/i), {
      target: { value: 'Cho mình hỏi đơn hàng khi nào giao tới quận 1.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /gửi phiếu hỗ trợ/i }));

    await waitFor(() => expect(mockCreateTicket).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('UC-SUP-8899AA')).toBeInTheDocument();

    // Guest/ticket lookup
    fireEvent.change(screen.getByLabelText(/mã phiếu hỗ trợ/i), {
      target: { value: 'UC-SUP-8899AA' },
    });
    fireEvent.click(screen.getByRole('button', { name: /tra cứu phiếu/i }));

    await waitFor(() => expect(mockLookupTicket).toHaveBeenCalledWith('UC-SUP-8899AA', 'anh@uconext.vn'));
    expect(await screen.findByText('Đơn của bạn sẽ giao trong sáng mai.')).toBeInTheDocument();
  });
});
