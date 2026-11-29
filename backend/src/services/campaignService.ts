import mongoose from 'mongoose';
import { Campaign, Coupon, Product } from '../models';
import { cacheService, toSlug } from '../utils/cache';
import { applyEffectivePricing } from '../utils/pricing';
import { auditService } from './auditService';

const ACTIVE_CAMPAIGNS_CACHE_KEY = 'cache:campaigns:active';

function createCampaignError(message: string, statusCode = 400) {
  const error: any = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export const campaignService = {
  async getActiveCampaigns() {
    const cached = await cacheService.get<any[]>(ACTIVE_CAMPAIGNS_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const now = new Date();
    const campaigns = await Campaign.find({
      isDeleted: { $ne: true },
      isActive: true,
      startDate: { $lte: now },
      endDate: { $gte: now },
    })
      .sort({ priority: -1, createdAt: -1 })
      .lean();

    const productIdSet = new Set<string>();
    const couponCodeSet = new Set<string>();

    for (const c of campaigns) {
      if (Array.isArray(c.featuredProductIds)) {
        for (const pid of c.featuredProductIds.slice(0, 12)) {
          productIdSet.add(String(pid));
        }
      }
      if (c.linkedCouponCode) {
        couponCodeSet.add(String(c.linkedCouponCode).trim().toUpperCase());
      }
    }

    const [products, coupons] = await Promise.all([
      productIdSet.size > 0
        ? Product.find({
            _id: { $in: Array.from(productIdSet) },
            isDeleted: { $ne: true },
          })
            .populate('categoryId', 'name slug')
            .lean()
        : Promise.resolve([]),
      couponCodeSet.size > 0
        ? Coupon.find({
            code: { $in: Array.from(couponCodeSet) },
            isActive: true,
            isDeleted: { $ne: true },
            startDate: { $lte: now },
            endDate: { $gte: now },
          }).lean()
        : Promise.resolve([]),
    ]);

    const productMap = new Map<string, any>(
      products.map((p: any) => [
        String(p._id),
        applyEffectivePricing(
          {
            ...p,
            id: p._id,
            category: p.categoryId,
          },
          now
        ),
      ])
    );

    const couponMap = new Map<string, any>(
      coupons.map((cp: any) => [
        String(cp.code).toUpperCase(),
        {
          id: cp._id,
          _id: cp._id,
          code: cp.code,
          description: cp.description,
          discountType: cp.discountType,
          discountValue: cp.discountValue,
          minOrderAmount: cp.minOrderAmount,
          maxDiscountAmount: cp.maxDiscountAmount,
          endDate: cp.endDate,
        },
      ])
    );

    const enriched = campaigns.map((c: any) => {
      const featuredProducts = (c.featuredProductIds || [])
        .slice(0, 12)
        .map((pid: any) => productMap.get(String(pid)))
        .filter(Boolean);

      const linkedCoupon = c.linkedCouponCode
        ? couponMap.get(String(c.linkedCouponCode).toUpperCase()) || null
        : null;

      return {
        ...c,
        id: c._id,
        featuredProducts,
        linkedCoupon,
      };
    });

    await cacheService.set(ACTIVE_CAMPAIGNS_CACHE_KEY, enriched, 60);
    return enriched;
  },

  async getAllAdmin() {
    const campaigns = await Campaign.find({ isDeleted: { $ne: true } })
      .sort({ priority: -1, createdAt: -1 })
      .lean();
    return campaigns.map((c: any) => ({ ...c, id: c._id }));
  },

  async create(data: any, actorId?: string, ipAddress?: string) {
    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      throw createCampaignError('Campaign end date must be after start date.', 400);
    }

    const baseSlug = toSlug(data.title || 'campaign') || `campaign-${Date.now()}`;
    const conflict = await Campaign.findOne({ slug: baseSlug });
    const slug = conflict ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const campaign = await Campaign.create({
      title: String(data.title).trim(),
      slug,
      subtitle: data.subtitle ? String(data.subtitle).trim() : '',
      badgeText: data.badgeText ? String(data.badgeText).trim() : 'FLASH SALE',
      bannerImage: data.bannerImage ? String(data.bannerImage).trim() : '',
      accentColor: data.accentColor || '#2454F4',
      startDate,
      endDate,
      discountLabel: data.discountLabel ? String(data.discountLabel).trim() : '',
      linkedCouponCode: data.linkedCouponCode
        ? String(data.linkedCouponCode).trim().toUpperCase()
        : undefined,
      featuredProductIds: Array.isArray(data.featuredProductIds) ? data.featuredProductIds : [],
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      priority: data.priority !== undefined ? Number(data.priority) : 0,
    });

    await cacheService.invalidateByPrefix('cache:campaigns:');
    await auditService.record({
      userId: actorId,
      action: 'CAMPAIGN_CREATE',
      targetType: 'Campaign',
      targetId: String(campaign._id),
      newValue: { title: campaign.title, startDate: campaign.startDate, endDate: campaign.endDate },
      ipAddress,
    });

    return { ...campaign.toObject(), id: campaign._id };
  },

  async update(id: string, data: any, actorId?: string, ipAddress?: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createCampaignError('Campaign not found.', 404);
    }

    const campaign = await Campaign.findById(id);
    if (!campaign || campaign.isDeleted) {
      throw createCampaignError('Campaign not found.', 404);
    }

    const oldSnapshot = {
      title: campaign.title,
      isActive: campaign.isActive,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      priority: campaign.priority,
    };

    const nextStart = data.startDate !== undefined ? new Date(data.startDate) : campaign.startDate;
    const nextEnd = data.endDate !== undefined ? new Date(data.endDate) : campaign.endDate;
    if (nextEnd <= nextStart) {
      throw createCampaignError('Campaign end date must be after start date.', 400);
    }

    if (data.title !== undefined) campaign.title = String(data.title).trim();
    if (data.subtitle !== undefined) campaign.subtitle = String(data.subtitle).trim();
    if (data.badgeText !== undefined) campaign.badgeText = String(data.badgeText).trim();
    if (data.bannerImage !== undefined) campaign.bannerImage = String(data.bannerImage).trim();
    if (data.accentColor !== undefined) campaign.accentColor = String(data.accentColor).trim();
    if (data.discountLabel !== undefined) campaign.discountLabel = String(data.discountLabel).trim();
    if (data.linkedCouponCode !== undefined) {
      campaign.linkedCouponCode = data.linkedCouponCode
        ? String(data.linkedCouponCode).trim().toUpperCase()
        : undefined;
    }
    if (data.featuredProductIds !== undefined) {
      campaign.featuredProductIds = data.featuredProductIds;
    }
    if (data.isActive !== undefined) campaign.isActive = Boolean(data.isActive);
    if (data.priority !== undefined) campaign.priority = Number(data.priority);
    campaign.startDate = nextStart;
    campaign.endDate = nextEnd;

    await campaign.save();
    await cacheService.invalidateByPrefix('cache:campaigns:');
    await auditService.record({
      userId: actorId,
      action: 'CAMPAIGN_UPDATE',
      targetType: 'Campaign',
      targetId: String(campaign._id),
      oldValue: oldSnapshot,
      newValue: {
        title: campaign.title,
        isActive: campaign.isActive,
        startDate: campaign.startDate,
        endDate: campaign.endDate,
        priority: campaign.priority,
      },
      ipAddress,
    });

    return { ...campaign.toObject(), id: campaign._id };
  },

  async delete(id: string, actorId?: string, ipAddress?: string) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createCampaignError('Campaign not found.', 404);
    }

    const campaign = await Campaign.findById(id);
    if (!campaign || campaign.isDeleted) {
      throw createCampaignError('Campaign not found.', 404);
    }

    campaign.isDeleted = true;
    campaign.isActive = false;
    await campaign.save();
    await cacheService.invalidateByPrefix('cache:campaigns:');
    await auditService.record({
      userId: actorId,
      action: 'CAMPAIGN_DELETE',
      targetType: 'Campaign',
      targetId: String(campaign._id),
      oldValue: { title: campaign.title },
      ipAddress,
    });

    return true;
  },
};
