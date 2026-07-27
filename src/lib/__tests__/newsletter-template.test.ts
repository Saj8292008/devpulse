import { describe, it, expect } from 'vitest';
import { generateNewsletterHTML } from '@/lib/template/newsletter';
import type { NewsletterIssue } from '@/types';

const mockIssue: NewsletterIssue = {
  id: 'test-id-123',
  number: 1,
  subject: 'Test Newsletter Issue',
  preheader: 'This is a test issue',
  items: [
    {
      raw: {
        id: 'item-1',
        source: 'hackernews',
        title: 'Amazing Dev Tool',
        url: 'https://example.com/tool',
        score: 200,
        publishedAt: '2026-07-26T10:00:00.000Z',
      },
      aiScore: 9,
      aiSummary: 'An incredible new tool for developers',
      category: 'new-tool',
      tweetHook: 'Check out this tool!',
      included: true,
    },
    {
      raw: {
        id: 'item-2',
        source: 'github-trending',
        title: 'Great Tutorial',
        url: 'https://example.com/tutorial',
        score: 100,
        publishedAt: '2026-07-25T10:00:00.000Z',
      },
      aiScore: 7,
      aiSummary: 'Learn something new today',
      category: 'tutorial',
      tweetHook: 'Tutorial time',
      included: true,
    },
  ],
  generatedAt: '2026-07-26T12:00:00.000Z',
};

describe('Newsletter HTML Template', () => {
  it('generates valid HTML', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<html');
    expect(html).toContain('</html>');
  });

  it('includes issue subject', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('Test Newsletter Issue');
  });

  it('includes issue number', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('Issue #1');
  });

  it('includes all items', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('Amazing Dev Tool');
    expect(html).toContain('Great Tutorial');
  });

  it('includes AI scores', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('Score: 9/10');
    expect(html).toContain('Score: 7/10');
  });

  it('includes TOP PICK badge for high scores', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('TOP PICK');
  });

  it('includes unsubscribe link', () => {
    const html = generateNewsletterHTML(mockIssue);
    expect(html).toContain('Unsubscribe');
  });

  it('escapes HTML in titles', () => {
    const issueWithHtml = {
      ...mockIssue,
      subject: 'Test <script>alert("xss")</script>',
    };
    const html = generateNewsletterHTML(issueWithHtml);
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
