import type { RawContent } from '@/types';

const PH_API = 'https://api.producthunt.com/v2/api/graphql';

/**
 * Fetch today's top products from Product Hunt using their GraphQL API V2.
 *
 * Requires a Personal Access Token (or OAuth2 token) from:
 * https://www.producthunt.com/v2/oauth/applications
 *
 * Set PRODUCTHUNT_TOKEN env var.
 */
export async function fetchProductHunt(limit = 20): Promise<RawContent[]> {
  const token = process.env.PRODUCTHUNT_TOKEN;

  if (!token) {
    console.warn('[ProductHunt] No PRODUCTHUNT_TOKEN set — skipping');
    return [];
  }

  const query = `
    query TopProducts($first: Int!) {
      posts(order: VOTES, first: $first) {
        edges {
          node {
            id
            name
            tagline
            description
            url
            website
            votesCount
            commentsCount
            createdAt
            featuredAt
            slug
            topics {
              edges {
                node {
                  name
                }
              }
            }
            makers {
              name
              username
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch(PH_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables: { first: limit } }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`[ProductHunt] API error ${res.status}: ${text.slice(0, 200)}`);
      return [];
    }

    const data = await res.json();
    const edges = data?.data?.posts?.edges ?? [];

    return edges.map((edge: any): RawContent => {
      const post = edge.node;
      const topics: string[] =
        post.topics?.edges?.map((t: any) => t.node.name.toLowerCase()) ?? [];
      const maker = post.makers?.[0];

      return {
        id: `ph-${post.id}`,
        source: 'producthunt' as const,
        title: post.name,
        // Prefer the actual product website over the PH listing
        url: post.website || `https://www.producthunt.com/posts/${post.slug}`,
        description: post.tagline ?? post.description?.slice(0, 200) ?? undefined,
        author: maker?.username ?? maker?.name ?? undefined,
        score: post.votesCount ?? 0,
        publishedAt: (post.featuredAt ?? post.createdAt) as string,
        tags: topics.slice(0, 5),
        metadata: {
          phUrl: `https://www.producthunt.com/posts/${post.slug}`,
          tagline: post.tagline,
          comments: post.commentsCount ?? 0,
          topics,
        },
      };
    });
  } catch (err) {
    console.error('[ProductHunt] Fetch failed:', err);
    return [];
  }
}
