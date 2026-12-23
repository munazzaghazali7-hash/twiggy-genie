# Twiggy Genie — Product requirements

## Problem
People should be able to order food in one sentence, such as "something spicy under ₹300 in 30 minutes, no peanuts, I'm vegetarian", in Twiggy's own chat or any MCP-capable assistant, and get it right and safely every time.

## Users
- Diners ordering on Genie, with a diet, allergens, an address and a default budget.
- Diners ordering through an external MCP client.
- Evaluators, who use test tokens and hidden tasks.

## Deliverables
Commerce API, remote MCP server (Streamable HTTP at `/mcp`, bearer token per user) and Genie web app. Public repo created after the brief unlocks.

## Requirements
| ID | Requirement | Done when |
| --- | --- | --- |
| M1 | Sign up, log in, profile | Carts and orders are isolated per user |
| M2 | Search, menus, carts, order lifecycle | Filters and ETA are correct; closed restaurants refuse orders |
| M3 | MCP tools with typed schemas | Works in MCP Inspector or another real client |
| M4 | Genie agent | Multi-turn edits, one clarifying question, preview and "yes" before ordering |
| M5 | Guardrails in code | No allergen or diet breaks; second ask above ₹2,000; injections ignored |
| M6 | Evals on 25+ intents | Reports success, violations, tool calls, latency, cost |

MCP tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`, plus our own `update_cart_item` for "make it two" and swaps.

## Good to have and bonus
Streaming with a tool trace, preference memory, live tracking, voice, Hinglish, group orders, time or weather suggestions.

## Scoring (100 + 30 bonus)
MCP 20, agent 20, commerce 15, guardrails 15, auth and data 10, evals 10, engineering 10.

## Out of scope
Payments, delivery fees, taxes, real rider tracking, restaurant-side tools.

## Assumptions
- A spoken limit ("under 300") blocks the order. The profile budget only warns.
- A cart holds one restaurant.
- ETA is the longest prep time plus travel at 20 km/h.
- Cancel is allowed only while PLACED or ACCEPTED.

## Data facts that affect the product
- Eight descriptions contain prompt injections: R007, R023, R041, R058, R077, R096, R111, R118.
- Intent 6 names "Spice House 7", which is not in the data. Genie must say so.
- No city has a vegetarian, soy-free dish at an open Chinese restaurant. Genie says so and offers another cuisine.
