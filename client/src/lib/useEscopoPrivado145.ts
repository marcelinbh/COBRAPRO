import { useEffect, useReducer, useRef, useSyncExternalStore } from 'react';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';

type Consulta145 = { isSuccess: boolean; isFetching: boolean; isPending: boolean; isError: boolean; fetchStatus: string };
const pronta145 = (q: Consulta145) => q.isSuccess && !q.isFetching && !q.isPending && !q.isError && q.fetchStatus !== 'paused';
export type Escopo145 = { ownerId: number; sessionScope: string; generation: number };
type Ticket145 = { identity: string; epoch: number; alive: boolean; controllers: Set<AbortController> };
let nonce145 = 0;

/** Cache privado por montagem/sessão; revalidação da identidade revoga continuações antigas. */
export function useEscopoPrivado145(contexto: string) {
  const nonce = useRef(++nonce145);
  const generation = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, () => null);
  const block = useSyncExternalStore(subscribeGeneration131, generationBlock131, () => null);
  const utils = trpc.useUtils();
  const auth = trpc.auth.me.useQuery(undefined, {
    retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: true,
    queryKeyHashFn: key => hashKey(['auth-exclusoes145', nonce.current, key]), trpc: { abortOnUnmount: true },
  });
  const ownerId = typeof auth.data?.id === 'number' && Number.isSafeInteger(auth.data.id) && auth.data.id > 0 ? auth.data.id : 0;
  const authPronta = pronta145(auth) && ownerId > 0 && !block && generation?.owner === ownerId &&
    generation.generation === auth.data?.dataGeneration131 && auth.data?.maintenance131 === false;
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authPronta, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: true,
    queryKeyHashFn: key => hashKey(['sessao-exclusoes145', nonce.current, ownerId, generation?.generation, key]), trpc: { abortOnUnmount: true },
  });
  const sessionScope = session.data?.sessionScope ?? '';
  const ready = authPronta && pronta145(session) && session.data?.ownerId === ownerId && /^[a-f0-9]{64}$/.test(sessionScope);
  const scope: Escopo145 = { ownerId, sessionScope, generation: generation?.generation ?? -1 };
  const identity = hashKey([contexto, ownerId, sessionScope, scope.generation]);
  const identityRef = useRef<{ identity: string; nonce: number } | null>(null);
  if (identityRef.current?.identity !== identity) identityRef.current = { identity, nonce: ++nonce145 };
  const ownerKey = identityRef.current.nonce;
  const ticketRef = useRef<Ticket145 | null>(null);
  const lastReady = useRef(false);
  if (!ticketRef.current || ticketRef.current.identity !== identity || (lastReady.current && !ready) || (!lastReady.current && ready)) {
    if (ticketRef.current) { ticketRef.current.alive = false; ticketRef.current.controllers.forEach(c => c.abort()); }
    ticketRef.current = { identity, epoch: ++nonce145, alive: ready, controllers: new Set() };
  }
  lastReady.current = ready;
  const ticket = ticketRef.current;
  const live = useRef({ ready, ticket, scope }); live.current = { ready, ticket, scope };
  const [, rerender] = useReducer(n => n + 1, 0);
  useEffect(() => {
    if (live.current.ready && ticketRef.current && !ticketRef.current.alive) {
      const fresh = { identity: ticketRef.current.identity, epoch: ++nonce145, alive: true, controllers: new Set<AbortController>() };
      ticketRef.current = fresh;
      live.current = { ...live.current, ticket: fresh };
      rerender();
    }
    return () => {
      if (ticketRef.current) { ticketRef.current.alive = false; ticketRef.current.controllers.forEach(c => c.abort()); }
    };
  }, []);
  function vigente(captured = ticket) {
    const s = generationSnapshot131();
    return live.current.ready && live.current.ticket === captured && captured.alive && !generationBlock131() &&
      s?.owner === scope.ownerId && s.generation === scope.generation;
  }
  async function ler<T>(run: (signal: AbortSignal) => Promise<T>, captured = ticket): Promise<T> {
    if (!vigente(captured)) throw Error('A sessão mudou. Atualize a consulta.');
    const controller = new AbortController(); captured.controllers.add(controller);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: () => void = () => {};
    try {
      const timeout = new Promise<never>((_, reject) => {
        onAbort = () => reject(Error('A consulta foi interrompida.'));
        controller.signal.addEventListener('abort', onAbort, { once: true });
        timer = setTimeout(() => { reject(Error('A consulta não foi confirmada. Tente novamente.')); controller.abort(); }, 30_000);
      });
      const result = await Promise.race([run(controller.signal), timeout]);
      if (!vigente(captured)) throw Error('A sessão mudou. Atualize a consulta.');
      return result;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      controller.signal.removeEventListener('abort', onAbort); captured.controllers.delete(controller); controller.abort();
    }
  }
  async function conferir(captured = ticket) {
    const a = await ler(signal => utils.client.auth.me.query(undefined, { signal }), captured);
    if (!a || a.id !== scope.ownerId || a.dataGeneration131 !== scope.generation || a.maintenance131) throw Error('A sessão mudou.');
    const s = await ler(signal => utils.client.contratos.historicoSessao.query(undefined, { signal }), captured);
    if (s.ownerId !== scope.ownerId || s.sessionScope !== scope.sessionScope) throw Error('A sessão mudou.');
  }
  return { scope, ownerKey, ready, erro: auth.isError || session.isError, ticket, epoch: ticket.epoch, vigente, ler, conferir, utils };
}
