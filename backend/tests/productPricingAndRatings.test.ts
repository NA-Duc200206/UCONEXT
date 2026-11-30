import http from 'http';
import { AddressInfo } from 'net';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { connectTestDB, clearTestDB, disconnectTestDB } from './dbHelper';
import { createApp } from '../src/app';
import { Category, Product, User } from '../src/models';
import { authService } from '../src/services/authService';
import { orderService } from '../src/services/orderService';
import { reviewService } from '../src/services/reviewService';
import { emailService } from '../src/services/emailService';
import { getEffectiveProductPrice, revertExpiredProductSales } from '../src/utils/pricing';

describe('Product sale pricing, expiry enforcement, and denormalized ratings', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    await connectTestDB();
    vi.spyOn(emailService, 'sendOrderConfirmation').mockResolvedValue(true);
    vi.spyOn(emailService, 'sendOrderStatusUpdate').mockResolvedValue(true);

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

  it('computes active sale pricing and reverts expired flash-sale price via getEffectiveProductPrice', () => {
    const now = new Date('2026-11-29T12:00:00Z');
    const active = getEffectiveProductPrice(
      {
        price: 750_000,
        originalPrice: 1_000_000,
        saleEndsAt: new Date('2026-11-30T12:00:00Z'),
      },
      now
    );
    expect(active.price).toBe(750_000);
    expect(active.originalPrice).toBe(1_000_000);
    expect(active.isOnSale).toBe(true);
    expect(active.discountPercent).toBe(25);

    const expired = getEffectiveProductPrice(
      {
        price: 750_000,
        originalPrice: 1_000_000,
        saleEndsAt: new Date('2026-11-29T11:59:59Z'),
      },
      now
    );
    expect(expired.price).toBe(1_000_000);
    expect(expired.originalPrice).toBeUndefined();
    expect(expired.isOnSale).toBe(false);
    expect(expired.discountPercent).toBe(0);
  });

  it('rejects originalPrice <= price with HTTP 400 on product creation', async () => {
    const adminAuth = await authService.register('Admin User', 'admin@pricing.test', 'StrongPass1', '127.0.0.1');
    await User.findByIdAndUpdate(adminAuth.user.id, { role: 'admin' });
    const category = await Category.create({ name: 'Audio', slug: 'audio' });

    const res = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminAuth.token}`,
      },
      body: JSON.stringify({
        name: 'Bad Discount Headphones',
        price: 1_000_000,
        originalPrice: 900_000,
        stock: 10,
        categoryId: String(category._id),
      }),
    });

    expect(res.status).toBe(400);
  });

  it('charges originalPrice in orderService.createOrder when saleEndsAt expired before cleanup runs', async () => {
    const customer = await authService.register('Buyer One', 'buyer@pricing.test', 'StrongPass1', '127.0.0.1');
    const category = await Category.create({ name: 'Watches', slug: 'watches' });
    const product = await Product.create({
      name: 'Flash Sale Watch',
      slug: 'flash-sale-watch',
      price: 1_500_000,
      originalPrice: 2_000_000,
      saleEndsAt: new Date(Date.now() - 60_000),
      stock: 5,
      categoryId: category._id,
    } as any);

    const order = await orderService.createOrder(String(customer.user.id), {
      items: [{ productId: String(product._id), quantity: 2 }],
      shippingAddress: {
        fullName: 'Buyer One',
        phone: '0901234567',
        address: '123 Le Loi, Q1, HCM',
      },
      paymentMethod: 'COD',
    });

    expect(order.totalAmount).toBe(4_000_000);
    expect(order.items[0].price).toBe(2_000_000);
  });

  it('reverts expired product sales in MongoDB via revertExpiredProductSales', async () => {
    const category = await Category.create({ name: 'Skincare', slug: 'skincare' });
    const expiredProduct = await Product.create({
      name: 'Expired Serum',
      slug: 'expired-serum',
      price: 400_000,
      originalPrice: 500_000,
      saleEndsAt: new Date(Date.now() - 10_000),
      stock: 8,
      categoryId: category._id,
    } as any);
    const activeProduct = await Product.create({
      name: 'Active Serum',
      slug: 'active-serum',
      price: 400_000,
      originalPrice: 500_000,
      saleEndsAt: new Date(Date.now() + 3_600_000),
      stock: 8,
      categoryId: category._id,
    } as any);

    const revertedCount = await revertExpiredProductSales();
    expect(revertedCount).toBe(1);

    const refreshedExpired: any = await Product.findById(expiredProduct._id).lean();
    const refreshedActive: any = await Product.findById(activeProduct._id).lean();
    expect(refreshedExpired.price).toBe(500_000);
    expect(refreshedExpired.originalPrice).toBeUndefined();
    expect(refreshedExpired.saleEndsAt).toBeUndefined();
    expect(refreshedActive.price).toBe(400_000);
    expect(refreshedActive.originalPrice).toBe(500_000);
  });

  it('syncs Product.ratingAverage and reviewCount on add/delete and exposes GET /api/reviews/mine', async () => {
    const user1 = await authService.register('Reviewer 1', 'rev1@pricing.test', 'StrongPass1', '127.0.0.1');
    const user2 = await authService.register('Reviewer 2', 'rev2@pricing.test', 'StrongPass1', '127.0.0.1');
    const category = await Category.create({ name: 'Fragrance', slug: 'fragrance' });
    const product = await Product.create({
      name: 'Signature EDP',
      slug: 'signature-edp',
      price: 2_500_000,
      stock: 10,
      categoryId: category._id,
    } as any);

    const r1 = await reviewService.addReview(String(user1.user.id), String(product._id), 5, 'Mùi hương rất bền!');
    await reviewService.addReview(String(user2.user.id), String(product._id), 4, 'Đóng gói đẹp.');

    let updatedProduct: any = await Product.findById(product._id).lean();
    expect(updatedProduct.ratingAverage).toBe(4.5);
    expect(updatedProduct.reviewCount).toBe(2);

    const mineRes = await fetch(`${baseUrl}/api/reviews/mine`, {
      headers: { Authorization: `Bearer ${user1.token}` },
    });
    expect(mineRes.status).toBe(200);
    const mineData: any = await mineRes.json();
    expect(mineData.reviews).toHaveLength(1);
    expect(mineData.reviews[0].rating).toBe(5);
    expect(mineData.reviews[0].product.name).toBe('Signature EDP');

    await reviewService.deleteReview(String(r1._id), String(user1.user.id), false);
    updatedProduct = await Product.findById(product._id).lean();
    expect(updatedProduct.ratingAverage).toBe(4);
    expect(updatedProduct.reviewCount).toBe(1);
  });

  it('filters active onSale products and sorts by discount_desc via GET /api/products', async () => {
    const category = await Category.create({ name: 'Fashion', slug: 'fashion' });
    await Product.create([
      {
        name: 'Regular Coat',
        slug: 'regular-coat',
        price: 1_000_000,
        stock: 5,
        categoryId: category._id,
      },
      {
        name: 'Small Deal Jacket',
        slug: 'small-deal-jacket',
        price: 900_000,
        originalPrice: 1_000_000,
        saleEndsAt: new Date(Date.now() + 86_400_000),
        stock: 5,
        categoryId: category._id,
      },
      {
        name: 'Big Deal Jacket',
        slug: 'big-deal-jacket',
        price: 600_000,
        originalPrice: 1_000_000,
        saleEndsAt: new Date(Date.now() + 86_400_000),
        stock: 5,
        categoryId: category._id,
      },
      {
        name: 'Expired Deal Jacket',
        slug: 'expired-deal-jacket',
        price: 500_000,
        originalPrice: 1_000_000,
        saleEndsAt: new Date(Date.now() - 86_400_000),
        stock: 5,
        categoryId: category._id,
      },
    ] as any);

    const res = await fetch(`${baseUrl}/api/products?onSale=true&sort=discount_desc`);
    expect(res.status).toBe(200);
    const data: any = await res.json();
    expect(data.products.map((p: any) => p.name)).toEqual(['Big Deal Jacket', 'Small Deal Jacket']);
    expect(data.products[0].discountPercent).toBe(40);
    expect(data.products[1].discountPercent).toBe(10);
  });
});
