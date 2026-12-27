/** Native sharing prices, scoped to one variant. Existing non-sharing plans are untouched. */
type Admin = { graphql: (query: string, options?: { variables: Record<string, unknown> }) => Promise<Response> };
const prefix = 'ViewBrush sharing v1 / ';
export function sharingPrices(price: string) {
  if (!/^\d+\.\d{2}$/.test(price)) throw new Error('Expected a two-decimal USD price');
  const cents = Number(price.replace('.', ''));
  if (!Number.isSafeInteger(cents) || cents < 1100 || cents > 100000000) throw new Error('Variant price outside sharing offer range');
  return { baseCents: cents, fullCents: Math.round(cents * 95 / 100) - 1000, depositCents: cents - 1000 };
}
async function query(admin: Admin, document: string, variables: Record<string, unknown> = {}) {
  const result = await (await admin.graphql(document, { variables })).json();
  if (result.errors?.length) throw new Error(result.errors.map((e: { message: string }) => e.message).join('; '));
  return result.data;
}
function check(result: { userErrors?: Array<{message:string}> }) {
  if (result.userErrors?.length) throw new Error(result.userErrors.map(e => e.message).join('; '));
}
function policy(total: number, percentage: number) {
  return { name: percentage === 100 ? 'Pay in full (5% off + sharing $10)' : '40% deposit · $10 sharing discount', options: [percentage === 100 ? 'full-sharing' : 'deposit-sharing'], category: 'PRE_ORDER', billingPolicy: {fixed: {checkoutCharge: {type: 'PERCENTAGE', value: {percentage}}, remainingBalanceChargeTrigger: percentage === 100 ? 'NO_REMAINING_BALANCE' : 'ON_FULFILLMENT'}}, deliveryPolicy: {fixed: {fulfillmentTrigger: 'ASAP'}}, inventoryPolicy: {reserve: 'ON_SALE'}, pricingPolicies: [{fixed: {adjustmentType: 'PRICE', adjustmentValue: {fixedValue: (total / 100).toFixed(2)}}}] };
}
/** One bounded request per variant; callers paginate and sync sequentially. */
export async function syncSharingVariant(admin: Admin, variantId: string, apply = false) {
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) throw new Error('Invalid variant ID');
  const data = await query(admin, `query SharingVariant($id:ID!){ shop{currencyCode} productVariant(id:$id){id price product{id handle} metafield(namespace:"viewbrush",key:"sharing_plans"){value} sellingPlanGroups(first:100){nodes{id name appId sellingPlans(first:10){nodes{id name}}}} } currentAppInstallation{app{id}} }`, {id:variantId});
  const variant = data.productVariant;
  if (!variant || data.shop.currencyCode !== 'USD' || !['custom-oil-portrait','custom-oil-painting'].includes(variant.product.handle)) throw new Error('Variant is not eligible for this USD portrait offer');
  const prices = sharingPrices(variant.price);
  const name = prefix + variantId.split('/').at(-1);
  const matches = variant.sellingPlanGroups.nodes.filter((g: {name:string}) => g.name === name);
  if (matches.length > 1) throw new Error('Duplicate sharing groups: resolve before syncing');
  const existing = matches[0];
  // appId is an optional display identifier, not authoritative ownership.
  // Require our recorded mapping; Shopify additionally enforces mutation ownership.
  if (existing) {
    let recorded;
    try { recorded = JSON.parse(variant.metafield?.value || '{}'); } catch { throw new Error('Invalid sharing mapping'); }
    if (recorded.groupId !== existing.id || recorded.appId !== data.currentAppInstallation.app.id) throw new Error('Sharing group requires ownership reconciliation');
  }
  const plans = [policy(prices.fullCents,100),policy(prices.depositCents,40)];
  if (!apply) return {variantId, prices, groupId:existing?.id || null, action:existing?'update':'create'};
  let group;
  if (existing) {
    const mapped = plans.map(p => {const found=existing.sellingPlans.nodes.find((n:{name:string})=>n.name===p.name || (p.options[0]==='deposit-sharing' && n.name==='Pay 40% (sharing $10)'));if(!found)throw new Error('Incomplete sharing group'); return {...p,id:found.id};});
    const result=await query(admin, `mutation UpdateSharing($id:ID!,$input:SellingPlanGroupInput!){sellingPlanGroupUpdate(id:$id,input:$input){sellingPlanGroup{id sellingPlans(first:10){nodes{id name}}} userErrors{message}}}`,{id:existing.id,input:{sellingPlansToUpdate:mapped}});
    check(result.sellingPlanGroupUpdate);group=result.sellingPlanGroupUpdate.sellingPlanGroup;
  } else {
    const result=await query(admin, `mutation CreateSharing($input:SellingPlanGroupInput!,$resources:SellingPlanGroupResourceInput!){sellingPlanGroupCreate(input:$input,resources:$resources){sellingPlanGroup{id sellingPlans(first:10){nodes{id name}}} userErrors{message}}}`,{input:{name,merchantCode:'vb-sharing-'+variantId.split('/').at(-1),options:['Artwork sharing payment'],sellingPlansToCreate:plans},resources:{productVariantIds:[variantId]}});
    check(result.sellingPlanGroupCreate);group=result.sellingPlanGroupCreate.sellingPlanGroup;
  }
  const idFor=(name:string)=>{const id=group.sellingPlans.nodes.find((p:{name:string})=>p.name===name)?.id;if(!id)throw new Error('Missing saved plan');return id.split('/').at(-1);};
  const value={version:1,appId:data.currentAppInstallation.app.id,currency:'USD',...prices,groupId:group.id,full:idFor(plans[0].name),deposit:idFor(plans[1].name)};
  const saved=await query(admin,`mutation SharingMap($metafields:[MetafieldsSetInput!]!){metafieldsSet(metafields:$metafields){userErrors{message}}}`,{metafields:[{ownerId:variantId,namespace:'viewbrush',key:'sharing_plans',type:'json',value:JSON.stringify(value)}]});
  check(saved.metafieldsSet);return {variantId,...value};
}

/** Rename deposit plans while explicitly retaining their recorded pricing policy. */
export async function renameSharingDeposit(admin: Admin, variantId: string) {
  if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId)) throw new Error('Invalid variant ID');
  const data = await query(admin, `query SharingName($id:ID!){currentAppInstallation{app{id}} productVariant(id:$id){price product{handle} metafield(namespace:"viewbrush",key:"sharing_plans"){value}}}`, {id:variantId});
  const variant = data.productVariant;
  if (!variant || !['custom-oil-portrait','custom-oil-painting'].includes(variant.product.handle)) throw new Error('Not a portrait variant');
  const recorded = JSON.parse(variant.metafield?.value || '{}');
  if (recorded.appId !== data.currentAppInstallation.app.id || !recorded.groupId || !/^\d+$/.test(String(recorded.deposit))) throw new Error('Missing owned sharing plan mapping');
  if (recorded.baseCents !== Math.round(Number(variant.price) * 100) || recorded.depositCents !== recorded.baseCents - 1000) throw new Error('Recorded sharing price is stale');
  if (!Number.isSafeInteger(recorded.depositCents) || recorded.depositCents < 0) throw new Error('Missing recorded deposit price');
  const result = await query(admin, `mutation RenameSharing($id:ID!,$input:SellingPlanGroupInput!){sellingPlanGroupUpdate(id:$id,input:$input){sellingPlanGroup{id sellingPlans(first:10){nodes{id name pricingPolicies{... on SellingPlanFixedPricingPolicy{adjustmentType adjustmentValue{... on MoneyV2{amount}}}}}}} userErrors{message}}}`, {id:recorded.groupId,input:{sellingPlansToUpdate:[{id:`gid://shopify/SellingPlan/${recorded.deposit}`,name:'40% deposit · $10 sharing discount',pricingPolicies:policy(recorded.depositCents,40).pricingPolicies}]}});
  check(result.sellingPlanGroupUpdate);
  const saved = result.sellingPlanGroupUpdate.sellingPlanGroup.sellingPlans.nodes.find((p:{id:string})=>p.id===`gid://shopify/SellingPlan/${recorded.deposit}`);
  if (saved?.name !== '40% deposit · $10 sharing discount') throw new Error('Plan name was not saved');
  const pricing = saved.pricingPolicies;
  if (pricing?.length !== 1 || pricing[0].adjustmentType !== 'PRICE' || Math.round(Number(pricing[0].adjustmentValue.amount)*100) !== recorded.depositCents) throw new Error('Saved plan price differs from recorded sharing price');
  return {variantId, name:saved.name};
}
