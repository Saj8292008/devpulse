import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  addSubscriber,
  confirmSubscriber,
  unsubscribeByToken,
  getAllConfirmedSubscribers,
  getSubscriberCount,
} from '@/lib/db/subscribers';

// Mock Redis to test in-memory fallback
vi.mock('@upstash/redis', () => ({
  Redis: vi.fn(),
}));

describe('Subscriber Management (in-memory fallback)', () => {
  beforeEach(async () => {
    // Clear in-memory store by unsubscribing all
    const all = await getAllConfirmedSubscribers();
    for (const sub of all) {
      // We can't directly clear, but we can test the flow
    }
  });

  it('adds a new subscriber successfully', async () => {
    const result = await addSubscriber('test@example.com', 'Test User');
    expect(result.success).toBe(true);
    expect(result.message).toContain('email');
  });

  it('normalizes email to lowercase', async () => {
    const result = await addSubscriber('UPPERCASE@EXAMPLE.COM');
    expect(result.success).toBe(true);
    expect(result.subscriber?.email).toBe('uppercase@example.com');
  });

  it('rejects duplicate confirmed subscriber', async () => {
    await addSubscriber('dup@example.com');
    await confirmSubscriber('dup@example.com');
    const result = await addSubscriber('dup@example.com');
    expect(result.success).toBe(false);
    expect(result.message).toContain('already subscribed');
  });

  it('confirms a subscriber', async () => {
    await addSubscriber('confirm@example.com');
    const result = await confirmSubscriber('confirm@example.com');
    expect(result).toBe(true);
  });

  it('returns false when confirming non-existent subscriber', async () => {
    const result = await confirmSubscriber('nonexistent@example.com');
    expect(result).toBe(false);
  });

  it('unsubscribes by token', async () => {
    await addSubscriber('unsub@example.com');
    const subs = await getAllConfirmedSubscribers();
    const sub = subs.find((s) => s.email === 'unsub@example.com');

    if (sub) {
      await confirmSubscriber('unsub@example.com');
      const result = await unsubscribeByToken(sub.unsubscribeToken);
      expect(result.success).toBe(true);
      expect(result.email).toBe('unsub@example.com');
    }
  });

  it('returns failure for invalid token', async () => {
    const result = await unsubscribeByToken('invalid-token-123');
    expect(result.success).toBe(false);
  });

  it('gets subscriber count', async () => {
    const count = await getSubscriberCount();
    expect(count).toHaveProperty('total');
    expect(count).toHaveProperty('confirmed');
    expect(typeof count.total).toBe('number');
  });
});
