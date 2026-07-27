'use client';

import Script from 'next/script';

/**
 * Privacy-respecting Plausible Analytics script tag.
 *
 * Plausible is GDPR/CCPA compliant by default — no cookies, no personal data collection.
 * Set PLAUSIBLE_DOMAIN in .env.local to your Plausible domain (e.g., "devpulse.dev").
 * If using self-hosted Plausible, set PLAUSIBLE_HOST to your instance URL.
 */
export default function Analytics() {
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  const plausibleHost =
    process.env.NEXT_PUBLIC_PLAUSIBLE_HOST ?? 'https://plausible.io';

  // Don't render if no domain configured
  if (!plausibleDomain) return null;

  return (
    <Script
      defer
      data-domain={plausibleDomain}
      src={`${plausibleHost}/js/script.js`}
      strategy="afterInteractive"
    />
  );
}
