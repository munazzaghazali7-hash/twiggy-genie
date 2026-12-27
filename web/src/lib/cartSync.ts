import type { CartView, OrderPreview } from './types';

export type CartQuantityChange = {
  dishId: string;
  name: string;
  oldQty: number;
  newQty: number;
};

export function isConfirmationOnly(message: string): boolean {
  return /^(?:yes|yeah|yep|confirm|confirmed|go ahead|do it)(?:[.! ]*)$/i.test(message.trim());
}

export function diffCartItems(previous: CartView | null | undefined, live: CartView | null | undefined): CartQuantityChange[] {
  const oldItems = new Map((previous?.items ?? []).map(item => [item.dishId, item]));
  const newItems = new Map((live?.items ?? []).map(item => [item.dishId, item]));
  const ids = new Set([...oldItems.keys(), ...newItems.keys()]);
  const changes: CartQuantityChange[] = [];
  for (const dishId of ids) {
    const oldItem = oldItems.get(dishId);
    const newItem = newItems.get(dishId);
    const oldQty = oldItem?.qty ?? 0;
    const newQty = newItem?.qty ?? 0;
    if (oldQty !== newQty) changes.push({ dishId, name: newItem?.name ?? oldItem?.name ?? dishId, oldQty, newQty });
  }
  return changes;
}

export function cartChoicePrompt(previous: CartView | null | undefined, live: CartView | null | undefined, message: string) {
  const asksToContinue = isConfirmationOnly(message) || /\bpreview\b/i.test(message);
  const change = asksToContinue ? diffCartItems(previous, live)[0] : undefined;
  return change && live ? {
    change,
    total: live.total,
    text: `You changed ${change.name} from ${change.oldQty} to ${change.newQty} in the cart. Use the new cart (₹${live.total}), or go back to ${change.oldQty}?`,
    buttons: ['Use new cart', `Keep ${change.oldQty}`],
  } : null;
}

type ToolResponse = { isError: boolean; data: any };
type CartTool = (name: string, args: Record<string, unknown>) => Promise<ToolResponse>;

export async function resolveCartChoice(
  choice: 'use_new' | 'keep_old',
  change: CartQuantityChange,
  liveCart: CartView,
  callTool: CartTool,
): Promise<{ cart: CartView; preview: OrderPreview | null; error?: string }> {
  let chosenCart = liveCart;
  if (choice === 'keep_old') {
    const update = await callTool('update_cart_item', { dishId: change.dishId, qty: change.oldQty });
    if (update.isError) return { cart: liveCart, preview: null, error: String(update.data?.error ?? 'cart_update_failed') };
    chosenCart = update.data as CartView;
  }
  const preview = await callTool('preview_order', {});
  if (preview.isError) return { cart: chosenCart, preview: null, error: String(preview.data?.error ?? 'preview_failed') };
  return { cart: preview.data as CartView, preview: preview.data as OrderPreview };
}
