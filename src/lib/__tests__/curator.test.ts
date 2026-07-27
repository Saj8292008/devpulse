import { describe, it, expect, vi, beforeAll } from 'vitest';
import type { RawContent, CuratedContent } from '@/types';

// Mock OpenAI
vi.mock('openai', () => {
  return {
    default: vi.fn().mockImplementation(function () {
      return {
        chat: {
          completions: {
            create: vi.fn().mockResolvedValue({
              choices: [
                {
                  message: {
                    content: JSON.stringify([
                      {
                        index: 0,
                        aiScore: 9,
                        aiSummary: 'Amazing new tool for developers',
                        category: 'new-tool',
                        tweetHook: 'Check out this amazing tool!',
                      },
                      {
                        index: 1,
                        aiScore: 7,
                        aiSummary: 'Great tutorial for learning',
                        category: 'tutorial',
                        tweetHook: 'Learn something new today',
                      },
                    ]),
                  },
                },
              ],
            }),
          },
        },
      };
    }),
  };
});

// Mock env var
process.env.OPENAI_API_KEY = 'test-key';

describe('AI Curator', () => {
  const mockRawItems: RawContent[] = [
    {
      id: 'test-1',
      source: 'hackernews',
      title: 'Amazing Dev Tool',
      url: 'https://example.com/tool',
      score: 200,
      publishedAt: '2026-07-26T10:00:00.000Z',
    },
    {
      id: 'test-2',
      source: 'github-trending',
      title: 'Great Tutorial',
      url: 'https://example.com/tutorial',
      score: 100,
      publishedAt: '2026-07-25T10:00:00.000Z',
    },
  ];

  it('curates and scores content', async () => {
    const { curateContent } = await import('@/lib/ai/curator');
    const result = await curateContent(mockRawItems, 5);

    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result[0].aiScore).toBeGreaterThanOrEqual(result[1]?.aiScore ?? 0);
  });

  it('marks included items', async () => {
    const { curateContent } = await import('@/lib/ai/curator');
    const result = await curateContent(mockRawItems, 5);

    for (const item of result) {
      expect(item.included).toBe(true);
    }
  });

  it('generates subject line', async () => {
    const { generateSubjectLine } = await import('@/lib/ai/curator');
    const mockItems: CuratedContent[] = [
      {
        raw: mockRawItems[0],
        aiScore: 9,
        aiSummary: 'Amazing tool',
        category: 'new-tool',
        tweetHook: 'Check this out',
        included: true,
      },
    ];

    const result = await generateSubjectLine(mockItems, 1);
    expect(result).toHaveProperty('subject');
    expect(result).toHaveProperty('preheader');
    expect(typeof result.subject).toBe('string');
  });
});
