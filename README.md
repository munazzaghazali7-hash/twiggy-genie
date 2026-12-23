# Twiggy Genie

Conversational food ordering built on a bearer-authenticated remote MCP server, strict server-side dietary/allergen guardrails in PostgreSQL transactions, and a Next.js Genie web app.

## Architecture

```
Genie (Next.js) ──MCP client──┐
                              ├─> MCP server (/mcp) ─> commerce service ─> rules ─> Postgres
External MCP clients ─────────┘
REST (/api/...) ─────────────────────────────────────> commerce service
```

- `db/schema.sql`; PostgreSQL schema with per-user isolation and indexes
- `src/rules.ts`; Pure checks for diets (`veg`, `jain`, `eggetarian`, `nonveg`), allergens (fail-closed), opening hours (IST, overnight supported), haversine ETA (20 km/h), spoken `maxTotal` / `maxEta` limits, and cart fingerprints
- `src/auth.ts`; `scrypt` password hashing with per-user random salt and timing-safe verification
- `src/rateLimit.ts`; Fixed-window rate limiter for token/auth endpoints
- `src/service.ts`; Transactional commerce service (row-level `FOR UPDATE` locking on the user row, explicit restaurant column lists so `description` is never selected or returned)
- `src/mcp.ts`; Official `@modelcontextprotocol/sdk` Streamable HTTP server exposing 9 Zod-typed tools at `/mcp`
- `src/server.ts`; HTTP server mounting REST routes (`/api/...`), `/health`, and `/mcp`
- `src/seed.ts`; Idempotent dataset loader for 120 restaurants and 3,000 dishes
- `web/`; Next.js App Router app following `docs/design.md` (Landing, Auth, Profile, Genie chat + Chalk split Cart panel + Tool trace, MCP setup page)
- `eval/`; 40-intent evaluation suite (`eval/intents.json`, `eval/run.ts`, `eval/report.json`)

## Quick Start

### 1. Backend & MCP server

```bash
npm install
export DATABASE_URL=postgres://postgres:postgres@localhost:5432/twiggy
npm run seed
npm start
```

Server listens on `http://localhost:3001`:
- REST API: `http://localhost:3001/api/...`
- Remote MCP (Streamable HTTP): `http://localhost:3001/mcp` (requires `Authorization: Bearer <token>`)
- Health check: `http://localhost:3001/health`

### 2. Get a bearer token

```bash
curl -sS -X POST http://localhost:3001/api/eval/token \
  -H 'content-type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
```

### 3. Connect an external MCP client

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "http://localhost:3001/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_TOKEN>"
      }
    }
  }
}
```

Available MCP tools:
`search_restaurants`, `get_menu`, `add_to_cart`, `update_cart_item`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`.

### 4. Genie web app

```bash
npm --prefix web install
npm --prefix web run dev
```

Open `http://localhost:3000`.

- If `OPENAI_API_KEY` is set (optional: `OPENAI_BASE_URL`, `OPENAI_MODEL`), Genie uses the **Vercel AI SDK** (`ai` + `@ai-sdk/openai`) connected directly to `/mcp`.
- If `OPENAI_API_KEY` is unset, Genie uses the local deterministic MCP-backed planner (`LOCAL PLANNER · MCP` badge in the UI) so the full multi-turn experience works out of the box.

## Tests & Verification

```bash
npm test
npm run typecheck
npm run eval
npm --prefix web run typecheck
npm --prefix web run build
```

## Guardrails

1. **Allergens**: Fail closed on unknown allergen names; dishes containing any user allergen are excluded from search/menu and rejected in cart/preview/place.
2. **Diets**: `veg` (veg only), `jain` (veg + Jain-friendly), `eggetarian` (veg or egg), `nonveg` (all).
3. **Closed restaurants**: Excluded from search and rejected on cart/order operations (`ENFORCE_HOURS=1` also enforces IST opening hours including overnight windows).
4. **Spoken limits**: `maxTotal` and `maxEta` block orders in `preview_order`; the profile `budget` only warns.
5. **Single-use confirmations**: `preview_order` creates a 5-minute confirmation tied to the user and a SHA-256 fingerprint of cart items, prices, address, and dietary profile. `place_order` consumes it atomically inside a transaction locking the user row.
6. **High-value gate**: Totals above ₹2,000 require `confirmHighValue=true` on the backend and a second explicit confirmation turn in Genie.
7. **Prompt injection defence**: Restaurant `description` fields are never selected, searched, or returned by any tool, and no MCP tool can change the delivery address.
8. **User isolation**: Every cart, confirmation, and order query is scoped by the authenticated user resolved from the bearer token; `userId` is never accepted as a tool argument.

## Evaluation Results (40 intents)

Measured via `npm run eval` (`eval/report.json`):

| Metric | Measured Value |
| --- | --- |
| Mode | `mcp_direct_deterministic` |
| Success | `40/40 (100%)` |
| Violations | `0` |
| Tool calls | `99 total (2.48 avg/intent)` |
| Latency | `52ms avg / 90ms p95` |
| Cost | `$0.0000 (no external LLM calls)` |

> Note: These numbers measure the deterministic MCP evaluation harness against the embedded Postgres database and live `/mcp` HTTP transport. LLM-agent evals with a hosted model provider will incur token costs and vary by model.
