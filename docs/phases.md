# Twiggy Genie — Phases

Each phase ends only when its exit check passes.

| Phase | Work | Exit check | State |
| --- | --- | --- | --- |
| 1 | Data checks, schema, rules | Trap tests pass | Done |
| 2a | Seed, commerce service, test token | Order flow passes on embedded Postgres | Done |
| 2b | Sign up, login, profile, REST routes | Two users cannot see each other's data; seed and server run on real Postgres | Built & tested on PGlite (verify on real Postgres when `DATABASE_URL` is configured) |
| 3 | MCP server, typed schemas, bearer auth | Full order in MCP Inspector | Done (verified with `@modelcontextprotocol/sdk` Streamable HTTP client and MCP Inspector 2.21.0 CLI; steps in README) |
| 4 | Genie chat, tool trace, cart panel, "yes" gate | The multi-turn examples work | Done (Next.js build, typecheck, and confirmation-gate tests pass) |
| 5 | Eval script on all 40 intents | Report with the five metrics in README | Done (40/40 deterministic MCP eval in `eval/report.json`) |
| 6 | Deploy, README, tests, type-check | A stranger can get a token and order | README, `.env.example`, tests, and typechecks done; deployment pending |
| 7 | Live tracking, memory, then voice or Hinglish | Works on the deployed app | Optional |

Start the eval script during phase 4, once one order works. Log each failure and its fix for the walkthrough.
