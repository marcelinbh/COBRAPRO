import { z } from 'zod';
import { dataCivil143 } from './promessas143';

export const id145 = z.number().int().positive().max(2147483647);
export const generation145 = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const hash145 = z.string().regex(/^[a-f0-9]{64}$/);
export const uuid145 = z.string().uuid().transform(v => v.toLowerCase());
export const data145 = z.string().refine(dataCivil143, 'Data civil inválida.');
export const instante145 = z.string().datetime({ offset: true });
export const dinheiro145 = z.string().regex(/^-?(0|[1-9][0-9]{0,24})\.[0-9]{2}$/);
const texto145 = (min: number, max: number) => z.string().trim().min(min).max(max).refine(v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v));
export const escopo145 = z.object({ ownerId: id145, sessionScope: hash145, generation: generation145 }).strict();
export const cotarInput145 = escopo145.extend({ contratoId: id145 }).strict();
export const request145 = z.object({ contratoId: id145, estadoHash: hash145, referencia: data145, motivo: texto145(3, 500),
  destinoSaldo: z.literal('retirada_operacional'), reconheceRetirada: z.literal(true), reconheceSemDevolucao: z.literal(true) }).strict();
export const executarInput145 = escopo145.extend({ requestId: uuid145, request: request145 }).strict();
export const detalheInput145 = escopo145.extend({ exclusaoId: uuid145 }).strict();
export const cursor145 = z.object({ registradoEm: instante145, id: uuid145 }).strict();
export const listarInput145 = escopo145.extend({ busca: texto145(0, 200).default(''), inicio: data145.nullable().default(null),
  fim: data145.nullable().default(null), autorId: id145.nullable().default(null), motivo: texto145(0, 500).default(''),
  limite: z.number().int().min(1).max(100).default(25), cursor: cursor145.nullable().default(null), corte: instante145.nullable().default(null)
}).strict().refine(v => !v.inicio || !v.fim || v.inicio <= v.fim, 'Período invertido.').refine(v => !v.cursor || !!v.corte, 'Cursor exige corte.');
export const marcadoresInput145 = escopo145.extend({ contratoIds: z.array(id145).max(500) }).strict();
export const impacto145 = z.object({ capitalOriginal: dinheiro145, saldoObrigacaoRetirado: dinheiro145,
  entradasRetiradas: dinheiro145, saidasRetiradas: dinheiro145, liquidoRetirado: dinheiro145,
  quantidadePagamentos: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), caixaRealAlterado: z.literal(false) }).strict();
const linha145 = z.record(z.string(), z.unknown());
export const snapshot145 = z.object({ contrato: linha145, cliente: z.object({ id: id145, nome: z.string(), cpf: z.string().nullable() }).strict(),
  parcelas: z.array(linha145), pagamentos: z.array(linha145), movimentos: z.array(linha145), estadoObrigacoes: linha145,
  componentesPagamentos: z.literal('nao_disponiveis_no_ledger'), autor: z.object({ id: id145, nome: z.string().nullable() }).strict()
}).strict();
export const cotacao145 = z.object({ ownerId: id145, generation: generation145, contratoId: id145, estadoHash: hash145,
  referencia: data145, impacto: impacto145, snapshot: snapshot145, snapshotCanonical: z.string() }).strict();
export const exclusao145 = z.object({ id: uuid145, ownerId: id145, generation: generation145, contratoId: id145, clienteId: id145,
  autorId: id145, autorNome: z.string().nullable(), motivo: texto145(3, 500), registradoEm: instante145, dataEfetiva: data145,
  versao: z.literal(1), snapshotHash: hash145, snapshot: snapshot145, snapshotCanonical: z.string(), impacto: impacto145 }).strict();
export const itemLista145 = exclusao145.omit({ snapshot: true, snapshotCanonical: true }).extend({ clienteNome: z.string(),
  documentoMascarado: z.string().nullable(), statusAnterior: z.string().nullable(), dataInicio: data145.nullable(), quantidadeParcelas: z.number().int().nonnegative() }).strict();
export const totais145 = z.object({ contratos: z.number().int().nonnegative(), capitalOriginal: dinheiro145, recebimentosPreservados: dinheiro145,
  pagamentosPreservados: z.number().int().nonnegative(), saidasPreservadas: dinheiro145, saldoRetirado: dinheiro145 }).strict();
export const lista145 = z.object({ ownerId: id145, generation: generation145, corte: instante145, itens: z.array(itemLista145).max(100),
  totais: totais145, nextCursor: cursor145.nullable() }).strict();
export const detalhe145 = z.object({ ownerId: id145, generation: generation145, exclusao: exclusao145 }).strict();
const recibo145 = z.object({ ownerId: id145, generation: generation145, requestId: uuid145, request: request145, payloadHash: hash145 }).strict();
export const confirmacao145 = recibo145.extend({ status: z.literal('confirmada'), exclusao: exclusao145 }).strict();
export const recuperacao145 = z.discriminatedUnion('status', [confirmacao145,
  recibo145.extend({ status: z.literal('nao_executada') }).strict()]);
export const tombstone145 = z.object({ contratoId: id145, parcelaIds: z.array(id145), transacaoIds: z.array(id145) }).strict();
export const paginaMarcadores145 = z.object({ ownerId: id145, generation: generation145, corte: instante145,
  itens: z.array(tombstone145).max(500), total: z.number().int().nonnegative(), nextAfter: id145.nullable() }).strict();
export const marcadores145 = z.object({ ownerId: id145, generation: generation145, excluidos: z.array(id145).max(500) }).strict();
export type Escopo145 = z.infer<typeof escopo145>;
export type Intencao145 = z.infer<typeof executarInput145>;
export type Exclusao145 = z.infer<typeof exclusao145>;
export type Cotacao145 = z.infer<typeof cotacao145>;
export type Lista145 = z.infer<typeof lista145>;
export type Tombstone145 = z.infer<typeof tombstone145>;
/** Payloads145 usam somente inteiros e conservam os bytes143. A comparação de
 * snapshots físicos também aceita taxas/números JSON finitos. A prova SHA256 do
 * snapshot SEMPRE usa snapshotCanonical original do SQL, nunca esta recodificação. */
export function canonical145(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw Error('Número145 inválido.');
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return '[' + value.map(canonical145).join(', ') + ']';
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) throw Error('JSON145 inválido.');
  const encoder = new TextEncoder();
  const keys = Object.keys(value).sort((a, b) => {
    const aa = encoder.encode(a), bb = encoder.encode(b);
    if (aa.length !== bb.length) return aa.length - bb.length;
    for (let i = 0; i < aa.length; i++) if (aa[i] !== bb[i]) return aa[i]! - bb[i]!;
    return 0;
  });
  return '{' + keys.map(key => JSON.stringify(key) + ': ' + canonical145((value as Record<string, unknown>)[key])).join(', ') + '}';
}
