import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSpokenRestrictions } from '../web/src/lib/spokenRestrictions.ts';

test('maps common allergen wording to supported restrictions', () => {
  assert.deepEqual(parseSpokenRestrictions('No peanuts, nuts, or milk please.'), {
    excludeAllergens: ['dairy', 'peanut', 'tree_nut'],
  });
});

test('returns a clarification for allergen wording with no supported mapping', () => {
  assert.deepEqual(parseSpokenRestrictions('I am allergic to sesame.'), {
    clarification: 'sesame',
  });
  assert.deepEqual(parseSpokenRestrictions('No sesame, please.'), { clarification: 'sesame' });
});

test('parses diets while retaining the explicit spoken restriction', () => {
  assert.deepEqual(parseSpokenRestrictions('I want Jain food.'), { diet: 'jain' });
});
