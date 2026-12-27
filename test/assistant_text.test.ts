import test from 'node:test';
import assert from 'node:assert/strict';
import { splitAssistantText } from '../web/src/lib/assistantText.ts';

test('splits restaurant replies while preserving unmatched and unfinished lines', () => {
  const sample = [
    'Annapoorna Traditional South Indian Kitchen and Family Restaurant · Indian · ETA 24 min',
    'Slow-roasted paneer with seasonal vegetables and house-made makhani sauce · ₹240 · spice 3/5',
    'Second Garden Kitchen · Chinese · ETA 31 min',
    'Chili tofu · ₹220 · spice 4/5',
    'Third Restaurant · Thai · ETA 28 min',
    'Basil noodles · ₹190 · spice 2/5',
    'This sentence does not match either format.',
    'Fourth restaurant in progress · Mexican · ETA',
  ].join('\n');

  assert.deepEqual(splitAssistantText(sample, true), [
    { type: 'restaurant', name: 'Annapoorna Traditional South Indian Kitchen and Family Restaurant', cuisine: 'Indian', eta: '24', raw: 'Annapoorna Traditional South Indian Kitchen and Family Restaurant · Indian · ETA 24 min\n' },
    { type: 'dish', name: 'Slow-roasted paneer with seasonal vegetables and house-made makhani sauce', price: '240', spice: '3', raw: 'Slow-roasted paneer with seasonal vegetables and house-made makhani sauce · ₹240 · spice 3/5\n' },
    { type: 'restaurant', name: 'Second Garden Kitchen', cuisine: 'Chinese', eta: '31', raw: 'Second Garden Kitchen · Chinese · ETA 31 min\n' },
    { type: 'dish', name: 'Chili tofu', price: '220', spice: '4', raw: 'Chili tofu · ₹220 · spice 4/5\n' },
    { type: 'restaurant', name: 'Third Restaurant', cuisine: 'Thai', eta: '28', raw: 'Third Restaurant · Thai · ETA 28 min\n' },
    { type: 'dish', name: 'Basil noodles', price: '190', spice: '2', raw: 'Basil noodles · ₹190 · spice 2/5\n' },
    { type: 'text', text: 'This sentence does not match either format.\n' },
    { type: 'text', text: 'Fourth restaurant in progress · Mexican · ETA' },
  ]);
});
