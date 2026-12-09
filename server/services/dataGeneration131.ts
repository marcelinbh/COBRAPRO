import { TRPCError } from '@trpc/server';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131, DATA_GENERATION_MAINTENANCE131, DATA_GENERATION_RELOAD131, DATA_GENERATION_UNAVAILABLE131, parseDataGeneration131, parseGenerationHeader131, type DataGeneration131 } from '../../shared/dataGeneration131';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function readDataGeneration131(provider?: () => Promise<SupabaseClient | null>): Promise<DataGeneration131> {
  try {
    const getClient = provider ?? (await import('../db')).getSupabaseClientAsync;
    const client = await getClient();
    if (!client) throw Error();
    const { data, error } = await client.from('configuracoes').select('valor')
      .eq('chave', DATA_GENERATION_KEY131).is('user_id', null).limit(2);
    if (error || !Array.isArray(data) || data.length !== 1) throw Error();
    return parseDataGeneration131(data[0]?.valor);
  } catch {
    // Never log provider details, credentials, payloads or assume generation zero.
    throw new TRPCError({ code: 'PRECONDITION_FAILED', message: DATA_GENERATION_UNAVAILABLE131 });
  }
}

export async function assertDataGeneration131(headers: Record<string, unknown>): Promise<void> {
  const state = await readDataGeneration131();
  if (state.maintenance) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: DATA_GENERATION_MAINTENANCE131 });
  if (parseGenerationHeader131(headers[DATA_GENERATION_HEADER131]) !== state.generation) {
    throw new TRPCError({ code: 'PRECONDITION_FAILED', message: DATA_GENERATION_RELOAD131 });
  }
  // Ingress only: workers already past this point MUST be drained before the reset deletes data.
}
