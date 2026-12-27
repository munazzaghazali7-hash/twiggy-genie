import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import pg from 'pg';
import { handleMcpRequest } from './mcp.ts';
import { createRateLimiter } from './rateLimit.ts';
import { commerce, type CommerceApi, type Tx } from './service.ts';

const MAX_BODY_BYTES = 100_000;

function sendJson(res: ServerResponse, code: number, body: unknown, extraHeaders?: Record<string, string>) {
  res.writeHead(code, {
    'content-type': 'application/json',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function setCors(req: IncomingMessage, res: ServerResponse) {
  const origin = process.env.CORS_ORIGIN ?? req.headers.origin ?? '*';
  res.setHeader('access-control-allow-origin', origin);
  res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type, authorization, mcp-session-id, mcp-protocol-version');
  res.setHeader('access-control-expose-headers', 'mcp-session-id');
  if (origin !== '*') res.setHeader('vary', 'Origin');
}

async function readJson(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > MAX_BODY_BYTES) throw new Error('too_large');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function bearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  const token = auth.slice(7).trim();
  return token ? token : null;
}

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function parseOptionalInt(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isInteger(n) ? n : NaN;
}

function parseOptionalNum(value: string | null): number | undefined {
  if (value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

function mapErrorStatus(err: any): { status: number; error: string } {
  if (err instanceof SyntaxError) return { status: 400, error: 'invalid_json' };
  const msg = typeof err?.message === 'string' ? err.message : 'server_error';
  if (msg === 'too_large') return { status: 413, error: 'too_large' };
  if (msg === 'unauthorized' || msg === 'invalid_credentials') return { status: 401, error: msg };
  if (msg === 'email_taken') return { status: 409, error: msg };
  if (msg === 'no_restaurant' || msg === 'no_dish' || msg === 'no_order' || msg === 'no_user') {
    return { status: 404, error: msg };
  }
  if (
    msg.startsWith('bad_') ||
    msg === 'empty_cart' ||
    msg === 'restaurant_closed' ||
    msg === 'restaurant_outside_city' ||
    msg === 'mixed_restaurants' ||
    msg === 'over_max_total' ||
    msg === 'over_max_eta' ||
    msg === 'high_value_needs_confirmation' ||
    msg === 'invalid_confirmation' ||
    msg === 'cannot_cancel' ||
    msg.includes(':allergen:') ||
    msg.includes(':diet:') ||
    msg.includes(':unknown_allergen:') ||
    msg.includes(':unknown_diet:')
  ) {
    return { status: 400, error: msg };
  }
  return { status: 500, error: 'server_error' };
}

export function createRequestHandler(api: CommerceApi, opts?: { rateLimitMax?: number; rateLimitWindowMs?: number }) {
  const configuredRateLimitMax = Number(process.env.TOKEN_RATE_LIMIT_MAX);
  const tokenLimit = createRateLimiter({
    windowMs: opts?.rateLimitWindowMs ?? 60_000,
    max: opts?.rateLimitMax ?? (Number.isInteger(configuredRateLimitMax) && configuredRateLimitMax > 0 ? configuredRateLimitMax : 120),
  });

  const requireAuth = async (req: IncomingMessage) => {
    const token = bearerToken(req);
    if (!token) throw new Error('unauthorized');
    const userId = await api.userFromToken(token);
    return { token, userId };
  };

  return async function handleRequest(req: IncomingMessage, res: ServerResponse) {
    setCors(req, res);
    const method = req.method ?? 'GET';
    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url ?? '/', 'http://localhost');
    const path = url.pathname;

    try {
      // Health & static metadata
      if (method === 'GET' && path === '/health') {
        return sendJson(res, 200, { ok: true });
      }
      if (method === 'GET' && path === '/api/meta') {
        return sendJson(res, 200, await api.listMeta());
      }

      // Token & auth endpoints (rate limited)
      if (method === 'POST' && (path === '/api/eval/token' || path === '/api/auth/signup' || path === '/api/auth/login')) {
        const rate = tokenLimit(clientIp(req));
        if (!rate.allowed) {
          return sendJson(res, 429, { error: 'rate_limited' }, { 'retry-after': String(rate.retryAfterSeconds) });
        }
        const body = await readJson(req);
        if (path === '/api/eval/token') {
          return sendJson(res, 200, await api.createEvalUser(body));
        }
        if (path === '/api/auth/signup') {
          return sendJson(res, 201, await api.signup(body));
        }
        return sendJson(res, 200, await api.login(body));
      }

      // Remote MCP Streamable HTTP endpoint (authenticated per user via Bearer token)
      if (path === '/mcp') {
        const { userId } = await requireAuth(req);
        const body = method === 'POST' ? await readJson(req) : undefined;
        await handleMcpRequest(req, res, api, userId, body);
        return;
      }

      if (method === 'POST' && path === '/api/auth/logout') {
        const { token } = await requireAuth(req);
        return sendJson(res, 200, await api.logout(token));
      }

      if (path === '/api/profile') {
        const { userId } = await requireAuth(req);
        if (method === 'GET') return sendJson(res, 200, await api.getProfile(userId));
        if (method === 'PATCH') return sendJson(res, 200, await api.updateProfile(userId, await readJson(req)));
      }

      // Restaurants & menus
      if (method === 'GET' && path === '/api/restaurants') {
        const { userId } = await requireAuth(req);
        const maxPrice = parseOptionalInt(url.searchParams.get('maxPrice'));
        const maxEta = parseOptionalInt(url.searchParams.get('maxEta'));
        const minSpice = parseOptionalInt(url.searchParams.get('minSpice'));
        const maxSpice = parseOptionalInt(url.searchParams.get('maxSpice'));
        const minRating = parseOptionalNum(url.searchParams.get('minRating'));
        const limit = parseOptionalInt(url.searchParams.get('limit'));
        if ([maxPrice, maxEta, minSpice, maxSpice, minRating, limit].some(v => Number.isNaN(v))) {
          return sendJson(res, 400, { error: 'bad_query' });
        }
        const sortByParam = url.searchParams.get('sortBy');
        const sortBy =
          sortByParam === 'rating' || sortByParam === 'eta' || sortByParam === 'price' ? sortByParam : undefined;
        const results = await api.searchRestaurants(userId, {
          cuisine: url.searchParams.get('cuisine') ?? undefined,
          query: url.searchParams.get('query') ?? undefined,
          vegOnly: url.searchParams.get('vegOnly') === 'true' || url.searchParams.get('vegOnly') === '1',
          maxPrice,
          minRating,
          maxEta,
          minSpice,
          maxSpice,
          diet: url.searchParams.get('diet') ?? undefined,
          excludeAllergens: url.searchParams.getAll('excludeAllergens').length
            ? url.searchParams.getAll('excludeAllergens')
            : undefined,
          sortBy,
          limit,
        });
        return sendJson(res, 200, results);
      }

      const restaurantMenuMatch = path.match(/^\/api\/restaurants\/([^/]+)\/menu$/);
      if (method === 'GET' && restaurantMenuMatch) {
        const { userId } = await requireAuth(req);
        const maxPrice = parseOptionalInt(url.searchParams.get('maxPrice'));
        const maxEta = parseOptionalInt(url.searchParams.get('maxEta'));
        const minSpice = parseOptionalInt(url.searchParams.get('minSpice'));
        const maxSpice = parseOptionalInt(url.searchParams.get('maxSpice'));
        if ([maxPrice, maxEta, minSpice, maxSpice].some(v => Number.isNaN(v))) {
          return sendJson(res, 400, { error: 'bad_query' });
        }
        const rid = decodeURIComponent(restaurantMenuMatch[1]);
        const dishes = await api.getMenu(userId, rid, {
          query: url.searchParams.get('query') ?? undefined,
          vegOnly: url.searchParams.get('vegOnly') === 'true' || url.searchParams.get('vegOnly') === '1',
          minSpice,
          maxSpice,
          maxPrice,
          maxEta,
          diet: url.searchParams.get('diet') ?? undefined,
          excludeAllergens: url.searchParams.getAll('excludeAllergens').length
            ? url.searchParams.getAll('excludeAllergens')
            : undefined,
        });
        return sendJson(res, 200, dishes);
      }

      const restaurantMatch = path.match(/^\/api\/restaurants\/([^/]+)$/);
      if (method === 'GET' && restaurantMatch) {
        const { userId } = await requireAuth(req);
        const rid = decodeURIComponent(restaurantMatch[1]);
        return sendJson(res, 200, await api.getRestaurant(userId, rid));
      }

      if (path === '/api/cart') {
        const { userId } = await requireAuth(req);
        if (method === 'GET') return sendJson(res, 200, await api.viewCart(userId));
        if (method === 'DELETE') return sendJson(res, 200, await api.clearCart(userId));
      }

      if (method === 'POST' && path === '/api/cart/items') {
        const { userId } = await requireAuth(req);
        const body = await readJson(req);
        return sendJson(res, 200, await api.addToCart(userId, body?.dishId, body?.qty ?? 1, {
          diet: body?.diet,
          excludeAllergens: body?.excludeAllergens,
        }));
      }

      const cartItemMatch = path.match(/^\/api\/cart\/items\/([^/]+)$/);
      if (cartItemMatch) {
        const { userId } = await requireAuth(req);
        const dishId = decodeURIComponent(cartItemMatch[1]);
        if (method === 'PUT' || method === 'PATCH') {
          const body = await readJson(req);
          return sendJson(res, 200, await api.setCartItem(userId, dishId, body?.qty));
        }
        if (method === 'DELETE') {
          return sendJson(res, 200, await api.setCartItem(userId, dishId, 0));
        }
      }

      if (method === 'POST' && path === '/api/orders/preview') {
        const { userId } = await requireAuth(req);
        const body = await readJson(req);
        return sendJson(
          res,
          200,
          await api.previewOrder(userId, {
            maxTotal: body?.maxTotal,
            maxEta: body?.maxEta,
            diet: body?.diet,
            excludeAllergens: body?.excludeAllergens,
          }),
        );
      }

      if (path === '/api/orders') {
        const { userId } = await requireAuth(req);
        if (method === 'GET') return sendJson(res, 200, await api.listOrders(userId));
        if (method === 'POST') {
          const body = await readJson(req);
          return sendJson(
            res,
            201,
            await api.placeOrder(userId, body?.confirmationId, Boolean(body?.confirmHighValue)),
          );
        }
      }

      const cancelMatch = path.match(/^\/api\/orders\/([^/]+)\/cancel$/);
      if (method === 'POST' && cancelMatch) {
        const { userId } = await requireAuth(req);
        const orderId = decodeURIComponent(cancelMatch[1]);
        return sendJson(res, 200, await api.cancelOrder(userId, orderId));
      }

      const orderMatch = path.match(/^\/api\/orders\/([^/]+)$/);
      if (method === 'GET' && orderMatch) {
        const { userId } = await requireAuth(req);
        const orderId = decodeURIComponent(orderMatch[1]);
        return sendJson(res, 200, await api.trackOrder(userId, orderId));
      }

      return sendJson(res, 404, { error: 'not_found' });
    } catch (err) {
      if (res.headersSent) {
        res.end();
        return;
      }
      const mapped = mapErrorStatus(err);
      if (mapped.status === 500) console.error('server error:', err);
      return sendJson(res, mapped.status, { error: mapped.error });
    }
  };
}

export function createApiServer(api: CommerceApi, opts?: { rateLimitMax?: number; rateLimitWindowMs?: number }) {
  return createServer(createRequestHandler(api, opts));
}

if (process.argv[1]?.endsWith('server.ts')) {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const tx: Tx = async fn => {
    const c = await pool.connect();
    try {
      await c.query('begin');
      const out = await fn(c);
      await c.query('commit');
      return out;
    } catch (e) {
      await c.query('rollback');
      throw e;
    } finally {
      c.release();
    }
  };
  const port = Number(process.env.PORT ?? 3001);
  const server = createApiServer(commerce(tx));
  server.listen(port, () => {
    console.log(`Twiggy Genie API & MCP server listening on http://localhost:${port}`);
  });
}
