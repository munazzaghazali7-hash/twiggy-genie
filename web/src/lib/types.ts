export type Diet = 'veg' | 'jain' | 'eggetarian' | 'nonveg';

export type UserProfile = {
  id: string;
  email: string | null;
  diet: Diet;
  allergens: string[];
  city: string;
  address: string;
  lat: number;
  lng: number;
  budget: number | null;
};

export type CartItem = {
  dishId: string;
  name: string;
  qty: number;
  price: number;
};

export type CartView = {
  restaurantId?: string;
  restaurantName?: string;
  etaMinutes?: number;
  items: CartItem[];
  total: number;
  errors: string[];
  warnings: string[];
  highValue: boolean;
};

export type OrderPreview = CartView & {
  confirmationId: string;
  expiresAt: string;
  address: string;
};

export type OrderRecord = {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  total: number;
  address: string;
  etaMinutes: number;
  status: 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';
  placedAt: string;
  cancelledAt: string | null;
};

export type ToolTrace = {
  tool: string;
  args: Record<string, unknown>;
  summary: string;
  isError?: boolean;
};

export type RecentDishOption = {
  restaurantId: string;
  restaurantName: string;
  dishId: string;
  name: string;
  price: number;
  spiceLevel?: number;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  traces?: ToolTrace[];
  preview?: OrderPreview | null;
  order?: OrderRecord | null;
  mode?: 'llm' | 'local';
  cartChoice?: { dishId: string; name: string; oldQty: number; newQty: number } | null;
};
