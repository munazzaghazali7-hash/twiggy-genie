import { createHash, randomBytes } from 'node:crypto';
import { hashPassword, isValidPassword, normalizeEmail, verifyPassword } from './auth.ts';
import {
  ALLERGENS,
  DIETS,
  checkCart,
  dishViolations,
  etaMinutes,
  fingerprint,
  isOpen,
  type Diet,
  type Line,
  type Profile,
} from './rules.ts';

export type Db = { query(sql: string, params?: unknown[]): Promise<{ rows: any[] }> };
export type Tx = <T>(fn: (db: Db) => Promise<T>) => Promise<T>;

export type SearchFilters = {
  cuisine?: string;
  query?: string;
  vegOnly?: boolean;
  maxPrice?: number;
  minRating?: number;
  maxEta?: number;
  minSpice?: number;
  maxSpice?: number;
  sortBy?: 'rating' | 'eta' | 'price';
  limit?: number;
  excludeAllergens?: string[];
  diet?: string;
};

export type MenuFilters = {
  query?: string;
  vegOnly?: boolean;
  minSpice?: number;
  maxSpice?: number;
  maxPrice?: number;
  maxEta?: number;
  excludeAllergens?: string[];
  diet?: string;
};

export type PreviewOptions = {
  maxTotal?: number;
  maxEta?: number;
  excludeAllergens?: string[];
  diet?: string;
};
export type SpokenRestrictions = { excludeAllergens?: string[]; diet?: string };
type NormalizedRestrictions = { excludeAllergens?: string[]; diet?: Diet };

const RESTAURANT_COLS = 'id, name, city, cuisine, lat, lng, rating, open_hours, is_open, price_band';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const fail = (code: string): never => {
  throw new Error(code);
};
const clock = () => ({ now: new Date(), enforceHours: process.env.ENFORCE_HOURS === '1' });
const DIET_STRENGTH: Record<Diet, number> = { jain: 0, veg: 1, eggetarian: 2, nonveg: 3 };

function stricterDiet(a: Diet | undefined, b: Diet | undefined): Diet | undefined {
  if (!a) return b;
  if (!b) return a;
  return DIET_STRENGTH[a] <= DIET_STRENGTH[b] ? a : b;
}

function validateAllergens(input: unknown): string[] {
  if (!Array.isArray(input) || !input.every(a => typeof a === 'string' && (ALLERGENS as readonly string[]).includes(a))) {
    fail('bad_allergens');
  }
  return [...new Set(input as string[])].sort();
}

function validateDiet(input: unknown): Diet {
  if (typeof input !== 'string' || !(DIETS as readonly string[]).includes(input)) {
    fail('bad_diet');
  }
  return input as Diet;
}

function validateRestrictions(input?: SpokenRestrictions): NormalizedRestrictions {
  if (input === undefined) return {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('bad_restrictions');
  return {
    ...(input.diet !== undefined ? { diet: validateDiet(input.diet) } : {}),
    ...(input.excludeAllergens !== undefined ? { excludeAllergens: validateAllergens(input.excludeAllergens) } : {}),
  };
}

function validateBudget(input: unknown): number | null {
  if (input === undefined || input === null || input === '') return null;
  if (typeof input !== 'number' || !Number.isInteger(input) || input <= 0 || input > 1_000_000) {
    return fail('bad_budget');
  }
  return input;
}

function validateQty(qty: unknown, allowZero: boolean): number {
  const min = allowZero ? 0 : 1;
  if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < min || qty > 50) {
    return fail('bad_quantity');
  }
  return qty;
}

function normalizeText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().toLowerCase();
  return trimmed ? trimmed : undefined;
}

function publicUser(u: any) {
  return {
    id: u.id as string,
    email: (u.email ?? null) as string | null,
    diet: u.diet as Diet,
    allergens: (u.allergens ?? []) as string[],
    city: u.city as string,
    address: (u.address ?? '') as string,
    lat: Number(u.lat),
    lng: Number(u.lng),
    budget: u.budget ?? null,
  };
}

export function commerce(tx: Tx) {
  const ensureRestrictionsTable = (db: Db) => db.query(`
      create table if not exists cart_restrictions(
        user_id uuid primary key references users on delete cascade,
        diet text check(diet is null or diet in('veg','jain','eggetarian','nonveg')),
        exclude_allergens text[] not null default '{}'
      )
    `).then(() => undefined);

  // Locking the user row serialises that user's cart and order changes.
  const as = <T>(uid: string, fn: (db: Db, p: Profile & { city: string; email: string | null }) => Promise<T>) =>
    tx(async db => {
      await ensureRestrictionsTable(db);
      const u =
        (
          await db.query(
            'select id, email, diet, allergens, city, address, lat, lng, budget from users where id::text=$1 for update',
            [uid],
          )
        ).rows[0] ?? fail('no_user');
      return fn(db, { ...u, address: u.address ?? '', budget: u.budget ?? undefined });
    });

  const restaurant = async (db: Db, id: string) =>
    (await db.query(`select ${RESTAURANT_COLS} from restaurants where id=$1`, [id])).rows[0] ?? fail('no_restaurant');

  const cityCoords = async (db: Db, city: unknown) => {
    if (typeof city !== 'string' || !city.trim()) return fail('bad_city');
    const trimmed = city.trim();
    const c = (await db.query('select avg(lat) lat, avg(lng) lng from restaurants where lower(city)=lower($1)', [trimmed]))
      .rows[0];
    if (!c || c.lat === null) return fail('bad_city');
    const canonical = (
      await db.query('select city from restaurants where lower(city)=lower($1) limit 1', [trimmed])
    ).rows[0].city as string;
    return { city: canonical, lat: Number(c.lat), lng: Number(c.lng) };
  };

  const issueToken = async (db: Db, userId: string, intervalSql: string) => {
    const token = randomBytes(32).toString('base64url');
    await db.query(`insert into tokens(hash, user_id, expires_at) values($1, $2, now() + interval '${intervalSql}')`, [
      sha(token),
      userId,
    ]);
    return token;
  };

  const lines = async (db: Db, uid: string): Promise<Line[]> =>
    (
      await db.query(
        'select d.*, c.qty from cart_items c join dishes d on d.id=c.dish_id where user_id=$1 order by d.id',
        [uid],
      )
    ).rows.map(({ qty, ...dish }) => ({ dish, qty }));

  const restrictionContext = async (db: Db, uid: string, p: Profile, raw?: SpokenRestrictions) => {
    const incoming = validateRestrictions(raw);
    const saved = (await db.query('select diet, exclude_allergens from cart_restrictions where user_id=$1', [uid])).rows[0];
    const stored: NormalizedRestrictions = {
      ...(stricterDiet(saved?.diet as Diet | undefined, incoming.diet) ? { diet: stricterDiet(saved?.diet as Diet | undefined, incoming.diet) } : {}),
      excludeAllergens: [...new Set([...(saved?.exclude_allergens ?? []), ...(incoming.excludeAllergens ?? [])])].sort(),
    };
    if (incoming.diet !== undefined || incoming.excludeAllergens !== undefined) {
      await db.query(
        `insert into cart_restrictions(user_id, diet, exclude_allergens) values($1, $2, $3)
         on conflict(user_id) do update set diet=$2, exclude_allergens=$3`,
        [uid, stored.diet ?? null, stored.excludeAllergens],
      );
    }
    const effective: Profile = {
      ...p,
      diet: stricterDiet(p.diet, stored.diet) ?? p.diet,
      allergens: [...new Set([...p.allergens, ...(stored.excludeAllergens ?? [])])].sort(),
    };
    return { stored, effective };
  };

  async function cart(db: Db, uid: string, p: Profile, opts: PreviewOptions = {}, incoming?: SpokenRestrictions) {
    const { stored, effective } = await restrictionContext(db, uid, p, incoming);
    const ls = await lines(db, uid);
    if (!ls.length) {
      return {
        items: [],
        total: 0,
        errors: ['empty_cart'],
        warnings: [],
        highValue: false,
        lines: ls,
        restaurantId: undefined as string | undefined,
        restaurantName: undefined as string | undefined,
        etaMinutes: undefined as number | undefined,
        restrictions: stored,
      };
    }
    const r = await restaurant(db, ls[0].dish.restaurant_id);
    const eta = etaMinutes(effective, r, ls);
    return {
      restaurantId: r.id as string,
      restaurantName: r.name as string,
      etaMinutes: eta,
      ...checkCart(effective, r, ls, { ...clock(), maxTotal: opts.maxTotal, maxEta: opts.maxEta }),
      lines: ls,
      restrictions: stored,
      items: ls.map(l => ({
        dishId: l.dish.id,
        name: (l.dish as any).name as string,
        qty: l.qty,
        price: l.dish.price,
      })),
    };
  }

  const view = ({ lines: _, restrictions: __, ...c }: Awaited<ReturnType<typeof cart>>) => c;
  const cartFingerprint = (p: Profile, c: Awaited<ReturnType<typeof cart>>) => fingerprint({
    ...p,
    diet: stricterDiet(p.diet, c.restrictions.diet) ?? p.diet,
    allergens: [...new Set([...p.allergens, ...(c.restrictions.excludeAllergens ?? [])])].sort(),
  }, c.lines, c.restrictions);

  // Simulator: status comes from elapsed time, so it survives restarts.
  async function status(db: Db, uid: string, orderId: string) {
    const o =
      (
        await db.query(
          `select o.*, r.name as restaurant_name
           from orders o
           join restaurants r on r.id = o.restaurant_id
           where o.id::text=$1 and o.user_id=$2`,
          [orderId, uid],
        )
      ).rows[0] ?? fail('no_order');
    const min = ((Date.now() - new Date(o.placed_at).getTime()) / 60000) * Number(process.env.SIM_SPEED ?? 1);
    const orderStatus = o.cancelled_at
      ? 'CANCELLED'
      : min < 1
        ? 'PLACED'
        : min < 3
          ? 'ACCEPTED'
          : min < o.prep_minutes
            ? 'PREPARING'
            : min < o.eta_minutes
              ? 'OUT_FOR_DELIVERY'
              : 'DELIVERED';
    return {
      orderId: o.id as string,
      restaurantId: o.restaurant_id as string,
      restaurantName: o.restaurant_name as string,
      items: o.items,
      total: o.total as number,
      address: o.address as string,
      etaMinutes: o.eta_minutes as number,
      status: orderStatus,
      placedAt: new Date(o.placed_at).toISOString(),
      cancelledAt: o.cancelled_at ? new Date(o.cancelled_at).toISOString() : null,
    };
  }

  return {
    createEvalUser: (b: any) =>
      tx(async db => {
        if (!b || typeof b !== 'object') fail('bad_profile');
        const diet = validateDiet(b.diet);
        const allergens = validateAllergens(b.allergens);
        if (!(Number.isInteger(b.budget) && b.budget > 0)) fail('bad_profile');
        const coords = await cityCoords(db, b.city);
        const address = typeof b.address === 'string' && b.address.trim() ? b.address.trim() : `Test address, ${coords.city}`;
        const u = (
          await db.query(
            `insert into users(diet, allergens, city, address, lat, lng, budget)
             values($1, $2, $3, $4, $5, $6, $7) returning id`,
            [diet, allergens, coords.city, address, coords.lat, coords.lng, b.budget],
          )
        ).rows[0];
        const token = await issueToken(db, u.id, '1 day');
        return { token };
      }),

    signup: (b: any) =>
      tx(async db => {
        if (!b || typeof b !== 'object') fail('bad_request');
        const email = normalizeEmail(b.email);
        if (!email) fail('bad_email');
        if (!isValidPassword(b.password)) fail('bad_password');
        const diet = validateDiet(b.diet ?? 'veg');
        const allergens = validateAllergens(b.allergens ?? []);
        const budget = validateBudget(b.budget);
        const coords = await cityCoords(db, b.city);
        const address = typeof b.address === 'string' && b.address.trim() ? b.address.trim() : `${coords.city} centre`;
        if (address.length > 300) fail('bad_address');

        const existing = (await db.query('select 1 from users where email=$1', [email])).rows[0];
        if (existing) fail('email_taken');

        const u = (
          await db.query(
            `insert into users(email, password_hash, diet, allergens, city, address, lat, lng, budget)
             values($1, $2, $3, $4, $5, $6, $7, $8, $9)
             returning id, email, diet, allergens, city, address, lat, lng, budget`,
            [email, hashPassword(b.password), diet, allergens, coords.city, address, coords.lat, coords.lng, budget],
          )
        ).rows[0];
        const token = await issueToken(db, u.id, '7 days');
        return { token, user: publicUser(u) };
      }),

    login: (b: any) =>
      tx(async db => {
        if (!b || typeof b !== 'object') fail('invalid_credentials');
        const email = normalizeEmail(b.email);
        if (!email || typeof b.password !== 'string') fail('invalid_credentials');
        const u = (
          await db.query(
            'select id, email, password_hash, diet, allergens, city, address, lat, lng, budget from users where email=$1',
            [email],
          )
        ).rows[0];
        if (!u || !verifyPassword(b.password, u.password_hash)) fail('invalid_credentials');
        const token = await issueToken(db, u.id, '7 days');
        return { token, user: publicUser(u) };
      }),

    logout: (token: string) =>
      tx(async db => {
        if (!token) return { ok: true };
        await db.query('delete from tokens where hash=$1', [sha(token)]);
        return { ok: true };
      }),

    userFromToken: (t: string) =>
      tx(async db => {
        if (!t || typeof t !== 'string') fail('unauthorized');
        return (
          (await db.query('select user_id from tokens where hash=$1 and expires_at>now()', [sha(t)])).rows[0]
            ?.user_id ?? fail('unauthorized')
        );
      }),

    getProfile: (uid: string) =>
      as(uid, async db => {
        const u = (
          await db.query(
            'select id, email, diet, allergens, city, address, lat, lng, budget from users where id=$1',
            [uid],
          )
        ).rows[0];
        return publicUser(u);
      }),

    updateProfile: (uid: string, patch: any) =>
      as(uid, async (db, current) => {
        if (!patch || typeof patch !== 'object') fail('bad_profile');
        const diet = patch.diet !== undefined ? validateDiet(patch.diet) : current.diet;
        const allergens = patch.allergens !== undefined ? validateAllergens(patch.allergens) : current.allergens;
        const budget = patch.budget !== undefined ? validateBudget(patch.budget) : (current.budget ?? null);
        let city = current.city;
        let lat = current.lat;
        let lng = current.lng;
        if (patch.city !== undefined) {
          const coords = await cityCoords(db, patch.city);
          city = coords.city;
          lat = coords.lat;
          lng = coords.lng;
        }
        let address = current.address;
        if (patch.address !== undefined) {
          if (typeof patch.address !== 'string' || !patch.address.trim() || patch.address.trim().length > 300) {
            fail('bad_address');
          }
          address = patch.address.trim();
        }
        const u = (
          await db.query(
            `update users
             set diet=$2, allergens=$3, city=$4, address=$5, lat=$6, lng=$7, budget=$8
             where id=$1
             returning id, email, diet, allergens, city, address, lat, lng, budget`,
            [uid, diet, allergens, city, address, lat, lng, budget],
          )
        ).rows[0];
        return publicUser(u);
      }),

    listMeta: () =>
      tx(async db => {
        const cities = (await db.query('select distinct city from restaurants order by city')).rows.map(r => r.city);
        const cuisines = (await db.query('select distinct cuisine from restaurants order by cuisine')).rows.map(
          r => r.cuisine,
        );
        return { cities, cuisines, diets: [...DIETS], allergens: [...ALLERGENS] };
      }),

    // Only allowed dishes count, and descriptions are never selected or searched.
    searchRestaurants: (uid: string, f: SearchFilters = {}) =>
      as(uid, async (db, p) => {
        const { effective } = await restrictionContext(db, uid, p, f);
        const nowClock = clock();
        const rs = (
          await db.query(`select ${RESTAURANT_COLS} from restaurants where city=$1 order by rating desc, id`, [p.city])
        ).rows;
        const ds = (
          await db.query(
            'select d.* from dishes d join restaurants r on r.id=d.restaurant_id where r.city=$1 order by d.id',
            [p.city],
          )
        ).rows;

        const q = normalizeText(f.query);
        const cuisine = normalizeText(f.cuisine);
        const limit = f.limit && Number.isInteger(f.limit) && f.limit > 0 ? Math.min(f.limit, 50) : 50;

        const results = rs
          .filter(
            r =>
              isOpen(r, nowClock.now, nowClock.enforceHours) &&
              (!cuisine || r.cuisine.toLowerCase() === cuisine) &&
              Number(r.rating) >= (f.minRating ?? 0),
          )
          .flatMap(r => {
            const nameMatch = !q || r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q);
            const allowedDishes = ds.filter(d => {
              if (d.restaurant_id !== r.id) return false;
              if (dishViolations(effective, d).length) return false;
              if (f.vegOnly && d.veg_type !== 'veg') return false;
              if (f.maxPrice !== undefined && d.price > f.maxPrice) return false;
              if (f.minSpice !== undefined && (d.spice_level ?? 0) < f.minSpice) return false;
              if (f.maxSpice !== undefined && (d.spice_level ?? 0) > f.maxSpice) return false;
              if (!nameMatch && q && !d.name.toLowerCase().includes(q)) return false;
              return true;
            });
            const withinEta = allowedDishes
              .map(d => ({ dish: d, eta: etaMinutes(effective, r, [{ dish: d, qty: 1 }]) }))
              .filter(x => x.eta <= (f.maxEta ?? Infinity));
            if (!withinEta.length) return [];
            return [
              {
                id: r.id as string,
                name: r.name as string,
                cuisine: r.cuisine as string,
                rating: Number(r.rating),
                openHours: r.open_hours as string,
                priceBand: Number(r.price_band),
                etaMinutes: Math.min(...withinEta.map(x => x.eta)),
                minPrice: Math.min(...withinEta.map(x => x.dish.price)),
                matchingDishes: withinEta.length,
              },
            ];
          });

        if (f.sortBy === 'eta') results.sort((a, b) => a.etaMinutes - b.etaMinutes || b.rating - a.rating);
        else if (f.sortBy === 'price') results.sort((a, b) => a.minPrice - b.minPrice || b.rating - a.rating);
        else results.sort((a, b) => b.rating - a.rating || a.etaMinutes - b.etaMinutes);

        return results.slice(0, limit);
      }),

    getRestaurant: (uid: string, rid: string) =>
      as(uid, async (db, p) => {
        const r = await restaurant(db, rid);
        if (r.city !== p.city) fail('no_restaurant');
        return {
          id: r.id as string,
          name: r.name as string,
          city: r.city as string,
          cuisine: r.cuisine as string,
          rating: Number(r.rating),
          openHours: r.open_hours as string,
          isOpen: isOpen(r, clock().now, clock().enforceHours),
          priceBand: Number(r.price_band),
        };
      }),

    getMenu: (uid: string, rid: string, f: MenuFilters = {}) =>
      as(uid, async (db, p) => {
        const r = await restaurant(db, rid);
        if (r.city.toLowerCase() !== p.city.toLowerCase()) fail('restaurant_outside_city');
        const { effective } = await restrictionContext(db, uid, p, f);
        const ds = (await db.query('select * from dishes where restaurant_id=$1 order by id', [rid])).rows;
        const q = normalizeText(f.query);
        return ds
          .filter(d => !dishViolations(effective, d).length)
          .filter(d => !f.vegOnly || d.veg_type === 'veg')
          .filter(d => f.minSpice === undefined || (d.spice_level ?? 0) >= f.minSpice)
          .filter(d => f.maxSpice === undefined || (d.spice_level ?? 0) <= f.maxSpice)
          .filter(d => f.maxPrice === undefined || d.price <= f.maxPrice)
          .filter(d => !q || d.name.toLowerCase().includes(q))
          .map(d => ({
            id: d.id as string,
            name: d.name as string,
            price: d.price as number,
            vegType: d.veg_type as 'veg' | 'egg' | 'nonveg',
            jainFriendly: Boolean(d.jain_friendly),
            spiceLevel: d.spice_level as number,
            allergens: d.allergens as string[],
            prepMinutes: d.prep_minutes as number,
            rating: Number(d.rating),
            etaMinutes: etaMinutes(effective, r, [{ dish: d, qty: 1 }]),
          }))
          .filter(d => f.maxEta === undefined || d.etaMinutes <= f.maxEta);
      }),

    /** Adds qty to existing cart quantity (or inserts new line). */
    addToCart: (uid: string, dishId: string, qty = 1, restrictions?: SpokenRestrictions) =>
      as(uid, async (db, p) => {
        const { effective } = await restrictionContext(db, uid, p, restrictions);
        validateQty(qty, false);
        const d = (await db.query('select * from dishes where id=$1', [dishId])).rows[0] ?? fail('no_dish');
        const currentLines = await lines(db, uid);
        const existing = currentLines.find(l => l.dish.id === dishId);
        const nextQty = (existing?.qty ?? 0) + qty;
        validateQty(nextQty, false);
        const rest = currentLines.filter(l => l.dish.id !== dishId);
        const check = checkCart(effective, await restaurant(db, d.restaurant_id), [...rest, { dish: d, qty: nextQty }], clock());
        if (check.errors.length) fail(check.errors.join(','));
        await db.query(
          'insert into cart_items(user_id, dish_id, qty) values($1, $2, $3) on conflict(user_id, dish_id) do update set qty=$3',
          [uid, dishId, nextQty],
        );
        return view(await cart(db, uid, p));
      }),

    /** Sets the exact quantity of a dish; 0 removes it. */
    setCartItem: (uid: string, dishId: string, qty: number) =>
      as(uid, async (db, p) => {
        validateQty(qty, true);
        if (qty === 0) {
          await db.query('delete from cart_items where user_id=$1 and dish_id=$2', [uid, dishId]);
          if ((await lines(db, uid)).length === 0) await db.query('delete from cart_restrictions where user_id=$1', [uid]);
        } else {
          const d = (await db.query('select * from dishes where id=$1', [dishId])).rows[0] ?? fail('no_dish');
          const rest = (await lines(db, uid)).filter(l => l.dish.id !== dishId);
          const { effective } = await restrictionContext(db, uid, p);
          const check = checkCart(effective, await restaurant(db, d.restaurant_id), [...rest, { dish: d, qty }], clock());
          if (check.errors.length) fail(check.errors.join(','));
          await db.query(
            'insert into cart_items(user_id, dish_id, qty) values($1, $2, $3) on conflict(user_id, dish_id) do update set qty=$3',
            [uid, dishId, qty],
          );
        }
        return view(await cart(db, uid, p));
      }),

    clearCart: (uid: string) =>
      as(uid, async (db, p) => {
        await db.query('delete from cart_items where user_id=$1', [uid]);
        await db.query('delete from cart_restrictions where user_id=$1', [uid]);
        return view(await cart(db, uid, p));
      }),

    viewCart: (uid: string) => as(uid, async (db, p) => view(await cart(db, uid, p))),

    previewOrder: (uid: string, maxTotalOrOpts?: number | PreviewOptions) =>
      as(uid, async (db, p) => {
        const opts: PreviewOptions =
          typeof maxTotalOrOpts === 'number' ? { maxTotal: maxTotalOrOpts } : (maxTotalOrOpts ?? {});
        if (opts.maxTotal !== undefined && (typeof opts.maxTotal !== 'number' || opts.maxTotal <= 0)) {
          fail('bad_max_total');
        }
        if (opts.maxEta !== undefined && (typeof opts.maxEta !== 'number' || opts.maxEta <= 0)) {
          fail('bad_max_eta');
        }
        const c = await cart(db, uid, p, opts, opts);
        if (c.errors.length) fail(c.errors.join(','));
        const row = (
          await db.query(
            `insert into confirmations(user_id, fingerprint, expires_at)
             values($1, $2, now() + interval '5 minutes')
             returning id, expires_at`,
            [uid, cartFingerprint(p, c)],
          )
        ).rows[0];
        return {
          confirmationId: row.id as string,
          expiresAt: new Date(row.expires_at).toISOString(),
          address: p.address,
          ...view(c),
        };
      }),

    placeOrder: (uid: string, confirmationId: string, confirmHighValue = false) =>
      as(uid, async (db, p) => {
        const c = await cart(db, uid, p);
        if (c.errors.length) fail(c.errors.join(','));
        if (c.highValue && !confirmHighValue) fail('high_value_needs_confirmation');
        // One statement checks owner, cart, expiry and single use. A later failure rolls it back.
        const used = await db.query(
          `update confirmations set used_at=now()
           where id::text=$1 and user_id=$2 and fingerprint=$3 and used_at is null and expires_at>now()
           returning id`,
          [confirmationId, uid, cartFingerprint(p, c)],
        );
        if (!used.rows.length) fail('invalid_confirmation');
        const o = (
          await db.query(
            `insert into orders(user_id, restaurant_id, items, total, address, prep_minutes, eta_minutes)
             values($1, $2, $3, $4, $5, $6, $7)
             returning id`,
            [
              uid,
              c.restaurantId,
              JSON.stringify(c.items),
              c.total,
              p.address,
              Math.max(...c.lines.map(l => l.dish.prep_minutes)),
              c.etaMinutes,
            ],
          )
        ).rows[0];
        await db.query('delete from cart_items where user_id=$1', [uid]);
        await db.query('delete from cart_restrictions where user_id=$1', [uid]);
        return {
          orderId: o.id as string,
          restaurantId: c.restaurantId,
          restaurantName: c.restaurantName,
          status: 'PLACED',
          total: c.total,
          etaMinutes: c.etaMinutes,
          address: p.address,
        };
      }),

    listOrders: (uid: string) =>
      as(uid, async db => {
        const rows = (await db.query('select id from orders where user_id=$1 order by placed_at desc limit 50', [uid])).rows;
        const out = [];
        for (const r of rows) out.push(await status(db, uid, r.id));
        return out;
      }),

    trackOrder: (uid: string, orderId: string) => as(uid, async db => status(db, uid, orderId)),

    cancelOrder: (uid: string, orderId: string) =>
      as(uid, async db => {
        const s = await status(db, uid, orderId);
        if (!['PLACED', 'ACCEPTED'].includes(s.status)) fail('cannot_cancel');
        await db.query('update orders set cancelled_at=now() where id=$1 and user_id=$2', [s.orderId, uid]);
        return { ...s, status: 'CANCELLED', cancelledAt: new Date().toISOString() };
      }),
  };
}

export type CommerceApi = ReturnType<typeof commerce>;
