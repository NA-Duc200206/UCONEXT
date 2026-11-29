import { z } from 'zod';
import { emailSchema, objectIdSchema } from './common';

export const supportCategoryEnum = z.enum([
  'order',
  'payment',
  'shipping',
  'return',
  'account',
  'other',
]);

export const supportStatusEnum = z.enum(['open', 'in_progress', 'resolved', 'closed']);

export const createSupportTicketSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: emailSchema,
  orderId: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : v),
    objectIdSchema.optional()
  ),
  orderCode: z.string().trim().max(40).optional().or(z.literal('')),
  category: supportCategoryEnum.default('other'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters.').max(180),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(3000),
});

export const lookupSupportTicketSchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^UC-SUP-[A-Z0-9]{6}$/, 'Invalid ticket code format.'),
  email: emailSchema,
});

export const listSupportTicketsQuerySchema = z.object({
  status: z.union([supportStatusEnum, z.literal('all')]).optional(),
  category: z.union([supportCategoryEnum, z.literal('all')]).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateSupportTicketSchema = z
  .object({
    status: supportStatusEnum.optional(),
    adminReply: z.string().trim().max(3000).optional(),
  })
  .refine((data) => data.status !== undefined || data.adminReply !== undefined, {
    message: 'Either status or adminReply must be provided.',
  });
