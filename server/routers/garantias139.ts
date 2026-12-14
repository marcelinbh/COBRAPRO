import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { criarGarantias139, lerGarantias139, salvarGarantias139, reconciliarGarantias139 } from '../services/garantias139Rpc';
import { entradaCriacaoGarantias139Schema, recuperacaoGarantias139Schema } from '../../shared/criacaoGarantias139';
import { consultaGarantias139Schema, salvarGarantias139Schema, estadoGarantias139Schema } from '../../shared/garantias139';

async function client139() {
  let client;
  try { client = await getSupabaseClientAsync(); } catch { client = null; }
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Garantias indisponíveis. Nenhum fallback financeiro será executado.' });
  return client;
}
export const garantias139Router = router({
  criar: protectedProcedure.input(entradaCriacaoGarantias139Schema).mutation(async ({ ctx, input }) => criarGarantias139(await client139(), ctx.user.id, input)),
  reconciliar: protectedProcedure.input(recuperacaoGarantias139Schema).mutation(async ({ ctx, input }) => reconciliarGarantias139(await client139(), ctx.user.id, input)),
  estado: protectedProcedure.input(consultaGarantias139Schema).output(estadoGarantias139Schema).query(async ({ ctx, input }) => {
    checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input);
    return lerGarantias139(await client139(), ctx.user.id, input);
  }),
  salvar: protectedProcedure.input(salvarGarantias139Schema).output(estadoGarantias139Schema).mutation(async ({ ctx, input }) => {
    checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input);
    return salvarGarantias139(await client139(), ctx.user.id, input);
  }),
});
const app = router({ garantias139: garantias139Router });
export type Garantias139AppRouter = typeof app;
