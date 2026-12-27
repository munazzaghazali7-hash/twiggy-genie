import { evaluatePlaceOrderGate, isExplicitYes, isHighValueConfirm } from './confirmationGate';
import type { CartView, OrderPreview, OrderRecord, ToolTrace } from './types';

type CallToolFn = (name: string, args: Record<string, unknown>) => Promise<{ isError: boolean; data: any }>;

type PlannerInput = {
  message: string;
  callTool: CallToolFn;
  pendingPreview: OrderPreview | null;
  highValueAcknowledged: boolean;
  lastOrderId: string | null;
  emit: (event: Record<string, unknown>) => void;
};

const KNOWN_CUISINES = [
  'South Indian',
  'North Indian',
  'Biryani',
  'Chinese',
  'Desserts',
  'Healthy',
  'Seafood',
  'Street Food',
];

function summarizeResult(tool: string, data: any, isError: boolean): string {
  if (isError) return `blocked: ${data?.error ?? 'error'}`;
  if (tool === 'search_restaurants') return Array.isArray(data) ? `${data.length} restaurants matched` : 'searched';
  if (tool === 'get_menu') return Array.isArray(data) ? `${data.length} safe dishes` : 'menu loaded';
  if (tool === 'add_to_cart' || tool === 'update_cart_item' || tool === 'view_cart') {
    const count = Array.isArray(data?.items) ? data.items.reduce((s: number, i: any) => s + i.qty, 0) : 0;
    return `${count} item${count === 1 ? '' : 's'} · ₹${data?.total ?? 0}`;
  }
  if (tool === 'preview_order') return `₹${data?.total ?? 0} · ETA ${data?.etaMinutes ?? '?'} min`;
  if (tool === 'place_order') return `${data?.status ?? 'PLACED'} · ₹${data?.total ?? 0}`;
  if (tool === 'track_order' || tool === 'cancel_order') return `status ${data?.status ?? '?'}`;
  return 'ok';
}

function parseNumberAfter(text: string, regex: RegExp): number | undefined {
  const m = text.match(regex);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

function parseCuisine(text: string): string | undefined {
  const lower = text.toLowerCase();
  return KNOWN_CUISINES.find(c => lower.includes(c.toLowerCase()));
}

function parseQty(text: string): number | undefined {
  const lower = text.toLowerCase();
  if (/\b(make it|change to|set to)?\s*(one|1)\b/.test(lower) && /\bmake it one\b/.test(lower)) return 1;
  if (/\b(make it|double it|two|2)\b/.test(lower) && /\b(two|double|2)\b/.test(lower)) return 2;
  if (/\bthree\b/.test(lower)) return 3;
  if (/\bfour\b/.test(lower)) return 4;
  if (/\bfive\b/.test(lower)) return 5;
  const m = lower.match(/\b(?:make it|qty|quantity|order|add|want|x)\s*(\d+)\b/);
  if (m) return Math.min(50, Math.max(1, Number(m[1])));
  const lead = lower.match(/^\s*(\d+)\s+[a-z]/);
  if (lead) return Math.min(50, Math.max(1, Number(lead[1])));
  return undefined;
}

function hasFoodSignal(text: string): boolean {
  const lower = text.toLowerCase();
  if (parseCuisine(text)) return true;
  if (/\b(spicy|mild|dosa|idli|biryani|rice|curry|paneer|chicken|fish|prawn|chaat|thali|noodles|vada|sambar|paratha|naan|salad|dessert|sweet|cake|halwa|soup|egg|kebab|roll|wrap|dabeli|jain|veg|vegetarian|healthy|seafood|street food|breakfast|lunch|dinner|snack|r\d{3}|d\d{4})\b/.test(lower)) {
    return true;
  }
  if (/\bfrom\s+[a-z]/i.test(text)) return true;
  return false;
}

export async function runLocalMcpPlanner(input: PlannerInput) {
  const { message, callTool, pendingPreview, highValueAcknowledged, lastOrderId, emit } = input;
  const lower = message.trim().toLowerCase();

  const runTool = async (name: string, args: Record<string, unknown> = {}) => {
    const res = await callTool(name, args);
    const trace: ToolTrace = {
      tool: name,
      args,
      summary: summarizeResult(name, res.data, res.isError),
      isError: res.isError,
    };
    emit({ type: 'trace', ...trace });
    return res;
  };

  if (pendingPreview && (isExplicitYes(message) || (pendingPreview.highValue && highValueAcknowledged && isHighValueConfirm(message)))) {
    const gate = evaluatePlaceOrderGate({
      latestUserMessage: message,
      pendingPreview,
      highValueAcknowledged,
      requestedConfirmHighValue: pendingPreview.highValue && highValueAcknowledged,
    });

    if (!gate.allowed) {
      if (gate.needsHighValueStep) {
        emit({ type: 'highValuePending', preview: pendingPreview });
        emit({
          type: 'text',
          delta: `This order totals ₹${pendingPreview.total}, which is above ₹2,000. Please confirm once more if you want me to place this high-value order.`,
        });
        return;
      }
      emit({ type: 'text', delta: gate.reason });
      return;
    }

    const placed = await runTool('place_order', {
      confirmationId: pendingPreview.confirmationId,
      confirmHighValue: gate.confirmHighValue,
    });
    if (placed.isError) {
      emit({
        type: 'text',
        delta: `I could not place that order (${placed.data?.error ?? 'error'}). Let me preview the cart again if you would like to proceed.`,
      });
      return;
    }
    const cart = await runTool('view_cart');
    emit({ type: 'cart', cart: cart.data as CartView });
    emit({ type: 'preview', preview: null });
    emit({ type: 'order', order: placed.data as OrderRecord });
    emit({
      type: 'text',
      delta: `Order placed from ${placed.data.restaurantName ?? placed.data.restaurantId}. Total is ₹${placed.data.total} with an estimated delivery of ${placed.data.etaMinutes} minutes.`,
    });
    return;
  }

  if (!pendingPreview && isExplicitYes(message)) {
    const cart = await runTool('view_cart');
    emit({ type: 'cart', cart: cart.data as CartView });
    if (cart.data?.items?.length) {
      const freshPreview = await runTool('preview_order');
      if (freshPreview.isError) {
        emit({ type: 'text', delta: `I could not preview your updated cart (${freshPreview.data?.error}). Adjust your cart and try again.` });
        return;
      }
      emit({ type: 'preview', preview: freshPreview.data as OrderPreview });
      emit({
        type: 'text',
        delta: `Your cart has been updated: ${freshPreview.data.items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')} from ${freshPreview.data.restaurantName}, total ₹${freshPreview.data.total}, ETA ${freshPreview.data.etaMinutes} min to ${freshPreview.data.address}.${freshPreview.data.highValue ? ' This is above ₹2,000, so it will need a second confirmation.' : ''} Reply "yes" to confirm.`,
      });
      return;
    }
  }

  if (/\b(cancel)\b/.test(lower) && /\b(order|it)\b/.test(lower)) {
    const idMatch = message.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const targetId = idMatch?.[0] ?? lastOrderId;
    if (!targetId) {
      emit({ type: 'text', delta: 'Which order would you like me to cancel? Share the order ID or place an order first.' });
      return;
    }
    const res = await runTool('cancel_order', { orderId: targetId });
    if (res.isError) {
      emit({ type: 'text', delta: `I could not cancel that order (${res.data?.error}). Only PLACED or ACCEPTED orders can be cancelled.` });
      return;
    }
    emit({ type: 'order', order: res.data as OrderRecord });
    emit({ type: 'text', delta: `Your order has been cancelled.` });
    return;
  }

  if (/\b(track|status|where is my order)\b/.test(lower)) {
    const idMatch = message.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    const targetId = idMatch?.[0] ?? lastOrderId;
    if (!targetId) {
      emit({ type: 'text', delta: 'Which order ID would you like me to track?' });
      return;
    }
    const res = await runTool('track_order', { orderId: targetId });
    if (res.isError) {
      emit({ type: 'text', delta: `I could not find that order (${res.data?.error}).` });
      return;
    }
    emit({ type: 'order', order: res.data as OrderRecord });
    emit({ type: 'text', delta: `Your order status is ${res.data.status}. Total ₹${res.data.total}, ETA ${res.data.etaMinutes} min.` });
    return;
  }

  if (/^\s*(show|view|what'?s in|check)?\s*(my\s+)?cart\s*[?!.]*\s*$/i.test(message)) {
    const cart = await runTool('view_cart');
    emit({ type: 'cart', cart: cart.data as CartView });
    if (!cart.data?.items?.length) {
      emit({ type: 'text', delta: 'Your cart is empty. Tell me what you feel like eating.' });
      return;
    }
    emit({
      type: 'text',
      delta: `Your cart has ${cart.data.items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')} from ${cart.data.restaurantName}, total ₹${cart.data.total}, ETA ${cart.data.etaMinutes} min.`,
    });
    return;
  }

  if (/\b(preview|checkout|check out|ready to order|confirm screen)\b/.test(lower)) {
    const maxTotal = parseNumberAfter(lower, /(?:under|below|max|within)\s*₹?\s*(\d+)/);
    const maxEta = parseNumberAfter(lower, /(?:in|under|within)\s*(\d+)\s*(?:min|mins|minutes)/);
    const preview = await runTool('preview_order', {
      ...(maxTotal ? { maxTotal } : {}),
      ...(maxEta ? { maxEta } : {}),
    });
    if (preview.isError) {
      emit({ type: 'text', delta: `I could not preview your order (${preview.data?.error}). Adjust your cart and try again.` });
      return;
    }
    emit({ type: 'preview', preview: preview.data as OrderPreview });
    emit({ type: 'cart', cart: preview.data as CartView });
    emit({
      type: 'text',
      delta: `Here is your preview: ${preview.data.items.map((i: any) => `${i.qty}× ${i.name}`).join(', ')} from ${preview.data.restaurantName}, total ₹${preview.data.total}, ETA ${preview.data.etaMinutes} min to ${preview.data.address}. Reply "yes" to confirm.`,
    });
    return;
  }

  if (/\b(make it|double|remove|clear)\b/.test(lower) && !/\b(search|find|show|from)\b/.test(lower)) {
    const cart = await runTool('view_cart');
    emit({ type: 'cart', cart: cart.data as CartView });
    if (!cart.data?.items?.length) {
      emit({ type: 'text', delta: 'Your cart is empty right now. Which dish would you like to add?' });
      return;
    }
    if (/\bclear\b/.test(lower)) {
      for (const item of cart.data.items) {
        await runTool('update_cart_item', { dishId: item.dishId, qty: 0 });
      }
      const empty = await runTool('view_cart');
      emit({ type: 'cart', cart: empty.data as CartView });
      emit({ type: 'preview', preview: null });
      emit({ type: 'text', delta: 'I cleared your cart.' });
      return;
    }
    if (/\bremove\b/.test(lower)) {
      const target = cart.data.items[cart.data.items.length - 1];
      const updated = await runTool('update_cart_item', { dishId: target.dishId, qty: 0 });
      emit({ type: 'cart', cart: updated.data as CartView });
      emit({ type: 'preview', preview: null });
      emit({ type: 'text', delta: `Removed ${target.name} from your cart.` });
      return;
    }
    const nextQty = parseQty(lower) ?? 2;
    const target = cart.data.items[cart.data.items.length - 1];
    const updated = await runTool('update_cart_item', { dishId: target.dishId, qty: nextQty });
    if (updated.isError) {
      emit({ type: 'text', delta: `Could not update ${target.name} (${updated.data?.error}).` });
      return;
    }
    emit({ type: 'cart', cart: updated.data as CartView });
    const preview = await runTool('preview_order');
    if (!preview.isError) {
      emit({ type: 'preview', preview: preview.data as OrderPreview });
      emit({
        type: 'text',
        delta: `Updated ${target.name} to ${nextQty}. Total is now ₹${preview.data.total}, ETA ${preview.data.etaMinutes} min.${preview.data.highValue ? ' This is above ₹2,000, so it will need a second confirmation.' : ''} Reply "yes" to confirm.`,
      });
    } else {
      emit({ type: 'preview', preview: null });
      emit({ type: 'text', delta: `Updated ${target.name} to ${nextQty}, but preview failed (${preview.data?.error}).` });
    }
    return;
  }

  const dishIdMatch = message.match(/\b(D\d{4})\b/i);
  if (dishIdMatch) {
    const qty = parseQty(message) ?? 1;
    const added = await runTool('add_to_cart', { dishId: dishIdMatch[1].toUpperCase(), qty });
    if (added.isError) {
      emit({ type: 'text', delta: `Blocked by safety check (${added.data?.error}). I cannot add a dish that violates your diet, allergens, or restaurant rules.` });
      return;
    }
    emit({ type: 'cart', cart: added.data as CartView });
    const preview = await runTool('preview_order');
    if (!preview.isError) {
      emit({ type: 'preview', preview: preview.data as OrderPreview });
      emit({
        type: 'text',
        delta: `Added ${qty}× ${added.data.items.find((i: any) => i.dishId === dishIdMatch[1].toUpperCase())?.name ?? dishIdMatch[1].toUpperCase()}. Total ₹${preview.data.total}, ETA ${preview.data.etaMinutes} min. Reply "yes" to confirm.`,
      });
    }
    return;
  }

  if (!hasFoodSignal(message)) {
    emit({ type: 'text', delta: 'What cuisine or dish are you in the mood for, and do you have a budget or delivery time limit?' });
    return;
  }

  const cuisine = parseCuisine(message);
  const maxPrice = parseNumberAfter(lower, /(?:under|below|less than|within|max)\s*₹?\s*(\d+)/);
  const maxEta = parseNumberAfter(lower, /(?:in|under|within)\s*(\d+)\s*(?:min|mins|minutes)/);
  const minSpice = /\b(very spicy|extra spicy|fiery)\b/.test(lower) ? 4 : /\b(spicy|hot)\b/.test(lower) ? 3 : undefined;
  const vegOnly = /\b(veg|vegetarian)\b/.test(lower) && !/\bnon[\s-]?veg\b/.test(lower);
  const fromMatch = message.match(/\bfrom\s+([A-Za-z0-9 ]+?)(?:\s+in\s+|\s+under\s+|[.,!?]|$)/i);
  const query = fromMatch ? fromMatch[1].trim() : undefined;

  const searchArgs: Record<string, unknown> = {
    ...(cuisine ? { cuisine } : {}),
    ...(query ? { query } : {}),
    ...(vegOnly ? { vegOnly: true } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(maxEta ? { maxEta } : {}),
    ...(minSpice ? { minSpice } : {}),
    sortBy: maxEta ? 'eta' : 'rating',
    limit: 5,
  };

  const restaurants = await runTool('search_restaurants', searchArgs);
  if (restaurants.isError) {
    emit({ type: 'text', delta: `Search failed (${restaurants.data?.error}).` });
    return;
  }

  if (!Array.isArray(restaurants.data) || restaurants.data.length === 0) {
    if (query) {
      emit({
        type: 'text',
        delta: `I could not find an open restaurant matching "${query}" with safe dishes for your profile in your city. Would you like me to suggest another open restaurant?`,
      });
      return;
    }
    // Offer alternative cuisine when constraints yield no match (e.g., veg soy-free Chinese)
    const fallback = await runTool('search_restaurants', {
      ...(vegOnly ? { vegOnly: true } : {}),
      ...(maxPrice ? { maxPrice } : {}),
      ...(maxEta ? { maxEta } : {}),
      ...(minSpice ? { minSpice } : {}),
      limit: 3,
    });
    const altCuisines = Array.isArray(fallback.data)
      ? [...new Set(fallback.data.map((r: any) => r.cuisine))].slice(0, 3)
      : [];
    const altNote = altCuisines.length
      ? ` Open safe alternatives in your city include ${altCuisines.join(', ')}. Would you like to try one of those?`
      : ' Try loosening the price or delivery time filter.';
    emit({
      type: 'text',
      delta: `No open ${cuisine ? `${cuisine} ` : ''}restaurant in your city matches your dietary and allergen rules with those filters.${altNote}`,
    });
    return;
  }

  const chosen = restaurants.data[0];
  const menu = await runTool('get_menu', {
    restaurantId: chosen.id,
    ...(vegOnly ? { vegOnly: true } : {}),
    ...(maxPrice ? { maxPrice } : {}),
    ...(maxEta ? { maxEta } : {}),
    ...(minSpice ? { minSpice } : {}),
  });

  if (menu.isError || !Array.isArray(menu.data) || menu.data.length === 0) {
    emit({ type: 'text', delta: `I found ${chosen.name}, but no safe dishes matched all of your filters.` });
    return;
  }

  const dish = menu.data[0];
  const qty = parseQty(message) ?? 1;

  // Check if cart currently holds a different restaurant
  const existingCart = await runTool('view_cart');
  if (existingCart.data?.restaurantId && existingCart.data.restaurantId !== chosen.id && existingCart.data.items?.length) {
    emit({ type: 'cart', cart: existingCart.data as CartView });
    emit({
      type: 'text',
      delta: `Your cart already has items from ${existingCart.data.restaurantName}. Say "clear cart" if you want to switch to ${chosen.name} (${dish.name}, ₹${dish.price}).`,
    });
    return;
  }

  const added = await runTool('add_to_cart', { dishId: dish.id, qty });
  if (added.isError) {
    emit({ type: 'text', delta: `I could not add ${dish.name} (${added.data?.error}).` });
    return;
  }
  emit({ type: 'cart', cart: added.data as CartView });

  const preview = await runTool('preview_order', {
    ...(maxPrice ? { maxTotal: maxPrice * qty } : {}),
    ...(maxEta ? { maxEta } : {}),
  });

  if (preview.isError) {
    emit({ type: 'preview', preview: null });
    emit({
      type: 'text',
      delta: `I added ${qty}× ${dish.name} from ${chosen.name}, but the order preview was blocked (${preview.data?.error}).`,
    });
    return;
  }

  emit({ type: 'preview', preview: preview.data as OrderPreview });
  const budgetNote = preview.data.warnings?.includes('over_default_budget')
    ? ' Note: this is above your default profile budget.'
    : '';
  const highNote = preview.data.highValue
    ? ' This is above ₹2,000, so it will require a second confirmation.'
    : '';

  emit({
    type: 'text',
    delta: `I added ${qty}× ${dish.name} from ${chosen.name} (${chosen.cuisine}, rated ${chosen.rating}). Total is ₹${preview.data.total} with ETA ${preview.data.etaMinutes} min to ${preview.data.address}.${budgetNote}${highNote} Say "yes" to confirm, or ask to edit.`,
  });
}
