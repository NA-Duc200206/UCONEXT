import http from 'http';
import { AddressInfo } from 'net';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { connectTestDB, clearTestDB, disconnectTestDB } from './dbHelper';
import { createApp } from '../src/app';
import { Coupon } from '../src/models';
import { authService } from '../src/services/authService';

describe('Extended user profile fields and Saved Voucher wallet API', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    await connectTestDB();
    const app = createApp({ disableRateLimit: true });
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectTestDB();
  });

  it('updates and clears phone, dateOfBirth, and gender via PUT /api/auth/me', async () => {
    const auth = await authService.register('Minh Anh', 'minhanh@profile.test', 'StrongPass1', '127.0.0.1');

    const updateRes = await fetch(`${baseUrl}/api/auth/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        name: 'Nguyễn Minh Anh',
        phone: '0912345678',
        dateOfBirth: '1999-05-15',
        gender: 'female',
      }),
    });
    expect(updateRes.status).toBe(200);
    const updated: any = await updateRes.json();
    expect(updated.user.phone).toBe('0912345678');
    expect(updated.user.gender).toBe('female');
    expect(updated.user.dateOfBirth).toContain('1999-05-15');
    expect(updated.user.authProvider).toBe('local');
    expect(updated.user.createdAt).toBeTruthy();

    // Clearing optional fields succeeds cleanly
    const clearRes = await fetch(`${baseUrl}/api/auth/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        phone: '',
        dateOfBirth: null,
        gender: 'prefer_not_to_say',
      }),
    });
    expect(clearRes.status).toBe(200);
    const cleared: any = await clearRes.json();
    expect(cleared.user.phone).toBe('');
    expect(cleared.user.dateOfBirth).toBeNull();

    // Future date of birth rejected
    const futureRes = await fetch(`${baseUrl}/api/auth/me`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({
        dateOfBirth: '2099-01-01',
      }),
    });
    expect(futureRes.status).toBe(400);
  });

  it('saves, lists, and removes vouchers in the authenticated user wallet', async () => {
    const auth = await authService.register('Voucher Fan', 'fan@voucher.test', 'StrongPass1', '127.0.0.1');
    const now = Date.now();
    const activeCoupon = await Coupon.create({
      code: 'SAVE100K',
      description: 'Giảm 100K đơn từ 1 triệu',
      discountType: 'fixed',
      discountValue: 100_000,
      minOrderAmount: 1_000_000,
      startDate: new Date(now - 3600_000),
      endDate: new Date(now + 86_400_000),
      usageLimit: 50,
      usedCount: 0,
      perUserLimit: 1,
      isActive: true,
      isDeleted: false,
    });
    const inactiveCoupon = await Coupon.create({
      code: 'OFFLINE50',
      discountType: 'fixed',
      discountValue: 50_000,
      minOrderAmount: 0,
      startDate: new Date(now - 3600_000),
      endDate: new Date(now + 86_400_000),
      usageLimit: 50,
      usedCount: 0,
      perUserLimit: 1,
      isActive: false,
      isDeleted: false,
    });

    // Save idempotently twice
    const save1 = await fetch(`${baseUrl}/api/auth/vouchers/${activeCoupon._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(save1.status).toBe(200);
    const save2 = await fetch(`${baseUrl}/api/auth/vouchers/${activeCoupon._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(save2.status).toBe(200);
    const save2Data: any = await save2.json();
    expect(save2Data.savedCoupons).toHaveLength(1);

    // Reject saving inactive coupon
    const inactiveRes = await fetch(`${baseUrl}/api/auth/vouchers/${inactiveCoupon._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(inactiveRes.status).toBe(400);

    // List saved vouchers
    const listRes = await fetch(`${baseUrl}/api/auth/vouchers`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(listRes.status).toBe(200);
    const listData: any = await listRes.json();
    expect(listData.vouchers).toHaveLength(1);
    expect(listData.vouchers[0].code).toBe('SAVE100K');
    expect(listData.vouchers[0].status).toBe('active');

    // Remove voucher
    const delRes = await fetch(`${baseUrl}/api/auth/vouchers/${activeCoupon._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    expect(delRes.status).toBe(200);
    const delData: any = await delRes.json();
    expect(delData.savedCoupons).toHaveLength(0);
  });
});
