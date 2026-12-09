import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

export const RETIRED_EVOLUTION_KEY131 = '__cobrapro_retired_evolution131';
export const MAX_RETIRED_EVOLUTION_HASHES131 = 10000;
const UNAVAILABLE131 = 'MARCADOR_EVOLUTION131_INDISPONIVEL';

/** Exact UTF-8 protocol shared with the independently reviewed SQL window.
 * Never hash an unvalidated owner or ID, and never fall back to ID-only matching. */
export function retiredEvolutionHash131(userId: number, messageId: string): string {
  if (!Number.isSafeInteger(userId) || userId <= 0 || typeof messageId !== 'string' ||
      !messageId.trim() || messageId.trim().length > 256) throw new Error(UNAVAILABLE131);
  return createHash('sha256')
    .update('cobrapro:evolution:131:' + String(userId) + ':' + messageId.trim(), 'utf8')
    .digest('hex');
}

export function parseRetiredEvolution131(value: unknown): ReadonlySet<string> {
  try {
    const parsed: unknown = typeof value === 'string' ? JSON.parse(value) : value;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    const marker = parsed as Record<string, unknown>;
    if (Object.keys(marker).sort().join(',') !== 'from_generation,hashes,version' ||
        marker.version !== 1 || marker.from_generation !== 0 || !Array.isArray(marker.hashes) ||
        marker.hashes.length > MAX_RETIRED_EVOLUTION_HASHES131 ||
        !Array.from(marker.hashes).every(hash => typeof hash === 'string' &&
          hash.length === 64 && /^[0-9a-f]{64}$/.test(hash))) throw new Error();
    const hashes = new Set<string>(marker.hashes);
    if (hashes.size !== marker.hashes.length) throw new Error();
    return hashes;
  } catch {
    throw new Error(UNAVAILABLE131);
  }
}

/** Fresh, GLOBAL NULL, exactly one row. APP never creates or repairs this marker. */
export async function readRetiredEvolution131(sb: SupabaseClient): Promise<ReadonlySet<string>> {
  try {
    const { data, error } = await sb.from('configuracoes').select('valor')
      .eq('chave', RETIRED_EVOLUTION_KEY131).is('user_id', null).limit(2);
    if (error || !Array.isArray(data) || data.length !== 1) throw new Error();
    return parseRetiredEvolution131(data[0]?.valor);
  } catch {
    // No provider details, IDs, credentials, cache, bootstrap or legacy fallback.
    throw new Error(UNAVAILABLE131);
  }
}
