import { Redis } from '@upstash/redis';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { NewsletterIssue, StoredNewsletterIssue } from '@/types';

// Initialize Upstash Redis (graceful fallback for local dev)
let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redis = new Redis({ url, token });
  return redis;
}

const ISSUES_KEY = 'devpulse:issues';
const ISSUE_PREFIX = 'devpulse:issue:';

// ─── File-based fallback for local dev ──────────────────────
const DATA_DIR = join(process.cwd(), '.data');
const ISSUES_FILE = join(DATA_DIR, 'issues.json');

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readLocalIssues(): Record<string, string> {
  try {
    if (existsSync(ISSUES_FILE)) {
      return JSON.parse(readFileSync(ISSUES_FILE, 'utf-8'));
    }
  } catch { /* ignore */ }
  return {};
}

function writeLocalIssues(store: Record<string, string>) {
  ensureDataDir();
  writeFileSync(ISSUES_FILE, JSON.stringify(store, null, 2));
}

// ─── Public API ────────────────────────────────────────────

/**
 * Save a newsletter issue to storage.
 * Items are stripped to StoredIssueItem for storage efficiency.
 */
export async function saveIssue(issue: NewsletterIssue): Promise<void> {
  const stored: StoredNewsletterIssue = {
    id: issue.id,
    number: issue.number,
    subject: issue.subject,
    preheader: issue.preheader,
    generatedAt: issue.generatedAt,
    sentAt: issue.sentAt,
    items: issue.items.map((item) => ({
      title: item.raw.title,
      url: item.raw.url,
      source: item.raw.source,
      author: item.raw.author,
      aiScore: item.aiScore,
      aiSummary: item.aiSummary,
      category: item.category,
      tweetHook: item.tweetHook,
      score: item.raw.score,
    })),
  };

  const json = JSON.stringify(stored);

  const db = getRedis();
  if (db) {
    // Store in a sorted set by issue number for ordering
    await db.zadd(ISSUES_KEY, { score: issue.number, member: json });
    await db.set(`${ISSUE_PREFIX}${issue.number}`, json);
  } else {
    const store = readLocalIssues();
    store[String(issue.number)] = json;
    writeLocalIssues(store);
  }

  console.log(`[Issues] Saved issue #${issue.number}`);
}

/**
 * Get all issues (sorted by number, newest first).
 */
export async function getAllIssues(): Promise<StoredNewsletterIssue[]> {
  const db = getRedis();

  if (db) {
    const items = await db.zrange(ISSUES_KEY, 0, -1, { rev: true });
    if (!items) return [];
    return items.map((json) => {
      try { return JSON.parse(json as string) as StoredNewsletterIssue; }
      catch { return null; }
    }).filter(Boolean) as StoredNewsletterIssue[];
  }

  const store = readLocalIssues();
  return Object.values(store)
    .map((json) => {
      try { return JSON.parse(json) as StoredNewsletterIssue; }
      catch { return null; }
    })
    .filter(Boolean)
    .sort((a, b) => b!.number - a!.number) as StoredNewsletterIssue[];
}

/**
 * Get a single issue by number.
 */
export async function getIssue(number: number): Promise<StoredNewsletterIssue | null> {
  const db = getRedis();

  if (db) {
    const json = await db.get(`${ISSUE_PREFIX}${number}`);
    if (!json) return null;
    try { return JSON.parse(json as string) as StoredNewsletterIssue; }
    catch { return null; }
  }

  const store = readLocalIssues();
  const json = store[String(number)];
  if (!json) return null;
  try { return JSON.parse(json) as StoredNewsletterIssue; }
  catch { return null; }
}

/**
 * Get the latest issue number (for incrementing).
 */
export async function getLatestIssueNumber(): Promise<number> {
  const db = getRedis();

  if (db) {
    const items = await db.zrange(ISSUES_KEY, -1, -1, { rev: true });
    if (!items || items.length === 0) return 1;
    try {
      const latest = JSON.parse(items[0] as string) as StoredNewsletterIssue;
      return latest.number;
    } catch { return 1; }
  }

  const store = readLocalIssues();
  const numbers = Object.keys(store).map(Number).filter(Boolean);
  if (numbers.length === 0) return 1;
  return Math.max(...numbers);
}

/**
 * Get total issue count.
 */
export async function getIssueCount(): Promise<number> {
  const db = getRedis();
  if (db) {
    return await db.zcard(ISSUES_KEY);
  }
  return Object.keys(readLocalIssues()).length;
}
