'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { NavHeader } from '@/components/NavHeader';
import { API_BASE, getStoredToken } from '@/lib/api';

const TOOLS = [
  { name: 'search_restaurants', desc: 'Search open restaurants in the user city with allowed dishes. Never returns descriptions.' },
  { name: 'get_menu', desc: 'List dishes at a restaurant filtered by user diet, allergens, price, spice, and ETA.' },
  { name: 'add_to_cart', desc: 'Add a dish (incremental qty) while enforcing diet, allergens, hours, and single-restaurant cart.' },
  { name: 'update_cart_item', desc: 'Set exact quantity for a dish (0 removes it) for "make it two" and edits.' },
  { name: 'view_cart', desc: 'Return items, total, ETA, budget warnings, and high-value flag.' },
  { name: 'preview_order', desc: 'Enforce optional spoken maxTotal and maxEta, and issue a 5-minute single-use confirmationId.' },
  { name: 'place_order', desc: 'Atomically consume confirmationId in a transaction. Totals above ₹2,000 require confirmHighValue.' },
  { name: 'track_order', desc: 'Return derived order status for the authenticated user only.' },
  { name: 'cancel_order', desc: 'Cancel an order while its status is PLACED or ACCEPTED.' },
];

export default function McpPage() {
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setToken(getStoredToken());
  }, []);

  const mcpUrl = `${API_BASE}/mcp`;
  const configSnippet = JSON.stringify(
    {
      mcpServers: {
        'twiggy-genie': {
          url: mcpUrl,
          headers: {
            Authorization: `Bearer ${token ?? '<YOUR_BEARER_TOKEN>'}`,
          },
        },
      },
    },
    null,
    2,
  );

  const copy = async () => {
    await navigator.clipboard.writeText(configSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="app-page">
      <NavHeader mode="solid" />
      <div className="rail chapter-pad" style={{ maxWidth: 1040 }}>
        <div className="t-eyebrow" style={{ marginBottom: 15 }}>REMOTE MCP SERVER</div>
        <h1 className="t-lead" style={{ margin: '0 0 24px' }}>
          One endpoint for every client.{' '}
          <span className="muted">
            Streamable HTTP at /mcp with bearer authentication per user.
          </span>
        </h1>

        <div className="action-row" style={{ marginBottom: 48 }}>
          <Link href="/auth" className="pill-filled t-action">
            {token ? 'Switch account' : 'Get a bearer token'}
          </Link>
          <button type="button" className="pill-outline t-action" onClick={copy}>
            {copied ? 'Copied config' : 'Copy config JSON'}
          </button>
        </div>

        <div className="t-eyebrow" style={{ marginBottom: 12 }}>CLIENT CONFIGURATION</div>
        <pre className="code-block" style={{ marginBottom: 56 }}>{configSnippet}</pre>

        <div className="t-eyebrow" style={{ marginBottom: 20 }}>TYPED TOOLS (9)</div>
        <div>
          {TOOLS.map(tool => (
            <div
              key={tool.name}
              className="mcp-tool-row"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 260px) minmax(0, 1fr)',
                gap: 20,
                padding: '20px 0',
                borderTop: '1px solid rgba(0,0,0,0.1)',
                alignItems: 'baseline',
              }}
            >
              <span className="t-eyebrow">{tool.name}</span>
              <span className="muted" style={{ fontSize: 17, lineHeight: 1.4 }}>{tool.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
