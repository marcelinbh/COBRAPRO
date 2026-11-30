import { z } from 'zod';
import { int32_51 } from '../../../shared/obrigacoes51';

/** Extensão opcional91, sem forma financeira paralela ou autorização de ação. */
export const validatedContractCollectorsShape91 = z.array(z.object({
  contratoId: int32_51, koletorId: int32_51.nullable(),
}).strict());
type EnvelopeCollectors91 = {
  validatedContractCollectors?: { contratoId: number; koletorId: number | null }[];
  coverage: { validatedContracts: number };
  unavailableContracts: { contratoId: number }[];
  rows: unknown[];
};
/** Ausência preserva90; presente inválido (inclusive undefined próprio) é erro global.
 * IDs B podem ter zero rows. A não fornece metadado nem membership de cobrador. */
export function validatedContractCollectorsCoerentes91(data: EnvelopeCollectors91): boolean {
  if (!Object.hasOwn(data, 'validatedContractCollectors')) return true;
  const parsed = validatedContractCollectorsShape91.safeParse(data.validatedContractCollectors);
  if (!parsed.success || parsed.data.length !== data.coverage.validatedContracts) return false;
  const ids = new Set(parsed.data.map(m => m.contratoId));
  if (ids.size !== parsed.data.length || data.unavailableContracts.some(a => ids.has(a.contratoId))) return false;
  return data.rows.every(raw => !!raw && typeof raw === 'object' && !Array.isArray(raw) &&
    ids.has((raw as { contratoId: number }).contratoId));
}
