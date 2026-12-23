'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getStoredToken } from '@/lib/api';

export function ArrowRight({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 1.1)} viewBox="0 0 28 36" fill="none" aria-hidden="true">
      <path d="M3 18H24M24 18L14 8M24 18L14 28" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
    </svg>
  );
}

export function NavHeader({ mode = 'overlay' }: { mode?: 'overlay' | 'solid' }) {
  const [scrolled, setScrolled] = useState(false);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    setHasToken(Boolean(getStoredToken()));
    if (mode !== 'overlay') return;
    const onScroll = () => setScrolled(window.scrollY > 80);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [mode]);

  const cls = mode === 'solid' ? 'overlay-nav solid' : scrolled ? 'overlay-nav compact' : 'overlay-nav';

  return (
    <header className={cls}>
      <Link href="/" className="nav-brand">
        <span>twiggy</span>
      </Link>

      <nav className="nav-links t-nav" aria-label="Primary">
        <Link href="/genie" className="nav-item">
          <span className="nav-icon-tile">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 4H13M3 8H10M3 12H8" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
          <span className="nav-item-text">
            <span>Genie</span>
            <span className="nav-item-sub">Chat and order</span>
          </span>
        </Link>

        <Link href="/mcp" className="nav-item">
          <span className="nav-icon-tile">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="3" y="3" width="4" height="4" stroke="currentColor" strokeWidth="1.4" />
              <rect x="9" y="9" width="4" height="4" stroke="currentColor" strokeWidth="1.4" />
              <path d="M7 5H11V9" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="nav-item-text">
            <span>MCP</span>
            <span className="nav-item-sub">Remote tools</span>
          </span>
        </Link>

        <Link href="/profile" className="nav-item">
          <span className="nav-icon-tile">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M3.5 13C4.2 10.6 5.9 9.5 8 9.5C10.1 9.5 11.8 10.6 12.5 13" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="nav-item-text">
            <span>Profile</span>
            <span className="nav-item-sub">Diet and allergens</span>
          </span>
        </Link>
      </nav>

      <div className="nav-actions">
        <Link href={hasToken ? '/profile' : '/auth'} className="pill-utility-secondary t-utility">
          {hasToken ? 'Profile' : 'Log in'}
        </Link>
        <Link href="/genie" className="pill-utility-lemon t-utility">
          Order with Genie
        </Link>
      </div>
    </header>
  );
}
