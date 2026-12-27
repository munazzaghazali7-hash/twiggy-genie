import {
  ambiguousCartQuestion,
  matchCartItems,
  pickSwapCandidate,
  resolveDiscussedCartItem,
  type CartEditIntent,
  type SwapCandidateDish,
} from './agentControls.ts';
import { formatAuthoritativePreview } from './replyGuard.ts';
import type { CartItem, CartView, RecentDishOption } from './types.ts';

type ToolResult = { isError: boolean; data: any };

export type CartEditTools = {
  runTool: (name: string, args?: Record<string, unknown>) => Promise<ToolResult>;
  emit: (event: Record<string, unknown>) => void;
  messages?: Array<{ role: string; content: string }>;
  recentDishes?: RecentDishOption[];
};

function itemsQuestion(items: CartItem[]): string {
  if (!items.length) return 'Which dish would you like to change?';
  if (items.length === 1) return `Which dish do you mean: ${items[0].name}?`;
  return ambiguousCartQuestion(items);
}

async function previewWithPrompt(
  tools: CartEditTools,
  prefix?: string,
): Promise<void> {
  const preview = await tools.runTool('preview_order');
  if (preview.isError) {
    tools.emit({ type: 'preview', preview: null });
    tools.emit({
      type: 'text',
      delta: `${prefix ? `${prefix}\n` : ''}I could not preview the order (${preview.data?.error ?? 'error'}).`,
    });
    return;
  }
  tools.emit({ type: 'preview', preview: preview.data });
  tools.emit({ type: 'cart', cart: preview.data as CartView });
  const authoritative = formatAuthoritativePreview(preview.data);
  const delta = prefix ? `${prefix}\n${authoritative}` : authoritative;
  tools.emit({ type: 'text', delta });
}

async function clearCart(tools: CartEditTools): Promise<void> {
  const cart = await tools.runTool('view_cart');
  tools.emit({ type: 'cart', cart: cart.data as CartView });
  if (!cart.data?.items?.length) {
    tools.emit({ type: 'text', delta: 'Your cart is already empty. What would you like to order?' });
    return;
  }
  for (const item of cart.data.items as CartItem[]) {
    await tools.runTool('update_cart_item', { dishId: item.dishId, qty: 0 });
  }
  const empty = await tools.runTool('view_cart');
  tools.emit({ type: 'cart', cart: empty.data as CartView });
  tools.emit({ type: 'preview', preview: null });
  tools.emit({ type: 'text', delta: 'I cleared your cart.' });
}

async function removeItem(query: string, tools: CartEditTools): Promise<void> {
  const cart = await tools.runTool('view_cart');
  const view = cart.data as CartView;
  tools.emit({ type: 'cart', cart: view });
  if (!view?.items?.length) {
    tools.emit({ type: 'text', delta: 'Your cart is empty right now. Which dish would you like to add?' });
    return;
  }
  const matches = matchCartItems(query, view.items);
  if (!matches.length) {
    tools.emit({
      type: 'text',
      delta: `I could not find ${query} in your cart. ${itemsQuestion(view.items)}`,
    });
    return;
  }
  if (matches.length > 1) {
    tools.emit({ type: 'text', delta: ambiguousCartQuestion(matches) });
    return;
  }
  const target = matches[0];
  const updated = await tools.runTool('update_cart_item', { dishId: target.dishId, qty: 0 });
  if (updated.isError) {
    tools.emit({ type: 'text', delta: `Could not remove ${target.name} (${updated.data?.error ?? 'error'}).` });
    return;
  }
  tools.emit({ type: 'cart', cart: updated.data as CartView });
  tools.emit({ type: 'preview', preview: null });
  const remaining = (updated.data as CartView)?.items ?? [];
  if (!remaining.length) {
    tools.emit({ type: 'text', delta: `Removed ${target.name} from your cart. Your cart is now empty.` });
    return;
  }
  await previewWithPrompt(tools, `Removed ${target.name} from your cart.`);
}

async function setQuantity(qty: number, query: string | undefined, tools: CartEditTools): Promise<void> {
  const cart = await tools.runTool('view_cart');
  const view = cart.data as CartView;
  tools.emit({ type: 'cart', cart: view });
  if (!view?.items?.length) {
    tools.emit({ type: 'text', delta: 'Your cart is empty right now. Which dish would you like to add?' });
    return;
  }

  let target: CartItem | undefined;
  let ambiguous: CartItem[] = [];
  if (query) {
    const matches = matchCartItems(query, view.items);
    if (matches.length === 1) target = matches[0];
    else if (matches.length > 1) ambiguous = matches;
    else {
      tools.emit({
        type: 'text',
        delta: `I could not find ${query} in your cart. ${itemsQuestion(view.items)}`,
      });
      return;
    }
  } else {
    const resolved = resolveDiscussedCartItem(view.items, tools.messages ?? []);
    if (resolved.item) target = resolved.item;
    else ambiguous = resolved.ambiguous ?? view.items;
  }

  if (!target) {
    tools.emit({ type: 'text', delta: itemsQuestion(ambiguous) });
    return;
  }

  const updated = await tools.runTool('update_cart_item', { dishId: target.dishId, qty });
  if (updated.isError) {
    tools.emit({ type: 'text', delta: `Could not update ${target.name} (${updated.data?.error ?? 'error'}).` });
    return;
  }
  tools.emit({ type: 'cart', cart: updated.data as CartView });
  tools.emit({ type: 'preview', preview: null });
  await previewWithPrompt(tools, `Updated ${target.name} to ${qty}.`);
}

async function swapDish(
  query: string,
  direction: 'less_spicy' | 'spicier',
  tools: CartEditTools,
): Promise<void> {
  const cart = await tools.runTool('view_cart');
  const view = cart.data as CartView;
  tools.emit({ type: 'cart', cart: view });
  if (!view?.items?.length) {
    tools.emit({ type: 'text', delta: 'Your cart is empty right now. Which dish would you like to add?' });
    return;
  }
  const matches = matchCartItems(query, view.items);
  if (!matches.length) {
    tools.emit({
      type: 'text',
      delta: `I could not find ${query} in your cart. ${itemsQuestion(view.items)}`,
    });
    return;
  }
  if (matches.length > 1) {
    tools.emit({ type: 'text', delta: ambiguousCartQuestion(matches) });
    return;
  }
  const target = matches[0];
  const restaurantId = view.restaurantId;
  if (!restaurantId) {
    tools.emit({ type: 'text', delta: `I could not confirm the restaurant for ${target.name}. Which dish would you like instead?` });
    return;
  }

  const menuRes = await tools.runTool('get_menu', { restaurantId });
  if (menuRes.isError || !Array.isArray(menuRes.data) || !menuRes.data.length) {
    tools.emit({
      type: 'text',
      delta: `I could not load the menu for ${view.restaurantName ?? 'that restaurant'} to find a swap for ${target.name}.`,
    });
    return;
  }
  const menu = menuRes.data as Array<SwapCandidateDish & { allergens?: string[] }>;
  let current: SwapCandidateDish | undefined = menu.find(d => String(d.id ?? d.dishId ?? '') === target.dishId);
  let currentSpice = typeof current?.spiceLevel === 'number' ? current.spiceLevel : undefined;
  if (currentSpice === undefined) {
    current = menu.find(d => String(d.name ?? '').toLowerCase() === target.name.toLowerCase());
    if (typeof current?.spiceLevel === 'number') currentSpice = current.spiceLevel;
  }
  if (currentSpice === undefined) {
    currentSpice = tools.recentDishes?.find(d => d.dishId === target.dishId)?.spiceLevel;
  }
  if (typeof currentSpice !== 'number') {
    tools.emit({
      type: 'text',
      delta: `I could not find the spice level for ${target.name}. Which dish would you like instead?`,
    });
    return;
  }

  const candidate = pickSwapCandidate(menu, target.dishId, target.name, currentSpice, direction);
  if (!candidate) {
    const word = direction === 'less_spicy' ? 'lower-spice' : 'spicier';
    tools.emit({
      type: 'text',
      delta: `I could not find a ${word} dish at ${view.restaurantName ?? 'that restaurant'} within your diet and allergens. Would you like a different change?`,
    });
    return;
  }
  const candidateId = String(candidate.id ?? candidate.dishId ?? '');
  const candidateName = String(candidate.name ?? candidateId);
  const existingNew = view.items.find(item => item.dishId === candidateId);
  const applied = existingNew
    ? await tools.runTool('update_cart_item', { dishId: candidateId, qty: existingNew.qty + target.qty })
    : await tools.runTool('add_to_cart', { dishId: candidateId, qty: target.qty });
  if (applied.isError) {
    tools.emit({ type: 'text', delta: `Could not swap to ${candidateName} (${applied.data?.error ?? 'error'}).` });
    return;
  }
  const removed = await tools.runTool('update_cart_item', { dishId: target.dishId, qty: 0 });
  if (removed.isError) {
    tools.emit({ type: 'cart', cart: applied.data as CartView });
    tools.emit({ type: 'preview', preview: null });
    tools.emit({
      type: 'text',
      delta: `I added ${candidateName} but could not remove ${target.name} (${removed.data?.error ?? 'error'}).`,
    });
    return;
  }
  tools.emit({ type: 'cart', cart: removed.data as CartView });
  tools.emit({ type: 'preview', preview: null });
  await previewWithPrompt(
    tools,
    `Swapped ${target.name} for ${candidateName} · spice ${candidate.spiceLevel}/5.`,
  );
}

export async function runCartEdit(intent: CartEditIntent, tools: CartEditTools): Promise<void> {
  if (intent.kind === 'clear') return clearCart(tools);
  if (intent.kind === 'remove') return removeItem(intent.query, tools);
  if (intent.kind === 'set_qty') return setQuantity(intent.qty, intent.query, tools);
  return swapDish(intent.query, intent.direction, tools);
}
