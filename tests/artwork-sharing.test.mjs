import test from 'node:test';
import assert from 'node:assert/strict';
import { cartLinesDiscountsGenerateRun } from '../extensions/artwork-sharing/src/index.js';

function artwork(id, handle = 'custom-oil-painting') {
  return { id, merchandise: { product: { handle } }, sharing: { value: 'yes' }, artwork: { value: id + '.jpg' } };
}

function run(lines, currencyCode = 'USD') {
  return cartLinesDiscountsGenerateRun({ cart: { lines, cost: { subtotalAmount: { currencyCode } } } });
}

test('award exactly $10 per eligible copy for both portrait handles in a mixed cart', () => {
  const { operations } = run([artwork('dev'), artwork('live', 'custom-oil-portrait'),
    { ...artwork('private'), sharing: { value: 'no' } }, artwork('other', 'unrelated')]);
  assert.equal(operations.length, 1);
  const { selectionStrategy, candidates } = operations[0].productDiscountsAdd;
  assert.equal(selectionStrategy, 'ALL');
  assert.equal(candidates.length, 1);
  assert.deepEqual(candidates[0].targets, [{ cartLine: { id: 'dev' } }, { cartLine: { id: 'live' } }]);
  assert.deepEqual(candidates[0].value, { fixedAmount: { amount: '10.00', appliesToEachItem: true } });
});

test('no discount without explicit sharing consent, a painting and an eligible product', () => {
  const item = artwork('private');
  assert.deepEqual(run([{ ...item, sharing: null }, { ...item, sharing: { value: 'no' } },
    { ...item, artwork: null }, artwork('other', 'print')]), { operations: [] });
});

test('no USD sharing discount on a non-USD cart', () => {
  assert.deepEqual(run([artwork('foreign')], 'CAD'), { operations: [] });
});
