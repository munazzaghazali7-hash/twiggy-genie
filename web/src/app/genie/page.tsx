'use client';

import { CheckCircle } from '@phosphor-icons/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { NavHeader } from '@/components/NavHeader';
import { CountUp } from '@/components/GenieMotion';
import { apiFetch, getStoredToken } from '@/lib/api';
import type { CartView, ChatMessage, OrderPreview, OrderRecord, ToolTrace, UserProfile } from '@/lib/types';

const SUGGESTIONS = [
  'Something spicy under ₹350 in 45 minutes',
  'Veg Chinese, soy free please',
  'Order from Spice House 7',
  'Make it two',
  'Something nice',
];

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function GeniePage() {
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartView | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [highValueStep, setHighValueStep] = useState(false);
  const [activeTab, setActiveTab] = useState<'cart' | 'orders'>('cart');
  const [exitingDishIds, setExitingDishIds] = useState<string[]>([]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Dinner, said in one sentence. Tell me what you want, edit your cart in chat or on the right, and say yes after the preview to place the order.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [agentMode, setAgentMode] = useState<'llm' | 'local' | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const refreshState = async (tok?: string) => {
    const [p, c, o] = await Promise.all([
      apiFetch<UserProfile>('/api/profile', {}, tok),
      apiFetch<CartView>('/api/cart', {}, tok),
      apiFetch<OrderRecord[]>('/api/orders', {}, tok),
    ]);
    setProfile(p);
    setCart(c);
    setOrders(o);
  };

  useEffect(() => {
    const t = getStoredToken();
    setToken(t);
    if (!t) {
      setLoading(false);
      return;
    }
    refreshState(t)
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || !token || busy) return;
    setInput('');
    setBusy(true);

    const userMsg: ChatMessage = { id: makeId(), role: 'user', text };
    const assistantId = makeId();
    const pendingMsg: ChatMessage = { id: assistantId, role: 'assistant', text: '', traces: [] };
    const history = [...messages, userMsg];
    setMessages([...history, pendingMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: history
            .filter(m => m.id !== 'welcome')
            .map(m => ({ role: m.role, content: m.text })),
          pendingPreview: preview,
          highValueAcknowledged: highValueStep,
          lastOrderId: orders[0]?.orderId ?? null,
        }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: 'chat_failed' }));
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId ? { ...m, text: `Request failed (${err.error ?? res.status}).` } : m,
          ),
        );
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const payload = JSON.parse(line.slice(5).trim());

          if (payload.type === 'trace') {
            const trace: ToolTrace = {
              tool: payload.tool,
              args: payload.args ?? {},
              summary: payload.summary ?? '',
              isError: payload.isError,
            };
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantId ? { ...m, traces: [...(m.traces ?? []), trace] } : m,
              ),
            );
          } else if (payload.type === 'text') {
            setMessages(prev =>
              prev.map(m =>
                m.id === assistantId ? { ...m, text: `${m.text}${payload.delta ?? ''}` } : m,
              ),
            );
          } else if (payload.type === 'cart') {
            setCart(payload.cart as CartView);
          } else if (payload.type === 'preview') {
            setPreview(payload.preview as OrderPreview | null);
            setHighValueStep(false);
            if (payload.preview) setActiveTab('cart');
          } else if (payload.type === 'highValuePending') {
            setPreview(payload.preview as OrderPreview);
            setHighValueStep(true);
            setActiveTab('cart');
          } else if (payload.type === 'order') {
            setActiveTab('orders');
            apiFetch<OrderRecord[]>('/api/orders', {}, token).then(setOrders).catch(() => {});
          } else if (payload.type === 'done') {
            if (payload.mode === 'llm' || payload.mode === 'local') {
              setAgentMode(payload.mode);
            }
          }
        }
      }
    } catch (err: any) {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId ? { ...m, text: `Could not reach Genie (${err?.message ?? 'network error'}).` } : m,
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const updateQty = async (dishId: string, nextQty: number) => {
    if (!token) return;
    if (nextQty <= 0) setExitingDishIds(ids => [...ids, dishId]);
    try {
      const updated = await apiFetch<CartView>(
        `/api/cart/items/${encodeURIComponent(dishId)}`,
        { method: 'PUT', body: JSON.stringify({ qty: nextQty }) },
        token,
      );
      if (nextQty <= 0) await new Promise(resolve => window.setTimeout(resolve, 220));
      setCart(updated);
      setExitingDishIds(ids => ids.filter(id => id !== dishId));
      setPreview(null);
      setHighValueStep(false);
    } catch (err: any) {
      setExitingDishIds(ids => ids.filter(id => id !== dishId));
      setMessages(prev => [
        ...prev,
        { id: makeId(), role: 'assistant', text: `Could not update cart. ${err?.message ?? 'error'}` },
      ]);
    }
  };

  const requestPreview = async () => {
    if (!token) return;
    try {
      const p = await apiFetch<OrderPreview>('/api/orders/preview', { method: 'POST', body: '{}' }, token);
      setPreview(p);
      setCart(p);
      setHighValueStep(false);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { id: makeId(), role: 'assistant', text: `Preview blocked. ${err?.message ?? 'error'}` },
      ]);
    }
  };

  const confirmOrder = async () => {
    if (!preview || !token) return;
    if (preview.highValue && !highValueStep) {
      setHighValueStep(true);
      setMessages(prev => [
        ...prev,
        {
          id: makeId(),
          role: 'assistant',
          text: `This order totals ₹${preview.total}, which is above ₹2,000. Confirm once more to place it.`,
        },
      ]);
      return;
    }
    await sendMessage(preview.highValue ? `Yes, place ₹${preview.total} order` : 'Yes, confirm order');
  };

  const cancelOrder = async (orderId: string) => {
    if (!token) return;
    try {
      await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' }, token);
      setOrders(await apiFetch<OrderRecord[]>('/api/orders', {}, token));
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { id: makeId(), role: 'assistant', text: `Could not cancel order. ${err?.message ?? 'error'}` },
      ]);
    }
  };

  if (loading) {
    return (
      <main className="app-page">
        <NavHeader mode="solid" />
        <div className="form-shell">
          <p className="t-action muted">Loading Genie...</p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return <main className="app-page"><NavHeader mode="solid" /><div className="form-shell"><p role="alert">Could not load Genie. Check the connection and reload.</p><button type="button" className="pill-outline t-action" onClick={() => window.location.reload()}>Retry</button></div></main>;
  }

  if (!token || !profile) {
    return (
      <main className="app-page">
        <NavHeader mode="solid" />
        <div className="form-shell">
          <div className="t-eyebrow" style={{ marginBottom: 15 }}>GENIE</div>
          <h1 className="t-lead" style={{ margin: '0 0 18px' }}>
            Set your dietary profile first.{' '}
            <span className="muted">
              Every search, menu, and cart check runs against your account.
            </span>
          </h1>
          <div className="action-row">
            <Link href="/auth?tab=signup" className="pill-filled t-action">Sign up</Link>
            <Link href="/auth?tab=login" className="pill-outline t-action">Log in</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="app-page">
      <NavHeader mode="solid" />
      <div className="genie-grid">
        <section className="genie-chat-col" aria-label="Genie chat">
          <div className="genie-messages">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div className="t-eyebrow">
                {profile.city} · {profile.diet}
                {profile.allergens.length ? ` · no ${profile.allergens.join(', ')}` : ''}
                {profile.budget ? ` · ₹${profile.budget} default` : ''}
              </div>
              {agentMode && (
                <div className="t-eyebrow muted" style={{ fontSize: 14 }}>
                  {agentMode === 'llm' ? 'AI SDK · MCP' : 'LOCAL PLANNER · MCP'}
                </div>
              )}
            </div>

            {messages.map(msg => (
              <div key={msg.id} className={`msg-block ${msg.role}`}>
                {msg.traces && msg.traces.length > 0 && (
                  <div className="trace-list" aria-label="Tool trace">
                    {msg.traces.map((tr, idx) => (
                      <div key={idx} className="trace-item">
                        <CheckCircle aria-hidden="true" size={18} weight="fill" />
                        <span className="t-eyebrow" style={{ fontSize: 14 }}>
                          {tr.tool}
                        </span>
                        <span className="muted">{tr.summary}</span>
                      </div>
                    ))}
                  </div>
                )}
                {msg.role === 'user' ? (
                  <div className="msg-bubble-user t-action">{msg.text}</div>
                ) : (
                  <div className="msg-assistant-text t-action">
                    {msg.text || (busy ? 'Checking MCP tools...' : '')}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="genie-composer">
            {messages.length <= 2 && (
              <div className="prompt-suggestions">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    className="pill-outline"
                    style={{ padding: '10px 14px', fontSize: 14 }}
                    disabled={busy}
                    onClick={() => sendMessage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <form
              className="composer-row"
              onSubmit={e => {
                e.preventDefault();
                void sendMessage();
              }}
            >
              <input
                type="text"
                aria-label="Message Genie"
                className="composer-input"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask for a dish, edit your cart, or reply yes to confirm"
                disabled={busy}
              />
              <button type="submit" className="pill-filled t-action" disabled={busy || !input.trim()}>
                {busy ? '...' : 'Send'}
              </button>
            </form>
          </div>
        </section>

        <aside className="genie-cart-col" aria-label="Cart and orders">
          <div className="cart-tabs" role="tablist" aria-label="Cart and orders">
            <button
              type="button"
              className={`cart-tab t-eyebrow${activeTab === 'cart' ? ' active' : ''}`}
              role="tab" aria-selected={activeTab === 'cart'}
              onClick={() => setActiveTab('cart')}
            >
              CART ({cart?.items?.reduce((s, i) => s + i.qty, 0) ?? 0})
            </button>
            <button
              type="button"
              className={`cart-tab t-eyebrow${activeTab === 'orders' ? ' active' : ''}`}
              role="tab" aria-selected={activeTab === 'orders'}
              onClick={() => {
                setActiveTab('orders');
                apiFetch<OrderRecord[]>('/api/orders', {}, token).then(setOrders).catch(() => {});
              }}
            >
              ORDERS ({orders.length})
            </button>
          </div>

          {activeTab === 'cart' ? (
            <>
              {!cart || cart.items.length === 0 ? (
                <div>
                  <p className="t-short-copy" style={{ margin: '0 0 8px' }}>
                    Cart is empty.
                  </p>
                  <p className="muted" style={{ margin: 0, fontSize: 16 }}>
                    Ask Genie for a meal and it will add safe options here.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div>
                    <div className="t-eyebrow muted" style={{ marginBottom: 6 }}>
                      {preview ? 'ORDER PREVIEW' : 'CURRENT CART'}
                    </div>
                    <div className="t-short-copy">{cart.restaurantName}</div>
                    {cart.etaMinutes !== undefined && (
                      <div className="muted" style={{ fontSize: 15, marginTop: 4 }}>
                        Estimated delivery {cart.etaMinutes} min · {profile.address}
                      </div>
                    )}
                  </div>

                  <div>
                    {cart.items.map(item => (
                      <div key={item.dishId} className={`cart-line${exitingDishIds.includes(item.dishId) ? ' exiting' : ''}`}>
                        <div>
                          <div style={{ fontSize: 16 }}>{item.name}</div>
                          <div className="muted" style={{ fontSize: 14 }}>
                            ₹{item.price} each
                          </div>
                        </div>
                        <div className="qty-controls">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Decrease ${item.name}`}
                            onClick={() => updateQty(item.dishId, item.qty - 1)}
                          >
                            −
                          </button>
                          <span style={{ minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Increase ${item.name}`}
                            onClick={() => updateQty(item.dishId, item.qty + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span className="t-eyebrow muted">TOTAL</span>
                    <CountUp value={cart.total} />
                  </div>

                  {cart.warnings.includes('over_default_budget') && (
                    <p style={{ margin: 0, fontSize: 15 }}>
                      Above your default budget.{' '}
                      <span className="muted">
                        Your profile budget is ₹{profile.budget}, which only warns and does not block.
                      </span>
                    </p>
                  )}

                  {preview && preview.highValue && highValueStep && (
                    <p className="t-action" style={{ margin: 0 }}>
                      Order total is ₹{preview.total}, above ₹2,000.{' '}
                      <span className="muted">
                        Confirm once more to place this high-value order.
                      </span>
                    </p>
                  )}

                  {preview ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <button type="button" className="pill-filled t-action" disabled={busy} onClick={confirmOrder}>
                        {preview.highValue && highValueStep
                          ? `Yes, place ₹${preview.total} order`
                          : 'Confirm order'}
                      </button>
                      <button
                        type="button"
                        className="pill-outline t-action"
                        onClick={() => {
                          setPreview(null);
                          setHighValueStep(false);
                        }}
                      >
                        Edit cart
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="pill-filled t-action" onClick={requestPreview}>
                      Preview order
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="t-eyebrow muted">ORDER HISTORY</span>
                <button
                  type="button"
                  className="pill-outline"
                  style={{ padding: '10px 12px', fontSize: 13 }}
                  onClick={() => apiFetch<OrderRecord[]>('/api/orders', {}, token).then(setOrders).catch(() => {})}
                >
                  Refresh
                </button>
              </div>
              {orders.length === 0 ? (
                <p className="muted" style={{ fontSize: 16 }}>No orders placed yet.</p>
              ) : (
                orders.map(order => (
                  <div key={order.orderId} className="order-card">
                    <div className="order-progress" data-status={order.status} aria-hidden="true"><span /></div>
                    <div className="t-eyebrow">{order.status.replaceAll('_', ' ')}</div>
                    <div className="t-short-copy">{order.restaurantName}</div>
                    <div className="muted" style={{ fontSize: 14 }}>
                      ₹{order.total} · ETA {order.etaMinutes} min · {order.address}
                    </div>
                    <div className="muted" style={{ fontSize: 13, fontFamily: 'var(--font-mono)' }}>
                      {order.orderId.slice(0, 8)}
                    </div>
                    {['PLACED', 'ACCEPTED'].includes(order.status) && (
                      <div style={{ marginTop: 8 }}>
                        <button
                          type="button"
                          className="pill-outline"
                          style={{ padding: '10px 14px', fontSize: 14 }}
                          onClick={() => cancelOrder(order.orderId)}
                        >
                          Cancel order
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
