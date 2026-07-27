import type { RawContent } from '@/types';

const SUBREDDITS = ['programming', 'webdev', 'devops', 'javascript', 'python', 'rust', 'golang'];
const USER_AGENT = 'DevPulse Newsletter Bot/1.0';

/**
 * Fetch top posts from developer-focused subreddits.
 * Uses Reddit's public JSON API (no auth needed for read-only).
 */
export async function fetchReddit(
  subreddits: string[] = SUBREDDITS,
  limitPerSub = 5
): Promise<RawContent[]> {
  const allPosts: RawContent[] = [];

  const results = await Promise.allSettled(
    subreddits.map(async (sub) => {
      const res = await fetch(
        `https://www.reddit.com/r/${sub}/top.json?t=week&limit=${limitPerSub}`,
        {
          headers: { 'User-Agent': USER_AGENT },
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data?.data?.children ?? [])
        .filter((c: any) => !c.data.stickied && c.data.url)
        .map((c: any): RawContent => {
          const d = c.data;
          // Skip Reddit's own image/link posts — prefer external links
          const url = d.url_overridden_by_dest || d.url;
          if (url?.includes('reddit.com/r/') || url?.includes('i.redd.it')) {
            return {
              id: `reddit-${d.id}`,
              source: 'reddit' as const,
              title: d.title,
              url: `https://reddit.com${d.permalink}`,
              description: d.selftext?.slice(0, 200) ?? undefined,
              author: d.author,
              score: d.score,
              publishedAt: new Date(d.created_utc * 1000).toISOString(),
              tags: [sub],
              metadata: { subreddit: sub, comments: d.num_comments },
            };
          }
          return {
            id: `reddit-${d.id}`,
            source: 'reddit' as const,
            title: d.title,
            url,
            description: d.selftext?.slice(0, 200) ?? undefined,
            author: d.author,
            score: d.score,
            publishedAt: new Date(d.created_utc * 1000).toISOString(),
            tags: [sub],
            metadata: { subreddit: sub, comments: d.num_comments },
          };
        });
    })
  );

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allPosts.push(...result.value);
    }
  }

  return allPosts;
}
