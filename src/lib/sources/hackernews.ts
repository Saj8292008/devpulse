import type { RawContent } from '@/types';

const HN_API = 'https://hacker-news.firebaseio.com/v0';

/**
 * Fetch top stories from Hacker News.
 * Uses the official Firebase API.
 */
export async function fetchHackerNews(limit = 30): Promise<RawContent[]> {
  // Fetch top story IDs
  const topRes = await fetch(`${HN_API}/topstories.json`);
  if (!topRes.ok) throw new Error(`HN API error: ${topRes.status}`);
  const topIds: number[] = await topRes.json();

  // Fetch individual stories in parallel (batched)
  const storyIds = topIds.slice(0, limit * 2); // over-fetch to filter later
  const stories = await Promise.all(
    storyIds.map(async (id) => {
      try {
        const res = await fetch(`${HN_API}/item/${id}.json`);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    })
  );

  // Filter to stories with URLs (skip "Ask HN" text-only posts) & decent score
  const filtered = stories
    .filter((s): s is any => s != null && s.url && s.score >= 20)
    .slice(0, limit);

  return filtered.map((story) => ({
    id: `hn-${story.id}`,
    source: 'hackernews' as const,
    title: story.title,
    url: story.url,
    description: story.text ?? undefined,
    author: story.by,
    score: story.score,
    publishedAt: new Date(story.time * 1000).toISOString(),
    tags: story.title.toLowerCase().includes('show hn')
      ? ['show-hn']
      : undefined,
    metadata: {
      comments: story.descendants ?? 0,
      hnUrl: `https://news.ycombinator.com/item?id=${story.id}`,
    },
  }));
}
