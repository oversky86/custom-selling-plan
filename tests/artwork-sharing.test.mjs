import test from 'node:test';
import assert from 'node:assert/strict';
import { cartLinesDiscountsGenerateRun as run } from '../extensions/artwork-sharing/src/index.js';
const line = (overrides = {}) => ({ id: 'gid://shopify/CartLine/1', quantity: 1, sharing: {value: 'yes'}, artwork: {value: 'https://example.com/art.webp'}, merchandise: {product: {handle: 'custom-oil-painting'}}, ...overrides });
const input = (lines, currencyCode = 'USD') => ({cart: {cost: {subtotalAmount: {currencyCode}}, lines}});
const candidate = (result) => result.operations[0].productDiscountsAdd.candidates[0];
test('both portrait handles receive USD 10 per item, including quantity two', () => {
 for (const handle of ['custom-oil-painting', 'custom-oil-portrait']) {
  const result = candidate(run(input([line({quantity: 2, merchandise: {product: {handle}}})])));
  assert.deepEqual(result.value, {fixedAmount: {amount: '10.00', appliesToEachItem: true}});
  assert.deepEqual(result.targets, [{cartLine: {id: 'gid://shopify/CartLine/1'}}]);
 }
});
test('no consent, missing art, unrelated merchandise and non-USD are excluded', () => {
 for (const overrides of [{sharing: {value: 'no'}}, {sharing: null}, {artwork: null}, {artwork: {value: ''}}, {merchandise: {product: {handle: 'other'}}}, {merchandise: {}}]) {
  assert.deepEqual(run(input([line(overrides)])), {operations: []});
 }
 assert.deepEqual(run(input([line()], 'EUR')), {operations: []});
 assert.deepEqual(run(input([line()], 'CAD')), {operations: []});
 assert.deepEqual(run(input([])), {operations: []});
});
test('mixed cart targets only consenting eligible items', () => {
 const result = candidate(run(input([line(), line({id: 'other', sharing: {value: 'no'}})])));
 assert.deepEqual(result.targets, [{cartLine: {id: 'gid://shopify/CartLine/1'}}]);
});
test('one discount candidate applies once per eligible copy across both portrait handles', () => {
 const { operations } = run(input([
  line({ id: 'dev', quantity: 2 }),
  line({ id: 'live', merchandise: { product: { handle: 'custom-oil-portrait' } } }),
  line({ id: 'private', sharing: { value: 'no' } }),
  line({ id: 'other', merchandise: { product: { handle: 'print' } } })
 ]));
 assert.equal(operations.length, 1);
 const { selectionStrategy, candidates } = operations[0].productDiscountsAdd;
 assert.equal(selectionStrategy, 'ALL');
 assert.equal(candidates.length, 1);
 assert.deepEqual(candidates[0].targets, [{ cartLine: { id: 'dev' } }, { cartLine: { id: 'live' } }]);
 assert.deepEqual(candidates[0].value, { fixedAmount: { amount: '10.00', appliesToEachItem: true } });
});
test('full payment and deposit plans do not change the sharing discount', () => {
 for (const sellingPlanAllocation of [null, {sellingPlan: {id: 'full'}}, {sellingPlan: {id: 'deposit'}}]) {
  assert.equal(candidate(run(input([line({sellingPlanAllocation})]))).value.fixedAmount.amount, '10.00');
 }
});
