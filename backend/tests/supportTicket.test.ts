import http from 'http';
import { AddressInfo } from 'net';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { connectTestDB, clearTestDB, disconnectTestDB } from './dbHelper';
import { createApp } from '../src/app';
import { AuditLog, Category, Order, Product, User } from '../src/models';
import { authService } from '../src/services/authService';
import { emailService } from '../src/services/emailService';

describe('Support Ticket API (customer, guest lookup, admin reply)', () => {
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
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await disconnectTestDB();
  });

  it('allows guest ticket creation, case-insensitive lookup, and prevents enumeration on mismatch', async () => {
    const confirmSpy = vi
      .spyOn(emailService, 'sendSupportTicketConfirmation')
      .mockResolvedValue(true);

    const createRes = await fetch(`${baseUrl}/api/support/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Lê Minh Tuấn',
        email: 'Tuan.Guest@Example.com',
        category: 'shipping',
        subject: 'Hỏi về thời gian giao hàng',
        message: 'Mình muốn kiểm tra dự kiến giao hàng đến Hà Nội mất bao lâu.',
      }),
    });

    expect(createRes.status).toBe(201);
    const created: any = await createRes.json();
    expect(created.ticket.ticketCode).toMatch(/^UC-SUP-[A-Z0-9]{6}$/);
    expect(created.ticket.status).toBe('open');
    expect(confirmSpy).toHaveBeenCalledTimes(1);

    // Valid lookup with different email case succeeds
    const validLookup = await fetch(`${baseUrl}/api/support/tickets/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticketCode: created.ticket.ticketCode,
        email: 'tuan.guest@example.com',
      }),
    });
    expect(validLookup.status).toBe(200);
    const lookupData: any = await validLookup.json();
    expect(lookupData.ticket.subject).toBe('Hỏi về thời gian giao hàng');

    // Wrong email & wrong code produce identical 404 response
    const wrongEmailRes = await fetch(`${baseUrl}/api/support/tickets/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticketCode: created.ticket.ticketCode,
        email: 'someoneelse@example.com',
      }),
    });
    const wrongCodeRes = await fetch(`${baseUrl}/api/support/tickets/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticketCode: 'UC-SUP-ZZZZZZ',
        email: 'tuan.guest@example.com',
      }),
    });

    expect(wrongEmailRes.status).toBe(404);
    expect(wrongCodeRes.status).toBe(404);
    expect(await wrongEmailRes.json()).toEqual(await wrongCodeRes.json());
  });

  it('links authenticated customer order, blocks foreign orderId, and lets Admin reply with AuditLog', async () => {
    const replySpy = vi.spyOn(emailService, 'sendSupportTicketReply').mockResolvedValue(true);
    vi.spyOn(emailService, 'sendSupportTicketConfirmation').mockResolvedValue(true);

    const admin = await authService.register('Admin CS', 'admin@support.test', 'StrongPass1', '127.0.0.1');
    await User.findByIdAndUpdate(admin.user.id, { role: 'admin' });
    const customer = await authService.register('Khách A', 'khacha@support.test', 'StrongPass1', '127.0.0.1');
    const other = await authService.register('Khách B', 'khachb@support.test', 'StrongPass1', '127.0.0.1');

    const cat = await Category.create({ name: 'Audio', slug: 'audio' });
    const prod = await Product.create({
      name: 'Earbuds Pro',
      slug: 'earbuds-pro',
      price: 1_500_000,
      stock: 10,
      categoryId: cat._id,
    } as any);

    const customerOrder = await Order.create({
      userId: customer.user.id,
      shippingAddress: '123 Q1 HCM',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: 'pending',
      items: [{ productId: prod._id, name: prod.name, price: prod.price, quantity: 1 }],
      totalAmount: prod.price,
      statusHistory: [{ status: 'pending', timestamp: new Date() }],
    } as any);

    const otherOrder = await Order.create({
      userId: other.user.id,
      shippingAddress: '456 Q3 HCM',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      status: 'pending',
      items: [{ productId: prod._id, name: prod.name, price: prod.price, quantity: 1 }],
      totalAmount: prod.price,
      statusHistory: [{ status: 'pending', timestamp: new Date() }],
    } as any);

    // Reject foreign orderId
    const badOrderRes = await fetch(`${baseUrl}/api/support/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customer.token}`,
      },
      body: JSON.stringify({
        name: 'Khách A',
        email: 'khacha@support.test',
        orderId: String(otherOrder._id),
        category: 'order',
        subject: 'Kiểm tra đơn',
        message: 'Tôi cần kiểm tra đơn này.',
      }),
    });
    expect(badOrderRes.status).toBe(403);

    // Create with own orderId
    const okRes = await fetch(`${baseUrl}/api/support/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customer.token}`,
      },
      body: JSON.stringify({
        name: 'Khách A',
        email: 'khacha@support.test',
        orderId: String(customerOrder._id),
        category: 'order',
        subject: 'Đổi địa chỉ giao hàng',
        message: 'Nhờ shop hỗ trợ cập nhật số nhà giúp mình.',
      }),
    });
    expect(okRes.status).toBe(201);
    const created: any = await okRes.json();
    const ticketId = created.ticket._id || created.ticket.id;

    // Non-admin blocked from admin list
    const forbiddenList = await fetch(`${baseUrl}/api/support/tickets`, {
      headers: { Authorization: `Bearer ${customer.token}` },
    });
    expect(forbiddenList.status).toBe(403);

    // Admin replies and resolves
    const patchRes = await fetch(`${baseUrl}/api/support/tickets/${ticketId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        status: 'resolved',
        adminReply: 'UCONEXT đã cập nhật địa chỉ giao hàng mới cho đơn của bạn.',
      }),
    });
    expect(patchRes.status).toBe(200);
    const patched: any = await patchRes.json();
    expect(patched.ticket.status).toBe('resolved');
    expect(patched.ticket.adminReply).toContain('địa chỉ giao hàng mới');
    expect(replySpy).toHaveBeenCalledTimes(1);

    // Customer sees reply via GET /api/support/tickets/mine
    const mineRes = await fetch(`${baseUrl}/api/support/tickets/mine`, {
      headers: { Authorization: `Bearer ${customer.token}` },
    });
    expect(mineRes.status).toBe(200);
    const mineData: any = await mineRes.json();
    expect(mineData.tickets).toHaveLength(1);
    expect(mineData.tickets[0].adminReply).toContain('địa chỉ giao hàng mới');

    // AuditLog recorded
    const auditLogs = await AuditLog.countDocuments({ targetType: 'SupportTicket' });
    expect(auditLogs).toBe(1);
  });
});
