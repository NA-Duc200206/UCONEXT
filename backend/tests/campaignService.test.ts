import http from 'http';
import { AddressInfo } from 'net';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { connectTestDB, clearTestDB, disconnectTestDB } from './dbHelper';
import { createApp } from '../src/app';
import { AuditLog, Campaign, Category, Coupon, Product, User } from '../src/models';
import { authService } from '../src/services/authService';

describe('Campaigns (Events / Flash Sales) CRUD & active storefront API', () => {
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

  async function createAdminAndCustomer() {
    const admin = await authService.register('Admin Boss', 'admin@camp.test', 'StrongPass1', '127.0.0.1');
    await User.findByIdAndUpdate(admin.user.id, { role: 'admin' });
    const customer = await authService.register('Shopper', 'user@camp.test', 'StrongPass1', '127.0.0.1');
    return { admin, customer };
  }

  it('enforces Admin RBAC, validates endDate > startDate, and records AuditLog on CRUD', async () => {
    const { admin, customer } = await createAdminAndCustomer();
    const now = Date.now();

    const forbiddenRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customer.token}`,
      },
      body: JSON.stringify({
        title: 'Unauthorized Event',
        startDate: new Date(now - 3600_000).toISOString(),
        endDate: new Date(now + 3600_000).toISOString(),
      }),
    });
    expect(forbiddenRes.status).toBe(403);

    const invalidDateRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        title: 'Invalid Date Event',
        startDate: new Date(now + 7200_000).toISOString(),
        endDate: new Date(now + 3600_000).toISOString(),
      }),
    });
    expect(invalidDateRes.status).toBe(400);

    const createRes = await fetch(`${baseUrl}/api/campaigns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        title: 'Flash Sale Cuối Tuần',
        subtitle: 'Giảm sâu đến 35% nhiều thiết bị công nghệ',
        badgeText: 'FLASH SALE',
        discountLabel: 'Giảm đến 35%',
        startDate: new Date(now - 3600_000).toISOString(),
        endDate: new Date(now + 86_400_000).toISOString(),
        priority: 10,
      }),
    });
    expect(createRes.status).toBe(201);
    const created: any = await createRes.json();
    const campaignId = created.campaign._id || created.campaign.id;
    expect(created.campaign.slug).toBeTruthy();

    const updateRes = await fetch(`${baseUrl}/api/campaigns/${campaignId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({ title: 'Flash Sale Siêu Hội', priority: 20 }),
    });
    expect(updateRes.status).toBe(200);

    const delRes = await fetch(`${baseUrl}/api/campaigns/${campaignId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${admin.token}` },
    });
    expect(delRes.status).toBe(200);

    const softDeleted = await Campaign.findById(campaignId).lean();
    expect(softDeleted?.isDeleted).toBe(true);

    const auditCount = await AuditLog.countDocuments({ targetType: 'Campaign' });
    expect(auditCount).toBe(3);
  });

  it('returns only currently active campaigns sorted by priority with populated products and linked coupon', async () => {
    const category = await Category.create({ name: 'Audio', slug: 'audio' });
    const product = await Product.create({
      name: 'ANC Studio Headphones',
      slug: 'anc-studio-headphones',
      price: 2_100_000,
      originalPrice: 3_000_000,
      saleEndsAt: new Date(Date.now() + 86_400_000),
      stock: 15,
      categoryId: category._id,
    } as any);

    const now = Date.now();
    await Coupon.create({
      code: 'FLASHSALE15',
      description: 'Giảm 15% cho đơn Flash Sale',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 500_000,
      maxDiscountAmount: 300_000,
      startDate: new Date(now - 3600_000),
      endDate: new Date(now + 86_400_000),
      usageLimit: 100,
      usedCount: 0,
      perUserLimit: 1,
      isActive: true,
      isDeleted: false,
    });

    await Campaign.create([
      {
        title: 'Low Priority Active',
        slug: 'low-priority-active',
        startDate: new Date(now - 3600_000),
        endDate: new Date(now + 86_400_000),
        priority: 1,
        isActive: true,
        isDeleted: false,
      },
      {
        title: 'Top Priority Flash Sale',
        slug: 'top-priority-flash-sale',
        badgeText: 'FLASH SALE',
        linkedCouponCode: 'FLASHSALE15',
        featuredProductIds: [product._id],
        startDate: new Date(now - 3600_000),
        endDate: new Date(now + 86_400_000),
        priority: 10,
        isActive: true,
        isDeleted: false,
      },
      {
        title: 'Ended Campaign',
        slug: 'ended-campaign',
        startDate: new Date(now - 86_400_000),
        endDate: new Date(now - 3600_000),
        priority: 99,
        isActive: true,
        isDeleted: false,
      },
      {
        title: 'Inactive Campaign',
        slug: 'inactive-campaign',
        startDate: new Date(now - 3600_000),
        endDate: new Date(now + 86_400_000),
        priority: 50,
        isActive: false,
        isDeleted: false,
      },
    ] as any);

    const res = await fetch(`${baseUrl}/api/campaigns/active`);
    expect(res.status).toBe(200);
    const data: any = await res.json();
    expect(data.campaigns.map((c: any) => c.title)).toEqual([
      'Top Priority Flash Sale',
      'Low Priority Active',
    ]);
    expect(data.campaigns[0].featuredProducts).toHaveLength(1);
    expect(data.campaigns[0].featuredProducts[0].discountPercent).toBe(30);
    expect(data.campaigns[0].linkedCoupon?.code).toBe('FLASHSALE15');
  });
});
