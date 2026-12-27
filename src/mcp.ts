import type { IncomingMessage, ServerResponse } from 'node:http';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import type { CommerceApi } from './service.ts';

const SAFE_ERROR_CODES = new Set([
  'empty_cart',
  'restaurant_closed',
  'mixed_restaurants',
  'bad_quantity',
  'over_max_total',
  'over_max_eta',
  'high_value_needs_confirmation',
  'invalid_confirmation',
  'no_restaurant',
  'restaurant_outside_city',
  'no_dish',
  'bad_restrictions',
  'bad_allergens',
  'bad_diet',
  'no_order',
  'cannot_cancel',
  'bad_max_total',
  'bad_max_eta',
  'unauthorized',
]);

function toolResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data) }],
  };
}

function toolError(err: unknown) {
  const msg = err instanceof Error ? err.message : 'tool_error';
  const parts = msg.split(',').filter(Boolean);
  const safe = parts.every(p => SAFE_ERROR_CODES.has(p) || p.includes(':allergen:') || p.includes(':diet:') || p.includes(':unknown_allergen:') || p.includes(':unknown_diet:'))
    ? msg
    : 'request_failed';
  return {
    isError: true as const,
    content: [{ type: 'text' as const, text: JSON.stringify({ error: safe }) }],
  };
}

export function createMcpServerForUser(api: CommerceApi, userId: string): McpServer {
  const server = new McpServer({
    name: 'twiggy-genie',
    version: '1.0.0',
  });

  server.registerTool(
    'search_restaurants',
    {
      title: 'Search Restaurants',
      description:
        'Search open restaurants in the authenticated user city that have at least one dish matching the user diet, allergens, and optional filters. Never returns descriptions.',
      inputSchema: {
        cuisine: z.string().min(1).max(60).optional().describe('Exact cuisine name, e.g. South Indian, Biryani, Chinese, Healthy'),
        query: z.string().min(1).max(100).optional().describe('Search restaurant, cuisine, or dish names only. Do not put spice terms here; use minSpice for spice preferences.'),
        vegOnly: z.boolean().optional().describe('Filter to vegetarian dishes only'),
        maxPrice: z.number().int().positive().max(100000).optional().describe('Maximum price per dish in INR'),
        minRating: z.number().min(0).max(5).optional().describe('Minimum restaurant rating'),
        maxEta: z.number().int().positive().max(240).optional().describe('Maximum delivery ETA in minutes'),
        minSpice: z.number().int().min(1).max(5).optional().describe('Minimum dish spice level from 1 to 5. Use 3 for spicy, and 4 for very spicy or hot.'),
        maxSpice: z.number().int().min(1).max(5).optional().describe('Maximum spice level (1-5)'),
        sortBy: z.enum(['rating', 'eta', 'price']).optional().describe('Sort results by rating, eta, or price'),
        limit: z.number().int().min(1).max(50).optional().describe('Max number of restaurants to return'),
        excludeAllergens: z.array(z.string().min(1).max(60)).max(20).optional().describe('Additional allergens to exclude; restrictions can only become stricter'),
        diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional().describe('Additional diet restriction; cannot loosen the account profile'),
      },
      annotations: { readOnlyHint: true },
    },
    async args => {
      try {
        return toolResult(await api.searchRestaurants(userId, args));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'get_menu',
    {
      title: 'Get Menu',
      description:
        'List dishes at a restaurant that are safe for the authenticated user diet and allergens.',
      inputSchema: {
        restaurantId: z.string().min(1).max(32).describe('Restaurant ID, e.g. R001'),
        query: z.string().min(1).max(100).optional().describe('Filter dishes by name'),
        vegOnly: z.boolean().optional().describe('Filter to vegetarian dishes only'),
        minSpice: z.number().int().min(1).max(5).optional().describe('Minimum spice level (1-5)'),
        maxSpice: z.number().int().min(1).max(5).optional().describe('Maximum spice level (1-5)'),
        maxPrice: z.number().int().positive().max(100000).optional().describe('Maximum dish price in INR'),
        maxEta: z.number().int().positive().max(240).optional().describe('Maximum delivery ETA in minutes'),
        excludeAllergens: z.array(z.string().min(1).max(60)).max(20).optional().describe('Additional allergens to exclude; restrictions can only become stricter'),
        diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional().describe('Additional diet restriction; cannot loosen the account profile'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ restaurantId, ...filters }) => {
      try {
        return toolResult(await api.getMenu(userId, restaurantId, filters));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'add_to_cart',
    {
      title: 'Add to Cart',
      description:
        'Add a dish (incrementing quantity if already present) to the authenticated user cart. Enforces diet, allergens, open status, and single-restaurant cart rules.',
      inputSchema: {
        dishId: z.string().min(1).max(32).describe('Dish ID, e.g. D0001'),
        qty: z.number().int().min(1).max(50).default(1).describe('Quantity to add (1-50)'),
        excludeAllergens: z.array(z.string().min(1).max(60)).max(20).optional().describe('Additional allergens to exclude; restrictions can only become stricter'),
        diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional().describe('Additional diet restriction; cannot loosen the account profile'),
      },
    },
    async ({ dishId, qty, excludeAllergens, diet }) => {
      try {
        return toolResult(await api.addToCart(userId, dishId, qty, { excludeAllergens, diet }));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'update_cart_item',
    {
      title: 'Update Cart Item',
      description:
        'Set the exact quantity of a dish in the cart (0 removes the item). Useful for "make it two" or removing items.',
      inputSchema: {
        dishId: z.string().min(1).max(32).describe('Dish ID, e.g. D0001'),
        qty: z.number().int().min(0).max(50).describe('New exact quantity (0 removes the item)'),
      },
    },
    async ({ dishId, qty }) => {
      try {
        return toolResult(await api.setCartItem(userId, dishId, qty));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'view_cart',
    {
      title: 'View Cart',
      description: 'Return the authenticated user cart, total, ETA, warnings, and high-value flag.',
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        return toolResult(await api.viewCart(userId));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'preview_order',
    {
      title: 'Preview Order',
      description:
        'Validate the cart (including optional spoken maxTotal and maxEta limits) and issue a single-use 5-minute confirmationId tied to the exact cart, prices, address, and dietary profile.',
      inputSchema: {
        maxTotal: z.number().int().positive().max(1_000_000).optional().describe('Hard spoken budget limit in INR'),
        maxEta: z.number().int().positive().max(240).optional().describe('Hard spoken delivery-time limit in minutes'),
        excludeAllergens: z.array(z.string().min(1).max(60)).max(20).optional().describe('Additional allergens to exclude; restrictions can only become stricter'),
        diet: z.enum(['veg', 'jain', 'eggetarian', 'nonveg']).optional().describe('Additional diet restriction; cannot loosen the account profile'),
      },
    },
    async ({ maxTotal, maxEta, excludeAllergens, diet }) => {
      try {
        return toolResult(await api.previewOrder(userId, { maxTotal, maxEta, excludeAllergens, diet }));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'place_order',
    {
      title: 'Place Order',
      description:
        'Place an order using a valid, unexpired, unused confirmationId from preview_order. Orders above INR 2,000 require confirmHighValue=true after a second user confirmation.',
      inputSchema: {
        confirmationId: z.string().uuid().describe('Confirmation UUID returned by preview_order'),
        confirmHighValue: z.boolean().default(false).describe('Must be true when order total exceeds INR 2,000'),
      },
    },
    async ({ confirmationId, confirmHighValue }) => {
      try {
        return toolResult(await api.placeOrder(userId, confirmationId, confirmHighValue));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'track_order',
    {
      title: 'Track Order',
      description: 'Get the current status of an order belonging to the authenticated user.',
      inputSchema: {
        orderId: z.string().uuid().describe('Order UUID'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ orderId }) => {
      try {
        return toolResult(await api.trackOrder(userId, orderId));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  server.registerTool(
    'cancel_order',
    {
      title: 'Cancel Order',
      description: 'Cancel an order belonging to the authenticated user while it is PLACED or ACCEPTED.',
      inputSchema: {
        orderId: z.string().uuid().describe('Order UUID'),
      },
    },
    async ({ orderId }) => {
      try {
        return toolResult(await api.cancelOrder(userId, orderId));
      } catch (err) {
        return toolError(err);
      }
    },
  );

  return server;
}

export async function handleMcpRequest(
  req: IncomingMessage,
  res: ServerResponse,
  api: CommerceApi,
  userId: string,
  parsedBody?: unknown,
) {
  const server = createMcpServerForUser(api, userId);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  await server.connect(transport);
  await transport.handleRequest(req, res, parsedBody);
}
