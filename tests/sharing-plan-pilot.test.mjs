import test from 'node:test';
import assert from 'node:assert/strict';
import {previewPlans} from '../scripts/sharing-plan-pilot.mjs';
const args={variantId:'gid://shopify/ProductVariant/1',cents:30999,currency:'USD'};
test('four business combinations use the agreed rounding and balances',()=>{
 const p=previewPlans(args);
 assert.deepEqual(p.expected.map(r=>[r.total,r.due,r.balance]),[[29449,29449,0],[28449,28449,0],[30999,12400,18599],[29999,12000,17999]]);
 assert.deepEqual(p.variables.resources,{productVariantIds:[args.variantId]});
 assert.equal(p.variables.input.sellingPlansToCreate.length,4);
});
test('small prices clamp at zero and odd-cent totals reconcile',()=>{
 for(const cents of [1,999,1000,1001,1099,31001]) for(const r of previewPlans({...args,cents}).expected){assert.ok(r.total>=0);assert.equal(r.due+r.balance,r.total);assert.ok(Number.isInteger(r.due));}
});
test('reject ambiguous currency, invalid prices and product-wide identifiers',()=>{
 for(const override of [{currency:'EUR'},{cents:NaN},{cents:-1},{cents:1.5},{variantId:'gid://shopify/Product/1'}]) assert.throws(()=>previewPlans({...args,...override}));
});
