import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';
import superjson from 'superjson';
import { apiTrpcFetch131 } from './dataGeneration131';
import type { Garantias139AppRouter } from '../../../server/routers/garantias139';
export const garantiasRpc139 = createTRPCProxyClient<Garantias139AppRouter>({
  links: [httpBatchLink({ url: '/api/trpc', transformer: superjson,
    fetch(input, init) { return apiTrpcFetch131(input, { ...init, credentials: 'include' }); },
  })],
}).garantias139;
