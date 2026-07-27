import { describe, it, expect } from 'vitest';
import { CATEGORY_EMOJI, CATEGORY_LABELS, SOURCE_LABELS } from '@/lib/constants';

describe('CATEGORY_EMOJI', () => {
  it('has emojis for all categories', () => {
    expect(CATEGORY_EMOJI['new-tool']).toBe('🛠️');
    expect(CATEGORY_EMOJI['release']).toBe('🚀');
    expect(CATEGORY_EMOJI['tutorial']).toBe('📚');
    expect(CATEGORY_EMOJI['opinion']).toBe('💬');
    expect(CATEGORY_EMOJI['news']).toBe('📰');
    expect(CATEGORY_EMOJI['resource']).toBe('📦');
  });

  it('has 6 categories', () => {
    expect(Object.keys(CATEGORY_EMOJI)).toHaveLength(6);
  });
});

describe('CATEGORY_LABELS', () => {
  it('has labels for all categories', () => {
    expect(CATEGORY_LABELS['new-tool']).toBe('New Tool');
    expect(CATEGORY_LABELS['release']).toBe('Release');
    expect(CATEGORY_LABELS['tutorial']).toBe('Tutorial');
  });
});

describe('SOURCE_LABELS', () => {
  it('has short labels for all sources', () => {
    expect(SOURCE_LABELS['hackernews']).toBe('HN');
    expect(SOURCE_LABELS['github-trending']).toBe('GitHub');
    expect(SOURCE_LABELS['producthunt']).toBe('Product Hunt');
    expect(SOURCE_LABELS['devto']).toBe('dev.to');
    expect(SOURCE_LABELS['reddit']).toBe('Reddit');
  });

  it('has 5 sources', () => {
    expect(Object.keys(SOURCE_LABELS)).toHaveLength(5);
  });
});
