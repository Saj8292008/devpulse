import { NextRequest, NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

/**
 * Email open rate tracking pixel.
 *
 * GET /api/track/open/[issueId] — Returns a 1x1 GIF pixel and logs the open event.
 *
 * Privacy-respecting:
 * - No cookies are set
 * - No personal data is stored (issue ID only, not subscriber email)
 * - Logs are only used for aggregate statistics
 */

// Redis connection (falls back gracefully for local dev)
function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

// In-memory fallback for local dev
const memoryLogs = new Map<string, string[]>();

// 1x1 transparent GIF
const PIXEL = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

export async function GET(
  request: NextRequest,
  { params }: { params: { issueId: string } }
) {
  const { issueId } = params;
  const timestamp = new Date().toISOString();

  // Store open event
  const db = getRedis();
  if (db) {
    await db.lpush(`devpulse:opens:${issueId}`, timestamp);
  } else {
    const logs = memoryLogs.get(issueId) ?? [];
    logs.push(timestamp);
    memoryLogs.set(issueId, logs);
  }

  console.log(`[Track] Email open — Issue #${issueId} at ${timestamp}`);

  // Return the tracking pixel with cache-busting headers
  return new NextResponse(PIXEL, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  });
}
