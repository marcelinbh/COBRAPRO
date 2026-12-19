// Etapa153: um pedido humano, sem fila automática, writers151 ou efeitos financeiros.
import { createHash } from 'node:crypto';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { scope151, uuid151, instanteUtc151, canonical151, type Scope151 } from '../../shared/leads151';
import {
  prepararInput153, confirmarInput153, resultadoInput153, historicoInput153,
  preparacao153, resultado153, leituraResultado153, historico153, serializarPedido153,
  type PrepararInput153, type Resultado153, type LeituraResultado153,
} from '../../shared/leadsEvolution153';
import { checkSession51 } from './obrigacoes51Rpc';
import type { ResultadoEnvioEvolution } from './evolutionClient';

export type Rpc153 = 'rpc_leads_evolution153_comando' | 'rpc_leads_evolution153_consultar' | 'rpc_leads_evolution153_historico' | 'rpc_leads_evolution153_recibo';
export type Client153 = { rpc(name: Rpc153, args: Record<string, unknown>): PromiseLike<unknown> };
export class RpcAusente153 extends TRPCError {
  constructor() { super({ code: 'PRECONDITION_FAILED', message: 'Mensagens indisponíveis nesta base.' }); }
}
export type Dependencias153 = {
  enviarMensagemEvolution: (uid: number, phone: string, text: string, antesDoPost: () => Promise<boolean>) => Promise<ResultadoEnvioEvolution>;
  // Produção: SDK.authenticateRequest(req) + cookie/scope + geração + perfil fresh.
  reautenticar: () => Promise<Scope151>;
};
const unavailable = (): never => { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Envio sem confirmação. Preserve o mesmo UUID e pedido e consulte o status. Não repita uma mensagem incerta.' }); };
const invalid = (): never => { throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido de mensagem inválido.' }); };
const rpcEnvelope = z.object({ data: z.unknown(), error: z.unknown(), status: z.number().int().optional(), statusText: z.string().optional(), count: z.null().optional(), success: z.literal(true).optional() }).strict();
const rpcError = z.object({ code: z.string().max(20), message: z.string().optional(), details: z.string().nullable().optional(), hint: z.string().nullable().optional() }).strict();
function input<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw); if (!p.success) return invalid(); return p.data;
}
function strict<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw); if (!p.success) return unavailable();
  try { if (canonical151(raw) !== canonical151(p.data)) return unavailable(); } catch { return unavailable(); }
  return p.data;
}
function context(raw: unknown, i: Scope151): Scope151 {
  const c = input(scope151, raw); checkSession51(c.ownerId, c.sessionScope, i);
  if (c.generation !== i.generation) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'A base mudou. Preserve UUID e pedido.' });
  return c;
}
function owner(r: Scope151, c: Scope151) {
  if (r.ownerId !== c.ownerId || r.generation !== c.generation || r.sessionScope !== c.sessionScope) return unavailable();
}
export function hashPedido153(c: Scope151, i: Pick<PrepararInput153, 'pedido'>): string {
  return createHash('sha256').update(serializarPedido153(c, i.pedido), 'utf8').digest('hex');
}
function exact(r: { requestId: string; pedidoHash: string; leadId: string } & Scope151, c: Scope151, i: PrepararInput153) {
  owner(r, c);
  if (r.requestId !== i.requestId || r.leadId !== i.pedido.leadId || r.pedidoHash !== hashPedido153(c, i)) return unavailable();
}
function args(c: Scope151, request: unknown) { return { p_owner: c.ownerId, p_generation: c.generation, p_session: c.sessionScope, p_request: request }; }
function request(i: PrepararInput153) { return { requestId: i.requestId, pedido: i.pedido }; }
async function call(client: Client153 | null, name: Rpc153, parameters: Record<string, unknown>): Promise<unknown> {
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Persistência de mensagens indisponível.' });
  let raw: unknown; try { raw = await client.rpc(name, parameters); } catch { return unavailable(); }
  const r = strict(rpcEnvelope, raw);
  if (r.error !== null) {
    const e = strict(rpcError, r.error);
    if (['40001', '55P03', '23505', '40P01'].includes(e.code)) throw new TRPCError({ code: 'CONFLICT', message: 'Intenção em conflito. Consulte a mesma UUID; não contorne um envio incerto.' });
    if (e.code === '42501') throw new TRPCError({ code: 'FORBIDDEN', message: 'Mensagem indisponível para esta autoridade.' });
    if (e.code === 'P0002') throw new TRPCError({ code: 'NOT_FOUND', message: 'Lead ou intenção não encontrado.' });
    if (['22023', '22007', '22008', '22P02', '23514'].includes(e.code)) return invalid();
    if (['42883', 'PGRST202'].includes(e.code)) throw new RpcAusente153();
    if (['55000', '42883', '42P01', 'PGRST202', '0A000'].includes(e.code)) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Mensagens indisponíveis nesta base.' });
    return unavailable();
  }
  if (r.status !== undefined && (r.status < 200 || r.status >= 300)) return unavailable();
  return r.data;
}
const claim153 = z.object({ resultado: resultado153, claimed: z.boolean(), attemptId: uuid151.nullable(), destino: z.string().regex(/^55\d{10,11}$/).nullable(), leaseAte: instanteUtc151.nullable() }).strict();
const frontier153 = z.object({ autorizado: z.boolean(), resultado: resultado153 }).strict();
function result(raw: unknown, c: Scope151, i: PrepararInput153): Resultado153 { const r = strict(resultado153, raw); exact(r, c, i); return r; }
function reading(raw: unknown, c: Scope151, i: PrepararInput153): LeituraResultado153 {
  const r = strict(leituraResultado153, raw); exact(r, c, i);
  if (r.resultado !== null) exact(r.resultado, c, i);
  return r;
}
export async function prepararEnvioTexto153(client: Client153 | null, rawContext: unknown, raw: unknown) {
  const i = input(prepararInput153, raw), c = context(rawContext, i);
  const r = strict(preparacao153, await call(client, 'rpc_leads_evolution153_comando', args(c, { acao: 'preparar', ...request(i) })));
  exact(r, c, i);
  if (r.versaoEsperada !== i.pedido.versaoEsperada) return unavailable();
  // Não transportar preview expirado ou número privado quando a autorização foi recusada.
  if (r.estado === 'recusado' && r.destinoMascarado !== null) return unavailable();
  if (Date.parse(r.expiraEm) <= Date.now()) return unavailable();
  return r;
}
export async function resultadoEnvioTexto153(client: Client153 | null, rawContext: unknown, raw: unknown) {
  const i = input(resultadoInput153, raw), c = context(rawContext, i);
  return reading(await call(client, 'rpc_leads_evolution153_consultar', args(c, request(i))), c, i);
}
function cursorKey(v: string, id: string) { return v.slice(0, 19) + '.' + (/\.(\d+)/.exec(v)?.[1] ?? '').padEnd(6, '0') + ':' + id; }
export async function historicoEnvioTexto153(client: Client153 | null, rawContext: unknown, raw: unknown) {
  const i = input(historicoInput153, raw), c = context(rawContext, i);
  const r = strict(historico153, await call(client, 'rpc_leads_evolution153_historico', args(c, { leadId: i.leadId, cursor: i.cursor, limite: i.limite })));
  owner(r, c); if (r.leadId !== i.leadId || new Set(r.itens.map(x => x.requestId)).size !== r.itens.length) return unavailable();
  let last = i.cursor === null ? null : cursorKey(i.cursor.instante, i.cursor.id);
  for (const x of r.itens) {
    owner(x, c); if (x.leadId !== i.leadId || x.instante === null) return unavailable();
    const k = cursorKey(x.instante, x.requestId); if (last !== null && k >= last) return unavailable(); last = k;
  }
  if (r.proximoCursor !== null && (r.itens.length !== 25 || cursorKey(r.proximoCursor.instante, r.proximoCursor.id) !== last)) return unavailable();
  return r;
}

export async function confirmarEnvioTexto153(client: Client153 | null, rawContext: unknown, raw: unknown, dependencies: Dependencias153) {
  const i = input(confirmarInput153, raw), c = context(rawContext, i);
  const claimed = strict(claim153, await call(client, 'rpc_leads_evolution153_comando', args(c, { acao: 'reivindicar', ...request(i), preparoId: i.preparoId })));
  exact(claimed.resultado, c, i);
  if (!claimed.claimed) {
    if (claimed.attemptId !== null || claimed.destino !== null || claimed.leaseAte !== null) return unavailable();
    if (['aceito_evolution', 'entregue', 'lido'].includes(claimed.resultado.estado)) {
      const read = reading(await call(client, 'rpc_leads_evolution153_consultar', args(c, request(i))), c, i);
      const r = read.resultado, rank = { aceito_evolution: 1, entregue: 2, lido: 3 } as Record<string, number>;
      if (r === null || !rank[r.estado] || rank[r.estado]! < rank[claimed.resultado.estado]! || r.preparoId !== claimed.resultado.preparoId || r.messageId !== claimed.resultado.messageId) return unavailable();
      return r;
    }
    return claimed.resultado;
  }
  if (claimed.attemptId === null || claimed.destino === null || claimed.leaseAte === null || claimed.resultado.estado !== 'enviando' || claimed.resultado.preparoId !== i.preparoId) return unavailable();
  const attemptId = claimed.attemptId, destino = claimed.destino, leaseAte = claimed.leaseAte;
  let boundary: 'nao' | 'incerta' | 'sim' = 'nao';
  let callbackUsed = false, callbackDenied = false;
  const unknown = (): Resultado153 => ({ ...claimed.resultado, estado: 'desconhecido', messageId: null, motivo: 'resultado_incerto' });
  const reauth = async () => { const fresh = await dependencies.reautenticar(); context(fresh, c); owner(fresh, c); };
  const antesDoPost = async (): Promise<boolean> => {
    if (callbackUsed) { callbackDenied = true; return false; }
    callbackUsed = true;
    try {
      if (Date.parse(leaseAte) <= Date.now()) { callbackDenied = true; return false; }
      await reauth();
      // A chamada pode ter commitado antes de perder a resposta: desde aqui não há prova de não-POST.
      boundary = 'incerta';
      const fence = strict(frontier153, await call(client, 'rpc_leads_evolution153_comando', args(c, { acao: 'fronteira', ...request(i), preparoId: i.preparoId, attemptId })));
      exact(fence.resultado, c, i);
      if (fence.resultado.preparoId !== i.preparoId) return unavailable();
      if (!fence.autorizado) {
        if (!['nao_solicitado', 'cancelado', 'recusado'].includes(fence.resultado.estado)) return unavailable();
        boundary = 'nao'; callbackDenied = true; return false;
      }
      if (fence.resultado.estado !== 'enviando') return unavailable();
      boundary = 'sim';
      // Releitura SDK real após COMMIT; reduz mas não elimina a janela banco↔rede.
      await reauth();
      if (Date.parse(leaseAte) <= Date.now()) { callbackDenied = true; return false; }
      return true;
    } catch { callbackDenied = true; return false; }
  };
  let sent: ResultadoEnvioEvolution | null = null;
  try { sent = await dependencies.enviarMensagemEvolution(c.ownerId, destino, i.pedido.texto, antesDoPost); } catch { /* erro bruto nunca sai */ }
  // O estado é lido por função porque o callback assíncrono altera a fronteira.
  const boundaryState = (): 'nao' | 'incerta' | 'sim' => boundary;
  const crossed = () => boundaryState() !== 'nao';
  const validId = sent?.providerMessageId !== undefined && z.string().min(1).max(256).refine(v => v === v.trim() && !/[\u0000-\u0020\u007f]/.test(v)).safeParse(sent.providerMessageId).success;
  const accepted = crossed() && boundaryState() === 'sim' && callbackUsed && !callbackDenied && sent?.disposition === 'aceito' && sent.ok === true && validId;
  const notRequested = !crossed() && sent?.disposition === 'nao_solicitado' && sent.ok === false;
  const disposition = accepted ? 'aceito' : notRequested ? 'nao_solicitado' : 'incerto';
  const messageId = accepted ? sent!.providerMessageId! : null;
  try {
    const finished = result(await call(client, 'rpc_leads_evolution153_comando', args(c, { acao: 'finalizar', ...request(i), preparoId: i.preparoId, attemptId, disposition, messageId, motivo: disposition === 'aceito' ? null : disposition === 'nao_solicitado' ? 'falha_antes_post' : 'resultado_incerto' })), c, i);
    if (finished.preparoId !== i.preparoId) return unknown();
    const read = reading(await call(client, 'rpc_leads_evolution153_consultar', args(c, request(i))), c, i);
    if (read.resultado === null || read.resultado.preparoId !== i.preparoId) return unknown();
    const r = read.resultado;
    if (disposition === 'aceito') {
      if (!['aceito_evolution', 'entregue', 'lido'].includes(finished.estado) || !['aceito_evolution', 'entregue', 'lido'].includes(r.estado) || finished.messageId !== messageId || r.messageId !== messageId) return unknown();
      const rank = { aceito_evolution: 1, entregue: 2, lido: 3 } as Record<string, number>;
      if (rank[r.estado]! < rank[finished.estado]!) return unknown();
      if (cursorKey(r.instante!, '') < cursorKey(finished.instante!, '')) return unknown();
    } else if (disposition === 'incerto') {
      if (finished.estado !== 'desconhecido' || r.estado !== 'desconhecido' || r.messageId !== null || canonical151(finished) !== canonical151(r)) return unknown();
    } else if (!['nao_solicitado', 'cancelado', 'recusado'].includes(finished.estado) || r.estado !== finished.estado || r.messageId !== null || canonical151(finished) !== canonical151(r)) return unknown();
    return r;
  } catch { return unknown(); }
}

export const providerTexto153: Dependencias153['enviarMensagemEvolution'] = async (uid, phone, text, antesDoPost) => {
  const { enviarMensagemEvolution } = await import('./evolutionClient');
  return enviarMensagemEvolution(uid, phone, text, antesDoPost);
};
/** Só chamar depois de autenticar webhook e excluir vínculo com família legada. */
export async function reciboEnvioTexto153(client: Client153 | null, ownerId: number, generation: number, messageId: string, status: 'aceito_evolution' | 'entregue' | 'lido') {
  const c = input(scope151, { ownerId, generation, sessionScope: '0'.repeat(64) });
  const id = input(z.string().min(1).max(256).refine(v => v === v.trim() && !/[\u0000-\u0020\u007f]/.test(v)), messageId);
  const s = input(z.enum(['aceito_evolution', 'entregue', 'lido']), status);
  const r = strict(z.object({ tratado: z.boolean(), associado: z.boolean() }).strict(), await call(client, 'rpc_leads_evolution153_recibo', { p_owner: c.ownerId, p_generation: c.generation, p_message_id: id, p_status: s }));
  if (r.associado && !r.tratado) return unavailable();
  return r;
}
