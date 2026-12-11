import { TRPCError } from '@trpc/server';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131, DATA_GENERATION_MAINTENANCE131, DATA_GENERATION_RELOAD131, DATA_GENERATION_UNAVAILABLE131, parseDataGeneration131, parseGenerationHeader131, type DataGeneration131 } from '../../shared/dataGeneration131';
import type { SupabaseClient } from '@supabase/supabase-js';

export const DATA_GENERATION_READ_TIMEOUT131_MS = 5_000;

export async function readDataGeneration131(provider?: () => Promise<SupabaseClient | null>): Promise<DataGeneration131> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error(DATA_GENERATION_UNAVAILABLE131));
    }, DATA_GENERATION_READ_TIMEOUT131_MS);
  });
  const read = (async () => {
    const getClient = provider ?? (await import('../db')).getSupabaseClientAsync;
    const client = await getClient();
    if (!client || controller.signal.aborted) throw Error();
    const query = client.from('configuracoes').select('valor')
      .eq('chave', DATA_GENERATION_KEY131).is('user_id', null).limit(2) as any;
    const response = typeof query.abortSignal === 'function'
      ? await query.abortSignal(controller.signal)
      : await query;
    if (controller.signal.aborted || response.error || !Array.isArray(response.data) || response.data.length !== 1) throw Error();
    return parseDataGeneration131(response.data[0]?.valor);
  })();
  try {
    return await Promise.race([read, timeout]);
  } catch {
    // Never log provider details, credentials, payloads or assume generation zero.
    throw new TRPCError({ code: 'PRECONDITION_FAILED', message: DATA_GENERATION_UNAVAILABLE131 });
  } finally {
    if (timer !== undefined) clearTimeout(timer);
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
