import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formatDate, formatDateShort, timeAgo, timeAgoShort } from '@/lib/utils';

describe('formatDate', () => {
  it('formats ISO date to long format', () => {
    expect(formatDate('2026-01-15T00:00:00.000Z')).toBe('January 15, 2026');
  });

  it('formats ISO date with time', () => {
    expect(formatDate('2026-07-26T14:30:00.000Z')).toContain('July');
    expect(formatDate('2026-07-26T14:30:00.000Z')).toContain('26');
  });
});

describe('formatDateShort', () => {
  it('formats ISO date to short format', () => {
    expect(formatDateShort('2026-01-15T00:00:00.000Z')).toBe('Jan 15');
  });

  it('formats different months correctly', () => {
    expect(formatDateShort('2026-12-25T00:00:00.000Z')).toBe('Dec 25');
  });
});

describe('timeAgo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-26T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "today" for same day', () => {
    expect(timeAgo('2026-07-26T10:00:00.000Z')).toBe('today');
  });

  it('returns "yesterday" for 1 day ago', () => {
    expect(timeAgo('2026-07-25T12:00:00.000Z')).toBe('yesterday');
  });

  it('returns days ago for 2-6 days', () => {
    expect(timeAgo('2026-07-23T12:00:00.000Z')).toBe('3 days ago');
  });

  it('returns weeks ago for 7-29 days', () => {
    expect(timeAgo('2026-07-12T12:00:00.000Z')).toBe('2 weeks ago');
  });

  it('returns months ago for 30+ days', () => {
    expect(timeAgo('2026-05-26T12:00:00.000Z')).toBe('2 months ago');
  });
});

describe('timeAgoShort', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-07-26T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "today" for same day', () => {
    expect(timeAgoShort('2026-07-26T10:00:00.000Z')).toBe('today');
  });

  it('returns "yesterday" for 1 day ago', () => {
    expect(timeAgoShort('2026-07-25T12:00:00.000Z')).toBe('yesterday');
  });

  it('returns short days ago', () => {
    expect(timeAgoShort('2026-07-23T12:00:00.000Z')).toBe('3d ago');
  });

  it('returns short weeks ago', () => {
    expect(timeAgoShort('2026-07-12T12:00:00.000Z')).toBe('2w ago');
  });

  it('returns short months ago', () => {
    expect(timeAgoShort('2026-05-26T12:00:00.000Z')).toBe('2mo ago');
  });
});
