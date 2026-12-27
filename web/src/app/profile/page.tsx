'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { NavHeader } from '@/components/NavHeader';
import { apiFetch, getStoredToken, setStoredToken } from '@/lib/api';
import type { Diet, UserProfile } from '@/lib/types';

const FALLBACK_CITIES = ['Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune'];
const FALLBACK_ALLERGENS = ['dairy', 'egg', 'gluten', 'peanut', 'shellfish', 'soy', 'tree_nut'];
const DIETS: Diet[] = ['veg', 'jain', 'eggetarian', 'nonveg'];

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cities, setCities] = useState(FALLBACK_CITIES);
  const [allergenList, setAllergenList] = useState(FALLBACK_ALLERGENS);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [city, setCity] = useState('Bengaluru');
  const [address, setAddress] = useState('');
  const [diet, setDiet] = useState<Diet>('veg');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [budget, setBudget] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const t = getStoredToken();
    setToken(t);
    if (!t) {
      setLoading(false);
      return;
    }
    Promise.all([
      apiFetch<UserProfile>('/api/profile'),
      apiFetch<{ cities: string[]; allergens: string[] }>('/api/meta', {}, null).catch(() => ({
        cities: FALLBACK_CITIES,
        allergens: FALLBACK_ALLERGENS,
      })),
    ])
      .then(([p, meta]) => {
        setProfile(p);
        setCity(p.city);
        setAddress(p.address);
        setDiet(p.diet);
        setAllergens(p.allergens);
        setBudget(p.budget ? String(p.budget) : '');
        if (meta.cities?.length) setCities(meta.cities);
        if (meta.allergens?.length) setAllergenList(meta.allergens);
      })
      .catch(() => {
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleAllergen = (a: string) => {
    setAllergens(prev => (prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const updated = await apiFetch<UserProfile>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          city,
          address,
          diet,
          allergens,
          budget: budget ? Number(budget) : null,
        }),
      });
      setProfile(updated);
      setStatusMsg('Profile saved. Cart confirmations from earlier settings are invalidated.');
    } catch (err: any) {
      setStatusMsg(`Could not save (${err?.message ?? 'error'}).`);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredToken(null);
    router.push('/auth');
  };

  const copyToken = async () => {
    if (!token) return;
    await navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="app-page">
      <NavHeader mode="solid" />
      <div className="form-shell">
        <div className="t-eyebrow" style={{ marginBottom: 15 }}>PROFILE</div>
        {loading ? (
          <p className="t-action muted">Loading profile...</p>
        ) : loadError ? (
          <div><p role="alert">Could not load your profile. Check the connection and retry.</p><button type="button" className="pill-outline t-action" onClick={() => window.location.reload()}>Retry</button></div>
        ) : !profile ? (
          <div>
            <h1 className="t-heading" style={{ margin: '0 0 16px' }}>
              Sign in first. <span className="muted">Your dietary rules live on your account.</span>
            </h1>
            <Link href="/auth" className="pill-filled t-action">Go to account</Link>
          </div>
        ) : (
          <>
            <h1 className="t-heading" style={{ margin: '0 0 28px' }}>
              Safety settings. <span className="muted">Changes apply to every MCP call immediately.</span>
            </h1>

            <form onSubmit={handleSave}>
              {profile.email && (
                <div className="field-group">
                  <span className="t-eyebrow">Email</span>
                  <div className="t-action muted">{profile.email}</div>
                </div>
              )}

              <div className="field-group">
                <label className="t-eyebrow" htmlFor="p-city">City</label>
                <select id="p-city" className="field-select" value={city} onChange={e => setCity(e.target.value)}>
                  {cities.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="t-eyebrow" htmlFor="p-address">Address</label>
                <input
                  id="p-address"
                  type="text"
                  className="field-input"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                />
                <p className="muted" style={{ margin: 0, fontSize: 14 }}>
                  ETA uses an estimate at the selected city’s centre. Changing this address does not update the location estimate.
                </p>
              </div>

              <fieldset className="field-group">
                <legend className="t-eyebrow">Diet</legend>
                <div className="allergen-grid">
                  {DIETS.map(d => (
                    <button
                      key={d}
                      type="button"
                      className={`chip-toggle${diet === d ? ' active' : ''}`}
                      aria-pressed={diet === d}
                      onClick={() => setDiet(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="field-group">
                <legend className="t-eyebrow">Allergens</legend>
                <div className="allergen-grid">
                  {allergenList.map(a => (
                    <button
                      key={a}
                      type="button"
                      className={`chip-toggle${allergens.includes(a) ? ' active' : ''}`}
                      aria-pressed={allergens.includes(a)}
                      onClick={() => toggleAllergen(a)}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="field-group">
                <label className="t-eyebrow" htmlFor="p-budget">Default budget (INR)</label>
                <input
                  id="p-budget"
                  type="number"
                  min={1}
                  className="field-input"
                  value={budget}
                  onChange={e => setBudget(e.target.value)}
                />
              </div>

              {statusMsg && <p className="t-action muted" style={{ marginTop: 12 }}>{statusMsg}</p>}

              <div className="action-row">
                <button type="submit" className="pill-filled t-action">Save profile</button>
                <button type="button" className="pill-outline t-action" onClick={handleLogout}>Log out</button>
              </div>
            </form>

            <hr className="cart-divider" style={{ margin: '48px 0 32px' }} />

            <div className="t-eyebrow" style={{ marginBottom: 12 }}>BEARER TOKEN FOR MCP</div>
            <p className="muted" style={{ margin: '0 0 14px', fontSize: 15 }}>
              Paste this token into MCP Inspector or any remote MCP client. Never share it publicly.
            </p>
            <div className="code-block" style={{ wordBreak: 'break-all' }}>{token}</div>
            <div className="action-row" style={{ marginTop: 16 }}>
              <button type="button" className="pill-outline t-utility" style={{  }} onClick={copyToken}>
                {copied ? 'Copied' : 'Copy token'}
              </button>
              <Link href="/mcp" className="pill-outline t-utility" style={{  }}>
                MCP setup guide
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
