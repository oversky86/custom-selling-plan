import type {ActionFunctionArgs} from 'react-router';
import {authenticate} from '../shopify.server';
import {syncSharingVariant,renameSharingDeposit} from '../utils/sharing-plans.server';
export const action = async ({request}:ActionFunctionArgs) => {
 const {admin}=await authenticate.admin(request);
 const body=await request.json();
 try {
  if(body.action==='list') {
   const response=await admin.graphql(`query SharingList($after:String){shop{currencyCode} products(first:2,query:"handle:custom-oil-portrait OR handle:custom-oil-painting"){nodes{id title variants(first:100,after:$after){nodes{id title price metafield(namespace:"viewbrush",key:"sharing_plans"){value}} pageInfo{hasNextPage endCursor}}}}}`,{variables:{after:body.after||null}});
   const result:any=await response.json();if(result.errors)throw new Error(result.errors.map((e:{message:string})=>e.message).join('; '));
   return Response.json(result.data);
  }
  if(body.action==='renameDeposit') return Response.json(await renameSharingDeposit(admin,body.variantId));
  if(body.action!=='sync')return Response.json({error:'Unknown action'},{status:400});
  return Response.json(await syncSharingVariant(admin,body.variantId,body.apply===true));
 } catch(error) {return Response.json({error:error instanceof Error?error.message:'Could not sync sharing plans'},{status:422});}
};
