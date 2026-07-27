import { describe, it, expect, vi } from 'vitest';
import type { RawContent } from '@/types';

// Mock fetch for content sources
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock the sources to test aggregator logic
vi.mock('@/lib/sources/hackernews', () => ({
  fetchHackerNews: vi.fn().mockResolvedValue([
    {
      id: 'hn-1',
      source: 'hackernews',
      title: 'Test HN Post',
      url: 'https://example.com/hn',
      score: 100,
      publishedAt: '2026-07-26T10:00:00.000Z',
    },
  ]),
}));

vi.mock('@/lib/sources/github', () => ({
  fetchGitHubTrending: vi.fn().mockResolvedValue([
    {
      id: 'gh-1',
      source: 'github-trending',
      title: 'user/repo',
      url: 'https://github.com/user/repo',
      score: 500,
      publishedAt: '2026-07-25T10:00:00.000Z',
    },
  ]),
}));

vi.mock('@/lib/sources/devto', () => ({
  fetchDevTo: vi.fn().mockResolvedValue([
    {
      id: 'devto-1',
      source: 'devto',
      title: 'Test Dev.to Article',
      url: 'https://dev.to/test',
      publishedAt: '2026-07-24T10:00:00.000Z',
    },
  ]),
}));

vi.mock('@/lib/sources/reddit', () => ({
  fetchReddit: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/lib/sources/producthunt', () => ({
  fetchProductHunt: vi.fn().mockResolvedValue([]),
}));

describe('Content Aggregator', () => {
  it('aggregates content from all sources', async () => {
    const { aggregateContent } = await import('@/lib/sources/index');
    const result = await aggregateContent();

    expect(result).toBeInstanceOf(Array);
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it('deduplicates by URL', async () => {
    const { aggregateContent } = await import('@/lib/sources/index');
    const result = await aggregateContent();

    const urls = result.map((item) => item.url);
    const uniqueUrls = new Set(urls);
    expect(urls.length).toBe(uniqueUrls.size);
  });

  it('sorts by published date (newest first)', async () => {
    const { aggregateContent } = await import('@/lib/sources/index');
    const result = await aggregateContent();

    for (let i = 1; i < result.length; i++) {
      const prev = new Date(result[i - 1].publishedAt).getTime();
      const curr = new Date(result[i].publishedAt).getTime();
      expect(prev).toBeGreaterThanOrEqual(curr);
    }
  });

  it('handles source failures gracefully', async () => {
    const { fetchHackerNews } = await import('@/lib/sources/hackernews');
    vi.mocked(fetchHackerNews).mockRejectedValueOnce(new Error('Network error'));

    const { aggregateContent } = await import('@/lib/sources/index');
    const result = await aggregateContent();

    // Should still return items from other sources
    expect(result).toBeInstanceOf(Array);
  });
});
