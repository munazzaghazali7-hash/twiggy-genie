# Twiggy Genie — Architecture

## Shape
```
Genie (Next.js) ──MCP client──┐
                              ├─> MCP server (/mcp) ─> commerce service ─> rules ─> Postgres
External MCP clients ─────────┘
REST (/api/...) ─────────────────────────────────────> commerce service
```
Genie uses the same MCP tools as outside clients, so there is one path to test.

## Stack
TypeScript on Node 22, Postgres, official MCP TypeScript SDK, Next.js with the Vercel AI SDK for Genie.

## Code map
| Path | Role |
| --- | --- |
| `db/schema.sql` | Tables |
| `src/rules.ts` | Diet, allergen, hours, ETA and budget checks |
| `src/service.ts` | Transactions, cart, preview, place, track, cancel |
| `src/db.ts` | Database connections and transactions |
| `src/mcp.ts` | The 9 MCP tools |
| `src/server.ts` | REST routes, `/health`, `/mcp` |
| `web/` | Next.js app, Genie agent and voice input |
| `eval/` | Evaluation scripts and results |

## Order safety
1. `preview_order` stores a confirmation tied to the user and a hash of cart, prices, address and diet profile. It lasts 5 minutes.
2. `place_order` locks the user row, rechecks the cart and consumes the confirmation in one update.
3. Above ₹2,000 it also needs `confirmHighValue`.

The id lives in code because a prompt can be talked out of a rule; a database condition cannot. It does not prove a human agreed. Genie therefore blocks `place_order` until the user says "yes" after the preview, and again for high value. External clients can set the flag themselves, which is a known limit.

## Injection defence
Descriptions are never returned by any tool. No tool can change the address. Order approval comes only from the user's own message.

## Ask or act
At most one question per turn: when a request has no food signal, the cart is empty, or a reference matches more than one cart item. A clear dish, cuisine or cart item is acted on. Spoken limits can only tighten the profile. Ordering always needs a preview and an explicit yes.

## Deployment
Two Node web services on Render (API/MCP and Next.js) with Postgres on Neon. See `render.yaml` and the README.

## Order status
Derived from elapsed time: PLACED, ACCEPTED (1 min), PREPARING (3 min), OUT_FOR_DELIVERY (prep time), DELIVERED (ETA). `SIM_SPEED` speeds it up.

## Settings
`DATABASE_URL`, `PORT`, `CORS_ORIGIN`, `TOKEN_RATE_LIMIT_MAX`, `ENFORCE_HOURS` (1 checks opening hours in IST), `SIM_SPEED`.

## Open items
- An eval that runs a real LLM agent.
- A concurrency test on real Postgres.
