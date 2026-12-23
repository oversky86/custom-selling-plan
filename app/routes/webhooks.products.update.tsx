import type {ActionFunctionArgs} from 'react-router';
import {authenticate} from '../shopify.server';
import {syncSharingVariant} from '../utils/sharing-plans.server';
export const action=async({request}:ActionFunctionArgs)=>{
 const {admin,payload}=await authenticate.webhook(request);
 if(!admin)return new Response('Admin session unavailable',{status:503});
 const product=payload as {admin_graphql_api_id?:string;handle?:string};
 if(!['custom-oil-portrait','custom-oil-painting'].includes(product.handle||''))return new Response();
 const started=Date.now();let after:string|null=null;
 try{do{
  const r=await admin.graphql(`query ChangedPrices($id:ID!,$after:String){product(id:$id){variants(first:100,after:$after){nodes{id price metafield(namespace:"viewbrush",key:"sharing_plans"){value}} pageInfo{endCursor hasNextPage}}}}`,{variables:{id:product.admin_graphql_api_id,after}});
  const d:any=await r.json();if(d.errors)throw new Error('Could not load updated prices');
  const page=d.data.product?.variants;if(!page)return new Response();
  for(const variant of page.nodes){
   const raw=variant.metafield?.value;if(!raw)continue; // Initial provisioning is explicit in admin.
   const map=JSON.parse(raw);const cents=Math.round(Number(variant.price)*100);
   if(map.baseCents===cents)continue;
   if(cents<1100)continue; // Storefront disables offer when base price no longer matches.
   if(Date.now()-started>15000)return new Response('Continue remaining prices on retry',{status:503});
   await syncSharingVariant(admin,variant.id,true);
  }
  after=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null;
 }while(after);return new Response();}catch(error){console.error('[sharing price sync]',error);return new Response('Price sync incomplete; retry or run admin sync',{status:503});}
};
