import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import {
  aplicar115InputSchema, consultar115InputSchema,
  cotar115InputSchema, encerrar115InputSchema, listar115InputSchema,
} from '../../shared/reconciliacao115';
import {
  aplicar115, conferirSessao115, consultar115, cotar115, encerrar115, listar115, sessionScope115,
} from '../services/reconciliacao115Rpc';

/** Preserve input/output inference and defaults without returning raw Zod issues/values. */
function fixedInput115<S extends z.ZodType>(schema: S): {
  _input: z.input<S>;
  _output: z.output<S>;
  parse(raw: unknown): z.output<S>;
} {
  return {
    _input: schema._input as z.input<S>,
    _output: schema._output as z.output<S>,
    parse(raw: unknown): z.output<S> {
      const value = schema.safeParse(raw);
      if (!value.success) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido de reconciliação inválido.' });
      return value.data;
    },
  };
}

const userProcedure115 = protectedProcedure.use(({ ctx, next }) => {
  // Gestor/perfil ativo and non-koletor checks are authoritative in SQL.
  if (ctx.user.role !== 'user') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Reconciliação indisponível para este perfil.' });
  }
  return next({ ctx });
});

async function client115() {
  let client;
  try { client = await getSupabaseClientAsync(); }
  catch { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Backend de reconciliação indisponível; sem fallback.' }); }
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Backend de reconciliação não configurado; sem fallback.' });
  return client;
}

export const reconciliacao115Router = router({
  sessao: userProcedure115.input(fixedInput115(z.undefined())).query(({ ctx }) => ({
    ownerId: ctx.user.id,
    sessionScope: sessionScope115(ctx.user.id, ctx.req?.headers?.cookie),
  })),
  listar: userProcedure115.input(fixedInput115(listar115InputSchema)).query(async ({ ctx, input }) => {
    conferirSessao115(ctx.user.id, ctx.req?.headers?.cookie, input.sessionScope);
    return listar115(await client115(), ctx.user.id, input);
  }),
  cotar: userProcedure115.input(fixedInput115(cotar115InputSchema)).query(async ({ ctx, input }) => {
    conferirSessao115(ctx.user.id, ctx.req?.headers?.cookie, input.sessionScope);
    return cotar115(await client115(), ctx.user.id, input);
  }),
  aplicar: userProcedure115.input(fixedInput115(aplicar115InputSchema)).mutation(async ({ ctx, input }) => {
    conferirSessao115(ctx.user.id, ctx.req?.headers?.cookie, input.sessionScope);
    return aplicar115(await client115(), ctx.user.id, input);
  }),
  encerrar: userProcedure115.input(fixedInput115(encerrar115InputSchema)).mutation(async ({ ctx, input }) => {
    conferirSessao115(ctx.user.id, ctx.req?.headers?.cookie, input.sessionScope);
    return encerrar115(await client115(), ctx.user.id, input);
  }),
  consultar: userProcedure115.input(fixedInput115(consultar115InputSchema)).query(async ({ ctx, input }) => {
    conferirSessao115(ctx.user.id, ctx.req?.headers?.cookie, input.sessionScope);
    return consultar115(await client115(), ctx.user.id, input);
  }),
});
