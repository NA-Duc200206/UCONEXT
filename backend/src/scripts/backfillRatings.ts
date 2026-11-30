import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { Product } from '../models/Product';
import { Review } from '../models/Review';
import { logger } from '../config/logger';

export async function backfillAllProductRatings(): Promise<number> {
  const stats = await Review.aggregate([
    { $match: { isDeleted: false } },
    {
      $group: {
        _id: '$productId',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  if (stats.length === 0) {
    return 0;
  }

  const ops = stats.map((row: any) => ({
    updateOne: {
      filter: { _id: row._id },
      update: {
        $set: {
          ratingAverage: Number(Number(row.avgRating || 0).toFixed(1)),
          reviewCount: Number(row.reviewCount) || 0,
        },
      },
    },
  }));

  const result = await Product.bulkWrite(ops, { ordered: false });
  return result.modifiedCount + result.matchedCount;
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const updated = await backfillAllProductRatings();
      logger.info({ updated }, 'Backfilled product ratings successfully');
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Failed to backfill product ratings');
      process.exit(1);
    }
  })();
}
