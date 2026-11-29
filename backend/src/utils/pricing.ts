import { Product } from '../models/Product';
import { cacheService } from './cache';

export interface PriceableProduct {
  price: number;
  originalPrice?: number | null;
  saleEndsAt?: Date | string | null;
}

export interface EffectivePricing {
  price: number;
  originalPrice?: number;
  saleEndsAt?: Date | null;
  isOnSale: boolean;
  discountPercent: number;
}

export function getEffectiveProductPrice(
  product: PriceableProduct,
  now: Date = new Date()
): EffectivePricing {
  const basePrice = Number(product.price) || 0;
  const rawOriginal =
    product.originalPrice !== undefined && product.originalPrice !== null
      ? Number(product.originalPrice)
      : undefined;

  const hasValidOriginal =
    typeof rawOriginal === 'number' && Number.isFinite(rawOriginal) && rawOriginal > basePrice;

  if (!hasValidOriginal) {
    return {
      price: basePrice,
      originalPrice: undefined,
      saleEndsAt: null,
      isOnSale: false,
      discountPercent: 0,
    };
  }

  const parsedSaleEnd = product.saleEndsAt ? new Date(product.saleEndsAt) : null;
  const isExpired =
    parsedSaleEnd !== null &&
    !Number.isNaN(parsedSaleEnd.getTime()) &&
    parsedSaleEnd.getTime() <= now.getTime();

  if (isExpired) {
    return {
      price: rawOriginal,
      originalPrice: undefined,
      saleEndsAt: null,
      isOnSale: false,
      discountPercent: 0,
    };
  }

  const discountPercent = Math.max(
    1,
    Math.min(99, Math.round(((rawOriginal - basePrice) / rawOriginal) * 100))
  );

  return {
    price: basePrice,
    originalPrice: rawOriginal,
    saleEndsAt: parsedSaleEnd && !Number.isNaN(parsedSaleEnd.getTime()) ? parsedSaleEnd : null,
    isOnSale: true,
    discountPercent,
  };
}

export function applyEffectivePricing<T extends Record<string, any>>(
  productObj: T,
  now: Date = new Date()
): T & {
  price: number;
  originalPrice?: number;
  saleEndsAt?: Date | null;
  isOnSale: boolean;
  discountPercent: number;
  rating: number;
  ratingAverage: number;
  reviewCount: number;
} {
  const pricing = getEffectiveProductPrice(productObj as unknown as PriceableProduct, now);
  const ratingAverage =
    typeof productObj.ratingAverage === 'number'
      ? Number(productObj.ratingAverage.toFixed(1))
      : typeof productObj.rating === 'number'
        ? Number(productObj.rating.toFixed(1))
        : 0;
  const reviewCount = typeof productObj.reviewCount === 'number' ? productObj.reviewCount : 0;

  return {
    ...productObj,
    price: pricing.price,
    originalPrice: pricing.originalPrice,
    saleEndsAt: pricing.saleEndsAt,
    isOnSale: pricing.isOnSale,
    discountPercent: pricing.discountPercent,
    rating: ratingAverage,
    ratingAverage,
    reviewCount,
  };
}

export async function revertExpiredProductSales(now: Date = new Date()): Promise<number> {
  const expiredProducts = await Product.find({
    isDeleted: { $ne: true },
    saleEndsAt: { $ne: null, $lte: now },
    originalPrice: { $gt: 0 },
  })
    .select('_id price originalPrice')
    .lean();

  let revertedCount = 0;

  for (const item of expiredProducts) {
    if (typeof item.originalPrice === 'number' && item.originalPrice > item.price) {
      await Product.updateOne(
        { _id: item._id, saleEndsAt: { $lte: now } },
        {
          $set: { price: item.originalPrice },
          $unset: { originalPrice: '', saleEndsAt: '' },
        }
      );
      revertedCount += 1;
    } else {
      await Product.updateOne(
        { _id: item._id, saleEndsAt: { $lte: now } },
        { $unset: { originalPrice: '', saleEndsAt: '' } }
      );
    }
  }

  if (revertedCount > 0) {
    await cacheService.invalidateByPrefix('cache:products:', 'cache:campaigns:');
  }

  return revertedCount;
}
