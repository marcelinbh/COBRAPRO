// Ownership: AUTHOR-promessas / 143. Operacional; nunca representa recebimento.
import { z } from 'zod';

export const id143 = z.number().int().positive().max(2147483647);
export const generation143 = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const uuid143 = z.string().uuid().transform(value => value.toLowerCase());
export const hash143 = z.string().regex(/^[a-f0-9]{64}$/);
export function dataCivil143(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '0001-01-01') return false;
  const year = Number(value.slice(0, 4)), month = Number(value.slice(5, 7)), day = Number(value.slice(8, 10));
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return month >= 1 && month <= 12 && day >= 1 && day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]!;
}
const date143 = z.string().refine(dataCivil143, 'Informe uma data civil válida.');
const descricao143 = z.string().trim().min(1).max(1000).refine(v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v));
export const estado143 = z.enum(['pendente', 'cumprida', 'descumprida', 'cancelada']);
const campos143 = { tipo: z.enum(['promessa', 'acordo']), dataPrometida: date143, descricao: descricao143 };
export const request143 = z.discriminatedUnion('acao', [
  z.object({ contratoId: id143, acao: z.literal('criar'), ...campos143 }).strict(),
  z.object({ contratoId: id143, acao: z.literal('alterar'), id: uuid143,
    revisaoEsperada: z.number().int().min(1).max(2147483646), ...campos143, estado: estado143 }).strict(),
]);
export const scope143 = z.object({ ownerId: id143, sessionScope: hash143, generation: generation143, contratoId: id143 }).strict();
export const listarInput143 = scope143.extend({ cursor: uuid143.nullable().default(null), eventosCursor: id143.nullable().default(null) }).strict();
export const intencaoInput143 = scope143.extend({ requestId: uuid143, request: request143 }).strict().refine(v => v.request.contratoId === v.contratoId);
export type Intencao143 = z.infer<typeof intencaoInput143>;
export type Request143 = z.infer<typeof request143>;
export const registro143 = z.object({ id: uuid143, ownerId: id143, generation: generation143, contratoId: id143,
  clienteId: id143, ...campos143, estado: estado143, revisao: z.number().int().min(1).max(2147483647),
  criadoPor: id143, criadoEm: z.string().datetime({ offset: true }), atualizadoEm: z.string().datetime({ offset: true }),
}).strict();
export type Registro143 = z.infer<typeof registro143>;
export const evento143 = z.object({ ordem: id143, requestId: uuid143, payloadHash: hash143,
  request: request143, anterior: registro143.nullable(), registro: registro143, actorId: id143,
  registradoEm: z.string().datetime({ offset: true }),
}).strict();
export const lista143 = z.object({ ownerId: id143, generation: generation143, contratoId: id143, clienteId: id143,
  registros: z.array(registro143).max(20), eventos: z.array(evento143).max(20),
  nextCursor: uuid143.nullable(), nextEventosCursor: id143.nullable(),
}).strict();
export type Lista143 = z.infer<typeof lista143>;
export const resultado143 = z.object({ ownerId: id143, generation: generation143, contratoId: id143,
  requestId: uuid143, payloadHash: hash143, request: request143, evento: evento143,
}).strict();
export type Resultado143 = z.infer<typeof resultado143>;
export const recuperacao143 = z.discriminatedUnion('status', [
  resultado143.extend({ status: z.literal('confirmada') }).strict(),
  z.object({ status: z.literal('nao_confirmada'), ownerId: id143, generation: generation143,
    contratoId: id143, requestId: uuid143, payloadHash: hash143, request: request143 }).strict(),
]);

/** JSONB do PostgreSQL: chaves em ordem de comprimento UTF-8 e bytes, espaços fixos.
 * Restrito aos contratos acima (números inteiros, strings, objetos e null). */
export function jsonbCanonical143(value: unknown): string {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (Array.isArray(value)) return '[' + value.map(jsonbCanonical143).join(', ') + ']';
  if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) throw Error('Payload143 inválido.');
  const encoder = new TextEncoder();
  const keys = Object.keys(value).sort((a, b) => {
    const aa = encoder.encode(a), bb = encoder.encode(b);
    if (aa.length !== bb.length) return aa.length - bb.length;
    for (let i = 0; i < aa.length; i++) if (aa[i] !== bb[i]) return aa[i]! - bb[i]!;
    return 0;
  });
  return '{' + keys.map(key => JSON.stringify(key) + ': ' + jsonbCanonical143((value as Record<string, unknown>)[key])).join(', ') + '}';
}
export function validarResultado143(raw: unknown, input: Intencao143): Resultado143 {
  const r = resultado143.parse(raw), e = r.evento, x = e.registro, q = input.request;
  if (r.ownerId !== input.ownerId || r.generation !== input.generation || r.contratoId !== input.contratoId ||
    r.requestId !== input.requestId || jsonbCanonical143(r.request) !== jsonbCanonical143(q) ||
    e.requestId !== r.requestId || e.payloadHash !== r.payloadHash || jsonbCanonical143(e.request) !== jsonbCanonical143(q) ||
    e.actorId !== input.ownerId || x.ownerId !== input.ownerId || x.generation !== input.generation || x.contratoId !== input.contratoId ||
    x.criadoPor !== input.ownerId || x.tipo !== q.tipo || x.dataPrometida !== q.dataPrometida || x.descricao !== q.descricao ||
    (q.acao === 'criar' ? e.anterior !== null || x.revisao !== 1 || x.estado !== 'pendente' :
      !e.anterior || e.anterior.id !== q.id || e.anterior.ownerId !== input.ownerId || e.anterior.generation !== input.generation ||
      e.anterior.contratoId !== input.contratoId || e.anterior.clienteId !== x.clienteId || e.anterior.estado !== 'pendente' ||
      e.anterior.revisao !== q.revisaoEsperada || x.id !== q.id || x.revisao !== q.revisaoEsperada + 1 || x.estado !== q.estado)) {
    throw Error('Confirmação143 divergente; preserve UUID e payload.');
  }
  return r;
}
export function validarLista143(raw: unknown, input: z.infer<typeof listarInput143>): Lista143 {
  const r = lista143.parse(raw);
  if (r.ownerId !== input.ownerId || r.generation !== input.generation || r.contratoId !== input.contratoId ||
    r.registros.some((x, n) => x.ownerId !== input.ownerId || x.generation !== input.generation || x.contratoId !== input.contratoId ||
      x.clienteId !== r.clienteId || x.criadoPor !== input.ownerId || (input.cursor !== null && x.id <= input.cursor) ||
      (n > 0 && x.id <= r.registros[n - 1]!.id)) ||
    r.eventos.some((e, n) => e.actorId !== input.ownerId || e.registro.clienteId !== r.clienteId ||
      (input.eventosCursor !== null && e.ordem <= input.eventosCursor) || (n > 0 && e.ordem <= r.eventos[n - 1]!.ordem) ||
      !validarResultado143({ ownerId: r.ownerId, generation: r.generation, contratoId: r.contratoId,
        requestId: e.requestId, payloadHash: e.payloadHash, request: e.request, evento: e },
        { ...input, requestId: e.requestId, request: e.request })) ||
    (r.nextCursor !== null && (r.registros.length !== 20 || r.nextCursor !== r.registros.at(-1)?.id)) ||
    (r.nextEventosCursor !== null && (r.eventos.length !== 20 || r.nextEventosCursor !== r.eventos.at(-1)?.ordem))) throw Error('Leitura143 não confirmada.');
  return r;
}
