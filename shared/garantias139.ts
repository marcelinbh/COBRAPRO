import { z } from 'zod';

export const MAX_GARANTIAS139 = 20;
export const garantia139Schema = z.object({
  descricao: z.string().trim().min(1, 'Informe a descrição do bem.').max(500),
  valorCombinado: z.string().regex(/^(0|[1-9]\d{0,9})\.\d{2}$/).nullable(),
  observacoes: z.string().trim().max(1000),
}).strict();
export const garantias139Schema = z.array(garantia139Schema).max(MAX_GARANTIAS139);
export type Garantia139 = z.infer<typeof garantia139Schema>;
const id139 = z.number().int().positive().max(2147483647);
export const consultaGarantias139Schema = z.object({ ownerId: id139, sessionScope: z.string().regex(/^[a-f0-9]{64}$/), contratoId: id139 }).strict();
export const salvarGarantias139Schema = consultaGarantias139Schema.extend({
  chave: z.string().uuid(), versaoEsperada: z.number().int().min(0).max(2147483646), garantias: garantias139Schema,
}).strict();
export const estadoGarantias139Schema = z.object({ ownerId: id139, contratoId: id139, versao: z.number().int().min(0).max(2147483647), garantias: garantias139Schema }).strict();
export type EstadoGarantias139 = z.infer<typeof estadoGarantias139Schema>;

/** Valor combinado é descritivo; nunca desconta ou aumenta a dívida. */
export function valorGarantia139(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d{1,10}(?:[.,]\d{1,2})?$/.test(text)) throw new Error('Informe o valor combinado sem separador de milhar e com até dois centavos.');
  const [inteiro, centavos = ''] = text.replace(',', '.').split('.');
  return `${BigInt(inteiro)}.${centavos.padEnd(2, '0')}`;
}
export function moedaGarantia139(value: string | null): string {
  if (value === null) return 'Não informado';
  const [inteiro, centavos] = value.split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}
