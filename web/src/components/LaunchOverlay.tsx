'use client';

import { useEffect, useState } from 'react';

export function LaunchOverlay() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.documentElement.classList.contains('launch-skip') || reducedMotion) {
      setVisible(false);
    }
  }, []);

  if (!visible) return null;

  return (
    <div
      className="launch-overlay"
      aria-hidden="true"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && event.animationName === 'launch-bg') setVisible(false);
      }}
    >
      <div className="launch-lockup">
        <svg className="launch-mark" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
          <g transform="scale(0.6875)">
            <rect width="64" height="64" rx="14" fill="var(--color-wine)" />
            <path className="launch-speed-line line-one" d="M10 24H25" />
            <path className="launch-speed-line line-two" d="M14 33H25" />
            <path className="launch-speed-line line-three" d="M18 42H25" />
            <g className="launch-fork">
              <path d="M33 12V24C33 30 37 32 41 32C45 32 49 30 49 24V12M41 12V32M41 32V54" />
            </g>
          </g>
        </svg>
        <span className="launch-wordmark">twiggy</span>
      </div>
    </div>
  );
}
