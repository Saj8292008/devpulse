import { Redis } from '@upstash/redis';
import { randomBytes } from 'crypto';
import type { Subscriber } from '@/types';

// Initialize Upstash Redis (graceful fallback for local dev)
let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (redis) return redis;
  
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  
  if (!url || !token) {
    console.warn('[DB] Upstash Redis not configured — subscriber management disabled');
    return null;
  }
  
  redis = new Redis({ url, token });
  return redis;
}

const SUBSCRIBERS_KEY = 'devpulse:subscribers';
const SUBSCRIBER_PREFIX = 'devpulse:subscriber:';
const EVENTS_KEY = 'devpulse:subscriber-events';

interface SubscriberEvent {
  type: 'subscribe' | 'confirm' | 'unsubscribe';
  email: string;
  timestamp: string;
}

// ─── In-memory fallback for local dev ──────────────────────
const memoryStore = new Map<string, Subscriber>();

// ─── Public API ────────────────────────────────────────────

/**
 * Add a new subscriber. Generates unsubscribe + confirmation tokens.
 */
export async function addSubscriber(
  email: string,
  name?: string
): Promise<{ success: boolean; message: string; subscriber?: Subscriber }> {
  const normalizedEmail = email.toLowerCase().trim();
  
  // Check if already subscribed
  const existing = await getSubscriber(normalizedEmail);
  if (existing) {
    if (existing.confirmed) {
      return { success: false, message: 'You\'re already subscribed! 🎉' };
    }
    // Resend confirmation — return the existing unconfirmed subscriber
    return {
      success: false,
      message: 'Confirmation email re-sent. Check your inbox.',
      subscriber: existing,
    };
  }

  const subscriber: Subscriber = {
    email: normalizedEmail,
    name,
    subscribedAt: new Date().toISOString(),
    confirmed: false,
    confirmationToken: randomBytes(32).toString('hex'),
    unsubscribeToken: randomBytes(32).toString('hex'),
  };

  const db = getRedis();
  if (db) {
    await db.hset(SUBSCRIBERS_KEY, { [normalizedEmail]: JSON.stringify(subscriber) });
  } else {
    memoryStore.set(normalizedEmail, subscriber);
  }

  console.log(`[DB] New subscriber: ${normalizedEmail}`);

  // Record event for growth tracking
  await recordEvent({
    type: 'subscribe',
    email: normalizedEmail,
    timestamp: subscriber.subscribedAt,
  });

  return { success: true, message: 'Check your email to confirm! 📧', subscriber };
}

/**
 * Confirm a subscriber's email using a confirmation token.
 */
export async function confirmByToken(
  token: string
): Promise<{ success: boolean; subscriber?: Subscriber }> {
  const db = getRedis();

  if (db) {
    const all = await db.hgetall(SUBSCRIBERS_KEY);
    for (const [email, json] of Object.entries(all ?? {})) {
      try {
        const sub = JSON.parse(json as string) as Subscriber;
        if (sub.confirmationToken === token && !sub.confirmed) {
          sub.confirmed = true;
          sub.confirmationToken = undefined; // token used up
          await db.hset(SUBSCRIBERS_KEY, { [email]: JSON.stringify(sub) });
          console.log(`[DB] Confirmed by token: ${email}`);

          // Record event for growth tracking
          await recordEvent({
            type: 'confirm',
            email,
            timestamp: new Date().toISOString(),
          });

          return { success: true, subscriber: sub };
        }
      } catch { continue; }
    }
  } else {
    for (const [email, sub] of memoryStore) {
      if (sub.confirmationToken === token && !sub.confirmed) {
        sub.confirmed = true;
        sub.confirmationToken = undefined;
        console.log(`[DB] Confirmed by token: ${email}`);

        // Record event for growth tracking
        await recordEvent({
          type: 'confirm',
          email,
          timestamp: new Date().toISOString(),
        });

        return { success: true, subscriber: sub };
      }
    }
  }

  return { success: false };
}

/**
 * Confirm a subscriber's email directly by email address.
 * Used internally for tests.
 */
export async function confirmSubscriber(email: string): Promise<boolean> {
  const normalizedEmail = email.toLowerCase().trim();
  const subscriber = await getSubscriber(normalizedEmail);
  if (!subscriber) return false;

  subscriber.confirmed = true;
  subscriber.confirmationToken = undefined;
  
  const db = getRedis();
  if (db) {
    await db.hset(SUBSCRIBERS_KEY, { [normalizedEmail]: JSON.stringify(subscriber) });
  } else {
    memoryStore.set(normalizedEmail, subscriber);
  }

  console.log(`[DB] Confirmed: ${normalizedEmail}`);

  // Record event for growth tracking
  await recordEvent({
    type: 'confirm',
    email: normalizedEmail,
    timestamp: new Date().toISOString(),
  });

  return true;
}

/**
 * Unsubscribe using token.
 */
export async function unsubscribeByToken(
  token: string
): Promise<{ success: boolean; email?: string }> {
  const db = getRedis();
  
  if (db) {
    const all = await db.hgetall(SUBSCRIBERS_KEY);
    for (const [email, json] of Object.entries(all ?? {})) {
      try {
        const sub = JSON.parse(json as string) as Subscriber;
        if (sub.unsubscribeToken === token) {
          await db.hdel(SUBSCRIBERS_KEY, email);
          console.log(`[DB] Unsubscribed: ${email}`);

          // Record event for growth tracking
          await recordEvent({
            type: 'unsubscribe',
            email,
            timestamp: new Date().toISOString(),
          });

          return { success: true, email };
        }
      } catch { continue; }
    }
  } else {
    for (const [email, sub] of memoryStore) {
      if (sub.unsubscribeToken === token) {
        memoryStore.delete(email);
        console.log(`[DB] Unsubscribed: ${email}`);

        // Record event for growth tracking
        await recordEvent({
          type: 'unsubscribe',
          email,
          timestamp: new Date().toISOString(),
        });

        return { success: true, email };
      }
    }
  }

  return { success: false };
}

/**
 * Get all confirmed subscribers for sending.
 */
export async function getAllConfirmedSubscribers(): Promise<Subscriber[]> {
  const db = getRedis();
  
  if (db) {
    const all = await db.hgetall(SUBSCRIBERS_KEY);
    if (!all) return [];
    return Object.values(all)
      .map((json) => {
        try { return JSON.parse(json as string) as Subscriber; }
        catch { return null; }
      })
      .filter((s): s is Subscriber => s !== null && s.confirmed);
  }
  
  return Array.from(memoryStore.values()).filter((s) => s.confirmed);
}

/**
 * Get subscriber count.
 */
export async function getSubscriberCount(): Promise<{ total: number; confirmed: number }> {
  const subscribers = await getAllConfirmedSubscribers();
  const db = getRedis();
  const total = db 
    ? Object.keys(await db.hgetall(SUBSCRIBERS_KEY) ?? {}).length 
    : memoryStore.size;
  
  return { total, confirmed: subscribers.length };
}

// ─── Internal ──────────────────────────────────────────────

async function getSubscriber(email: string): Promise<Subscriber | null> {
  const db = getRedis();
  
  if (db) {
    const json = await db.hget(SUBSCRIBERS_KEY, email);
    if (!json) return null;
    try { return JSON.parse(json as string) as Subscriber; }
    catch { return null; }
  }
  
  return memoryStore.get(email) ?? null;
}

// ─── Subscriber Events / Growth Tracking ──────────────────

// In-memory event log (used when Redis is unavailable)
const memoryEvents: SubscriberEvent[] = [];

/**
 * Record a subscriber lifecycle event.
 * These events power the growth chart on the dashboard.
 */
async function recordEvent(event: SubscriberEvent): Promise<void> {
  const db = getRedis();
  const json = JSON.stringify(event);

  if (db) {
    await db.lpush(EVENTS_KEY, json);
    // Keep only the last 10k events to bound storage
    await db.ltrim(EVENTS_KEY, 0, 9999);
  } else {
    memoryEvents.push(event);
    // Keep only the last 10k events
    if (memoryEvents.length > 10000) {
      memoryEvents.splice(0, memoryEvents.length - 10000);
    }
  }
}

/**
 * Get all stored subscriber events.
 */
async function getEvents(): Promise<SubscriberEvent[]> {
  const db = getRedis();
  if (db) {
    const raw = await db.lrange(EVENTS_KEY, 0, -1);
    return (raw ?? [])
      .map((json) => {
        try { return JSON.parse(json as string) as SubscriberEvent; }
        catch { return null; }
      })
      .filter((e): e is SubscriberEvent => e !== null);
  }
  return [...memoryEvents];
}

/**
 * Daily growth data point.
 */
export interface DailyGrowth {
  date: string;          // YYYY-MM-DD
  newSubscribers: number;
  confirmed: number;
  unsubscribed: number;
  cumulativeCount: number;
}

/**
 * Subscriber growth summary.
 */
export interface GrowthSummary {
  totalConfirmed: number;
  totalUnsubscribed: number;
  netGrowth: number;
  newThisWeek: number;
  newThisMonth: number;
  growthRate: number;  // % change this week vs last week
  averageDaily: number; // avg new confirmed per day over the period
}

/**
 * Get subscriber growth data aggregated by day.
 * Combines event logs with current subscriber data for completeness.
 *
 * @param days Number of days of history to return (default: 30)
 */
export async function getGrowthData(
  days = 30
): Promise<{ daily: DailyGrowth[]; summary: GrowthSummary }> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  // Build a map of date -> daily counts
  const dayMap = new Map<string, {
    newSubscribers: number;
    confirmed: number;
    unsubscribed: number;
  }>();

  // Initialize all days in the range
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, { newSubscribers: 0, confirmed: 0, unsubscribed: 0 });
  }

  // ── Step 1: Process events ────────────────────────────
  const events = await getEvents();
  for (const event of events) {
    const eventDate = new Date(event.timestamp);
    // Only include events within the requested window
    if (eventDate < startDate) continue;
    const key = event.timestamp.slice(0, 10);
    const day = dayMap.get(key);
    if (!day) continue;

    if (event.type === 'subscribe') day.newSubscribers++;
    else if (event.type === 'confirm') day.confirmed++;
    else if (event.type === 'unsubscribe') day.unsubscribed++;
  }

  // ── Step 2: Also check current subscriber `subscribedAt` dates
  //          (catches subscribers who were added before event logging)
  const allSubs = await getAllConfirmedSubscribers();
  // Also get all subscribers (including unconfirmed) for total tracking
  const db = getRedis();
  let allEntries: Subscriber[] = [];
  if (db) {
    const raw = await db.hgetall(SUBSCRIBERS_KEY);
    if (raw) {
      allEntries = Object.values(raw)
        .map((json) => {
          try { return JSON.parse(json as string) as Subscriber; }
          catch { return null; }
        })
        .filter((s): s is Subscriber => s !== null);
    }
  } else {
    allEntries = Array.from(memoryStore.values());
  }

  for (const sub of allEntries) {
    const subDate = new Date(sub.subscribedAt);
    if (subDate < startDate) continue;
    const key = sub.subscribedAt.slice(0, 10);
    const day = dayMap.get(key);
    if (!day) continue;

    // Count as new subscriber but only if we haven't already counted via events
    // We check: if confirmed subscriber was confirmed after event logging started,
    // the event should exist. If not, backfill.
    const eventExists = events.some(
      (e) => e.email === sub.email && e.timestamp.slice(0, 10) === key
    );
    if (!eventExists) {
      if (sub.confirmed) {
        day.newSubscribers++;
        day.confirmed++;
      } else {
        day.newSubscribers++;
      }
    }
  }

  // ── Step 3: Build daily array with cumulative counts ────
  // Start cumulative from confirmed subscribers before the window
  let cumulative = allSubs.filter((s) => {
    const d = new Date(s.subscribedAt);
    return d < startDate;
  }).length;

  // Historical unsubscribes (events before window)
  const historicalUnsubscribes = events.filter((e) => {
    return e.type === 'unsubscribe' && new Date(e.timestamp) < startDate;
  }).length;
  cumulative -= historicalUnsubscribes;
  if (cumulative < 0) cumulative = 0;

  const daily: DailyGrowth[] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const day = dayMap.get(key) ?? { newSubscribers: 0, confirmed: 0, unsubscribed: 0 };

    // Use confirmed count for cumulative (not raw subscribes) —
    // a subscriber who never confirms shouldn't bump the total.
    cumulative += day.confirmed - day.unsubscribed;
    if (cumulative < 0) cumulative = 0;

    daily.push({
      date: key,
      newSubscribers: day.newSubscribers,
      confirmed: day.confirmed,
      unsubscribed: day.unsubscribed,
      cumulativeCount: cumulative,
    });
  }

  // ── Summary ────────────────────────────────────────────
  const totalEvents = events.length;
  const totalUnsubscribed = events.filter((e) => e.type === 'unsubscribe').length;
  const lastWeek = daily.slice(-7);
  const weekBefore = daily.slice(-14, -7);
  const newThisWeek = lastWeek.reduce((s, d) => s + d.newSubscribers, 0);
  const newThisMonth = daily.reduce((s, d) => s + d.newSubscribers, 0);
  const lastWeekNew = weekBefore.reduce((s, d) => s + d.newSubscribers, 0);
  const netGrowth = cumulative - (cumulative - newThisWeek + lastWeek.reduce((s, d) => s + d.unsubscribed, 0));

  const growthRate = lastWeekNew > 0
    ? ((newThisWeek - lastWeekNew) / lastWeekNew) * 100
    : newThisWeek > 0 ? 100 : 0;

  const summary: GrowthSummary = {
    totalConfirmed: allSubs.length,
    totalUnsubscribed,
    netGrowth: cumulative - (daily[0]?.cumulativeCount ?? 0),
    newThisWeek,
    newThisMonth,
    growthRate,
    averageDaily: days > 0 ? Math.round((cumulative - (daily[0]?.cumulativeCount ?? 0)) / days * 100) / 100 : 0,
  };

  return { daily, summary };
}
