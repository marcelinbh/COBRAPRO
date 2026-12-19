// Etapa151: integração no router pai pertence ao integrador, não a este arquivo.
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { protectedProcedure, router } from '../_core/trpc';
import { getSupabaseClientAsync } from '../db';
import { assertDataGeneration131 } from '../services/dataGeneration131';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../../shared/dataGeneration131';
import { checkSession51, sessionScope51 } from '../services/obrigacoes51Rpc';
import { scope151, id151, listarInput151, detalheInput151, candidatosInput151, intencao151,
  lista151, detalhe151, candidatos151, type Scope151 } from '../../shared/leads151';
import { autorizarGestao151, listarLeads151, detalharLead151, buscarCandidatos151, executarLead151, consultarResultado151, type Client151, type PerfilClient151 } from '../services/leads151';
import { importarInput152, sincronizarInput152, decidirInput152, fonteInput152, resultadoInputBridge152, reciboBridge152, leituraFonte152, resultadoBridge152, recuperacaoResultado152 } from '../../shared/leadsBridge152';
import { executarBridge152, consultarFonte152 } from '../services/leadsBridge152';
import { prepararInput153, confirmarInput153, resultadoInput153, historicoInput153, preparacao153, resultado153, leituraResultado153, historico153 } from '../../shared/leadsEvolution153';
import { prepararEnvioTexto153, confirmarEnvioTexto153, resultadoEnvioTexto153, historicoEnvioTexto153, providerTexto153, type Client153 } from '../services/leadsEvolution153';

type Context151 = { user: { id: number; role?: string; isCron?: boolean }; req: { headers: Record<string, unknown> & { cookie?: string } } };
// Fronteira estrutural estreita: evita expandir os genéricos recursivos do Supabase.
// O mesmo objeto é preservado; respostas continuam validadas estritamente no serviço.
async function client151(): Promise<(Client151 & PerfilClient151) | null> {
  try { return await getSupabaseClientAsync() as unknown as (Client151 & PerfilClient151) | null; }
  catch { return null; }
}
/** O header é comparado com a geração fresh pelo ingresso131 antes de chegar aqui. */
export function inputContext151(ctx: Context151, input?: Scope151): Scope151 {
  if (!id151.safeParse(ctx.user.id).success || ctx.user.isCron === true || !['user', 'admin'].includes(ctx.user.role ?? '')) throw new TRPCError({ code: 'FORBIDDEN', message: 'Leads exigem sessão humana válida.' });
  const generation = parseGenerationHeader131(ctx.req.headers[DATA_GENERATION_HEADER131]);
  if (generation === null || (input !== undefined && generation !== input.generation)) throw new TRPCError({
    code: 'PRECONDITION_FAILED', message: 'A base mudou. Recarregue a página e preserve UUID e pedido.',
  });
  const safe = scope151.safeParse({ ownerId: ctx.user.id, sessionScope: sessionScope51(ctx.user.id, ctx.req.headers.cookie), generation });
  if (!safe.success) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Sessão de leads não confirmada.' });
  if (input !== undefined) checkSession51(ctx.user.id, safe.data.sessionScope, input);
  return safe.data;
}
// Queries não dependem da allowlist global131. Mutação usa ingresso131 de protectedProcedure.
const query151 = protectedProcedure.use(async ({ ctx, next }) => {
  await assertDataGeneration131(ctx.req.headers);
  return next();
});
/** Não reutiliza ctx.user como prova de sessão na fronteira externa. */
function fresh153(ctx: Context151, expected: Scope151): () => Promise<Scope151> {
  const cookie = ctx.req.headers.cookie;
  return async () => {
    if (typeof cookie !== 'string' || !cookie || ctx.req.headers.cookie !== cookie) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Sessão de mensagem não confirmada.' });
    const { sdk } = await import('../_core/sdk');
    const user = await sdk.authenticateRequest(ctx.req as unknown as Parameters<typeof sdk.authenticateRequest>[0]);
    await assertDataGeneration131(ctx.req.headers);
    const safe = inputContext151({ user, req: ctx.req }, expected);
    const freshClient = await client151();
    await autorizarGestao151(freshClient, user.id);
    return safe;
  };
}
export const leads151Router = router({
  sessao: query151.input(z.void()).output(scope151).query(async ({ ctx }) => {
    const safe = inputContext151(ctx);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return safe;
  }),
  listar: query151.input(listarInput151).output(lista151).query(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return listarLeads151(client, safe, input);
  }),
  detalhe: query151.input(detalheInput151).output(detalhe151).query(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return detalharLead151(client, safe, input);
  }),
  candidatos: query151.input(candidatosInput151).output(candidatos151).query(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return buscarCandidatos151(client, safe, input);
  }),
  executar: protectedProcedure.input(intencao151).output(resultadoBridge152).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return executarLead151(client, safe, input);
  }),
  // POST transporta a intenção no corpo, não na URL. A RPC chamada continua STABLE,
  // sem executar/repetir o comando; protectedProcedure mantém o ingresso131 fresh.
  resultado: protectedProcedure.input(resultadoInputBridge152).output(recuperacaoResultado152).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input);
    const client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return consultarResultado151(client, safe, input);
  }),
  importarAutocadastro: protectedProcedure.input(importarInput152).output(reciboBridge152).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return executarBridge152(client, safe, input);
  }),
  sincronizarAutocadastro: protectedProcedure.input(sincronizarInput152).output(reciboBridge152).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return executarBridge152(client, safe, input);
  }),
  decidirContinuidadeAutocadastro: protectedProcedure.input(decidirInput152).output(reciboBridge152).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return executarBridge152(client, safe, input);
  }),
  fonteAutocadastro: query151.input(fonteInput152).output(leituraFonte152).query(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return consultarFonte152(client, safe, input);
  }),
  prepararEnvioTexto: protectedProcedure.input(prepararInput153).output(preparacao153).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return prepararEnvioTexto153(client as unknown as Client153 | null, safe, input);
  }),
  confirmarEnvioTexto: protectedProcedure.input(confirmarInput153).output(resultado153).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return confirmarEnvioTexto153(client as unknown as Client153 | null, safe, input, {
      enviarMensagemEvolution: providerTexto153, reautenticar: fresh153(ctx, safe),
    });
  }),
  // Somente transporte POST: RPCs STABLE, sem claim, provider ou writer151.
  resultadoEnvioTexto: protectedProcedure.input(resultadoInput153).output(leituraResultado153).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return resultadoEnvioTexto153(client as unknown as Client153 | null, safe, input);
  }),
  historicoEnvioTexto: protectedProcedure.input(historicoInput153).output(historico153).mutation(async ({ ctx, input }) => {
    const safe = inputContext151(ctx, input), client = await client151();
    await autorizarGestao151(client, ctx.user.id);
    return historicoEnvioTexto153(client as unknown as Client153 | null, safe, input);
  }),
});
