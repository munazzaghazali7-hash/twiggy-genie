import type { CartItem } from './types.ts';

export type DishConstraints = {
  maxPrice?: number;
  maxEta?: number;
  minSpice?: number;
  vegOnly?: boolean;
};

export type CartEditIntent =
  | { kind: 'clear' }
  | { kind: 'remove'; query: string }
  | { kind: 'set_qty'; qty: number; query?: string }
  | { kind: 'swap'; query: string; direction: 'less_spicy' | 'spicier' };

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

const QUERY_STOP_WORDS = new Set(['the', 'my', 'a', 'an', 'dish', 'item', 'one', 'cart', 'order', 'please', 'something', 'some']);

function positiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

export function parseDishConstraints(message: string): DishConstraints {
  const lower = message.toLowerCase();
  const priceMatch = lower.match(
    /(?:under|below|less\s+than|max(?:imum)?|within)\s*(?:₹|rs\.?\s*)?(\d+)\b(?!\s*(?:min|mins|minutes|km|hrs?|hours?))/,
  );
  const etaMatch = lower.match(/(?:in|under|within|below)\s*(\d+)\s*(?:min|mins|minutes)\b/);
  const maxPrice = positiveInt(priceMatch?.[1]);
  const maxEta = positiveInt(etaMatch?.[1]);

  let minSpice: number | undefined;
  if (!/\b(?:less\s+spicy|lower\s+spice|milder|mildest|not\s+spicy|no\s+spice)\b/.test(lower)) {
    if (/\b(?:very\s+spicy|extra\s+spicy|fiery)\b/.test(lower)) minSpice = 4;
    else if (/\b(?:spicy|hot)\b/.test(lower)) minSpice = 3;
  }

  const vegOnly = /\b(?:veg|vegetarian)\b/.test(lower) && !/\bnon[\s-]?veg/.test(lower);

  return {
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(maxEta !== undefined ? { maxEta } : {}),
    ...(minSpice !== undefined ? { minSpice } : {}),
    ...(vegOnly ? { vegOnly: true } : {}),
  };
}

/** Merges spoken constraints into tool arguments without loosening any existing limit. */
export function mergeToolArgsWithConstraints(
  toolName: string,
  args: Record<string, unknown>,
  constraints: DishConstraints,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...args };
  const numeric = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
  const tightenMax = (key: string, value: number | undefined) => {
    if (value === undefined) return;
    out[key] = numeric(out[key]) ? Math.min(out[key] as number, value) : value;
  };
  const tightenMin = (key: string, value: number | undefined) => {
    if (value === undefined) return;
    out[key] = numeric(out[key]) ? Math.max(out[key] as number, value) : value;
  };

  if (toolName === 'search_restaurants' || toolName === 'get_menu') {
    tightenMax('maxPrice', constraints.maxPrice);
    tightenMax('maxEta', constraints.maxEta);
    tightenMin('minSpice', constraints.minSpice);
    if (constraints.vegOnly) out.vegOnly = true;
  } else if (toolName === 'preview_order') {
    tightenMax('maxTotal', constraints.maxPrice);
    tightenMax('maxEta', constraints.maxEta);
  }
  return out;
}

function cleanQuery(raw: string): string {
  let query = raw.toLowerCase().trim();
  query = query.replace(/\b(?:from\s+)?(?:my|the)\s+cart\b/g, ' ');
  query = query.replace(/\bplease\b/g, ' ');
  query = query.replace(/^(?:the|my|a|an)\s+/i, '');
  query = query.replace(/[.!?,]+$/g, '').trim();
  return query.replace(/\s+/g, ' ');
}

export function parseCartEditIntent(message: string): CartEditIntent | null {
  const text = message.trim();
  const lower = text.toLowerCase();
  if (!text) return null;

  if (/^(?:please\s+)?clear(?:\s+(?:my|the))?\s*cart\s*[.!]*$/i.test(text) || /^(?:please\s+)?clear\s*[.!]*$/i.test(text)) {
    return { kind: 'clear' };
  }

  const removeMatch = text.match(/^(?:please\s+)?(?:remove|delete|drop|take\s+out|take\s+off)\s+(.+?)\s*$/i);
  if (removeMatch) {
    const query = cleanQuery(removeMatch[1]);
    if (query) return { kind: 'remove', query };
  }

  const swapMatch = text.match(/^(?:please\s+)?(?:swap|replace|switch)\s+(.+?)\s+(?:for|with)\s+(.+?)\s*[.!]*$/i);
  if (swapMatch) {
    const clause = swapMatch[2].toLowerCase();
    const query = cleanQuery(swapMatch[1]);
    const direction = /\b(?:less\s+spicy|lower\s+spice|milder|less\s+hot|not\s+spicy)\b/.test(clause)
      ? 'less_spicy'
      : /\b(?:spicier|hotter|more\s+spicy)\b/.test(clause)
        ? 'spicier'
        : null;
    if (query && direction) return { kind: 'swap', query, direction };
  }

  if (/^(?:please\s+)?double\s+(?:it|that|this|the\s+order)\s*[.!]*$/i.test(text) || /^(?:please\s+)?double\s*[.!]*$/i.test(text)) {
    return { kind: 'set_qty', qty: 2 };
  }
  const doubleTarget = text.match(/^(?:please\s+)?double\s+(?:the\s+|my\s+)?(.+?)\s*[.!]*$/i);
  if (doubleTarget) {
    const query = cleanQuery(doubleTarget[1]);
    if (query) return { kind: 'set_qty', qty: 2, query };
  }

  const qtyMatch = text.match(
    /^(?:please\s+)?(?:make|set|change)\s+(?:(it|that|this)|(?:the\s+|my\s+)?(.+?))\s+(?:to\s+)?(one|two|three|four|five|six|seven|eight|nine|ten|\d+)(?:\s+please)?\s*[.!]*$/i,
  );
  if (qtyMatch) {
    const raw = qtyMatch[3].toLowerCase();
    const qty = WORD_NUMS[raw] ?? Number(raw);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) return null;
    let query = qtyMatch[1] ? undefined : cleanQuery(qtyMatch[2] ?? '');
    if (query === 'qty' || query === 'quantity') query = undefined;
    return query ? { kind: 'set_qty', qty, query } : { kind: 'set_qty', qty };
  }

  return null;
}

export function matchCartItems(query: string, items: CartItem[]): CartItem[] {
  const tokens = cleanQuery(query)
    .split(/\s+/)
    .filter(token => token.length >= 2 && !QUERY_STOP_WORDS.has(token));
  if (!tokens.length) return [];
  return items.filter(item => {
    const name = item.name.toLowerCase();
    return tokens.every(token => name.includes(token));
  });
}

function itemTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(token => token.length >= 3 && !QUERY_STOP_WORDS.has(token));
}

export function resolveDiscussedCartItem(
  items: CartItem[],
  messages: Array<{ role: string; content: string }>,
): { item?: CartItem; ambiguous?: CartItem[] } {
  if (!items.length) return {};
  if (items.length === 1) return { item: items[0] };
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const content = messages[i].content.toLowerCase();
    const hits = items.filter(item => {
      const name = item.name.toLowerCase();
      if (content.includes(name)) return true;
      const tokens = itemTokens(item.name);
      return tokens.length > 0 && tokens.every(token => content.includes(token));
    });
    if (hits.length === 1) return { item: hits[0] };
    if (hits.length > 1) return { ambiguous: hits };
  }
  return { ambiguous: items };
}

export function ambiguousCartQuestion(items: CartItem[]): string {
  return `Which dish do you mean: ${items.map(item => item.name).join(' or ')}?`;
}

function baseDishName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type SwapCandidateDish = {
  id?: string;
  dishId?: string;
  name?: string;
  spiceLevel?: number;
  rating?: number;
};

export function pickSwapCandidate<T extends SwapCandidateDish>(
  menu: T[],
  targetDishId: string,
  targetName: string,
  currentSpice: number,
  direction: 'less_spicy' | 'spicier',
): T | null {
  const candidates = menu.filter(dish => {
    const id = String(dish.id ?? dish.dishId ?? '');
    if (id === targetDishId) return false;
    if (typeof dish.spiceLevel !== 'number') return false;
    return direction === 'less_spicy' ? dish.spiceLevel < currentSpice : dish.spiceLevel > currentSpice;
  });
  if (!candidates.length) return null;
  const targetBase = baseDishName(targetName);
  return [...candidates].sort((a, b) => {
    const aSame = baseDishName(String(a.name ?? '')) === targetBase ? 0 : 1;
    const bSame = baseDishName(String(b.name ?? '')) === targetBase ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    const aSpice = Number(a.spiceLevel);
    const bSpice = Number(b.spiceLevel);
    const spiceOrder = direction === 'less_spicy' ? bSpice - aSpice : aSpice - bSpice;
    if (spiceOrder !== 0) return spiceOrder;
    return Number(b.rating ?? 0) - Number(a.rating ?? 0);
  })[0];
}
