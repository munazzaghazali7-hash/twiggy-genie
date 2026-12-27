import { createHash } from 'node:crypto';

export const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
export type Diet = (typeof DIETS)[number];
export type Profile = {
  diet: Diet;
  allergens: string[];
  city?: string;
  budget?: number;
  address: string;
  lat: number;
  lng: number;
};
export type Dish = {
  id: string;
  restaurant_id: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  allergens: string[];
  price: number;
  prep_minutes: number;
};
export type Restaurant = {
  id: string;
  city?: string;
  is_open: boolean;
  open_hours: string;
  lat: number;
  lng: number;
};
export type Line = { dish: Dish; qty: number };
export const ALLERGENS = ['dairy', 'egg', 'gluten', 'peanut', 'shellfish', 'soy', 'tree_nut'] as const;
export const HIGH_VALUE = 2000;

export function dishViolations(p: Profile, d: Dish): string[] {
  const out: string[] = [];
  if (!DIETS.includes(p.diet)) {
    out.push(`unknown_diet:${String(p.diet)}`);
  } else {
    const dietOk =
      p.diet === 'nonveg' ||
      (p.diet === 'jain'
        ? d.veg_type === 'veg' && d.jain_friendly
        : d.veg_type === 'veg' || (p.diet === 'eggetarian' && d.veg_type === 'egg'));
    if (!dietOk) out.push(`diet:${p.diet}`);
  }
  for (const a of p.allergens) {
    if (!(ALLERGENS as readonly string[]).includes(a)) out.push(`unknown_allergen:${a}`); // fail closed
    else if (d.allergens.includes(a)) out.push(`allergen:${a}`);
  }
  return out;
}

export function isOpen(r: Restaurant, now: Date, enforceHours: boolean): boolean {
  if (!r.is_open) return false;
  if (!enforceHours) return true;
  if (!r.open_hours || !r.open_hours.includes('-')) return false;
  const parts = r.open_hours.split('-');
  if (parts.length !== 2) return false;
  const parseMin = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) return NaN;
    return h * 60 + m;
  };
  const a = parseMin(parts[0]);
  const b = parseMin(parts[1]);
  if (Number.isNaN(a) || Number.isNaN(b) || a === b) return false;
  const t = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440; // IST
  return a < b ? t >= a && t < b : t >= a || t < b; // second case crosses midnight
}

export function etaMinutes(p: Profile, r: Restaurant, lines: Line[]): number {
  const rad = Math.PI / 180;
  const hRaw =
    Math.sin(((r.lat - p.lat) * rad) / 2) ** 2 +
    Math.cos(p.lat * rad) * Math.cos(r.lat * rad) * Math.sin(((r.lng - p.lng) * rad) / 2) ** 2;
  const h = Math.min(1, Math.max(0, hRaw));
  const km = 12742 * Math.asin(Math.sqrt(h));
  return Math.ceil(Math.max(0, ...lines.map(l => l.dish.prep_minutes)) + (km / 20) * 60); // 20 km/h
}

export function checkCart(
  p: Profile,
  r: Restaurant,
  lines: Line[],
  o: { maxTotal?: number; maxEta?: number; now: Date; enforceHours: boolean },
) {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!lines.length) errors.push('empty_cart');
  if (p.city && r.city && p.city.toLowerCase() !== r.city.toLowerCase()) errors.push('restaurant_outside_city');
  if (!isOpen(r, o.now, o.enforceHours)) errors.push('restaurant_closed');
  for (const { dish, qty } of lines) {
    if (dish.restaurant_id !== r.id) errors.push('mixed_restaurants');
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) errors.push('bad_quantity');
    errors.push(...dishViolations(p, dish).map(v => `${dish.id}:${v}`));
  }
  const total = lines.reduce((s, l) => s + l.dish.price * l.qty, 0);
  const eta = lines.length ? etaMinutes(p, r, lines) : 0;
  if (o.maxTotal !== undefined && total > o.maxTotal) errors.push('over_max_total');
  if (o.maxEta !== undefined && eta > o.maxEta) errors.push('over_max_eta');
  if (p.budget !== undefined && total > p.budget) warnings.push('over_default_budget');
  return { errors, warnings, total, highValue: total > HIGH_VALUE };
}

// Any change to cart, price, address or dietary profile changes this.
export const fingerprint = (
  p: Profile,
  lines: Line[],
  restrictions: { diet?: Diet; excludeAllergens?: string[] } = {},
) =>
  createHash('sha256')
    .update(
      JSON.stringify([
        p.diet,
        [...p.allergens].sort(),
        p.address,
        p.lat,
        p.lng,
        restrictions.diet ?? null,
        [...(restrictions.excludeAllergens ?? [])].sort(),
        lines.map(l => [l.dish.id, l.qty, l.dish.price]).sort(),
      ]),
    )
    .digest('hex');
