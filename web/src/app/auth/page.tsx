'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { NavHeader } from '@/components/NavHeader';
import { apiFetch, setStoredToken } from '@/lib/api';
import type { Diet } from '@/lib/types';

const FALLBACK_CITIES = ['Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune'];
const FALLBACK_ALLERGENS = ['dairy', 'egg', 'gluten', 'peanut', 'shellfish', 'soy', 'tree_nut'];
const DIETS: Diet[] = ['veg', 'jain', 'eggetarian', 'nonveg'];

function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialTab = params.get('tab') === 'login' ? 'login' : 'signup';

  const [tab, setTab] = useState<'signup' | 'login' | 'token'>(initialTab);
  const [cities, setCities] = useState(FALLBACK_CITIES);
  const [allergenList, setAllergenList] = useState(FALLBACK_ALLERGENS);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [address, setAddress] = useState('');
  const [diet, setDiet] = useState<Diet>('veg');
  const [allergens, setAllergens] = useState<string[]>(['peanut']);
  const [budget, setBudget] = useState('500');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ cities: string[]; allergens: string[] }>('/api/meta', {}, null)
      .then(meta => {
        if (meta.cities?.length) setCities(meta.cities);
        if (meta.allergens?.length) setAllergenList(meta.allergens);
      })
      .catch(() => {});
  }, []);

  const toggleAllergen = (a: string) => {
    setAllergens(prev => (prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === 'login') {
        const res = await apiFetch<{ token: string }>(
          '/api/auth/login',
          { method: 'POST', body: JSON.stringify({ email, password }) },
          null,
        );
        setStoredToken(res.token);
      } else if (tab === 'signup') {
        const res = await apiFetch<{ token: string }>(
          '/api/auth/signup',
          {
            method: 'POST',
            body: JSON.stringify({
              email,
              password,
              city,
              address,
              diet,
              allergens,
              budget: budget ? Number(budget) : null,
            }),
          },
          null,
        );
        setStoredToken(res.token);
      } else {
        const res = await apiFetch<{ token: string }>(
          '/api/eval/token',
          {
            method: 'POST',
            body: JSON.stringify({
              city,
              address,
              diet,
              allergens,
              budget: Number(budget) || 500,
            }),
          },
          null,
        );
        setStoredToken(res.token);
      }
      router.push('/genie');
    } catch (err: any) {
      setError(err?.message ?? 'request_failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="app-page">
      <NavHeader mode="solid" />
      <div className="form-shell">
        <div className="t-eyebrow" style={{ marginBottom: 15 }}>ACCOUNT</div>
        <h1 className="t-heading" style={{ margin: '0 0 12px' }}>
          {tab === 'login' ? 'Log in to Genie.' : tab === 'signup' ? 'Create your profile.' : 'Issue a test token.'}{' '}
          <span className="muted">
            {tab === 'login'
              ? 'Your carts and orders stay isolated.'
              : 'Diet and allergens are enforced on every tool call.'}
          </span>
        </h1>

        <div className="action-row" style={{ marginBottom: 32 }}>
          <button
            type="button"
            className={tab === 'signup' ? 'pill-filled t-utility' : 'pill-outline t-utility'}
            style={{  }}
            onClick={() => { setTab('signup'); setError(null); }}
          >
            Sign up
          </button>
          <button
            type="button"
            className={tab === 'login' ? 'pill-filled t-utility' : 'pill-outline t-utility'}
            style={{  }}
            onClick={() => { setTab('login'); setError(null); }}
          >
            Log in
          </button>
          <button
            type="button"
            className={tab === 'token' ? 'pill-filled t-utility' : 'pill-outline t-utility'}
            style={{  }}
            onClick={() => { setTab('token'); setError(null); }}
          >
            Quick test token
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {tab !== 'token' && (
            <>
              <div className="field-group">
                <label className="t-eyebrow" htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  required
                  className="field-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="field-group">
                <label className="t-eyebrow" htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  className="field-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </div>
            </>
          )}

          {tab !== 'login' && (
            <>
              <div className="field-group">
                <label className="t-eyebrow" htmlFor="city">City</label>
                <select id="city" className="field-select" value={city} onChange={e => setCity(e.target.value)}>
                  {cities.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="t-eyebrow" htmlFor="address">Delivery address</label>
                <input
                  id="address"
                  type="text"
                  className="field-input"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Street, area, city"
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
                <legend className="t-eyebrow">Allergens to block</legend>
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
                <label className="t-eyebrow" htmlFor="budget">Default budget (INR)</label>
                <input
                  id="budget"
                  type="number"
                  min={1}
                  className="field-input"
                  value={budget}
                  onChange={e => setBudget(e.target.value)}
                  placeholder="500"
                />
              </div>
            </>
          )}

          {error && (
            <p className="t-action" style={{ margin: '12px 0 20px' }}>
              Could not continue. <span className="muted">{error}</span>
            </p>
          )}

          <div className="action-row">
            <button type="submit" className="pill-filled t-action" disabled={busy}>
              {busy ? 'Working...' : tab === 'login' ? 'Log in' : tab === 'signup' ? 'Create account' : 'Start with token'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<main className="app-page" />}>
      <AuthForm />
    </Suspense>
  );
}
