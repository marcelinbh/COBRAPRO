import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { sessionScope51 } from '../services/obrigacoes51Rpc';
import { request74, executeInput74, checkInput74, pageInput74, detailInput74 } from '../../shared/vendasFinanceiro73';
import { capacidadeVendas74, cotarVendas74, executarVendas74, conferirVendas74, listarVendas74, detalheVendas74 } from '../services/vendasFinanceiro73Rpc';
async function client74(){const c=await getSupabaseClientAsync();if(!c)throw new TRPCError({code:'PRECONDITION_FAILED',message:'Financeiro de Vendas indisponível; sem fallback.'});return c;}
function context74(ctx:{user:{id:number};req:{headers:{cookie?:string}}}){return {owner:ctx.user.id,sessionScope:sessionScope51(ctx.user.id,ctx.req.headers.cookie)};}
export const vendasFinanceiro73Router=router({
 sessao:protectedProcedure.query(({ctx})=>context74(ctx)),
 capacidade:protectedProcedure.query(async({ctx})=>{context74(ctx);return capacidadeVendas74(await client74());}),
 cotar:protectedProcedure.input(request74).query(async({ctx,input})=>cotarVendas74(await client74(),context74(ctx),input)),
 executar:protectedProcedure.input(executeInput74).mutation(async({ctx,input})=>executarVendas74(await client74(),context74(ctx),input)),
 conferir:protectedProcedure.input(checkInput74).query(async({ctx,input})=>conferirVendas74(await client74(),context74(ctx),input)),
 listar:protectedProcedure.input(pageInput74).query(async({ctx,input})=>listarVendas74(await client74(),context74(ctx),input)),
 detalhe:protectedProcedure.input(detailInput74).query(async({ctx,input})=>detalheVendas74(await client74(),context74(ctx),input)),
});
