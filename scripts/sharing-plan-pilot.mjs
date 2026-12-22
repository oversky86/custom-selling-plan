// Pure preview: generates an isolated test-group request, never calls Shopify.
export function previewPlans({variantId, cents, currency}) {
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) throw new Error('A single valid variant ID is required');
  if (currency !== 'USD') throw new Error('Pilot supports USD only');
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > 100000000) throw new Error('Invalid price in cents');
  const full = Math.round(cents * 95 / 100);
  const rows = [[false,100,full],[true,100,Math.max(0,full-1000)],[false,40,cents],[true,40,Math.max(0,cents-1000)]];
  const expected = rows.map(([sharing,percentage,total]) => ({sharing,percentage,total,due:Math.round(total*percentage/100),balance:total-Math.round(total*percentage/100)}));
  return {expected,variables:{input:{name:'TEST artwork sharing pilot',merchantCode:`sharing-pilot-${variantId.split('/').at(-1)}`,options:['Test payment and sharing'],sellingPlansToCreate:expected.map(row=>({name:`TEST ${row.percentage===100?'Full payment':'40% deposit'} / sharing ${row.sharing?'yes':'no'}`,options:[`${row.percentage}-${row.sharing?'yes':'no'}`],category:'PRE_ORDER',billingPolicy:{fixed:{checkoutCharge:{type:'PERCENTAGE',value:{percentage:row.percentage}},remainingBalanceChargeTrigger:row.percentage===100?'NO_REMAINING_BALANCE':'ON_FULFILLMENT'}},deliveryPolicy:{fixed:{fulfillmentTrigger:'ASAP'}},inventoryPolicy:{reserve:'ON_SALE'},pricingPolicies:[{fixed:{adjustmentType:'PRICE',adjustmentValue:{fixedValue:(row.total/100).toFixed(2)}}}]}))},resources:{productVariantIds:[variantId]}}};
}
