import { z } from 'zod';
import { validatedContractCollectorsShape91, validatedContractCollectorsCoerentes91 } from './validatedContractCollectors91';
import { int32_51, hash51 } from '../../../shared/obrigacoes51';
import { AVISO_COBERTURA90, MENSAGEM_INDISPONIVEL90, type ParcelasCobertura90 } from '../../../shared/parcelas90Leitura';

export type Consulta90 = {
  data?: unknown; error?: unknown; isError?: boolean; isPending?: boolean;
  isLoading?: boolean; isFetching?: boolean; isSuccess?: boolean;
  status?: string; fetchStatus?: string;
};
export function consultaPronta90(q: Consulta90): boolean {
  return !q.isError && !q.error && !q.isPending && !q.isLoading && !q.isFetching &&
    q.fetchStatus !== 'paused' && q.fetchStatus !== 'fetching' &&
    q.status !== 'pending' && q.status !== 'error' && q.isSuccess !== false && q.data !== undefined;
}
export const sessaoParcelas90 = z.object({ ownerId: int32_51, sessionScope: hash51 }).strict();
const count = z.number().int().nonnegative();
const envelope = z.object({
  version: z.literal('parcelas_read_coverage90_v1'), userId: int32_51,
  dataReferencia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rows: z.array(z.unknown()),
  validatedContractCollectors: validatedContractCollectorsShape91.optional(),
  unavailableContracts: z.array(z.object({
    contratoId: int32_51, reason: z.literal('residual_parcial_ambiguo51'),
    message: z.literal(MENSAGEM_INDISPONIVEL90),
  }).strict()),
  coverage: z.object({ scopedContracts: count, validatedContracts: count,
    unavailableContracts: count, scopedParcelas: count, validatedParcelas: count,
    returnedParcelas: count, complete: z.boolean(), filterMembership: z.enum(['known', 'unknown']),
  }).strict(),
  totals: z.object({ scope: z.literal('carteira_autorizada'), state: z.enum(['unknown', 'not_calculated']), global: z.null() }).strict(),
  warning: z.string().nullable(),
}).strict();
/** Somente envelope/identidade e limites de apresentação; não reimplementa prova51.
 * As linhas B são o DTO real51. Nenhuma validação aqui concede capacidade financeira. */
export function coberturaPropria90(value: unknown, ownerId: number | null): ParcelasCobertura90 | null {
  const parsed = envelope.safeParse(value);
  if (!parsed.success || parsed.data.userId !== ownerId) return null;
  const d = parsed.data, c = d.coverage;
  if (c.scopedContracts !== c.validatedContracts + c.unavailableContracts ||
    c.unavailableContracts !== d.unavailableContracts.length ||
    new Set(d.unavailableContracts.map(a => a.contratoId)).size !== d.unavailableContracts.length ||
    c.returnedParcelas !== d.rows.length || c.returnedParcelas > c.validatedParcelas ||
    c.validatedParcelas > c.scopedParcelas || c.complete !== (c.unavailableContracts === 0) ||
    c.filterMembership !== (c.complete ? 'known' : 'unknown') ||
    d.totals.state !== (c.complete ? 'not_calculated' : 'unknown') ||
    d.warning !== (c.complete ? null : AVISO_COBERTURA90)) return null;
  const unavailable = new Set(d.unavailableContracts.map(a => a.contratoId));
  const ids = new Set<number>(), contracts = new Set<number>();
  for (const raw of d.rows) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const p = raw as Record<string, unknown>;
    if (!int32_51.safeParse(p.id).success || !int32_51.safeParse(p.contratoId).success ||
      !int32_51.safeParse(p.clienteId).success || typeof p.clienteNome !== 'string' ||
      ids.has(p.id as number) || unavailable.has(p.contratoId as number) ||
      ['ownerId', 'userId', 'user_id'].some(k => k in p && p[k] !== ownerId)) return null;
    ids.add(p.id as number); contracts.add(p.contratoId as number);
  }
  if (contracts.size > c.validatedContracts) return null;
  if (!validatedContractCollectorsCoerentes91(value as ParcelasCobertura90)) return null;
  // Retorna o objeto original para preservar datas e todos os campos do DTO51.
  return value as ParcelasCobertura90;
}
let epoch90 = 0;
export type Geracao90 = Readonly<{ key: string; epoch: number }>;
export function geracaoParcelas90(key: string): Geracao90 { return Object.freeze({ key, epoch: ++epoch90 }); }
export type Selecao90 = Readonly<{ geracao: Geracao90; data: ParcelasCobertura90 | null; filtro: string; pronta: boolean }>;
export type TicketExport90 = Readonly<{ selecao: Selecao90 }>;
/** Ref compartilhada por Excel/PDF: overlap não cria dois downloads. */
export function iniciarExport90(live: Selecao90 | null, selection: Selecao90, busy: TicketExport90 | null): TicketExport90 | null {
  return !busy && live === selection && selection.pronta && selection.data?.coverage.complete
    ? Object.freeze({ selecao: selection }) : null;
}
export function exportVigente90(live: Selecao90 | null, ticket: TicketExport90, busy: TicketExport90 | null): boolean {
  return busy === ticket && live === ticket.selecao && live.pronta && live.data?.coverage.complete === true;
}
