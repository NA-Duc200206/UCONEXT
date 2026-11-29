import { Schema, model, Document } from 'mongoose';

export interface IAIProductSummary extends Document {
  cacheKey: string;
  productId: Schema.Types.ObjectId;
  data: Record<string, any>;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AIProductSummarySchema = new Schema<IAIProductSummary>(
  {
    cacheKey: { type: String, required: true, unique: true, trim: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
  }
);

AIProductSummarySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AIProductSummary = model<IAIProductSummary>(
  'AIProductSummary',
  AIProductSummarySchema
);
