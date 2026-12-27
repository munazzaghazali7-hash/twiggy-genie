import type { CartView, OrderPreview, OrderRecord, RecentDishOption } from './types';

export type HallucinatedClaim = 'preview' | 'cart_update' | 'place_order' | null;

const WORD_NUMS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

export function parseSimpleQtyEdit(message: string): number | null {
  const lower = message.trim().toLowerCase();
  if (!lower) return null;
  if (/\bdouble\s+(?:it|that|this|the\s+order)\b/.test(lower) || /^\s*double\s*$/.test(lower)) {
    return 2;
  }
  const match = lower.match(
    /^\s*(?:please\s+)?(?:make\s+(?:it|that|this)|change\s+(?:it|the\s+qty|the\s+quantity)\s+to|set\s+(?:it|the\s+qty|the\s+quantity)\s+to|qty|quantity)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)(?:\s+please)?[.!]*\s*$/,
  );
  if (!match) return null;
  const raw = match[1];
  const n = WORD_NUMS[raw] ?? Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 50) return null;
  return n;
}

export function detectHallucinatedClaim(text: string, calledTools: Set<string>): HallucinatedClaim {
  const lower = text.toLowerCase();
  if (
    !calledTools.has('place_order') &&
    /\border\s+(?:has been\s+)?placed\b|\bconfirmed your order\b|\byour order is confirmed\b/.test(lower)
  ) {
    return 'place_order';
  }
  if (
    !calledTools.has('preview_order') &&
    (/\bconfirmation\s*(?:id|code|number)\b/.test(lower) ||
      /^\s*preview\s*:/im.test(text) ||
      /\breply\s+["']?place\s+order["']?/i.test(text))
  ) {
    return 'preview';
  }
  if (
    !calledTools.has('update_cart_item') &&
    !calledTools.has('add_to_cart') &&
    (/\b(?:is\s+)?(?:now\s+)?in\s+(?:the|your)\s+cart\b/.test(lower) ||
      /\bcart\s+now\s*:/.test(lower) ||
      /\bupdated\s+(?:your\s+cart|.+?\s+to\s+\d+)\b/.test(lower) ||
      /\badded\s+.+?\s+to\s+(?:the|your)\s+cart\b/.test(lower) ||
      /\b(?:removed|swapped|replaced)\b/.test(lower))
  ) {
    return 'cart_update';
  }
  return null;
}

export function matchRecentDish(
  message: string,
  options: RecentDishOption[],
): RecentDishOption | null {
  if (!options.length) return null;
  const lower = message.trim().toLowerCase();
  if (!lower) return null;

  const explicitId = message.match(/\b(D\d{4})\b/i)?.[1]?.toUpperCase();
  if (explicitId) {
    return options.find(o => o.dishId.toUpperCase() === explicitId) ?? null;
  }

  // Ordinal match when the user references position in the shown list
  const ordinals: Array<[RegExp, number]> = [
    [/\b(first|1st)\b/, 0],
    [/\b(second|2nd)\b/, 1],
    [/\b(third|3rd)\b/, 2],
    [/\b(fourth|4th)\b/, 3],
    [/\b(fifth|5th)\b/, 4],
  ];
  for (const [re, idx] of ordinals) {
    if (re.test(lower) && options[idx]) return options[idx];
  }

  const cleaned = lower
    .replace(/\b(please|add|order|get|give|me|i|want|ll|will|have|take|the|a|an|one|that|this|option|dish|item|to|my|cart)\b/g, ' ')
    .replace(/[^a-z0-9() ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;

  const exactMatches = options.filter(o => o.name.toLowerCase() === lower || o.name.toLowerCase() === cleaned);
  if (exactMatches.length === 1) return exactMatches[0];

  const subMatches = options.filter(o => o.name.toLowerCase().includes(cleaned));
  if (subMatches.length === 1) return subMatches[0];

  const tokens = cleaned.split(' ').filter(t => t.length >= 2);
  if (tokens.length) {
    const tokenMatches = options.filter(o => {
      const nameLower = o.name.toLowerCase();
      return tokens.every(t => nameLower.includes(t));
    });
    if (tokenMatches.length === 1) return tokenMatches[0];
  }

  return null;
}

export function formatAuthoritativeCart(cart: CartView | null, note?: string): string {
  if (!cart?.items?.length) {
    return note ? `Your cart is still empty. ${note}` : 'Your cart is currently empty. Tell me what you would like to order.';
  }
  const itemsText = cart.items.map(i => `${i.qty}x ${i.name} · ₹${i.price} each`).join('\n');
  const lines = [
    `${cart.restaurantName ?? cart.restaurantId ?? 'Cart'}`,
    itemsText,
    `Total ₹${cart.total}${cart.etaMinutes !== undefined ? ` · ETA ${cart.etaMinutes} min` : ''}`,
  ];
  if (cart.warnings?.includes('over_default_budget')) {
    lines.push('Note: above your default profile budget.');
  }
  if (cart.highValue) {
    lines.push('This is above ₹2,000, so it will need a second confirmation.');
  }
  if (note) lines.push(note);
  return lines.join('\n');
}

export function formatAuthoritativePreview(
  preview: Pick<OrderPreview, 'restaurantName' | 'items' | 'total' | 'etaMinutes' | 'address' | 'highValue' | 'warnings'>,
): string {
  const itemsText = preview.items.map(i => `${i.qty}x ${i.name} · ₹${i.price} each`).join('\n');
  const lines = [
    `Preview: ${preview.restaurantName ?? 'Order'}${preview.etaMinutes !== undefined ? ` · ETA ${preview.etaMinutes} min` : ''}`,
    itemsText,
    `Total ₹${preview.total}`,
    `Address: ${preview.address}`,
  ];
  if (preview.warnings?.includes('over_default_budget')) {
    lines.push('Note: above your default profile budget.');
  }
  if (preview.highValue) {
    lines.push('This order is above ₹2,000 and requires a second confirmation.');
  } else {
    lines.push('Reply "yes" to place this order.');
  }
  return lines.join('\n');
}

export function formatAuthoritativeOrder(order: Pick<OrderRecord, 'orderId' | 'restaurantName' | 'total' | 'etaMinutes' | 'status'>): string {
  return [
    `Order ${order.status} from ${order.restaurantName ?? 'restaurant'}`,
    `Total ₹${order.total} · ETA ${order.etaMinutes} min`,
    `Order ID: ${order.orderId.slice(0, 8)}`,
  ].join('\n');
}
