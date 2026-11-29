import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AIProductInsights from '../src/components/AIProductInsights';

const mockGetProductSummary = vi.fn();

vi.mock('../src/services/api', () => ({
  api: {
    ai: {
      getProductSummary: (...args) => mockGetProductSummary(...args),
    },
  },
}));

describe('AIProductInsights on-demand behavior & zero-mount-fetch invariant', () => {
  beforeEach(() => {
    mockGetProductSummary.mockReset();
  });

  it('renders nothing and makes 0 API calls when reviewCount is 0 or 1', () => {
    const { rerender, container } = render(
      <AIProductInsights productId="prod-1" productName="Tai nghe" reviewCount={0} />
    );
    expect(container.firstChild).toBeNull();
    expect(mockGetProductSummary).not.toHaveBeenCalled();

    rerender(<AIProductInsights productId="prod-1" productName="Tai nghe" reviewCount={1} />);
    expect(container.firstChild).toBeNull();
    expect(mockGetProductSummary).not.toHaveBeenCalled();
  });

  it('makes 0 API calls on mount when reviewCount >= 2 and fetches only when clicked', async () => {
    mockGetProductSummary.mockResolvedValueOnce({
      headline: 'Chất lượng hoàn thiện rất tốt',
      pros: ['Pin bền', 'Thiết kế gọn nhẹ'],
      cons: ['Giá hơi cao'],
      bestFor: 'Người di chuyển nhiều',
      verdict: 'Đáng cân nhắc.',
      sentimentScore: 92,
      reviewCount: 3,
      suggestedQuestions: ['Pin dùng được bao lâu?'],
    });

    render(<AIProductInsights productId="prod-2" productName="Loa di động" reviewCount={3} />);

    const trigger = screen.getByRole('button', { name: /tóm tắt đánh giá bằng ai/i });
    expect(trigger).toBeInTheDocument();
    expect(mockGetProductSummary).not.toHaveBeenCalled();

    fireEvent.click(trigger);

    await waitFor(() => expect(mockGetProductSummary).toHaveBeenCalledWith('prod-2'));
    expect(mockGetProductSummary).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Chất lượng hoàn thiện rất tốt')).toBeInTheDocument();
  });
});
