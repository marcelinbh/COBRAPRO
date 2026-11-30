import { z } from 'zod';
import { validatedContractCollectorsShape91, validatedContractCollectorsCoerentes91 } from './validatedContractCollectors91';
import { int32_51, hash51, date51 } from '../../../shared/obrigacoes51';
import { AVISO_COBERTURA90, MENSAGEM_INDISPONIVEL90, type ParcelasCobertura90 } from '../../../shared/parcelas90Leitura';

// Fronteira CLIENT de leitura; não autoriza operações, não calcula saldo/cotação.
export type ConsultaCalendario90 = {
  data?: unknown; error?: unknown; isError?: boolean; isPending?: boolean;
  isLoading?: boolean; isFetching?: boolean; isSuccess?: boolean;
  status?: string; fetchStatus?: string;
};
export function consultaCalendarioPronta90(q: ConsultaCalendario90): boolean {
  return q.data !== undefined && !q.error && !q.isError && !q.isPending &&
    !q.isLoading && !q.isFetching && q.isSuccess === true && q.status === 'success' &&
    q.fetchStatus === 'idle';
}
export const sessaoCalendario90 = z.object({ ownerId: int32_51, sessionScope: hash51 }).strict();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const cobertura = z.object({
  version: z.literal('parcelas_read_coverage90_v1'), userId: int32_51, dataReferencia: date51,
  rows: z.array(z.unknown()),
  validatedContractCollectors: validatedContractCollectorsShape91.optional(),
  unavailableContracts: z.array(z.object({ contratoId: int32_51,
    reason: z.literal('residual_parcial_ambiguo51'), message: z.literal(MENSAGEM_INDISPONIVEL90),
  }).strict()),
  coverage: z.object({ scopedContracts: count, validatedContracts: count, unavailableContracts: count,
    scopedParcelas: count, validatedParcelas: count, returnedParcelas: count,
    complete: z.boolean(), filterMembership: z.enum(['known', 'unknown']),
  }).strict(),
  totals: z.object({ scope: z.literal('carteira_autorizada'), state: z.enum(['unknown', 'not_calculated']), global: z.null() }).strict(),
  warning: z.string().nullable(),
}).strict();
/** Valida somente protocolo/identidade/bijeção de IDs. Linhas são o DTO51 REAL,
 * sem segunda definição de fórmulas/shape financeiro, e retornam sem conversão. */
export function coberturaCalendario90(value: unknown, ownerId: number | null, hoje: string): ParcelasCobertura90 | null {
  const parsed = cobertura.safeParse(value);
  if (!parsed.success || parsed.data.userId !== ownerId || parsed.data.dataReferencia !== hoje) return null;
  const d = parsed.data, c = d.coverage;
  if (c.scopedContracts !== c.validatedContracts + c.unavailableContracts ||
    c.unavailableContracts !== d.unavailableContracts.length ||
    c.returnedParcelas !== d.rows.length || c.returnedParcelas > c.validatedParcelas ||
    c.validatedParcelas > c.scopedParcelas || c.complete !== (c.unavailableContracts === 0) ||
    c.filterMembership !== (c.complete ? 'known' : 'unknown') ||
    d.totals.state !== (c.complete ? 'not_calculated' : 'unknown') ||
    d.warning !== (c.complete ? null : AVISO_COBERTURA90)) return null;
  const unavailable = new Set(d.unavailableContracts.map(a => a.contratoId));
  if (unavailable.size !== d.unavailableContracts.length) return null;
  const ids = new Set<number>(), contracts = new Set<number>();
  for (const raw of d.rows) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const p = raw as Record<string, unknown>;
    if (!int32_51.safeParse(p.id).success || !int32_51.safeParse(p.contratoId).success ||
      ids.has(p.id as number) || unavailable.has(p.contratoId as number) ||
      ['ownerId', 'userId', 'user_id'].some(k => k in p && p[k] !== ownerId)) return null;
    ids.add(p.id as number); contracts.add(p.contratoId as number);
  }
  if (contracts.size > c.validatedContracts) return null;
  if (!validatedContractCollectorsCoerentes91(value as ParcelasCobertura90)) return null;
  return value as ParcelasCobertura90;
}
// Apenas contador de identidade; NÃO cache, storage, sessão ou default global.
let sequenciaCalendario90 = 0;
export type EpochCalendario90 = Readonly<{ key: string; epoch: number }>;
export function novoEpochCalendario90(key: string): EpochCalendario90 {
  if (sequenciaCalendario90 >= Number.MAX_SAFE_INTEGER) throw Error('Identidade de leitura esgotada.');
  return Object.freeze({ key, epoch: ++sequenciaCalendario90 });
}
export type SelecaoCalendario90 = Readonly<{
  epoch: EpochCalendario90; data: ParcelasCobertura90 | null; pronta: boolean;
}>;
export function selecaoCalendarioViva90(live: SelecaoCalendario90 | null, selection: SelecaoCalendario90): boolean {
  return live === selection && selection.pronta && selection.data !== null;
}
export function criterioCalendario90(data: ParcelasCobertura90, quantidadeB: number, filtroBloqueado = false) {
  const desconhecido = !data.coverage.complete || filtroBloqueado;
  return Object.freeze({ desconhecido, vazioConfirmado: !desconhecido && quantidadeB === 0,
    contagemGlobal: desconhecido ? null : quantidadeB, totalGlobal: null,
  });
}

/** Filtro somente B: nunca lê koletorId da row nem infere vínculo por lista/nome.
 * Todos inclui B com koletorId null; específico sem extensão segue aviso90 honesto. */
export function filtrarCobradorCalendario91(data: ParcelasCobertura90 | null, criterio: string) {
  if (!data) return { bloqueado: criterio !== 'todos', rows: [] };
  if (criterio === 'todos') return { bloqueado: false, rows: data.rows };
  const id = int32_51.safeParse(Number(criterio));
  if (!id.success || String(id.data) !== criterio || data.validatedContractCollectors === undefined)
    return { bloqueado: true, rows: [] };
  const byContract = new Map(data.validatedContractCollectors.map(m => [m.contratoId, m.koletorId]));
  return { bloqueado: false, rows: data.rows.filter(p => byContract.get(p.contratoId) === id.data) };
}
