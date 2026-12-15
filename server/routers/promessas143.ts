// Ownership: AUTHOR-promessas / 143. Auth própria; owner sempre ctx.user.id.
import { TRPCError } from '@trpc/server';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { intencaoInput143, listarInput143, lista143, resultado143, recuperacao143 } from '../../shared/promessas143';
import { listarPromessas143, salvarPromessa143, consultarIntencao143 } from '../services/promessas143';

async function client143() { try { return await getSupabaseClientAsync(); } catch { return null; } }
export function checkGeneration143(headers: Record<string, unknown>, generation: number) {
  if (parseGenerationHeader131(headers[DATA_GENERATION_HEADER131]) !== generation)
    throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Geração do pedido mudou. Recarregue a página; preserve UUID e payload.' });
}
// Consultas desta frente recebem ingress131 explicitamente. Sem editar lista global ou criar isenção.
const query143 = protectedProcedure.use(async ({ ctx, next }) => { await assertDataGeneration131(ctx.req.headers); return next(); });
export const promessas143Router = router({
  listar: query143.input(listarInput143).output(lista143).query(async ({ ctx, input }) => {
    checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input);
    checkGeneration143(ctx.req.headers, input.generation);
    return listarPromessas143(await client143(), ctx.user.id, input);
  }),
  salvar: protectedProcedure.input(intencaoInput143).output(resultado143).mutation(async ({ ctx, input }) => {
    checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input);
    checkGeneration143(ctx.req.headers, input.generation);
    return salvarPromessa143(await client143(), ctx.user.id, input);
  }),
  consultarIntencao: query143.input(intencaoInput143).output(recuperacao143).query(async ({ ctx, input }) => {
    checkSession51(ctx.user.id, sessionScope51(ctx.user.id, ctx.req.headers.cookie), input);
    checkGeneration143(ctx.req.headers, input.generation);
    return consultarIntencao143(await client143(), ctx.user.id, input);
  }),
});
