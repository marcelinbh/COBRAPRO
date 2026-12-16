import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { CATALOGO145, consulta145, escopo145 } from '../../shared/relatorios145';
import { consultarRelatorios145 } from '../services/relatorios145';

const leitura145=protectedProcedure.use(async({ctx,next})=>{await assertDataGeneration131(ctx.req.headers);return next();});
function autorizar145(ctx:{user:{id:number};req:{headers:Record<string,unknown>&{cookie?:string}}},input:{ownerId:number;sessionScope:string;generation:number}){
  checkSession51(ctx.user.id,sessionScope51(ctx.user.id,ctx.req.headers.cookie),input);
  if(parseGenerationHeader131(ctx.req.headers[DATA_GENERATION_HEADER131])!==input.generation)throw new TRPCError({code:'PRECONDITION_FAILED',message:'A base mudou. Recarregue a página antes de consultar.'});
}
export const relatorios145Router=router({
  catalogo:leitura145.input(escopo145).query(({ctx,input})=>{autorizar145(ctx,input);return {versao:145 as const,ownerId:ctx.user.id,generation:input.generation,itens:CATALOGO145};}),
  consultar:leitura145.input(consulta145).query(async({ctx,input})=>{autorizar145(ctx,input);return consultarRelatorios145(await getSupabaseClientAsync(),ctx.user.id,input);}),
  exportar:leitura145.input(consulta145).query(async({ctx,input})=>{autorizar145(ctx,input);return consultarRelatorios145(await getSupabaseClientAsync(),ctx.user.id,input,true);}),
});
