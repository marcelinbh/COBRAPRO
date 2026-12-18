import { TRPCError } from '@trpc/server';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { parse } from 'cookie';
import { z } from 'zod';
import { COOKIE_NAME } from '../../shared/const';
import { getSupabaseClientAsync } from '../db';
import {
  fixedMessage122, hash122, privateRequest122, privateResponse122, publicResponse122,
  token122, uid122, type PrivateRequest122,
} from '../../shared/autocadastro122';
import { generation151, canonical151 } from '../../shared/leads151';

export const facades122 = {
  ingresso: 'rpc_ingresso_autocadastro122', publico: 'rpc_publico_autocadastro122', privado: 'rpc_privado_autocadastro122',
  privado152: 'rpc_privado_autocadastro152',
} as const;
export type Client122 = { rpc(name: typeof facades122[keyof typeof facades122], args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { code?: string } | null }> };
export function fixedInput122<S extends z.ZodType>(schema: S): { _input: z.input<S>; _output: z.output<S>; parse(raw: unknown): z.output<S> } {
  return { _input: schema._input as z.input<S>, _output: schema._output as z.output<S>, parse(raw) {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido de autocadastro inválido.' });
    return parsed.data;
  } };
}
function fixedFailure(code: 'CONFLICT' | 'BAD_REQUEST' | 'FORBIDDEN' | 'PRECONDITION_FAILED' | 'INTERNAL_SERVER_ERROR' = 'INTERNAL_SERVER_ERROR'): never {
  throw new TRPCError({ code, message: fixedMessage122 });
}
export async function client122(): Promise<Client122> {
  let client;
  try { client = await getSupabaseClientAsync(); } catch { return fixedFailure(); }
  if (!client) return fixedFailure('PRECONDITION_FAILED');
  return client as Client122;
}
export function sessionScope122(uid: number, cookie: string | undefined) {
  let token: string | undefined;
  try { token = parse(cookie ?? '')[COOKIE_NAME]; } catch { /* Fixed failure; never expose header. */ }
  if (!uid122.safeParse(uid).success || !token) return fixedFailure('FORBIDDEN');
  return createHash('sha256').update(`autocadastro122:session:${uid}:${token}`).digest('hex');
}
export function conferirSessao122(uid: number, cookie: string | undefined, supplied: string) {
  const actual = sessionScope122(uid, cookie);
  if (!hash122.safeParse(supplied).success || !timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(supplied, 'hex'))) fixedFailure('CONFLICT');
}
export function tokenHash122(token: string) {
  if (!token122.safeParse(token).success) return fixedFailure('BAD_REQUEST');
  return createHash('sha256').update(`autocadastro122:token:v1:${token}`).digest('hex');
}
export function mintToken122() { return randomBytes(32).toString('base64url'); }
async function call122(client: Client122, kind: keyof typeof facades122, args: Record<string, unknown>) {
  let response;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Deadline is uncertainty, never evidence of rollback and never an automatic retry.
    response = await Promise.race([
      Promise.resolve(client.rpc(facades122[kind], args)),
      new Promise<never>((_resolve, reject) => { timer = setTimeout(() => reject(new Error('RPC122_TIMEOUT')), 15000); }),
    ]);
  } catch { return fixedFailure(); }
  finally { if (timer) clearTimeout(timer); }
  if (!response || typeof response !== 'object' || !('data' in response) || !('error' in response)) return fixedFailure();
  if (response.error !== null) {
    const code = response.error?.code;
    return fixedFailure(code === '42501' ? 'FORBIDDEN' : ['22023', '22P02'].includes(code ?? '') ? 'BAD_REQUEST'
      : ['23505', '40001', '23514', '40P01', '55P03'].includes(code ?? '') ? 'CONFLICT'
        : ['55000', '42883', '42P01', '42703', 'PGRST202', 'PGRST204', 'PGRST205', 'PGRST106'].includes(code ?? '') ? 'PRECONDITION_FAILED' : 'INTERNAL_SERVER_ERROR');
  }
  return response.data;
}
export async function ingresso122(client: Client122): Promise<boolean> {
  // Separate RPC/transaction. This promise MUST settle before JSON/domain parsing.
  const value = z.object({ permitido: z.boolean() }).strict().safeParse(await call122(client, 'ingresso', {}));
  if (!value.success) return fixedFailure();
  return value.data.permitido;
}
export async function publico122(client: Client122, acao: 'contexto' | 'submeter', token: string, chave: string | null = null, payload: unknown = null) {
  const result = publicResponse122.safeParse(await call122(client, 'publico', {
    p_acao: acao, p_token_hash: tokenHash122(token), p_chave: chave, p_payload: payload,
  }));
  if (!result.success || (acao === 'contexto' && result.data.status === 'received') || (acao === 'submeter' && result.data.status === 'ready')) return fixedFailure();
  return result.data;
}
/** Compatibilidade de chamada interna122: ausência do quarto argumento usa somente
 * a fachada antiga, cujo corpo0086 deriva geração fresca sob fence no servidor.
 * A rota de produção152 SEMPRE fornece geração validada131 e usa privado152.
 * Não há fallback após falha, geração0 presumida ou retry em outra fachada. */
export async function privado122(client: Client122, uid: number, raw: PrivateRequest122, generation?: number) {
  const parsed = privateRequest122.safeParse(raw);
  if (!uid122.safeParse(uid).success || !parsed.success || (generation !== undefined && !generation151.safeParse(generation).success)) return fixedFailure('BAD_REQUEST');
  const pedido = parsed.data;
  // Emit secret only once, outside the DB; a lost response is recovered by UUID, never by remint/retry.
  const token = pedido.acao === 'emitir' ? mintToken122() : undefined;
  const dbPedido = pedido.acao === 'emitir' ? { ...pedido, tokenHash: tokenHash122(token!) } : pedido;
  const rawResult = await call122(client, generation === undefined ? 'privado' : 'privado152', {
    p_user_id: uid, ...(generation === undefined ? {} : { p_generation: generation }), p_pedido: dbPedido,
  });
  const result = privateResponse122.safeParse(rawResult);
  if (!result.success || result.data.ownerId !== uid) return fixedFailure();
  try { if (canonical151(rawResult) !== canonical151(result.data)) return fixedFailure(); } catch { return fixedFailure(); }
  const value = result.data;
  if (pedido.acao === 'emitir' && (value.status !== 'issued' || value.link.emissaoChave !== pedido.chave)) return fixedFailure();
  if (pedido.acao === 'listar' && value.status !== 'links') return fixedFailure();
  if (pedido.acao === 'pendentes' && (value.status !== 'pending' || value.offset !== pedido.offset)) return fixedFailure();
  if (pedido.acao === 'revogar' && (value.status !== 'revoked' || value.linkId !== pedido.linkId)) return fixedFailure();
  if (pedido.acao === 'decidir' && (value.status !== 'confirmed' || value.result.solicitacaoId !== pedido.intent.solicitacaoId)) return fixedFailure();
  if (pedido.acao === 'recuperar' && !['not_found', pedido.tipo === 'emissao' ? 'issued' : 'confirmed'].includes(value.status)) return fixedFailure();
  if (pedido.acao === 'recuperar' && pedido.tipo === 'emissao' && value.status === 'issued' && value.link.emissaoChave !== pedido.chave) return fixedFailure();
  return { ...value, ...(token ? { token } : {}) };
}
