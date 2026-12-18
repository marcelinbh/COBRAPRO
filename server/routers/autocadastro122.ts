import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { scopedRequest122, uid122, hash122 } from '../../shared/autocadastro122';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { autorizarGestao151, type PerfilClient151 } from '../services/leads151';
import { client122, conferirSessao122, fixedInput122, privado122, sessionScope122 } from '../services/autocadastro122Rpc';

export function humano122(user: { id: number; role: string; isCron?: boolean }) {
  if (!uid122.safeParse(user.id).success || user.isCron === true || !['user', 'admin'].includes(user.role)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Autocadastro exige sessão humana válida.' });
  }
  return user.id;
}
function generation122(headers: Record<string, unknown>): number {
  const generation = parseGenerationHeader131(headers[DATA_GENERATION_HEADER131]);
  if (generation === null) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'A base mudou. Recarregue a página e preserve o pedido original.' });
  return generation;
}
const ownerProcedure122 = protectedProcedure.use(({ ctx, next }) => {
  humano122(ctx.user);
  ctx.res.setHeader('Cache-Control', 'no-store');
  ctx.res.setHeader('Referrer-Policy', 'no-referrer');
  return next({ ctx });
});
const session122 = z.object({ ownerId: uid122, sessionScope: hash122 }).strict();
export const autocadastro122Router = router({
  sessao: ownerProcedure122.input(fixedInput122(z.undefined())).output(session122).query(async ({ ctx }) => {
    // Cookie/humano primeiro; o hash122 não é intercambiável com scope151.
    const sessionScope = sessionScope122(ctx.user.id, ctx.req.headers.cookie);
    generation122(ctx.req.headers);
    await assertDataGeneration131(ctx.req.headers);
    const client = await client122();
    await autorizarGestao151(client as unknown as PerfilClient151, ctx.user.id);
    return { ownerId: ctx.user.id, sessionScope };
  }),
  executar: ownerProcedure122.input(fixedInput122(scopedRequest122)).mutation(async ({ ctx, input }) => {
    // UID NEVER comes from browser. Verify session before acquiring backend/profile/SQL.
    conferirSessao122(ctx.user.id, ctx.req.headers.cookie, input.sessionScope);
    // protectedProcedure já confirmou geração fresh. Derivação explícita do header
    // validado no servidor; nunca aceitar generation da UI ou presumir geração0.
    const generation = generation122(ctx.req.headers);
    const client = await client122();
    await autorizarGestao151(client as unknown as PerfilClient151, ctx.user.id);
    return privado122(client, ctx.user.id, input.pedido, generation);
  }),
});
