import { NextRequest, NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

/**
 * GET /api/track/opens — Get aggregate open statistics.
 * Query param: ?issueId=42 (optional, returns all if omitted)
 *
 * Returns:
 * - Total opens per issue
 * - Unique opens (approximate — deduped by hour bucket)
 * - Open timestamps
 */

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

// In-memory fallback
const memoryLogs = new Map<string, string[]>();

export async function GET(request: NextRequest) {
  const issueId = request.nextUrl.searchParams.get('issueId');

  const db = getRedis();

  if (issueId) {
    // Stats for a single issue
    const stats = await getIssueStats(issueId, db);
    return NextResponse.json(stats);
  }

  // Stats for all issues — list all keys matching devpulse:opens:*
  if (db) {
    // Use scan to find all opens:* keys
    const keys: string[] = [];
    let cursor = '0';
    do {
      const result = await db.scan(cursor, { match: 'devpulse:opens:*', count: 100 });
      cursor = result[0];
      keys.push(...result[1]);
    } while (cursor !== '0');

    const allStats = await Promise.all(
      keys.map(async (key) => {
        const id = key.replace('devpulse:opens:', '');
        return getIssueStats(id, db);
      })
    );

    return NextResponse.json({
      issues: allStats.sort((a, b) => b.issueNumber - a.issueNumber),
    });
  }

  // In-memory fallback
  const allStats = Array.from(memoryLogs.entries()).map(([id, logs]) => ({
    issueNumber: parseInt(id, 10),
    totalOpens: logs.length,
    uniqueOpensApprox: new Set(logs.map((t) => t.slice(0, 13))).size, // dedupe by hour
    lastOpened: logs[logs.length - 1],
  }));

  return NextResponse.json({
    issues: allStats.sort((a, b) => b.issueNumber - a.issueNumber),
  });
}

async function getIssueStats(
  issueId: string,
  db: Redis | null
): Promise<{
  issueNumber: number;
  totalOpens: number;
  uniqueOpensApprox: number;
  lastOpened: string | null;
}> {
  let logs: string[] = [];

  if (db) {
    const raw = await db.lrange(`devpulse:opens:${issueId}`, 0, -1);
    logs = (raw ?? []) as string[];
  } else {
    logs = memoryLogs.get(issueId) ?? [];
  }

  return {
    issueNumber: parseInt(issueId, 10),
    totalOpens: logs.length,
    uniqueOpensApprox: new Set(logs.map((t) => t.slice(0, 13))).size, // dedupe by hour
    lastOpened: logs.length > 0 ? logs[logs.length - 1] : null,
  };
}
