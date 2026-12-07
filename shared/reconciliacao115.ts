import { z } from 'zod';

export const MAX_CONTAS115 = 1000;
export const int32_115Schema = z.number().int().min(1).max(2147483647);
const nonnegative115Schema = z.number().int().min(0).max(2147483647);
export const hash115Schema = z.string().regex(/^[a-f0-9]{64}$/);
const uuid115Schema = z.string().uuid();
const motivo115Schema = z.string().min(20).max(500).refine(value => value === value.trim(), 'Use texto já normalizado.');
const evidencia115Schema = z.string().min(20).max(1000).refine(value => value === value.trim(), 'Use texto já normalizado.');

export const sessao115Schema = z.object({
  ownerId: int32_115Schema,
  sessionScope: hash115Schema,
}).strict();

export const listar115InputSchema = z.object({
  sessionScope: hash115Schema,
  offset: nonnegative115Schema.default(0),
  limit: z.number().int().min(1).max(50).default(25),
}).strict();

export const cotar115InputSchema = z.object({
  sessionScope: hash115Schema,
  contratoId: int32_115Schema,
  contaId: int32_115Schema,
}).strict();

/** Immutable payload: validation never trims or rewrites an intent being retried. */
export const intent115Schema = z.object({
  idempotencyKey: uuid115Schema,
  contratoId: int32_115Schema,
  contaId: int32_115Schema,
  estadoHash: hash115Schema,
  motivo: motivo115Schema,
  evidencia: evidencia115Schema,
}).strict();

export const aplicar115InputSchema = z.object({
  sessionScope: hash115Schema,
  intent: intent115Schema,
}).strict();

export const encerrar115InputSchema = aplicar115InputSchema;

export const consultar115InputSchema = z.object({
  sessionScope: hash115Schema,
  idempotencyKey: uuid115Schema,
}).strict();

export const conta115Schema = z.object({
  id: int32_115Schema,
  nome: z.string().min(1).max(200),
}).strict();

export const contrato115Schema = z.object({
  contratoId: int32_115Schema,
  contaAtualId: z.null(),
  candidatas: z.array(conta115Schema).max(MAX_CONTAS115),
  estado: z.enum(['pendente', 'conflito', 'protegido']),
  motivo: z.string().min(1).max(1000),
}).strict().superRefine((value, ctx) => {
  if (new Set(value.candidatas.map(conta => conta.id)).size !== value.candidatas.length) {
    ctx.addIssue({ code: 'custom', message: 'Candidatas duplicadas.' });
  }
});

export const lista115Schema = z.object({
  ownerId: int32_115Schema,
  total: nonnegative115Schema,
  offset: nonnegative115Schema,
  limit: z.number().int().min(1).max(50),
  contratos: z.array(contrato115Schema).max(50),
  contas: z.array(conta115Schema).max(MAX_CONTAS115),
}).strict().superRefine((value, ctx) => {
  const contas = new Set(value.contas.map(conta => conta.id));
  if (contas.size !== value.contas.length || new Set(value.contratos.map(contrato => contrato.contratoId)).size !== value.contratos.length) {
    ctx.addIssue({ code: 'custom', message: 'Identificadores duplicados.' });
  }
  if (value.contratos.some(contrato => contrato.candidatas.some(conta => !contas.has(conta.id)))) {
    ctx.addIssue({ code: 'custom', message: 'Candidata não cadastrada na lista de contas.' });
  }
  const expectedCount = Math.min(value.limit, Math.max(0, value.total - value.offset));
  if (value.contratos.length !== expectedCount) {
    ctx.addIssue({ code: 'custom', message: 'Paginação incoerente.' });
  }
});

export const quote115Schema = z.object({
  ownerId: int32_115Schema,
  contratoId: int32_115Schema,
  contaId: int32_115Schema,
  estadoHash: hash115Schema,
  elegivel: z.boolean(),
  motivo: z.string().min(1).max(1000),
  parcelasVincular: nonnegative115Schema,
}).strict();

export const result115Schema = z.object({
  ownerId: int32_115Schema,
  contratoId: int32_115Schema,
  contaId: int32_115Schema,
  operationId: uuid115Schema,
  status: z.literal('confirmed'),
  repetida: z.boolean(),
}).strict();

/** Persistent SQL fence proves non-execution; generic CONFLICT never does. */
export const closure115Schema = z.discriminatedUnion('status', [
  z.object({ ownerId: int32_115Schema, status: z.literal('confirmed'), result: result115Schema }).strict(),
  z.object({ ownerId: int32_115Schema, status: z.literal('not_executed') }).strict(),
]);

/** not_found is not proof that no execution occurred; only check/retry the same UUID and payload. */
export const consulta115Schema = z.discriminatedUnion('status', [
  z.object({ ownerId: int32_115Schema, status: z.literal('confirmed'), result: result115Schema }).strict(),
  z.object({ ownerId: int32_115Schema, status: z.literal('not_found') }).strict(),
  z.object({ ownerId: int32_115Schema, status: z.literal('not_executed') }).strict(),
]);

/** Only use to create a NEW intent, never on a persisted/retried one. */
export function criarIntent115(input: z.input<typeof intent115Schema>): Intent115 {
  return intent115Schema.parse({ ...input, motivo: input.motivo.trim(), evidencia: input.evidencia.trim() });
}

export type Intent115 = z.infer<typeof intent115Schema>;
export type Sessao115 = z.infer<typeof sessao115Schema>;
export type Listar115Input = z.infer<typeof listar115InputSchema>;
export type Cotar115Input = z.infer<typeof cotar115InputSchema>;
export type Aplicar115Input = z.infer<typeof aplicar115InputSchema>;
export type Consultar115Input = z.infer<typeof consultar115InputSchema>;
export type Encerrar115Input = z.infer<typeof encerrar115InputSchema>;
export type Closure115 = z.infer<typeof closure115Schema>;
export type Conta115 = z.infer<typeof conta115Schema>;
export type Contrato115 = z.infer<typeof contrato115Schema>;
export type Lista115 = z.infer<typeof lista115Schema>;
export type Quote115 = z.infer<typeof quote115Schema>;
export type Result115 = z.infer<typeof result115Schema>;
export type Consulta115 = z.infer<typeof consulta115Schema>;
