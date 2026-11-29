import crypto from 'crypto';
import mongoose from 'mongoose';
import { Order, SupportTicket } from '../models';
import { getIO } from '../config/socket';
import { auditService } from './auditService';
import { emailService } from './emailService';

function createSupportError(message: string, statusCode = 400) {
  const error: any = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function generateTicketCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `UC-SUP-${suffix}`;
}

async function generateUniqueTicketCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateTicketCode();
    const existing = await SupportTicket.exists({ ticketCode: code });
    if (!existing) return code;
  }
  return `UC-SUP-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

export const supportService = {
  async createTicket(data: any, userDoc?: any) {
    const userId = userDoc?._id ? String(userDoc._id) : null;
    let resolvedOrderId: string | null = null;
    let resolvedOrderCode = data.orderCode ? String(data.orderCode).trim() : '';

    if (data.orderId) {
      if (!mongoose.Types.ObjectId.isValid(String(data.orderId))) {
        throw createSupportError('Invalid order ID.', 400);
      }
      const order: any = await Order.findById(data.orderId).select('_id userId').lean();
      if (!order) {
        throw createSupportError('Referenced order not found.', 404);
      }
      if (userId && String(order.userId) !== userId && userDoc?.role !== 'admin') {
        throw createSupportError('You are not authorized to reference this order.', 403);
      }
      resolvedOrderId = String(order._id);
      if (!resolvedOrderCode) {
        resolvedOrderCode = `#${String(order._id).slice(-8).toUpperCase()}`;
      }
    }

    const ticketCode = await generateUniqueTicketCode();
    const normalizedEmail = String(data.email).trim().toLowerCase();

    const ticket: any = await SupportTicket.create({
      ticketCode,
      userId: userId ? (new mongoose.Types.ObjectId(userId) as any) : null,
      name: String(data.name).trim(),
      email: normalizedEmail,
      orderId: resolvedOrderId ? (new mongoose.Types.ObjectId(resolvedOrderId) as any) : null,
      orderCode: resolvedOrderCode || undefined,
      category: data.category || 'other',
      subject: String(data.subject).trim(),
      message: String(data.message).trim(),
      status: 'open',
    });

    await emailService
      .sendSupportTicketConfirmation({
        to: ticket.email,
        name: ticket.name,
        ticketCode: ticket.ticketCode,
        subject: ticket.subject,
      })
      .catch(() => false);

    return { ...ticket.toObject(), id: ticket._id };
  },

  async lookupTicket(ticketCode: string, email: string) {
    const normalizedCode = String(ticketCode || '').trim().toUpperCase();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const ticket: any = await SupportTicket.findOne({
      ticketCode: normalizedCode,
      email: normalizedEmail,
    })
      .select('ticketCode name category subject message status adminReply repliedAt orderCode createdAt updatedAt')
      .lean();

    if (!ticket) {
      throw createSupportError('Ticket not found.', 404);
    }

    return { ...ticket, id: ticket._id };
  },

  async getUserTickets(userId: string) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return [];
    }
    const tickets = await SupportTicket.find({
      userId: new mongoose.Types.ObjectId(userId) as any,
    })
      .sort({ createdAt: -1 })
      .lean();
    return tickets.map((t: any) => ({ ...t, id: t._id }));
  },

  async getAllTicketsAdmin(params: {
    status?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const pageNum = Math.max(1, Number(params.page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(params.limit) || 20));
    const query: any = {};

    if (params.status && params.status !== 'all') {
      query.status = params.status;
    }
    if (params.category && params.category !== 'all') {
      query.category = params.category;
    }
    if (params.search && params.search.trim()) {
      const escaped = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { ticketCode: regex },
        { subject: regex },
        { email: regex },
        { name: regex },
      ];
    }

    const skip = (pageNum - 1) * limitNum;
    const [tickets, totalTickets] = await Promise.all([
      SupportTicket.find(query)
        .populate('userId', 'name email')
        .populate('repliedBy', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      SupportTicket.countDocuments(query),
    ]);

    return {
      tickets: tickets.map((t: any) => ({ ...t, id: t._id })),
      totalTickets,
      totalPages: Math.ceil(totalTickets / limitNum),
      currentPage: pageNum,
      limit: limitNum,
    };
  },

  async updateTicketAdmin(
    id: string,
    data: { status?: string; adminReply?: string },
    actorId?: string,
    ipAddress?: string
  ) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createSupportError('Ticket not found.', 404);
    }

    const ticket = await SupportTicket.findById(id);
    if (!ticket) {
      throw createSupportError('Ticket not found.', 404);
    }

    const oldSnapshot = {
      status: ticket.status,
      adminReply: ticket.adminReply || '',
    };

    const replyChanged =
      data.adminReply !== undefined &&
      String(data.adminReply).trim() !== (ticket.adminReply || '');

    if (data.status !== undefined) {
      ticket.status = data.status as any;
    }
    if (data.adminReply !== undefined) {
      ticket.adminReply = String(data.adminReply).trim();
      if (ticket.adminReply) {
        ticket.repliedAt = new Date();
        if (actorId && mongoose.Types.ObjectId.isValid(actorId)) {
          ticket.repliedBy = new mongoose.Types.ObjectId(actorId) as any;
        }
      }
    }

    await ticket.save();

    await auditService.record({
      userId: actorId,
      action: 'SUPPORT_TICKET_UPDATE',
      targetType: 'SupportTicket',
      targetId: String(ticket._id),
      oldValue: oldSnapshot,
      newValue: {
        status: ticket.status,
        adminReply: ticket.adminReply || '',
      },
      ipAddress,
    });

    if (replyChanged && ticket.adminReply) {
      await emailService
        .sendSupportTicketReply({
          to: ticket.email,
          name: ticket.name,
          ticketCode: ticket.ticketCode,
          subject: ticket.subject,
          status: ticket.status,
          adminReply: ticket.adminReply,
        })
        .catch(() => false);
    }

    const io = getIO();
    if (io && ticket.userId) {
      io.to(`user:${String(ticket.userId)}`).emit('support:ticket_updated', {
        id: String(ticket._id),
        ticketCode: ticket.ticketCode,
        status: ticket.status,
        adminReply: ticket.adminReply,
        repliedAt: ticket.repliedAt,
      });
    }

    return { ...ticket.toObject(), id: ticket._id };
  },
};
