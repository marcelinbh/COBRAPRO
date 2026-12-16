import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { consulta146, diaInput146, executarInput146, lista146, listarInput146, previa146, resultado146 } from '../../shared/fechamento146';
import { consultar146, executar146, listar146, prever146 } from '../services/fechamento146';
const guarded146=protectedProcedure.use(async({ctx,next})=>{await assertDataGeneration131(ctx.req.headers);return next();});
export function autorizar146(ctx:{user:{id:number};req:{headers:Record<string,unknown>&{cookie?:string}}},input:{ownerId:number;sessionScope:string;generation:number}){
 checkSession51(ctx.user.id,sessionScope51(ctx.user.id,ctx.req.headers.cookie),input);
 if(parseGenerationHeader131(ctx.req.headers[DATA_GENERATION_HEADER131])!==input.generation)throw new TRPCError({code:'PRECONDITION_FAILED',message:'A base mudou. Preserve UUID e pedido antes de recarregar.'});
}
async function client146(){try{return await getSupabaseClientAsync();}catch{return null;}}
export const fechamento146Router=router({
 prever:guarded146.input(diaInput146).output(previa146).query(async({ctx,input})=>{autorizar146(ctx,input);return prever146(await client146(),ctx.user.id,input);}),
 consultar:guarded146.input(diaInput146).output(consulta146).query(async({ctx,input})=>{autorizar146(ctx,input);return consultar146(await client146(),ctx.user.id,input);}),
 listar:guarded146.input(listarInput146).output(lista146).query(async({ctx,input})=>{autorizar146(ctx,input);return listar146(await client146(),ctx.user.id,input);}),
 executar:guarded146.input(executarInput146).output(resultado146).mutation(async({ctx,input})=>{autorizar146(ctx,input);return executar146(await client146(),ctx.user.id,input);}),
 conferir:guarded146.input(executarInput146).output(resultado146).mutation(async({ctx,input})=>{autorizar146(ctx,input);return executar146(await client146(),ctx.user.id,input,true);}),
});
