// Ownership: AUTHOR-promessas / 143. Sem fallback financeiro ou persistência local.
import { createHash } from 'node:crypto';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { id143, intencaoInput143, listarInput143, jsonbCanonical143, recuperacao143,
  validarLista143, validarResultado143, type Intencao143 } from '../../shared/promessas143';

export type Client143 = { rpc(name: string, args: Record<string, unknown>): PromiseLike<unknown> };
export const hashPayload143 = (request: unknown) => createHash('sha256').update(jsonbCanonical143(request), 'utf8').digest('hex');
const failure143 = (): never => { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Promessas sem confirmação. Preserve UUID e pedido exatos; timeout não comprova rollback.' }); };
const envelope143 = z.object({ data: z.unknown(), error: z.unknown(), status: z.number().int().optional(),
  statusText: z.string().optional(), count: z.null().optional(), success: z.literal(true).optional() }).strict();
async function call143(client: Client143 | null, name: string, args: Record<string, unknown>) {
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Promessas indisponíveis: persistência não disponível. Nenhuma alteração financeira será feita.' });
  let raw: unknown;
  try { raw = await client.rpc(name, args); } catch { return failure143(); }
  const parsed = envelope143.safeParse(raw);
  if (!parsed.success) return failure143();
  const r = parsed.data;
  if (r.error !== null) {
    const error = z.object({ code: z.string(), message: z.string().optional(), details: z.string().nullable().optional(), hint: z.string().nullable().optional() }).strict().safeParse(r.error);
    if (!error.success) return failure143();
    const c = error.data.code;
    if (['40001', '55P03', '23505', '40P01'].includes(c)) throw new TRPCError({ code: 'CONFLICT', message: 'Promessa em conflito. Confira a intenção exata e releia antes de reconfirmar.' });
    if (c === '42501') throw new TRPCError({ code: 'FORBIDDEN', message: 'Promessas indisponíveis para este perfil ou empréstimo.' });
    if (['22023', '22007', '22008', '22P02', '23514'].includes(c)) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido de promessa inválido. Confira os campos e a revisão.' });
    if (['PGRST202', '42883', '42P01', '55000'].includes(c)) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Promessas indisponíveis: migração ou geração não disponível. Nenhum sucesso foi confirmado.' });
    return failure143();
  }
  if (r.status !== undefined && (r.status < 200 || r.status > 299)) return failure143();
  return r.data;
}
function owner143(uid: number, input: { ownerId: number }) {
  id143.parse(uid);
  if (uid !== input.ownerId) throw new TRPCError({ code: 'CONFLICT', message: 'Empresa mudou. Preserve o pedido anterior.' });
}
function args143(uid: number, input: Intencao143) {
  return { p_user_id: uid, p_generation: input.generation, p_contrato_id: input.contratoId,
    p_request_id: input.requestId, p_request: input.request };
}
function confirmed143(raw: unknown, input: Intencao143) {
  try {
    const r = validarResultado143(raw, input);
    if (r.payloadHash !== hashPayload143(input.request)) return failure143();
    return r;
  } catch { return failure143(); }
}
export async function listarPromessas143(client: Client143 | null, uid: number, raw: unknown) {
  const i = listarInput143.parse(raw); owner143(uid, i);
  const r = await call143(client, 'rpc_listar_promessas143', { p_user_id: uid, p_generation: i.generation,
    p_contrato_id: i.contratoId, p_cursor: i.cursor, p_eventos_cursor: i.eventosCursor });
  try {
    const lista = validarLista143(r, i);
    if (lista.eventos.some(e => e.payloadHash !== hashPayload143(e.request))) return failure143();
    return lista;
  } catch { return failure143(); }
}
export async function salvarPromessa143(client: Client143 | null, uid: number, raw: unknown) {
  const i = intencaoInput143.parse(raw); owner143(uid, i);
  return confirmed143(await call143(client, 'rpc_salvar_promessas143_emprestimos_excluidos145', args143(uid, i)), i);
}
export async function consultarIntencao143(client: Client143 | null, uid: number, raw: unknown) {
  const i = intencaoInput143.parse(raw); owner143(uid, i);
  const rawResult = await call143(client, 'rpc_consultar_intencao_promessas143', args143(uid, i));
  try {
    const r = recuperacao143.parse(rawResult);
    if (r.ownerId !== uid || r.generation !== i.generation || r.contratoId !== i.contratoId ||
      r.requestId !== i.requestId || r.payloadHash !== hashPayload143(i.request) || jsonbCanonical143(r.request) !== jsonbCanonical143(i.request)) return failure143();
    if (r.status === 'confirmada') { const { status, ...result } = r; confirmed143(result, i); }
    return r;
  } catch { return failure143(); }
}
