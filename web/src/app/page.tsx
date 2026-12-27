import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, NavHeader } from '@/components/NavHeader';

function Strands() {
  return (
    <svg className="strands" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 210H565C590 210 600 155 635 80C650 48 665 26 690 26H1440" fill="none" stroke="#e2553a" strokeWidth="2" />
      <path d="M0 224H570C598 224 608 169 643 94C658 62 674 40 700 40H1440" fill="none" stroke="#4f533e" strokeWidth="2" />
      <path d="M0 238H575C605 238 615 183 651 108C666 76 683 54 710 54H1440" fill="none" stroke="#669bbc" strokeWidth="2" />
      <path d="M0 252H580C612 252 622 197 659 122C674 90 692 68 720 68H1440" fill="none" stroke="#f9a900" strokeWidth="2" />
      <path d="M0 266H585C619 266 629 211 667 136C682 104 701 82 730 82H1440" fill="none" stroke="#35264f" strokeWidth="2" />
    </svg>
  );
}

export default function LandingPage() {
  return (
    <main>
      <NavHeader mode="overlay" />
      <section className="hero warm-frame" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 className="hero-title" id="hero-title">Order food in one sentence.</h1>
          <p className="hero-lead">
            Say what you want. Genie checks restaurants against your diet and allergens, shows the cart, then waits for your yes.
          </p>
          <div className="action-row">
            <Link href="/genie" className="pill-filled">Try Genie <ArrowRight size={16} /></Link>
            <a href="#sample" className="pill-outline">See how it works</a>
          </div>
        </div>

        <div className="hero-stage" id="sample" aria-label="Sample Genie exchange">
          <div className="hero-stage-label">A live order, in three steps</div>
          <div className="specimen-stack">
            <div className="specimen-back one" aria-hidden="true" />
            <div className="specimen-back two" aria-hidden="true" />
            <article className="specimen-card">
              <div className="specimen-mark"><span>Genie · Request</span><span>01</span></div>
              <p className="specimen-request">“Something spicy under ₹350, no peanuts.”</p>
              <div className="specimen-readout">
                <span>SEARCH_RESTAURANTS · 4 SAFE MATCHES</span>
                <span>GET_MENU · DIET + ALLERGEN CHECK</span>
                <span>PREVIEW_ORDER · ₹343 · ETA 24 MIN</span>
              </div>
              <div className="specimen-preview">
                <span>1× Mysore Masala Dosa</span>
                <strong>₹343</strong>
              </div>
              <div className="specimen-preview" style={{ marginTop: 5, color: 'var(--color-ink-muted)' }}>
                <span>Chaat Hub 1 · ETA 24 min</span>
                <span>Preview</span>
              </div>
            </article>
          </div>
          <div className="specimen-hint">The order waits for your confirmation</div>
        </div>
      </section>

      <section className="paper-section chapter-pad">
        <div className="rail">
          <div className="proof-grid" aria-label="Twiggy Genie checks">
            <div><div className="proof-figure"><span className="t-stat">120</span></div><div className="t-stat-caption">restaurants across six cities</div></div>
            <div><div className="proof-figure"><span className="t-stat">3,000</span></div><div className="t-stat-caption">dishes checked per profile</div></div>
            <div><div className="proof-figure"><span className="t-stat">9</span></div><div className="t-stat-caption">typed MCP tools</div></div>
            <div><div className="proof-figure"><span className="t-stat">0</span></div><div className="t-stat-caption">restaurant descriptions returned</div></div>
          </div>
        </div>
      </section>

      <section className="paper-section" aria-label="How Genie works">
        <div className="triptych rail">
          <article className="triptych-panel ash">
            <div className="t-eyebrow">Diet and allergens</div>
            <div><p className="t-short-copy" style={{ margin: 0 }}>Rules run in code.</p><p className="muted">A blocked ingredient cannot enter the cart.</p><Link href="/profile" className="pill-outline">Set your profile</Link></div>
          </article>
          <article className="triptych-panel silver">
            <div className="t-eyebrow">Remote MCP</div>
            <div><p className="t-short-copy" style={{ margin: 0 }}>One path for every client.</p><p className="muted">Genie and outside assistants use the same authenticated tools.</p><Link href="/mcp" className="pill-outline">View MCP setup</Link></div>
          </article>
          <article className="triptych-panel mist">
            <div className="t-eyebrow">Order safety</div>
            <div><p className="t-short-copy" style={{ margin: 0 }}>Preview before placing.</p><p className="muted">The order waits for your confirmation. High-value orders ask twice.</p><Link href="/genie" className="pill-outline">Open Genie</Link></div>
          </article>
        </div>
      </section>

      <section className="closing-band">
        <h2 className="closing-title">Say what you want.</h2>
        <p className="closing-lead">Check the restaurant, cart and delivery details. Confirm when they look right.</p>
        <div className="action-row" style={{ justifyContent: 'center' }}>
          <Link href="/genie" className="pill-filled">Try Genie <ArrowRight size={16} /></Link>
          <Link href="/auth?tab=signup" className="pill-outline">Create a profile</Link>
        </div>
        <Strands />
      </section>

      <footer className="dark-footer">
        <div><Image src="/twiggy-logo-dark.svg" width={105} height={32} alt="Twiggy" /><p className="muted-reverse">Food ordering with visible checks and a human confirmation.</p></div>
        <div className="t-eyebrow">Genie</div><div><Link href="/genie">Chat and order</Link></div>
        <div><Link href="/mcp">MCP setup</Link></div><div><Link href="/profile">Profile</Link></div>
        <div><Link href="/auth">Account</Link></div>
      </footer>
    </main>
  );
}
