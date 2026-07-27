/**
 * JSON-LD structured data component for rich Google results.
 *
 * Includes:
 * - WebSite with SearchAction (sitelinks searchbox)
 * - Organization (newsletter brand)
 * - NewsletterService (the newsletter itself)
 * - FAQPage (common questions)
 */

const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    // Website schema
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      name: 'DevPulse',
      url: baseUrl,
      description:
        'The best developer tools, libraries, and resources — curated weekly by AI.',
      publisher: {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: 'DevPulse',
        url: baseUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/logo.png`,
          width: 512,
          height: 512,
        },
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${baseUrl}/archive?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    // Organization schema
    {
      '@type': 'Organization',
      '@id': `${baseUrl}/#organization`,
      name: 'DevPulse',
      url: baseUrl,
      description:
        'AI-powered developer tools newsletter. Curated weekly from Hacker News, GitHub Trending, dev.to, Reddit, and Product Hunt.',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logo.png`,
        width: 512,
        height: 512,
      },

    },
    // Newsletter service
    {
      '@type': 'Service',
      serviceType: 'Newsletter',
      name: 'DevPulse Newsletter',
      url: `${baseUrl}/archive`,
      description:
        'Weekly curated digest of the best developer tools, libraries, and resources — scored and summarized by AI.',
      provider: {
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
      },
      areaServed: 'Worldwide',
      availableChannel: {
        '@type': 'ServiceChannel',
        serviceLocation: {
          '@type': 'WebURL',
          url: baseUrl,
        },
      },
    },
    // FAQ schema
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is DevPulse?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DevPulse is a free, AI-powered newsletter that curates the best developer tools, libraries, frameworks, and resources every week. We scan Hacker News, GitHub Trending, dev.to, Reddit, and Product Hunt, then use GPT-4 to score and summarize only the items worth your time.',
          },
        },
        {
          '@type': 'Question',
          name: 'How often is DevPulse sent?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DevPulse is delivered every Tuesday morning. Each issue contains 6-8 handpicked developer tools and articles, scored 1-10 by AI for relevance and usefulness.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is DevPulse free?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, DevPulse is completely free. There are no paywalls, no premium tiers, and no tracking pixels. Great developer content should be accessible to everyone.',
          },
        },
        {
          '@type': 'Question',
          name: 'What sources does DevPulse scan?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'DevPulse aggregates content from five major developer sources: Hacker News, GitHub Trending, dev.to, Reddit (programming, webdev, devops, javascript, python), and Product Hunt. New sources are added regularly.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does the AI curation work?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Each piece of content is scored by GPT-4 on a 1-10 scale based on developer relevance, novelty, and practical value. Only items scoring 7 or higher make it into the newsletter. The AI also writes a punchy one-line summary for each item.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I unsubscribe from DevPulse?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Absolutely. Every email includes a one-click unsubscribe link. You can also manage your subscription preferences through the unsubscribe page. No questions asked.',
          },
        },
      ],
    },
  ],
};

export default function JsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
