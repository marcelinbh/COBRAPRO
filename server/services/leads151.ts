// Etapa151. Nenhuma escrita fora da RPC atômica85; nenhuma tentativa alternativa após falha.
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import {
  scope151, id151, listarInput151, detalheInput151, candidatosInput151, intencao151,
  lista151, detalhe151, candidatos151, respostaComando151, recuperacao151, canonical151,
  type Scope151, type Intencao151, type Comando151, type Registro151, type Evento151,
  type RespostaComando151,
} from '../../shared/leads151';
import { checkSession51 } from './obrigacoes51Rpc';
import { resultadoInputBridge152, type ResultadoBridge152 } from '../../shared/leadsBridge152';
import { confirmarRecibo152, confirmarRecuperacao152 } from './leadsBridge152';

export type Client151 = { rpc(name: 'rpc_leads151_consultar' | 'rpc_leads151_comando', args: Record<string, unknown>): PromiseLike<unknown> };
export type PerfilClient151 = { from(table: 'koletores'): { select(columns: string): { eq(column: string, value: number): { order(column: string): { limit(count: number): PromiseLike<unknown> } } } } };
const failure151 = (): never => { throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Leads sem confirmação. Preserve o mesmo UUID e pedido; consulte o resultado antes de repetir. Timeout não comprova rollback.' }); };
const invalid151 = (): never => { throw new TRPCError({ code: 'BAD_REQUEST', message: 'Pedido de lead inválido. Confira os campos e tente novamente.' }); };
const denied151 = (): never => { throw new TRPCError({ code: 'FORBIDDEN', message: 'Leads indisponíveis para este perfil.' }); };
const envelopeRpc151 = z.object({ data: z.unknown(), error: z.unknown(), status: z.number().int().optional(), statusText: z.string().optional(), count: z.null().optional(), success: z.literal(true).optional() }).strict();
const erroRpc151 = z.object({ code: z.string().max(20), message: z.string().optional(), details: z.string().nullable().optional(), hint: z.string().nullable().optional() }).strict();
function parseInput151<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw);
  if (!p.success) return invalid151();
  return p.data;
}
function output151<S extends z.ZodTypeAny>(schema: S, raw: unknown): z.infer<S> {
  const p = schema.safeParse(raw);
  // Não corrigir silenciosamente DTO/request recebido do banco: normalização pertence à entrada.
  if (!p.success) return failure151();
  try { if (canonical151(raw) !== canonical151(p.data)) return failure151(); }
  catch { return failure151(); }
  return p.data;
}
function context151(rawContext: unknown, input: Scope151): Scope151 {
  const c = parseInput151(scope151, rawContext);
  checkSession51(c.ownerId, c.sessionScope, input);
  if (c.generation !== input.generation) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'A base mudou. Recarregue a página e preserve UUID e pedido.' });
  return c;
}
function envelopeOwner151(r: { ownerId: number; generation: number }, c: Scope151) {
  if (r.ownerId !== c.ownerId || r.generation !== c.generation) return failure151();
}
async function call151(client: Client151 | null, name: 'rpc_leads151_consultar' | 'rpc_leads151_comando', args: Record<string, unknown>): Promise<unknown> {
  if (!client) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Persistência de leads indisponível. Nenhum sucesso foi confirmado.' });
  let raw: unknown;
  try { raw = await client.rpc(name, args); } catch { return failure151(); }
  const p = envelopeRpc151.safeParse(raw);
  if (!p.success) return failure151();
  const r = p.data;
  if (r.error !== null) {
    const e = erroRpc151.safeParse(r.error);
    if (!e.success) return failure151();
    if (['40001', '55P03', '23505', '40P01'].includes(e.data.code)) throw new TRPCError({ code: 'CONFLICT', message: 'Lead ou intenção em conflito. Consulte o mesmo UUID e releia os dados antes de confirmar outra alteração.' });
    if (e.data.code === '42501') return denied151();
    if (e.data.code === 'P0002') throw new TRPCError({ code: 'NOT_FOUND', message: 'Lead ou destino não encontrado.' });
    if (['22023', '22007', '22008', '22P02', '23514'].includes(e.data.code)) return invalid151();
    if (['55000', '42883', '42P01', 'PGRST202', '0A000'].includes(e.data.code)) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Leads indisponíveis nesta base. Recarregue a página; nenhum sucesso foi confirmado.' });
    return failure151();
  }
  if (r.status !== undefined && (r.status < 200 || r.status >= 300)) return failure151();
  return r.data;
}
/** Regra real143: não filtrar ativo na consulta (inativo não pode virar zero=gestor).
 * role admin do usuário não contorna koletor/inativo/ambiguidade. SQL85 reconfere na transação. */
export async function autorizarGestao151(client: PerfilClient151 | null, rawUid: unknown): Promise<void> {
  const uid = parseInput151(id151, rawUid);
  if (!client) return failure151();
  let raw: unknown;
  try { raw = await client.from('koletores').select('id,user_id,perfil,ativo').eq('user_id', uid).order('id').limit(2); } catch { return failure151(); }
  const schema = z.object({ data: z.array(z.object({ id: id151, user_id: id151, perfil: z.enum(['admin', 'gerente', 'koletor']).nullable(), ativo: z.boolean().nullable() }).strict()).max(2), error: z.null(), status: z.number().int().min(200).max(299).optional(), statusText: z.string().optional(), count: z.null().optional() }).strict();
  const p = schema.safeParse(raw);
  if (!p.success) return failure151();
  const rows = p.data.data;
  if (rows.some(r => r.user_id !== uid)) return failure151();
  if (rows.length > 1 || rows.some(r => r.ativo !== true || !['admin', 'gerente'].includes(r.perfil ?? ''))) return denied151();
}
function args151(c: Scope151, request: unknown) { return { p_user_id: c.ownerId, p_generation: c.generation, p_request: request }; }
// Preserva frações de microssegundo de PostgreSQL; Date.parse sozinho perderia o desempate.
function time151(v: string): string {
  const second = v.slice(0, 19);
  const fraction = /\.(\d+)/.exec(v)?.[1] ?? '';
  return second + '.' + fraction.padEnd(20, '0');
}
function inputTime151(v: string): string {
  // Date somente para deslocamento de fuso; a fração original jamais passa pelo arredondamento em ms.
  const second = new Date(v).toISOString().slice(0, 19);
  const fraction = /\.(\d+)/.exec(v)?.[1] ?? '';
  return second + '.' + fraction.padEnd(20, '0');
}
function diaBrasilia151(v: string): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(v));
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
type Cursor = { instante: string; id: string };
function compare151(a: Cursor, b: Cursor): number {
  const x = time151(a.instante), y = time151(b.instante);
  return x < y ? -1 : x > y ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}
function page151<T>(rows: T[], cursor: Cursor | null, next: Cursor | null, key: (r: T) => Cursor) {
  if (rows.some((r, n) => (cursor !== null && compare151(key(r), cursor) >= 0) || (n > 0 && compare151(key(r), key(rows[n - 1]!)) >= 0))) return failure151();
  if (next !== null && (rows.length !== 25 || compare151(next, key(rows[rows.length - 1]!)) !== 0)) return failure151();
}
function checkRegistro151(r: Registro151, c: Scope151, id?: string) {
  if (r.userId !== c.ownerId || (id !== undefined && r.id !== id)) return failure151();
}
function checkEvento151(e: Evento151, r: Registro151, c: Scope151) {
  if (e.userId !== c.ownerId || e.leadId !== r.id || e.versao > r.versao || time151(e.instante) < time151(r.createdAt) || time151(e.instante) > time151(r.updatedAt)) return failure151();
}
function same151(a: unknown, b: unknown) { return canonical151(a) === canonical151(b); }
function checkCommandState151(q: Comando151, r: Registro151, e: Evento151) {
  if (r.id !== q.id || e.tipo !== q.acao || e.versao !== r.versao || time151(e.instante) !== time151(r.updatedAt) || r.versao !== (q.acao === 'criar' ? 1 : q.versaoEsperada + 1)) return failure151();
  if (['criar', 'editar', 'mover', 'nota', 'reabrir'].includes(q.acao) && r.estado !== 'aberto') return failure151();
  if (q.acao === 'criar' && (r.etapa !== 'novo' || time151(r.createdAt) !== time151(r.updatedAt) || time151(r.entradaEtapa) !== time151(r.createdAt))) return failure151();
  if (q.acao === 'criar' || q.acao === 'editar') {
    const d = q.dados;
    for (const k of Object.keys(d) as Array<keyof typeof d>) {
      if (k === 'proximaEm') {
        if ((d.proximaEm === null) !== (r.proximaEm === null) || (d.proximaEm !== null && r.proximaEm !== null && inputTime151(d.proximaEm) !== time151(r.proximaEm))) return failure151();
      } else if (!same151(d[k], r[k])) return failure151();
    }
  }
  if ((q.acao === 'mover' || q.acao === 'reabrir') && (r.etapa !== q.etapa || time151(r.entradaEtapa) !== time151(r.updatedAt))) return failure151();
  if (q.acao === 'nota' && e.descricao !== q.texto) return failure151();
  if (q.acao === 'perder' && (r.estado !== 'perdido' || r.motivo !== q.motivo || r.justificativa !== (q.justificativa || null))) return failure151();
  if (q.acao === 'reabrir' && r.justificativa !== q.justificativa) return failure151();
  if (q.acao === 'duplicar' && (r.estado !== 'duplicado' || r.tipoAlvo !== q.tipoAlvo || r.alvoId !== q.alvoId || r.justificativa !== q.justificativa)) return failure151();
  if (q.acao === 'converter' && (r.estado !== 'convertido' || r.clienteId === null || (q.modo === 'vincular' && r.clienteId !== q.clienteId))) return failure151();
}
function confirmed151(raw: unknown, i: Intencao151, c: Scope151): RespostaComando151 {
  const r = output151(respostaComando151, raw);
  envelopeOwner151(r, c);
  if (r.requestId !== i.requestId || !same151(r.request, i.request)) return failure151();
  checkRegistro151(r.registro, c, i.request.id);
  checkEvento151(r.evento, r.registro, c);
  checkCommandState151(i.request, r.registro, r.evento);
  return r;
}
export async function listarLeads151(client: Client151 | null, rawContext: unknown, raw: unknown) {
  const i = parseInput151(listarInput151, raw), c = context151(rawContext, i);
  const r = output151(lista151, await call151(client, 'rpc_leads151_consultar', args151(c, { acao: 'listar', estado: i.estado, etapa: i.etapa, filtros: i.filtros, cursor: i.cursor })));
  envelopeOwner151(r, c);
  for (const x of r.items) {
    checkRegistro151(x, c);
    if ((i.estado === 'aberto') !== (x.estado === 'aberto') || (i.etapa !== null && x.etapa !== i.etapa) || (i.filtros.origem !== 'todas' && x.origem !== i.filtros.origem)) return failure151();
    const dia = diaBrasilia151(x.createdAt);
    if ((i.filtros.inicio && dia < i.filtros.inicio) || (i.filtros.fim && dia > i.filtros.fim) || (i.filtros.proxima === 'sem_agendamento' && x.proximaEm !== null)) return failure151();
  }
  const ids = new Set(r.items.map(x => x.id));
  if (ids.size !== r.items.length) return failure151();
  const key = (x: Registro151) => ({ instante: i.estado === 'aberto' ? x.entradaEtapa : x.updatedAt, id: x.id });
  page151(r.items, i.cursor, r.nextCursor, key);
  if (i.estado === 'encerrados') { if (r.counts.encerrados < r.items.length) return failure151(); }
  else for (const etapa of ['novo', 'em_contato', 'documentacao', 'em_analise'] as const) if (r.counts[etapa] < r.items.filter(x => x.etapa === etapa).length) return failure151();
  return r;
}
export async function detalharLead151(client: Client151 | null, rawContext: unknown, raw: unknown) {
  const i = parseInput151(detalheInput151, raw), c = context151(rawContext, i);
  const r = output151(detalhe151, await call151(client, 'rpc_leads151_consultar', args151(c, { acao: 'detalhe', id: i.id, cursor: i.cursor })));
  envelopeOwner151(r, c); checkRegistro151(r.registro, c, i.id);
  r.eventos.forEach(e => checkEvento151(e, r.registro, c));
  if (new Set(r.eventos.map(e => e.id)).size !== r.eventos.length || new Set(r.eventos.map(e => e.versao)).size !== r.eventos.length) return failure151();
  page151(r.eventos, i.cursor, r.nextCursor, e => ({ instante: e.instante, id: e.id }));
  // Ordenação é instante/UUID, não versão: empates de relógio não podem mudar o contrato.
  if (i.cursor === null && (r.eventos.length === 0 || time151(r.eventos[0]!.instante) !== time151(r.registro.updatedAt))) return failure151();
  return r;
}
export async function buscarCandidatos151(client: Client151 | null, rawContext: unknown, raw: unknown) {
  const i = parseInput151(candidatosInput151, raw), c = context151(rawContext, i);
  const r = output151(candidatos151, await call151(client, 'rpc_leads151_consultar', args151(c, { acao: 'candidatos', id: i.id, busca: i.busca, offset: i.offset })));
  envelopeOwner151(r, c);
  if (r.offset !== i.offset || (r.hasMore && r.items.length !== 25) || new Set(r.items.map(x => x.id)).size !== r.items.length) return failure151();
  return r;
}
export async function executarLead151(client: Client151 | null, rawContext: unknown, raw: unknown): Promise<ResultadoBridge152> {
  const i = parseInput151(intencao151, raw), c = context151(rawContext, i);
  const r = await call151(client, 'rpc_leads151_comando', { ...args151(c, i.request), p_request_id: i.requestId });
  if (i.request.acao === 'converter' && r !== null && typeof r === 'object' && 'versao' in r && r.versao === 'leads_bridge152_v1') return confirmarRecibo152(r, i, c);
  const manual = confirmed151(r, i, c);
  if (i.request.acao === 'converter' && manual.registro.origem === 'autocadastro') return failure151();
  return manual;
}
export async function consultarResultado151(client: Client151 | null, rawContext: unknown, raw: unknown) {
  const i = parseInput151(resultadoInputBridge152, raw), c = context151(rawContext, i);
  const value = await call151(client, 'rpc_leads151_consultar', args151(c, { acao: 'resultado', requestId: i.requestId, request: i.request }));
  if (i.request.acao === 'converter' || ['importar_autocadastro', 'sincronizar_autocadastro', 'decidir_continuidade_autocadastro'].includes(i.request.acao)) {
    return confirmarRecuperacao152(value, i, c, r => confirmed151(r, parseInput151(intencao151, i), c));
  }
  const manual = parseInput151(intencao151, i);
  const r = output151(recuperacao151, value);
  envelopeOwner151(r, c);
  if (r.status === 'confirmado') confirmed151(r.resultado, manual, c);
  else if (r.requestId !== i.requestId || !same151(r.request, i.request)) return failure151();
  return r;
}
