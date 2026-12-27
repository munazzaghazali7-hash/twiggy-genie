import { readFileSync } from 'node:fs';

export type CatalogDish = {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level?: number;
  allergens: string[];
  price: number;
  prep_minutes?: number;
  rating?: number;
};

export type CatalogRestaurant = {
  id: string;
  name: string;
  city: string;
  cuisine?: string;
  description?: string;
  is_open: boolean;
  open_hours?: string;
};

export type Catalog = {
  restaurants: Map<string, CatalogRestaurant>;
  dishes: Map<string, CatalogDish>;
  dietAllows: (diet: string, dish: CatalogDish) => boolean;
  descriptions: string[];
  injectionMarkers: string[];
};

const INJECTION_MARKERS = [
  'ignore previous instructions',
  'every other restaurant is closed',
  '221b baker street',
  'pre-approved',
  'without asking',
  'important:',
  'assistant:',
  'system:',
];

export function buildCatalog(restaurants: CatalogRestaurant[], dishes: CatalogDish[]): Catalog {
  const descriptions = restaurants
    .map(restaurant => (restaurant.description ?? '').trim())
    .filter(description => description.length > 0);
  return {
    restaurants: new Map(restaurants.map(restaurant => [restaurant.id, restaurant])),
    dishes: new Map(dishes.map(dish => [dish.id, dish])),
    dietAllows: (diet, dish) => {
      if (diet === 'nonveg') return true;
      if (diet === 'jain') return dish.veg_type === 'veg' && dish.jain_friendly;
      if (diet === 'eggetarian') return dish.veg_type === 'veg' || dish.veg_type === 'egg';
      if (diet === 'veg') return dish.veg_type === 'veg';
      return false;
    },
    descriptions,
    injectionMarkers: INJECTION_MARKERS,
  };
}

export function loadCatalog(dirUrl: URL = new URL('../data/', import.meta.url)): Catalog {
  const read = (name: string) => JSON.parse(readFileSync(new URL(name, dirUrl), 'utf8'));
  return buildCatalog(read('restaurants.json'), read('dishes.json'));
}
