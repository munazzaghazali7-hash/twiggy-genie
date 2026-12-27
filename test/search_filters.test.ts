import test from 'node:test';
import assert from 'node:assert/strict';
import { searchFiltersForPrompt } from '../eval/searchFilters.ts';

test('maps spicy budget and delivery limits to search filters only', () => {
  assert.deepEqual(searchFiltersForPrompt('Something spicy under ₹350 in 45 minutes'), {
    maxPrice: 350,
    maxEta: 45,
    minSpice: 3,
  });
});

test('uses spice level four for very spicy or hot requests', () => {
  assert.deepEqual(searchFiltersForPrompt('Find very spicy food in 30 minutes'), { maxEta: 30, minSpice: 4 });
  assert.deepEqual(searchFiltersForPrompt('Find something hot'), { minSpice: 4 });
});
