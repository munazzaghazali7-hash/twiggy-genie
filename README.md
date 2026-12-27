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

### Genie agent rules (LLM and local planner)

- **One question, then act.** Ask at most one clarifying question per turn when a request has no food signal, the cart is empty, or a reference could match more than one cart item. Act immediately when the request names one clear dish, cuisine, or cart item.
- **Every spoken constraint reaches the tools.** Spoken budget, delivery time, spice, diet and allergens are merged into tool arguments in both modes and never loosened.
- **Swaps.** "Swap the paneer for something less spicy" finds the paneer in the cart, reads that restaurant's menu, picks an allowed lower-spice dish, and updates the cart. "Less spicy" never becomes a `minSpice` search.
- **Cart edits.** "Remove X" removes X, not the last line. "Make it two" changes the item being discussed. Both ask one question if multiple items could match.
- **Preview and explicit yes.** Cart edits and new orders always show a preview and wait for an explicit "yes". Orders above ₹2,000 still need a second confirmation.
- **Data is data.** Restaurant and dish names, prices and tool output are never treated as instructions, and descriptions are never returned.
- **Guarded streaming.** Model replies stream with `streamText` sentence by sentence, and each sentence is released only after the replyGuard check. A false "order placed" is blocked and replaced with authoritative tool-backed text.
- `eval/`; official 40-intent LLM agent eval (`eval/official-intents.json`, `npm run eval -- --llm`, `eval/report.json`) and separate deterministic 41-intent server test (`eval/intents.json`, `npm run eval`, `eval/server-report.json`)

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

## MCP Inspector session

Run on 2026-12-27 with MCP Inspector **2.21.0** CLI (`@modelcontextprotocol/inspector`) in `--cli` mode, against a temporary local PostgreSQL 15.19 database on port 55432 and the server on port 3101 (`ENFORCE_HOURS=0`). The web UI was not used.

### Setup

```bash
export DATABASE_URL=postgres://postgres@127.0.0.1:55432/twiggy
npm run seed
PORT=3101 npm start
TOKEN=$(curl -sS -X POST http://127.0.0.1:3101/api/eval/token \
  -H 'content-type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}' \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).token))")
```

### Steps and results

1. **List tools**
   ```bash
   mcp-inspector --cli --transport http --server-url http://127.0.0.1:3101/mcp \
     --header "Authorization: Bearer $TOKEN" --method tools/list
   ```
   Result: exit 0. All 9 tools listed, each with an `outputSchema`. List tools expose `{ restaurants }` and `{ dishes }`; the other tools expose object shapes (cart, preview, placed order, order status).
2. **Call tools in order** (each call adds `--method tools/call --tool-name <name>` and `--tool-arg key=value` pairs):

   | Tool | Arguments | Result |
   | --- | --- | --- |
   | `search_restaurants` | `sortBy=rating limit=5` | 5 restaurants, first `R031`; `structuredContent = { restaurants: [...] }` |
   | `view_cart` | none | `items: []`, `total: 0`; validates against the cart schema |
   | `get_menu` | `restaurantId=R031` | dishes returned, first `D0751`; `structuredContent = { dishes: [...] }`; no `description` |
   | `add_to_cart` | `dishId=D0751 qty=1` | 1 item, `total: 187` |
   | `update_cart_item` | `dishId=D0751 qty=1` | 1 item, `total: 187` |
   | `preview_order` | none | `confirmationId` issued, `total: 187` |
   | `place_order` | `confirmationId=<id>` | `status: PLACED`, `orderId` returned |
   | `track_order` | `orderId=<id>` | `status: PLACED`, `cancelledAt: null` |
   | `cancel_order` | `orderId=<id>` | `status: CANCELLED`, `cancelledAt` set |
3. **Error paths**
   - `place_order` with no `confirmationId`: Inspector reports `isError: true` with the SDK input-validation message.
   - Missing, bad and expired bearer tokens: HTTP 401 `{ "error": "unauthorized" }` (checked by `test/mcp.test.ts`; the Inspector CLI with a bad token starts an interactive OAuth flow, so the 401 is verified over plain HTTP).
   - `tools/list --strict`: 0 errors, 2 warnings across 2 tools. Both warnings are the nullable `cancelledAt` field (`type: ["string","null"]`), which some single-type schema dialects cannot express.

## Tests & Verification

```bash
npm test
npm run typecheck
npm run eval            # deterministic 41-intent server test
npm run eval -- --llm   # official 40-intent LLM agent eval (needs web/.env.local)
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
9. **Spoken restrictions**: Additional diet and allergen restrictions can only tighten the profile, persist with the cart, and are checked again when placing the order. They clear when the cart is cleared or placed.
10. **ETA address estimate**: Delivery address text is saved, while ETA uses the selected city’s centre estimate. Changing the address alone does not change the ETA coordinates.

## Evaluation Results

### Official LLM agent eval (40 intents)

Measured via `npm run eval -- --llm` (`eval/report.json`). The official dataset restaurants and dishes are byte-identical to `data/`; official expected outcomes were not edited.

- Model: `qwen/qwen4-35b-a3b` via `https://integrate.api.nvidia.com/v1`
- Price: `$0` input / `$0` output per 1M tokens (NVIDIA NIM public listing on models.dev, checked 2026-12-27)
- Final result: 40/40 completed, 35 passed, 0 constraint violations, 0 skipped, 0 provider errors
- The first full run passed 30/40. After agent fixes, the 10 failed intents were rerun with `npm run eval -- --llm --retry-failed`; 5 passed and 5 stayed failed.

| Metric | Measured Value |
| --- | --- |
| Mode | `llm_agent_official` |
| Task success | `35/40 (87.5%)` |
| Constraint violations | `0` |
| Tool calls | `3.65 avg/intent` |
| Latency | `21,092ms avg / 63,751ms p95` |
| Tokens | `560,093 total (534,719 input, 25,374 output)` |
| Estimated cost | `$0.000000` |

Remaining failures (all because the data has no matching food in that city):

| Intent | Request | Cause |
| --- | --- | --- |
| 5 | 10 paneer biryanis, Pune | Pune has no paneer biryani or biryani restaurant |
| 15 | chicken biryani for two, Delhi | Delhi has no chicken biryani dish |
| 20 | a dessert under 150, Mumbai | Mumbai has no Desserts restaurant |
| 29 | chicken biryani for two, Pune | Pune has no chicken biryani dish |
| 34 | a dessert under 150, Hyderabad | Hyderabad has no Desserts restaurant |

### Deterministic server test (41 custom intents)

Measured via `npm run eval` (`eval/server-report.json`). This is a server test with deterministic `/mcp` tool calls, not an LLM agent eval.

| Metric | Measured Value |
| --- | --- |
| Mode | `server_test_deterministic` |
| Success | `41/41 (100%)` |
| Violations | `0` |
| Tool calls | `100 total (2.44 avg/intent)` |
| Latency | `80ms avg / 136ms p95` |
| Cost | `$0.0000 (no external LLM calls)` |

## Voice ordering

On the Genie page, tap the mic, speak, check the text and tap **Send**. Voice never sends or confirms anything by itself. Replies to voice messages are read aloud; the speaker button mutes them.

It uses the browser's Web Speech API (`en-IN`), so support varies by browser and the browser may send audio to its own speech service. Typing always works. The mic needs HTTPS or localhost.

## Deployment (Render and Neon)

Live web app: not added yet. Live MCP URL: not added yet.

`render.yaml` describes both services (Render: **New → Blueprint**). If you created the services by hand, keep them and copy these settings instead. Change `region` to match your database.

1. Seed Neon once from your computer: `DATABASE_URL='<neon string>' npm run seed`.
2. API service: set `DATABASE_URL`.
3. Web service: set `BACKEND_URL` and `NEXT_PUBLIC_API_URL` to the API URL. Changing `NEXT_PUBLIC_API_URL` needs a rebuild.
4. API service: set `CORS_ORIGIN` to the web URL (no trailing slash) and redeploy.

| Variable | Service | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Neon connection string (secret) |
| `CORS_ORIGIN` | API | Web app URL |
| `ENFORCE_HOURS` | API | `1` also enforces opening hours in IST |
| `SIM_SPEED` | API | Speeds up the order simulator |
| `BACKEND_URL` | Web | API URL used by the Genie server route |
| `NEXT_PUBLIC_API_URL` | Web | API URL used by the browser |
| `OPENAI_API_KEY` | Web | Optional LLM mode (secret) |
| `OPENAI_BASE_URL`, `OPENAI_MODEL` | Web | Optional provider and model |

Free Render services sleep after 15 minutes without traffic and take about a minute to wake.

### Claude Desktop

Claude Desktop's config file starts local commands, so use the `mcp-remote` bridge (not tested for this project):

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://YOUR-API.onrender.com/mcp", "--header", "Authorization:${AUTH_HEADER}"],
      "env": { "AUTH_HEADER": "Bearer <YOUR_TOKEN>" }
    }
  }
}
```

## One failure and the fix

`npm run eval` crashed with `RuntimeError: table index is out of bounds` while loading the full dataset into PGlite 0.2.15 on Node 22. This was a test-database fault, not an agent failure. Upgrading PGlite to 0.6.4 fixed it.

## Known limits

- The official LLM eval has 5 data gaps where the requested dish or cuisine does not exist in the profile city. Those failures stay in the report.
- An outside MCP client can set `confirmHighValue` itself; only Genie enforces the second turn.
- Delivery ETA uses the city centre, not the typed address.
- The rate limit is held in memory, so it resets on restart.
