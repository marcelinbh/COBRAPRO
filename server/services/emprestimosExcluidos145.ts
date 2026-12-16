import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { canonical145, cotarInput145, cotacao145, detalhe145, detalheInput145, executarInput145, exclusao145,
  generation145, id145, lista145, listarInput145, paginaMarcadores145, recuperacao145,
  type Tombstone145, type Exclusao145 } from '../../shared/emprestimosExcluidos145';
import { readDataGeneration131 } from './dataGeneration131';

export type ClientExcluidos145 = { rpc(name: string, args: Record<string, unknown>): PromiseLike<unknown>; from?: (table: string) => any };
export const hashPayload145 = (v: unknown) => createHash('sha256').update(canonical145(v)).digest('hex');
const failure145 = (): never => { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Exclusão sem confirmação. Preserve UUID e pedido exatos; confira a intenção original antes de agir novamente.' }); };
const envelope145 = z.object({ data: z.unknown(), error: z.unknown(), status: z.number().int().optional(),
  statusText: z.string().optional(), count: z.null().optional(), success: z.literal(true).optional() }).strict();
export async function chamarExcluidos145(client: ClientExcluidos145 | null, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Empréstimos excluídos indisponível. Nenhuma exclusão foi confirmada.' });
  let raw;
  try { raw = await client.rpc(name, args); } catch { return failure145(); }
  const parsed = envelope145.safeParse(raw);
  if (!parsed.success) return failure145();
  const r = parsed.data;
  if (r.error !== null) {
    const error = z.object({ code: z.string(), message: z.string().optional(), details: z.string().nullable().optional(), hint: z.string().nullable().optional() }).strict().safeParse(r.error);
    if (!error.success) return failure145();
    const code = error.data.code;
    if (['40001','55P03','40P01','23505'].includes(code)) throw new TRPCError({ code: 'CONFLICT', message: 'Estado ou intenção em conflito. Confira o pedido original e atualize a prévia.' });
    if (code === '42501') throw new TRPCError({ code: 'FORBIDDEN', message: 'Contrato ou exclusão indisponível para este perfil.' });
    if (['22023','22007','22008','22P02','23514'].includes(code)) throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido ou vínculos financeiros inválidos. Nenhum sucesso foi confirmado.' });
    if (['55000','42883','42P01','PGRST202','0A000'].includes(code)) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Exclusão indisponível: geração, migração ou integridade não confirmada.' });
    return failure145();
  }
  if (r.status !== undefined && (r.status < 200 || r.status >= 300)) return failure145();
  return r.data;
}
function owner145(uid: number, v: { ownerId: number }) {
  id145.parse(uid);
  if (v.ownerId !== uid) throw new TRPCError({ code: 'CONFLICT', message: 'Empresa mudou; preserve o pedido anterior.' });
}
export function validarExclusao145(raw: unknown, uid: number, generation: number): Exclusao145 {
  const e = exclusao145.parse(raw);
  if (e.ownerId !== uid || e.generation !== generation || e.autorId !== uid || e.snapshot.autor.id !== uid ||
    e.snapshot.cliente.id !== e.clienteId || e.snapshot.contrato.id !== e.contratoId || e.snapshot.contrato.user_id !== uid ||
    createHash('sha256').update(e.snapshotCanonical).digest('hex') !== e.snapshotHash ||
    !isDeepStrictEqual(JSON.parse(e.snapshotCanonical), e.snapshot)) return failure145();
  for (const row of e.snapshot.parcelas) if (row.contrato_id !== e.contratoId || row.user_id !== uid || row.cliente_id !== e.clienteId) return failure145();
  const parcelas = new Set(e.snapshot.parcelas.map(p => p.id));
  for (const row of e.snapshot.movimentos) if (row.user_id !== uid || (row.contrato_id !== e.contratoId && !parcelas.has(row.parcela_id))) return failure145();
  return e;
}
export async function cotarExclusao145(client: ClientExcluidos145 | null, uid: number, raw: unknown) {
  const i = cotarInput145.parse(raw); owner145(uid, i);
  const r = cotacao145.parse(await chamarExcluidos145(client, 'rpc_cotar_emprestimos_excluidos145', { p_user_id: uid, p_generation: i.generation, p_contrato_id: i.contratoId }));
  if (r.ownerId !== uid || r.generation !== i.generation || r.contratoId !== i.contratoId || r.snapshot.contrato.id !== i.contratoId ||
    r.snapshot.contrato.user_id !== uid || !isDeepStrictEqual(JSON.parse(r.snapshotCanonical), r.snapshot)) return failure145();
  return r;
}
export async function executarExclusao145(client: ClientExcluidos145 | null, uid: number, raw: unknown, conferir = false) {
  const i = executarInput145.parse(raw); owner145(uid, i);
  const r = recuperacao145.parse(await chamarExcluidos145(client, conferir ? 'rpc_conferir_emprestimos_excluidos145' : 'rpc_executar_emprestimos_excluidos145',
    { p_user_id: uid, p_generation: i.generation, p_request_id: i.requestId, p_request: i.request }));
  if (r.ownerId !== uid || r.generation !== i.generation || r.requestId !== i.requestId ||
    canonical145(r.request) !== canonical145(i.request) || r.payloadHash !== hashPayload145(i.request)) return failure145();
  if (r.status === 'confirmada') {
    validarExclusao145(r.exclusao, uid, i.generation);
    if (r.exclusao.contratoId !== i.request.contratoId || r.exclusao.dataEfetiva !== i.request.referencia || r.exclusao.motivo !== i.request.motivo) return failure145();
  } else if (!conferir) return failure145();
  return r;
}
export async function detalheExclusao145(client: ClientExcluidos145 | null, uid: number, raw: unknown) {
  const i = detalheInput145.parse(raw); owner145(uid, i);
  const r = detalhe145.parse(await chamarExcluidos145(client, 'rpc_detalhe_emprestimos_excluidos145', { p_user_id: uid, p_generation: i.generation, p_exclusao_id: i.exclusaoId }));
  if (r.ownerId !== uid || r.generation !== i.generation || r.exclusao.id !== i.exclusaoId) return failure145();
  validarExclusao145(r.exclusao, uid, i.generation);
  return r;
}
export async function listarExclusoes145(client: ClientExcluidos145 | null, uid: number, raw: unknown) {
  const i = listarInput145.parse(raw); owner145(uid, i);
  const r = lista145.parse(await chamarExcluidos145(client, 'rpc_listar_emprestimos_excluidos145', { p_user_id: uid, p_generation: i.generation,
    p_filtros: { busca: i.busca, inicio: i.inicio, fim: i.fim, autorId: i.autorId, motivo: i.motivo }, p_limite: i.limite, p_cursor: i.cursor, p_corte: i.corte }));
  if (r.ownerId !== uid || r.generation !== i.generation || r.itens.length > i.limite || r.itens.length > r.totais.contratos ||
    (i.corte && r.corte !== i.corte) || r.itens.some((e, n) => e.ownerId !== uid || e.generation !== i.generation || e.autorId !== uid ||
      Date.parse(e.registradoEm) > Date.parse(r.corte) || (n > 0 && (e.registradoEm > r.itens[n-1]!.registradoEm ||
      (e.registradoEm === r.itens[n-1]!.registradoEm && e.id >= r.itens[n-1]!.id))))) return failure145();
  if (r.nextCursor && (r.itens.length !== i.limite || r.nextCursor.id !== r.itens.at(-1)?.id || r.nextCursor.registradoEm !== r.itens.at(-1)?.registradoEm)) return failure145();
  return r;
}
/** Marcadores auditados; não cachear e não converter falha em []. O corte é usado em todas as páginas. */
export async function lerMarcadoresExclusoes145(client: ClientExcluidos145 | null, uid: number, contratoIds?: readonly number[], generation?: number): Promise<Tombstone145[]> {
  id145.parse(uid);
  const ids = contratoIds === undefined ? null : z.array(id145).max(500).parse([...new Set(contratoIds)]);
  let g = generation;
  if (g === undefined) { const current = await readDataGeneration131(client?.from ? async () => client as any : undefined); if (current.maintenance) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Dados em manutenção.' }); g = current.generation; }
  generation145.parse(g);
  const rows: Tombstone145[] = []; let after = 0; let corte: string | null = null; let total: number | null = null;
  do {
    const page = paginaMarcadores145.parse(await chamarExcluidos145(client, 'rpc_marcadores_emprestimos_excluidos145', {
      p_user_id: uid, p_generation: g, p_after: after, p_limite: 500, p_corte: corte, p_contrato_ids: ids }));
    if (page.ownerId !== uid || page.generation !== g || (corte !== null && corte !== page.corte) || (total !== null && total !== page.total) ||
      page.itens.some((row, n) => row.contratoId <= after || (ids && !ids.includes(row.contratoId)) || (n > 0 && row.contratoId <= page.itens[n-1]!.contratoId)) ||
      (page.nextAfter !== null && (page.itens.length !== 500 || page.nextAfter !== page.itens.at(-1)?.contratoId))) return failure145();
    corte = page.corte; total = page.total; rows.push(...page.itens);
    if (rows.length > total) return failure145();
    if (page.nextAfter === null) break;
    after = page.nextAfter;
  } while (true);
  if (rows.length !== total) return failure145();
  return rows;
}
/** Sem alterar ledger real: separa a projeção operacional dos movimentos de contratos excluídos. */
export function particionarLedgerExcluidos145<T extends { id: number; contrato_id?: number | null; parcela_id?: number | null }>(rows: readonly T[], tombstones: readonly Tombstone145[]) {
  const contracts = new Set(tombstones.map(t => t.contratoId)), parcelas = new Set(tombstones.flatMap(t => t.parcelaIds)), tx = new Set(tombstones.flatMap(t => t.transacaoIds));
  const operacionais: T[] = [], excluidos: T[] = [];
  for (const row of rows) (contracts.has(row.contrato_id!) || parcelas.has(row.parcela_id!) || tx.has(row.id) ? excluidos : operacionais).push(row);
  return { operacionais, excluidos };
}

/** Guarda de ingresso para NOVAS intenções; conferir/replay histórico não deve chamá-la.
 * Para journals sem DML público exige também guarda transacional no writer SQL. */
export async function afirmarContratoOperacional145(client: ClientExcluidos145 | null, uid: number, contratoId: number, generation?: number): Promise<void> {
  id145.parse(contratoId);
  const markers = await lerMarcadoresExclusoes145(client, uid, [contratoId], generation);
  if (markers.length) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Contrato excluído da operação. Novas operações não são permitidas; a cópia e as intenções anteriores permanecem disponíveis.' });
}
