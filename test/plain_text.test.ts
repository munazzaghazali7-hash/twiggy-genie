import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPlainTextReply } from '../web/src/lib/plainText.ts';

test('converts restaurant and dish table rows into grouped plain lines', () => {
  const result = formatPlainTextReply(
    '| Restaurant | Cuisine | ETA | Dish | Price | Spice |\n| --- | --- | ---: | --- | ---: | ---: |\n| Saffron House | Indian | 24 min | Paneer Tikka | ₹240 | 3/5 |\n| Saffron House | Indian | 24 min | Dal Fry | ₹180 | 2/5 |\n| Wok Garden | Chinese | 31 min | Chili Tofu | ₹220 | 4/5 |',
  );
  assert.equal(result, 'Saffron House · Indian · ETA 24 min\nPaneer Tikka · ₹240 · spice 3/5\nDal Fry · ₹180 · spice 2/5\nWok Garden · Chinese · ETA 31 min\nChili Tofu · ₹220 · spice 4/5');
});

test('limits plain text replies to nine lines', () => {
  assert.equal(formatPlainTextReply('one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\nnine\nten'), 'one\ntwo\nthree\nfour\nfive\nsix\nseven\neight\nnine');
});

test('does not emit dishes from a table without restaurant context', () => {
  const result = formatPlainTextReply('| Name | Price | Spice |\n| --- | ---: | ---: |\n| Paneer Tikka | ₹240 | 3/5 |');
  assert.equal(result, '');
});

test('drops a trailing orphaned restaurant header cut off by the nine-line limit', () => {
  const input = [
    'Spicy options under ₹350:',
    'Chaat Hub 1 · South Indian · ETA 37 min',
    'Mysore Masala Dosa · ₹343 · spice 4/5',
    'Mysore Masala Dosa (Special) · ₹343 · spice 5/5',
    'Masala Dosa (Combo) · ₹343 · spice 3/5',
    'Sweet Corner 85 · South Indian · ETA 17 min',
    'Mysore Masala Dosa (Regular) · ₹272 · spice 4/5',
    'Mysore Masala Dosa (Special) · ₹341 · spice 4/5',
    'Tadka Cafe 73 · North Indian · ETA 27 min',
    'Kadai Paneer (Regular) · ₹272 · spice 4/5',
  ].join('\n');
  const result = formatPlainTextReply(input);
  assert.equal(result.includes('Tadka Cafe 73'), false);
  assert.equal(result.split('\n').length, 8);
});
