export type SearchFilters = {
  maxPrice?: number;
  maxEta?: number;
  minSpice?: number;
};

export function searchFiltersForPrompt(prompt: string): SearchFilters {
  const lower = prompt.toLowerCase();
  const filters: SearchFilters = {};
  const price = lower.match(/\bunder\s*₹?\s*(\d+)/);
  const eta = lower.match(/\bin\s*(\d+)\s*minutes?\b/);
  if (price) filters.maxPrice = Number(price[1]);
  if (eta) filters.maxEta = Number(eta[1]);
  if (/\b(?:very\s+spicy|hot)\b/.test(lower)) filters.minSpice = 4;
  else if (/\bspicy\b/.test(lower)) filters.minSpice = 3;
  return filters;
}
