import type { Metadata } from 'next';
import { Inter, IBM_Plex_Mono } from 'next/font/google';
import { LaunchOverlay } from '@/components/LaunchOverlay';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono' });

export const metadata: Metadata = {
  title: 'Twiggy Genie: Order food in one sentence',
  description: 'Conversational food ordering powered by remote MCP tools and enforced dietary guardrails.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              let skip = window.location.pathname !== '/';
              try {
                if (window.sessionStorage.getItem('twiggy-launch-seen') === '1') skip = true;
                else if (!skip) window.sessionStorage.setItem('twiggy-launch-seen', '1');
              } catch (_) {}
              if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) skip = true;
              if (skip) document.documentElement.classList.add('launch-skip');
            })();`,
          }}
        />
      </head>
      <body>
        <LaunchOverlay />
        {children}
      </body>
    </html>
  );
}
