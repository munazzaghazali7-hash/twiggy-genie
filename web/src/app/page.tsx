import Link from 'next/link';
import { ArrowRight, NavHeader } from '@/components/NavHeader';
import { RevealObserver, TypedDemo } from '@/components/GenieMotion';

export default function LandingPage() {
  return (
    <main>
      <RevealObserver />
      <NavHeader mode="overlay" />

      <section className="speed-stage" aria-label="Order with Genie">
        <div className="speed-ribbons" aria-hidden="true">
          <div
            className="speed-band"
            style={{ top: '12%', height: 68, background: 'rgba(255,255,255,0.68)', filter: 'blur(4px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '26%', height: 22, background: 'rgba(255,255,255,0.88)', filter: 'blur(1px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '34%', height: 84, background: 'rgba(205,206,222,0.75)', filter: 'blur(7px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '48%', height: 34, background: 'rgba(255,240,102,0.3)', filter: 'blur(3px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '57%', height: 76, background: 'rgba(255,255,255,0.72)', filter: 'blur(6px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '72%', height: 18, background: 'rgba(155,158,184,0.45)', filter: 'blur(1px)' }}
          />
          <div
            className="speed-band"
            style={{ top: '79%', height: 62, background: 'rgba(255,255,255,0.5)', filter: 'blur(8px)' }}
          />
        </div>


        <Link href="/genie" className="monumental-capsule t-action-display">
          <span>Order with Genie</span>
          <ArrowRight size={28} />
        </Link>
      </section>

      <section className="rail chapter-pad" data-reveal>
        <div className="measure">
          <div className="t-eyebrow" style={{ marginBottom: 15 }}>
            TWIGGY GENIE
          </div>
          <h1 className="t-lead" style={{ margin: 0 }}>
            Dinner, said in one sentence.{' '}
            <span className="muted">
              Say what you want, check your cart, and confirm when it looks right.
            </span>
          </h1>
          <div className="action-row">
            <Link href="/auth?tab=signup" className="pill-filled t-action">
              Sign up
            </Link>
            <Link href="/auth?tab=login" className="pill-outline t-action">
              Log in
            </Link>
          </div>
        </div>
      </section>

      <section className="rail" style={{ paddingBottom: 100 }} data-reveal>
        <div className="proof-grid">
          <div>
            <div className="proof-figure">
              <span className="t-stat">120</span>
              
            </div>
            <div className="t-stat-caption">restaurants across six cities</div>
          </div>
          <div>
            <div className="proof-figure">
              <span className="t-stat">3000</span>
            </div>
            <div className="t-stat-caption">dishes checked per profile</div>
          </div>
          <div>
            <div className="proof-figure">
              <span className="t-stat">9</span>
              <span className="t-heading muted">mcp</span>
            </div>
            <div className="t-stat-caption">typed tools over streamable http</div>
          </div>
          <div>
            <div className="proof-figure">
              <span className="t-stat">0</span>
            </div>
            <div className="t-stat-caption">descriptions returned to agents</div>
          </div>
        </div>
      </section>

      <section className="triptych" aria-label="Capabilities" data-reveal>
        <div className="triptych-panel ash">
          <div className="t-eyebrow">GUARDRAILS</div>
          <div>
            <p className="t-short-copy" style={{ margin: 0 }}>
              Rules live in code.{' '}
              <span className="muted">
                Allergens, diets, hours, spoken budgets, and ETA limits are enforced in transactions.
              </span>
            </p>
            <div style={{ marginTop: 20 }}>
              <Link href="/profile" className="pill-outline t-action">
                Set profile
              </Link>
            </div>
          </div>
        </div>

        <div className="triptych-panel silver">
          <div className="t-eyebrow">REMOTE MCP</div>
          <div>
            <p className="t-short-copy" style={{ margin: 0 }}>
              One path for every client.{' '}
              <span className="muted">
                Genie uses the same bearer-authenticated /mcp endpoint as external assistants.
              </span>
            </p>
            <div style={{ marginTop: 20 }}>
              <Link href="/mcp" className="pill-outline t-action">
                Connect MCP
              </Link>
            </div>
          </div>
        </div>

        <div className="triptych-panel mist">
          <div className="t-eyebrow">ORDER SAFETY</div>
          <div>
            <p className="t-short-copy" style={{ margin: 0 }}>
              Preview before placing.{' '}
              <span className="muted">
                Single-use confirmations expire in five minutes. Totals above ₹2,000 ask twice.
              </span>
            </p>
            <div style={{ marginTop: 20 }}>
              <Link href="/genie" className="pill-outline t-action">
                Open Genie
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="rail chapter-pad" data-reveal>
        <div className="t-eyebrow" style={{ marginBottom: 15 }}>
          MULTI-TURN
        </div>
        <p className="t-wide" style={{ margin: 0 }}>
          Ask naturally, edit in place, confirm once.{' '}
          <span className="muted">
            When nothing matches your diet and allergens, Genie says so plainly and offers another cuisine.
          </span>
        </p>
        <div className="action-row">
          <Link href="/genie" className="pill-filled t-action">
            Start chatting
          </Link>
          <Link href="/mcp" className="pill-outline t-action">
            View tools
          </Link>
        </div>
      </section>

      <section className="black-stage" data-reveal>
        <div className="black-stage-inner">
          <div className="t-eyebrow" style={{ marginBottom: 15 }}>
            LIVE TRACE
          </div>
          <p className="t-action-display" style={{ margin: 0 }}>
            Every tool call stays visible.{' '}
            <span className="muted-reverse">
              See what Genie searched, filtered, and verified before you say yes.
            </span>
          </p>
          <div className="action-row">
            <Link href="/genie" className="pill-filled inverse t-action">
              Try Genie
            </Link>
            <Link href="/auth?tab=signup" className="pill-outline inverse t-action">
              Create account
            </Link>
          </div>
        </div>

        <div className="slab-preview" aria-hidden="true">
          <div className="slab-screen">
            <div style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="t-eyebrow muted">CHAT</div>
              <div className="t-action" style={{ background: '#f5f5f5', padding: '12px 16px', borderRadius: 16, alignSelf: 'flex-end' }}>
                <TypedDemo />
              </div>
              <div style={{ borderLeft: '1px solid #cccccc', paddingLeft: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="t-eyebrow" style={{ fontSize: 14 }}>
                  SEARCH_RESTAURANTS <span className="muted">4 safe matches</span>
                </span>
                <span className="t-eyebrow" style={{ fontSize: 14 }}>
                  PREVIEW_ORDER <span className="muted">₹343 · ETA 24 min</span>
                </span>
              </div>
              <div className="t-action">
                Added 1× Mysore Masala Dosa from Chaat Hub 1. Total ₹343, ETA 24 min. Say yes to confirm.
              </div>
            </div>
            <div style={{ background: '#f9f9f9', padding: 36, borderLeft: '1px solid #e8e8e8' }}>
              <div className="t-eyebrow muted" style={{ marginBottom: 16 }}>PREVIEW</div>
              <div className="t-short-copy">1× Mysore Masala Dosa</div>
              <div className="muted" style={{ marginTop: 6 }}>₹343 · 24 min ETA</div>
              <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                <span className="pill-filled t-utility">Confirm order</span>
                <span className="pill-outline t-utility">Edit cart</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="closing-rail" data-reveal>
        <Link href="/mcp" className="closing-tile gray">
          <span className="t-eyebrow">INTEGRATION</span>
          <div className="closing-tile-bottom">
            <span className="t-action-display">Connect via MCP</span>
            <ArrowRight size={28} />
          </div>
        </Link>

        <Link href="/genie" className="closing-tile lemon">
          <span className="t-eyebrow">GENIE</span>
          <div className="closing-tile-bottom">
            <span className="t-action-display">Open Genie</span>
            <ArrowRight size={28} />
          </div>
        </Link>
      </section>

      <footer className="footer-strip t-footer">
        <div>twiggy genie · 2026</div>
        <div className="footer-links">
          <Link href="/genie">Genie</Link>
          <Link href="/mcp">MCP</Link>
          <Link href="/profile">Profile</Link>
          <Link href="/auth">Account</Link>
        </div>
        <div className="muted">Remote MCP · Postgres</div>
      </footer>
    </main>
  );
}
