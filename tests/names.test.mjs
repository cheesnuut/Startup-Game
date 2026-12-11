// node --test tests/: rude Hall of Fame names are refused, normal names are not.
import test from 'node:test';
import assert from 'node:assert';
import { isBlockedName } from '../worker/names.js';

test('rude names are blocked, including look-alike spellings', () => {
  for (const n of ['shit happens', 'SH1T Inc', 'B@stard Labs', 'Big B!tch Energy']) assert.ok(isBlockedName(n), n);
});

test('ordinary names still get through', () => {
  for (const n of ['Chesa', 'Grandma Coders', 'Bulby Inc', 'Grape Juice Co', 'Swank Studio', 'Classic Assets', 'Dickens & Co', 'Nazir', 'Hancock Labs']) assert.ok(!isBlockedName(n), n);
});
