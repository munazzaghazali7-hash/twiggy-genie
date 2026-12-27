'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowRight as PhosphorArrowRight, ForkKnife, Plugs, UserCircle } from '@phosphor-icons/react';
import { getStoredToken } from '@/lib/api';

export function ArrowRight({ size = 28 }: { size?: number }) {
  return <PhosphorArrowRight size={size} width={size} height={36} weight="fill" aria-hidden="true" />;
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
        <Image src="/twiggy-logo.svg" width={128} height={32} alt="Twiggy" />
      </Link>

      <nav className="nav-links t-nav" aria-label="Primary">
        <Link href="/genie" className="nav-item">
          <span className="nav-icon-tile">
            <ForkKnife aria-hidden="true" size={18} weight="fill" />
          </span>
          <span className="nav-item-text">
            <span>Genie</span>
            <span className="nav-item-sub">Chat and order</span>
          </span>
        </Link>

        <Link href="/mcp" className="nav-item">
          <span className="nav-icon-tile">
            <Plugs aria-hidden="true" size={18} weight="fill" />
          </span>
          <span className="nav-item-text">
            <span>MCP</span>
            <span className="nav-item-sub">Remote tools</span>
          </span>
        </Link>

        <Link href="/profile" className="nav-item">
          <span className="nav-icon-tile">
            <UserCircle aria-hidden="true" size={18} weight="fill" />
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
        <Link href="/genie" className="nav-primary t-utility">
          Order with Genie
        </Link>
      </div>
    </header>
  );
}
