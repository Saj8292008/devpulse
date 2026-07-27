import type { Metadata } from 'next';
import './globals.css';
import JsonLd from '@/components/JsonLd';
import Analytics from '@/components/Analytics';

export const metadata: Metadata = {
  title: 'DevPulse — AI-Powered Developer Tools Newsletter',
  description:
    'The best developer tools, libraries, and resources — curated weekly by AI. No spam, no fluff. Just the tools that matter.',
  keywords: [
    'developer newsletter',
    'dev tools',
    'AI newsletter',
    'weekly newsletter',
    'programming',
    'open source',
  ],
  openGraph: {
    title: 'DevPulse — AI-Powered Developer Tools Newsletter',
    description:
      'The best developer tools, libraries, and resources — curated weekly by AI.',
    type: 'website',
    siteName: 'DevPulse',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DevPulse — AI-Powered Developer Tools Newsletter',
    description:
      'The best developer tools, libraries, and resources — curated weekly by AI.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <JsonLd />
        <Analytics />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
