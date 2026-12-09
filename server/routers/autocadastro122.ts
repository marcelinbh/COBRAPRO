import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { scopedRequest122, uid122 } from '../../shared/autocadastro122';
import { client122, conferirSessao122, fixedInput122, privado122, sessionScope122 } from '../services/autocadastro122Rpc';

export function humano122(user: { id: number; role: string; isCron?: boolean }) {
  if (!uid122.safeParse(user.id).success || user.isCron === true || !['user', 'admin'].includes(user.role)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Autocadastro exige sessão humana válida.' });
  }
  return user.id;
}
const ownerProcedure122 = protectedProcedure.use(({ ctx, next }) => {
  humano122(ctx.user);
  ctx.res.setHeader('Cache-Control', 'no-store');
  ctx.res.setHeader('Referrer-Policy', 'no-referrer');
  return next({ ctx });
});
export const autocadastro122Router = router({
  sessao: ownerProcedure122.input(fixedInput122(z.undefined())).query(({ ctx }) => ({
    ownerId: ctx.user.id, sessionScope: sessionScope122(ctx.user.id, ctx.req.headers.cookie),
  })),
  executar: ownerProcedure122.input(fixedInput122(scopedRequest122)).mutation(async ({ ctx, input }) => {
    // UID NEVER comes from browser. Verify session before acquiring backend or invoking SQL.
    conferirSessao122(ctx.user.id, ctx.req.headers.cookie, input.sessionScope);
    return privado122(await client122(), ctx.user.id, input.pedido);
  }),
});
