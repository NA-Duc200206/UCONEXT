import { Schema, model, Document } from 'mongoose';

export interface ICampaign extends Document {
  title: string;
  slug: string;
  subtitle?: string;
  badgeText?: string;
  bannerImage?: string;
  accentColor: string;
  startDate: Date;
  endDate: Date;
  discountLabel?: string;
  linkedCouponCode?: string;
  featuredProductIds: Schema.Types.ObjectId[];
  isActive: boolean;
  priority: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CampaignSchema = new Schema<ICampaign>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    subtitle: { type: String, trim: true, maxlength: 400 },
    badgeText: { type: String, trim: true, maxlength: 40, default: 'FLASH SALE' },
    bannerImage: { type: String, trim: true },
    accentColor: { type: String, trim: true, default: '#2454F4' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    discountLabel: { type: String, trim: true, maxlength: 60 },
    linkedCouponCode: { type: String, trim: true, uppercase: true, maxlength: 40 },
    featuredProductIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
      default: [],
    },
    isActive: { type: Boolean, required: true, default: true },
    priority: { type: Number, required: true, default: 0 },
    isDeleted: { type: Boolean, required: true, default: false },
  },
  {
    timestamps: true,
  }
);

CampaignSchema.index({ isDeleted: 1, isActive: 1, startDate: 1, endDate: 1, priority: -1 });

export const Campaign = model<ICampaign>('Campaign', CampaignSchema);
