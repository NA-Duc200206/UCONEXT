import { z } from 'zod';
import { objectIdSchema, safeImageUrlSchema } from './common';

const campaignBaseSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(160),
  subtitle: z.string().trim().max(400).optional().or(z.literal('')),
  badgeText: z.string().trim().max(40).optional().or(z.literal('')),
  bannerImage: safeImageUrlSchema.optional().or(z.literal('')),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{3,8}$/, 'Accent color must be a valid hex color.')
    .optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  discountLabel: z.string().trim().max(60).optional().or(z.literal('')),
  linkedCouponCode: z.string().trim().max(40).optional().or(z.literal('')),
  featuredProductIds: z.array(objectIdSchema).max(24).optional(),
  isActive: z.boolean().optional(),
  priority: z.coerce.number().int().min(-100).max(1000).optional(),
});

export const createCampaignSchema = campaignBaseSchema.refine(
  (data) => data.endDate.getTime() > data.startDate.getTime(),
  {
    message: 'Campaign end date must be after start date.',
    path: ['endDate'],
  }
);

export const updateCampaignSchema = campaignBaseSchema.partial().refine(
  (data) => {
    if (data.startDate && data.endDate) {
      return data.endDate.getTime() > data.startDate.getTime();
    }
    return true;
  },
  {
    message: 'Campaign end date must be after start date.',
    path: ['endDate'],
  }
);
