import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { cotarInput145, cotacao145, detalhe145, detalheInput145, executarInput145, lista145, listarInput145,
  marcadores145, marcadoresInput145, recuperacao145 } from '../../shared/emprestimosExcluidos145';
import { cotarExclusao145, detalheExclusao145, executarExclusao145, lerMarcadoresExclusoes145, listarExclusoes145 } from '../services/emprestimosExcluidos145';
async function client145() { try { return await getSupabaseClientAsync(); } catch { return null; } }
export function checkGeneration145(headers: Record<string, unknown>, generation: number) {
  if (parseGenerationHeader131(headers[DATA_GENERATION_HEADER131]) !== generation) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Geração mudou. Preserve UUID e payload; recarregue para conferir.' });
}
const guarded145 = protectedProcedure.use(async ({ ctx, next }) => { await assertDataGeneration131(ctx.req.headers); return next(); });
function scope145(ctx: { user: { id: number }; req: { headers: Record<string, unknown> & { cookie?: string } } }, input: { ownerId: number; sessionScope: string; generation: number }) {
  checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input); checkGeneration145(ctx.req.headers, input.generation);
}
export const emprestimosExcluidos145Router = router({
  cotar: guarded145.input(cotarInput145).output(cotacao145).query(async ({ ctx, input }) => { scope145(ctx, input); return cotarExclusao145(await client145(), ctx.user.id, input); }),
  executar: guarded145.input(executarInput145).output(recuperacao145).mutation(async ({ ctx, input }) => { scope145(ctx, input); return executarExclusao145(await client145(), ctx.user.id, input); }),
  conferir: guarded145.input(executarInput145).output(recuperacao145).mutation(async ({ ctx, input }) => { scope145(ctx, input); return executarExclusao145(await client145(), ctx.user.id, input, true); }),
  listar: guarded145.input(listarInput145).output(lista145).query(async ({ ctx, input }) => { scope145(ctx, input); return listarExclusoes145(await client145(), ctx.user.id, input); }),
  detalhe: guarded145.input(detalheInput145).output(detalhe145).query(async ({ ctx, input }) => { scope145(ctx, input); return detalheExclusao145(await client145(), ctx.user.id, input); }),
  marcadores: guarded145.input(marcadoresInput145).output(marcadores145).query(async ({ ctx, input }) => {
    scope145(ctx, input); const rows = await lerMarcadoresExclusoes145(await client145(), ctx.user.id, input.contratoIds, input.generation);
    return { ownerId: ctx.user.id, generation: input.generation, excluidos: rows.map(r => r.contratoId) };
  }),
});
