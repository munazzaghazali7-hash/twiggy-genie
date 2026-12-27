'use client';

import { CheckCircle } from '@phosphor-icons/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { NavHeader } from '@/components/NavHeader';
import { CountUp } from '@/components/GenieMotion';
import { useVoice, VoiceButtons, VoiceStatus } from '@/components/VoiceControls';
import { splitAssistantText } from '@/lib/assistantText';
import { apiFetch, getStoredToken } from '@/lib/api';
import type { CartView, ChatMessage, OrderPreview, OrderRecord, RecentDishOption, ToolTrace, UserProfile } from '@/lib/types';

const SUGGESTIONS = [
  'Something spicy under ₹350 in 45 minutes',
  'Veg Chinese, soy free please',
  'Order from Spice House 7',
  'Make it two',
  'Something nice',
];

const ORDER_STEPS = ['Placed', 'Accepted', 'Preparing', 'Out for delivery', 'Delivered'];

function OrderTimeline({ status }: { status: OrderRecord['status'] }) {
  const activeIndex = status === 'CANCELLED' ? -1 : ORDER_STEPS.findIndex(step => step.toUpperCase().replaceAll(' ', '_') === status);
  return (
    <div className="order-timeline" data-progress={activeIndex} aria-label={`Order status: ${status.replaceAll('_', ' ')}`}>
      {ORDER_STEPS.map((step, index) => (
        <div key={step} className={`order-step${index === activeIndex ? ' current' : index < activeIndex ? ' complete' : ''}`}>
          {step}
        </div>
      ))}
    </div>
  );
}

function AssistantReply({ text, isStreaming }: { text: string; isStreaming: boolean }) {
  const blocks = splitAssistantText(text, isStreaming);
  const rendered: React.ReactNode[] = [];

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === 'text') {
      rendered.push(<span className="assistant-plain-line" key={`text-${index}`}>{block.text}</span>);
      continue;
    }

    if (block.type === 'restaurant') {
      const dishes: Extract<(typeof blocks)[number], { type: 'dish' }>[] = [];
      while (blocks[index + 1]?.type === 'dish') {
        index += 1;
        const next = blocks[index];
        if (next.type === 'dish') dishes.push(next);
      }
      rendered.push(
        <section className="assistant-restaurant-group" key={`restaurant-${index}`}>
          <h3 className="assistant-restaurant-heading">
            <span className="t-small-title">{block.name}</span>
            <span className="t-eyebrow assistant-cuisine">{block.cuisine}</span>
            <span className="t-readout assistant-eta">ETA {block.eta} min</span>
          </h3>
          {dishes.length > 0 && (
            <ul className="assistant-dish-list">
              {dishes.map((dish, dishIndex) => (
                <li className="assistant-dish-row" key={`${index}-${dishIndex}`}>
                  <span className="assistant-dish-name">{dish.name}</span>
                  <span className="assistant-dish-price">₹{dish.price}</span>
                  <span className="assistant-dish-spice">spice {dish.spice}/5</span>
                </li>
              ))}
            </ul>
          )}
        </section>,
      );
      continue;
    }

    const dishes = [block];
    while (blocks[index + 1]?.type === 'dish') {
      index += 1;
      const next = blocks[index];
      if (next.type === 'dish') dishes.push(next);
    }
    rendered.push(
      <ul className="assistant-dish-list" key={`dishes-${index}`}>
        {dishes.map((dish, dishIndex) => (
          <li className="assistant-dish-row" key={`${index}-${dishIndex}`}>
            <span className="assistant-dish-name">{dish.name}</span>
            <span className="assistant-dish-price">₹{dish.price}</span>
            <span className="assistant-dish-spice">spice {dish.spice}/5</span>
          </li>
        ))}
      </ul>,
    );
  }

  return <div className="msg-assistant-text assistant-rich-text t-action">{rendered}</div>;
}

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
  const [recentDishes, setRecentDishes] = useState<RecentDishOption[]>([]);
  const [activeTab, setActiveTab] = useState<'cart' | 'orders'>('cart');
  const [exitingDishIds, setExitingDishIds] = useState<string[]>([]);
  const lastSeenCartRef = useRef<CartView | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Dinner, said in one sentence. Tell me what you want, edit your cart in chat or on the right, and say yes after the preview to place the order.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [agentMode, setAgentMode] = useState<'llm' | 'local' | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const messagesRef = useRef<HTMLDivElement | null>(null);

  const lastReply = [...messages].reverse().find(m => m.role === 'assistant') ?? null;
  const voice = useVoice({ input, setInput, busy, previewPending: preview !== null, reply: lastReply });

  const refreshState = async (tok?: string) => {
    const [p, c, o] = await Promise.all([
      apiFetch<UserProfile>('/api/profile', {}, tok),
      apiFetch<CartView>('/api/cart', {}, tok),
      apiFetch<OrderRecord[]>('/api/orders', {}, tok),
    ]);
    setProfile(p);
    setCart(c);
    lastSeenCartRef.current = c;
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
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const sendMessage = async (textOverride?: string, choice?: { action: 'use_new' | 'keep_old'; change: NonNullable<ChatMessage['cartChoice']> }) => {
    const text = (textOverride ?? input).trim();
    if (!text || !token || busy || voice.active) return;
    voice.onSend();
    setInput('');
    setBusy(true);

    const userMsg: ChatMessage = { id: makeId(), role: 'user', text };
    const assistantId = makeId();
    const pendingMsg: ChatMessage = { id: assistantId, role: 'assistant', text: '', traces: [] };
    const history = [...messages, userMsg];
    setMessages([...history, pendingMsg]);
    let turnCart = cart;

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
          recentDishes,
          lastSeenCart: lastSeenCartRef.current,
          cartChoice: choice?.action ?? null,
          cartChoiceDiff: choice?.change ?? null,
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
            turnCart = payload.cart as CartView;
            setCart(turnCart);
          } else if (payload.type === 'cartChoice') {
            setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, cartChoice: payload.change } : m));
          } else if (payload.type === 'recentDishes' && Array.isArray(payload.dishes)) {
            setRecentDishes(payload.dishes as RecentDishOption[]);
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
      lastSeenCartRef.current = turnCart;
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
    if (!token || cartBusy) return;
    setCartBusy(true);
    setPreview(null);
    setHighValueStep(false);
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
    } catch (err: any) {
      setExitingDishIds(ids => ids.filter(id => id !== dishId));
      setMessages(prev => [
        ...prev,
        { id: makeId(), role: 'assistant', text: `Could not update cart. ${err?.message ?? 'error'}` },
      ]);
    } finally {
      setCartBusy(false);
    }
  };

  const requestPreview = async () => {
    if (!token || cartBusy) return;
    setCartBusy(true);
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
    } finally {
      setCartBusy(false);
    }
  };

  const confirmOrder = async () => {
    if (!preview || !token || cartBusy) return;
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
          <div className="genie-messages" ref={messagesRef}>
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
                  <>
                    <AssistantReply
                      text={msg.text || (busy ? 'Checking MCP tools...' : '')}
                      isStreaming={busy && msg.id === messages[messages.length - 1]?.id}
                    />
                    {msg.cartChoice && (
                      <div className="cart-choice-actions">
                        <button type="button" className="pill-filled t-action" disabled={busy} onClick={() => sendMessage('Use new cart', { action: 'use_new', change: msg.cartChoice! })}>Use new cart</button>
                        <button type="button" className="pill-outline t-action" disabled={busy} onClick={() => sendMessage(`Keep ${msg.cartChoice!.oldQty}`, { action: 'keep_old', change: msg.cartChoice! })}>Keep {msg.cartChoice.oldQty}</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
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
            <VoiceStatus voice={voice} />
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
                readOnly={voice.active}
              />
              <VoiceButtons voice={voice} disabled={busy} />
              <button type="submit" className="pill-filled t-action" disabled={busy || cartBusy || voice.active || !input.trim()}>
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
                <div className={preview ? 'preview-paper' : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div className="cart-matrix">
                    <div className="cart-matrix-head">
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
                    {cart.items.map(item => (
                      <div key={item.dishId} className={`cart-line${exitingDishIds.includes(item.dishId) ? ' exiting' : ''}`}>
                        <div className="cart-line-copy">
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
                            disabled={cartBusy || busy}
                            onClick={() => updateQty(item.dishId, item.qty - 1)}
                          >
                            −
                          </button>
                          <span style={{ minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Increase ${item.name}`}
                            disabled={cartBusy || busy}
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
                    <p className="t-lead" style={{ margin: 0 }}>
                      Order total is ₹{preview.total}, above ₹2,000.{' '}
                      <span className="muted">
                        Confirm once more to place this high-value order.
                      </span>
                    </p>
                  )}

                  {preview ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <button type="button" className="pill-filled t-action" disabled={busy || cartBusy} onClick={confirmOrder}>
                        {preview.highValue && highValueStep
                          ? `Yes, place ₹${preview.total} order`
                          : 'Confirm order'}
                      </button>
                      <button
                        type="button"
                        className="pill-outline t-action"
                        disabled={cartBusy}
                        onClick={() => {
                          setPreview(null);
                          setHighValueStep(false);
                        }}
                      >
                        Edit cart
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="pill-filled t-action" disabled={cartBusy || busy} onClick={requestPreview}>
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
                    <div className="t-eyebrow">{order.status.replaceAll('_', ' ')}</div>
                    <OrderTimeline status={order.status} />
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
