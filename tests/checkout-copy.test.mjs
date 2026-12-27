import assert from 'node:assert/strict';
import {renameSharingDeposit,syncSharingVariant} from '../app/utils/sharing-plans.server.ts';
const gid='gid://shopify/SellingPlan/42',group='gid://shopify/SellingPlanGroup/10',app='gid://shopify/App/1';
const calls=[];
const admin={async graphql(q,o){calls.push(o.variables);return {async json(){return {data:q.includes('query SharingName')?{currentAppInstallation:{app:{id:app}},productVariant:{price:'259.99',product:{handle:'custom-oil-portrait'},metafield:{value:JSON.stringify({appId:app,groupId:group,deposit:'42',depositCents:24999,baseCents:25999})}}}:{sellingPlanGroupUpdate:{userErrors:[],sellingPlanGroup:{sellingPlans:{nodes:[{id:gid,name:'40% deposit · $10 sharing discount',pricingPolicies:[{adjustmentType:'PRICE',adjustmentValue:{amount:'249.99'}}]}]}}}}};}};}};
await renameSharingDeposit(admin,'gid://shopify/ProductVariant/1');
assert.equal(calls[1].input.sellingPlansToUpdate[0].id,gid);
assert.equal(calls[1].input.sellingPlansToUpdate[0].name,'40% deposit · $10 sharing discount');
assert.equal(calls[1].input.sellingPlansToUpdate[0].pricingPolicies[0].fixed.adjustmentValue.fixedValue,'249.99');
assert.equal(calls[1].input.sellingPlansToUpdate[0].billingPolicy,undefined);
assert.deepEqual(Object.keys(calls[1].input.sellingPlansToUpdate[0]).sort(),['id','name','pricingPolicies']);
await assert.rejects(()=>renameSharingDeposit(admin,'bad'));
for(const oldName of ['Pay 40% (sharing $10)','40% deposit · $10 sharing discount']){
 const responses=[{shop:{currencyCode:'USD'},currentAppInstallation:{app:{id:app}},productVariant:{id:'gid://shopify/ProductVariant/1',price:'259.99',product:{handle:'custom-oil-portrait'},metafield:{value:JSON.stringify({appId:app,groupId:group})},sellingPlanGroups:{nodes:[{id:group,name:'ViewBrush sharing v1 / 1',sellingPlans:{nodes:[{id:'gid://shopify/SellingPlan/41',name:'Pay in full (5% off + sharing $10)'},{id:gid,name:oldName}]}}]}}},{sellingPlanGroupUpdate:{userErrors:[],sellingPlanGroup:{id:group,sellingPlans:{nodes:[{id:'gid://shopify/SellingPlan/41',name:'Pay in full (5% off + sharing $10)'},{id:gid,name:'40% deposit · $10 sharing discount',pricingPolicies:[{adjustmentType:'PRICE',adjustmentValue:{amount:'249.99'}}]}]}}}},{metafieldsSet:{userErrors:[]}}];
 const mocked={async graphql(){return {async json(){return {data:responses.shift()};}};}};
 const result=await syncSharingVariant(mocked,'gid://shopify/ProductVariant/1',true);assert.equal(result.deposit,'42');assert.equal(result.depositCents,24999);
}
console.log('PASS: rename-only mutation changes no policies; old/new plan names retain IDs and prices.');
