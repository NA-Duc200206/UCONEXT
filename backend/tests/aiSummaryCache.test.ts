import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { connectTestDB, clearTestDB, disconnectTestDB } from './dbHelper';
import { AIProductSummary, Category, Product, Review, User } from '../src/models';
import { aiService, invalidateProductInsightsCache } from '../src/services/aiService';
import * as llmClient from '../src/services/llmClient';

describe('AIProductSummary MongoDB L2 persistent cache', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('persists product insights to MongoDB, serves L2 hit when L1 cleared, and purges on invalidate', async () => {
    vi.stubEnv('LLM_PROVIDER', 'openai');
    vi.stubEnv('OPENAI_API_KEY', 'sk-test-cache-key');
    vi.stubEnv('OPENAI_MODEL', 'gpt-4o-mini');

    const cat = await Category.create({ name: 'Audio', slug: 'audio' });
    const user = await User.create({ name: 'Reviewer', email: 'rev@ai.test', role: 'customer' } as any);
    const product = await Product.create({
      name: 'Studio Monitor Headphones',
      slug: 'studio-monitor-headphones',
      price: 2_500_000,
      stock: 10,
      categoryId: cat._id,
    } as any);
    await Review.create({
      productId: product._id,
      userId: user._id,
      rating: 5,
      comment: 'Chất âm trong trẻo, đeo lâu không đau tai.',
    } as any);

    const llmSpy = vi.spyOn(llmClient, 'callLLM').mockResolvedValue({
      provider: 'openai',
      model: 'gpt-4o-mini',
      text: JSON.stringify({
        headline: 'Chất âm cân bằng, đeo thoải mái',
        pros: ['Âm thanh chi tiết', 'Đệm tai êm ái'],
        cons: ['Hộp đựng hơi lớn'],
        bestFor: 'Người làm nhạc và nghe nhạc lâu',
        verdict: 'Rất đáng mua trong tầm giá 2.5 triệu.',
        suggestedQuestions: ['Tai nghe có chống ồn chủ động không?'],
      }),
    } as any);

    // 1st call: misses L1 & L2 -> calls LLM & stores in MongoDB
    const first = await aiService.getProductInsights(String(product._id));
    expect(first.headline).toBe('Chất âm cân bằng, đeo thoải mái');
    expect(llmSpy).toHaveBeenCalledTimes(1);

    const storedDoc = await AIProductSummary.findOne({ productId: product._id as any }).lean();
    expect(storedDoc).toBeTruthy();

    // Clear L1 in-memory cache ONLY (simulate process restart with empty Redis/memory)
    aiService.clearInMemoryInsightsCacheForTests();

    // 2nd call: hits MongoDB L2 -> zero extra LLM calls
    const second = await aiService.getProductInsights(String(product._id));
    expect(second.headline).toBe('Chất âm cân bằng, đeo thoải mái');
    expect(llmSpy).toHaveBeenCalledTimes(1);

    // Invalidate -> removes MongoDB L2 doc -> 3rd call hits LLM again
    await invalidateProductInsightsCache(String(product._id));
    const afterPurge = await AIProductSummary.countDocuments({ productId: product._id as any });
    expect(afterPurge).toBe(0);

    await aiService.getProductInsights(String(product._id));
    expect(llmSpy).toHaveBeenCalledTimes(2);
  });
});
