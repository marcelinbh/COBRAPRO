// Etapa152: nenhuma escrita direta, consulta externa, fallback ou segunda transação.
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { scope151, canonical151, type Scope151, type RespostaComando151 } from '../../shared/leads151';
import {
  intencaoBridge152, reciboBridge152, recuperacaoBridge152, fonteInput152, leituraFonte152, tempoBridge152,
  type ReciboBridge152, type ResultadoInputBridge152, type LeituraFonte152,
} from '../../shared/leadsBridge152';
import { checkSession51 } from './obrigacoes51Rpc';
import type { Client151 } from './leads151';

const failure152 = (): never => { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Ponte de autocadastro sem confirmação. Preserve UUID e pedido exatos; consulte o resultado. Timeout não comprova rollback.' }); };
const invalid152 = (): never => { throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido da ponte de autocadastro inválido.' }); };
function input152<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw);
  return p.success ? p.data : invalid152();
}
function output152<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw);
  if (!p.success) return failure152();
  try { if (canonical151(raw) !== canonical151(p.data)) return failure152(); } catch { return failure152(); }
  return p.data;
}
function same152(a: unknown, b: unknown): boolean { return canonical151(a) === canonical151(b); }
function context152(raw: unknown, i: Scope151): Scope151 {
  const c = input152(scope151, raw);
  checkSession51(c.ownerId, c.sessionScope, i);
  if (c.generation !== i.generation) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'A base mudou. Recarregue a página e preserve UUID e pedido.' });
  return c;
}
function owner152(r: { ownerId: number; generation: number }, c: Scope151): void {
  if (r.ownerId !== c.ownerId || r.generation !== c.generation) return failure152();
}
const rpc152 = z.object({ data: z.unknown(), error: z.unknown(), status: z.number().int().optional(), statusText: z.string().optional(), count: z.null().optional(), success: z.literal(true).optional() }).strict();
const error152 = z.object({ code: z.string().max(20), message: z.string().optional(), details: z.string().nullable().optional(), hint: z.string().nullable().optional() }).strict();
async function call152(client: Client151 | null, name: 'rpc_leads151_comando' | 'rpc_leads151_consultar', args: Record<string, unknown>): Promise<unknown> {
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Persistência da ponte indisponível. Nenhum sucesso foi confirmado.' });
  let raw: unknown;
  try { raw = await client.rpc(name, args); } catch { return failure152(); }
  const p = rpc152.safeParse(raw);
  if (!p.success) return failure152();
  if (p.data.error !== null) {
    const e = error152.safeParse(p.data.error);
    if (!e.success) return failure152();
    const code = e.data.code;
    if (['40001', '55P03', '23505', '40P01'].includes(code)) throw new TRPCError({ code: 'CONFLICT', message: 'Fonte, lead ou intenção em conflito. Consulte o mesmo UUID e releia os dados.' });
    if (code === '42501') throw new TRPCError({ code: 'FORBIDDEN', message: 'Ponte indisponível para este perfil.' });
    if (code === 'P0002') throw new TRPCError({ code: 'NOT_FOUND', message: 'Lead ou fonte não encontrado.' });
    if (['22023', '22007', '22008', '22P02', '23514'].includes(code)) return invalid152();
    if (['55000', '42883', '42P01', 'PGRST202', '0A000'].includes(code)) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Ponte indisponível nesta base. Nenhum sucesso foi confirmado.' });
    return failure152();
  }
  if (p.data.status !== undefined && (p.data.status < 200 || p.data.status >= 300)) return failure152();
  return p.data.data;
}
/** IDs/versões são do commit histórico, não da ficha atual; não reavaliar CAS no replay. */
export function confirmarRecibo152(raw: unknown, i: ResultadoInputBridge152, c: Scope151): ReciboBridge152 {
  const r = output152(reciboBridge152, raw);
  owner152(r, c);
  if (r.requestId !== i.requestId || !same152(r.request, i.request)) return failure152();
  if (i.request.acao !== 'converter' && !['importar_autocadastro', 'sincronizar_autocadastro', 'decidir_continuidade_autocadastro'].includes(i.request.acao)) return failure152();
  return r;
}
/** Validador manual é recebido como callback: não há dependência circular de runtime151/152. */
export function confirmarRecuperacao152(raw: unknown, i: ResultadoInputBridge152, c: Scope151,
  manual: (raw: unknown) => RespostaComando151) {
  const r = output152(recuperacaoBridge152, raw);
  owner152(r, c);
  if (r.status === 'confirmado') {
    if (r.resultado.versao === 'leads_bridge152_v1') confirmarRecibo152(r.resultado, i, c);
    else {
      if (i.request.acao !== 'converter') return failure152();
      manual(r.resultado);
    }
  } else if (r.requestId !== i.requestId || !same152(r.request, i.request)) return failure152();
  return r;
}
export async function executarBridge152(client: Client151 | null, rawContext: unknown, raw: unknown): Promise<ReciboBridge152> {
  const i = input152(intencaoBridge152, raw), c = context152(rawContext, i);
  return confirmarRecibo152(await call152(client, 'rpc_leads151_comando', {
    p_user_id: c.ownerId, p_generation: c.generation, p_request_id: i.requestId, p_request: i.request,
  }), i, c);
}
type Cursor152 = { instante: string; id: string };
function compare152(a: Cursor152, b: Cursor152): number {
  const x = tempoBridge152(a.instante), y = tempoBridge152(b.instante);
  return x < y ? -1 : x > y ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
export async function consultarFonte152(client: Client151 | null, rawContext: unknown, raw: unknown): Promise<LeituraFonte152> {
  const i = input152(fonteInput152, raw), c = context152(rawContext, i);
  const r = output152(leituraFonte152, await call152(client, 'rpc_leads151_consultar', {
    p_user_id: c.ownerId, p_generation: c.generation, p_request: { acao: 'fonte_autocadastro', id: i.id, cursor: i.cursor },
  }));
  owner152(r, c);
  if (r.leadId !== i.id) return failure152();
  // O banco usa clock_timestamp() sob seus fences; a camada HTTP tampouco entrega
  // identificação cujo prazo já cruzou durante o transporte. Não converte erro em vazio.
  if (r.fonte?.identificacao !== null && r.fonte?.identificacao !== undefined && tempoBridge152(r.fonte.expiraEmFonte) <= tempoBridge152(new Date().toISOString())) return failure152();
  const key = (e: { instante: string; id: string }): Cursor152 => ({ instante: e.instante, id: e.id });
  if (r.eventos.some((e, n) => (i.cursor !== null && compare152(key(e), i.cursor) >= 0) || (n > 0 && compare152(key(e), key(r.eventos[n - 1]!)) >= 0))) return failure152();
  if (r.nextCursor !== null && (r.eventos.length !== 25 || compare152(r.nextCursor, key(r.eventos[r.eventos.length - 1]!)) !== 0)) return failure152();
  return r;
}
