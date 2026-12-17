import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';
import { scope151, listarInput151, detalheInput151, candidatosInput151, resultadoInput151,
  type Scope151, type Registro151, type Comando151, type Intencao151, type Lista151, type Detalhe151, type Candidatos151,
} from '@shared/leads151';
import { etapas151, filtrosIniciais151, exato151, esperar151, congelarIntencao151, juntarPagina151,
  validarListaUI151, validarDetalheUI151, validarCandidatosUI151, validarComandoUI151, validarRecuperacaoUI151,
  type Etapa151, type FiltrosUI151,
} from '@/lib/leads151';

type Token151 = { identity: string; nonce: number; active: boolean; mounted: boolean };
type Attempt151 = { token: Token151; active: boolean; controllers: Set<AbortController>; nonce: number };
type Board151 = { novo: Lista151; em_contato: Lista151; documentacao: Lista151; em_analise: Lista151 };
type View151 = { ticket: Attempt151 | null; board: Board151 | null; closed: Lista151 | null; detail: Detalhe151 | null; candidates: Candidatos151 | null; candidateKey: string; reading: boolean; detailReading: boolean; candidatesReading: boolean; error: string; notice: string };
type Refusal151 = 'BAD_REQUEST' | 'NOT_FOUND' | 'CONFLICT';
type Memory151 = { token: Token151; pending: Intencao151 | null; checked: Attempt151 | null; refusal: Refusal151 | null; uncertain: boolean; busy: boolean };
let nonce151 = 0;
const emptyView151 = (): View151 => ({ ticket: null, board: null, closed: null, detail: null, candidates: null, candidateKey: '', reading: false, detailReading: false, candidatesReading: false, error: '', notice: '' });
function revoke151(a: Attempt151 | null) { if (a) { a.active = false; a.controllers.forEach(c => c.abort()); } }
function refusal151(error: unknown): Refusal151 | null {
  const code = (error as { data?: { code?: string } } | null)?.data?.code;
  return code === 'BAD_REQUEST' || code === 'NOT_FOUND' || code === 'CONFLICT' ? code : null;
}
const refusalMessage151 = (code: Refusal151 | null, action?: Comando151['acao']) => code === 'NOT_FOUND'
  ? 'Lead ou destino não encontrado. Confira o resultado e releia os dados antes de escolher outro destino.'
  : code === 'CONFLICT' ? 'Dados ou intenção em conflito. Confira o resultado e releia a versão atual antes de reconfirmar.'
  : code === 'BAD_REQUEST' ? action === 'duplicar'
    ? 'Duplicidade recusada. O destino pode ter mudado ou formar um ciclo. Confira o resultado e releia os leads antes de corrigir a seleção.'
    : 'Pedido recusado. Confira os campos, consulte o resultado e releia os dados antes de reconfirmar.' : '';

type Outer151 = { confirmed: boolean; settled: boolean; owner: number | null; generation: number | null };
/** Autoridade existente131 + cookie scope. Leituras fora do cache; payloads só em RAM. */
export function useLeads151(outer?: Outer151) {
  const utils = trpc.useUtils();
  const snapshot = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, () => null);
  const block = useSyncExternalStore(subscribeGeneration131, generationBlock131, () => null);
  const mount = useRef(++nonce151);
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: true, refetchOnReconnect: false,
    queryKeyHashFn: key => hashKey(['leads151-auth-private', mount.current, snapshot?.owner, snapshot?.generation, key]), trpc: { abortOnUnmount: true } });
  const authFresh = (!outer || outer.confirmed && outer.owner === auth.data?.id && outer.generation === auth.data?.dataGeneration131) && !block && auth.isSuccess && !auth.isFetching && !auth.isPending && !auth.isError && auth.fetchStatus !== 'paused' &&
    auth.data?.maintenance131 === false && ['user', 'admin'].includes(auth.data.role) &&
    (auth.data as { isCron?: boolean }).isCron !== true && snapshot?.owner === auth.data.id && snapshot?.generation === auth.data.dataGeneration131;
  const session = trpc.leads151.sessao.useQuery(undefined, { enabled: authFresh, retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: true, refetchOnReconnect: false,
    queryKeyHashFn: key => hashKey(['leads151-session-private', mount.current, auth.data?.id, snapshot?.generation, key]), trpc: { abortOnUnmount: true } });
  const parsedScope = scope151.safeParse(session.data);
  const [preflightError, setPreflightError] = useState(false);
  const fresh = !!(!preflightError && authFresh && session.isSuccess && !session.isFetching && !session.isPending && !session.isError && session.fetchStatus !== 'paused' && parsedScope.success && parsedScope.data.ownerId === auth.data?.id && parsedScope.data.generation === snapshot?.generation);
  const scopeRef = useRef<Scope151 | null>(null);
  if (fresh && parsedScope.success) scopeRef.current = parsedScope.data;
  if (auth.isSuccess && !auth.isFetching && (!auth.data || scopeRef.current && (auth.data.id !== scopeRef.current.ownerId || auth.data.dataGeneration131 !== scopeRef.current.generation))) scopeRef.current = null;
  if (scopeRef.current && snapshot && (snapshot.owner !== scopeRef.current.ownerId || snapshot.generation !== scopeRef.current.generation)) scopeRef.current = null;
  if (scopeRef.current && outer && (outer.owner !== null && (outer.owner !== scopeRef.current.ownerId || outer.generation !== scopeRef.current.generation) || outer.settled && outer.owner === null)) scopeRef.current = null;
  const scope = scopeRef.current;
  const identity = scope ? exato151(scope) : 'unconfirmed';
  const tokenRef = useRef<Token151 | null>(null);
  // A confirmed owner change clears RAM identity before session B can finish.
  if (!tokenRef.current || tokenRef.current.identity !== identity || (fresh && !tokenRef.current.active)) {
    if (tokenRef.current) tokenRef.current.active = false;
    tokenRef.current = { identity, nonce: ++nonce151, active: true, mounted: true };
  }
  const token = tokenRef.current;
  const [filtersStore, setFilters] = useState({ token, value: filtrosIniciais151 });
  const filters = filtersStore.token === token ? filtersStore.value : filtrosIniciais151;
  const [closedStore, setClosed] = useState({ token, value: false });
  const closed = closedStore.token === token && closedStore.value;
  const listKey = exato151([filters, closed]);
  const attemptRef = useRef<Attempt151 | null>(null);
  const gate = useRef({ fresh, listKey });
  const prior = gate.current;
  if (!attemptRef.current || attemptRef.current.token !== token || !fresh && attemptRef.current.active || fresh && !attemptRef.current.active || fresh && !prior.fresh || prior.listKey !== listKey) {
    revoke151(attemptRef.current);
    attemptRef.current = { token, active: fresh, controllers: new Set(), nonce: ++nonce151 };
  }
  gate.current = { fresh, listKey };
  const attempt = attemptRef.current;
  const [storedView, setView] = useState<View151>(emptyView151);
  const viewRef = useRef(storedView); viewRef.current = storedView;
  const view = storedView.ticket === attempt && fresh ? storedView : emptyView151();
  const [storedMemory, setMemory] = useState<Memory151>({ token, pending: null, checked: null, refusal: null, uncertain: false, busy: false });
  const memory = storedMemory.token === token ? storedMemory : { token, pending: null, checked: null, refusal: null, uncertain: false, busy: false };
  const memoryRef = useRef(memory); memoryRef.current = memory;
  const mutex = useRef({ token, busy: false });
  if (mutex.current.token !== token) mutex.current = { token, busy: false };
  const pageMutex = useRef(new Set<string>());
  const detailSequence = useRef(0), candidateSequence = useRef(0), boardSequence = useRef(0);
  const selectedId = useRef<string | null>(null);
  const alive = (captured = attempt) => tokenRef.current === token && token.active && token.mounted && captured.token === token && captured.active && attemptRef.current === captured && gate.current.fresh && !generationBlock131() && !!scope && generationSnapshot131()?.owner === scope.ownerId && generationSnapshot131()?.generation === scope.generation;
  function patchView(patch: Partial<View151>, captured = attempt) {
    if (!alive(captured)) return;
    const base = viewRef.current.ticket === captured ? viewRef.current : emptyView151();
    const next = { ...base, ...patch, ticket: captured }; viewRef.current = next; setView(next);
  }
  function patchMemory(patch: Partial<Memory151>, captured = attempt) {
    if (!alive(captured)) return;
    const next = { ...memoryRef.current, ...patch, token }; memoryRef.current = next; setMemory(next);
  }
  const [, renderLife] = useState(0);
  useEffect(() => {
    token.mounted = true;
    // StrictMode's cleanup revokes old continuations; remount gets a NEW ticket.
    renderLife(value => value + 1);
    return () => { token.mounted = false; if (attemptRef.current?.token === token) revoke151(attemptRef.current); };
  }, [token]);
  async function read<T>(run: (signal: AbortSignal) => Promise<T>, captured: Attempt151): Promise<T> {
    if (!alive(captured)) throw Error('Sessão não confirmada.');
    const c = new AbortController(); captured.controllers.add(c);
    try {
      const value = await esperar151(run(c.signal), c.signal);
      if (!alive(captured)) throw Error('Resposta revogada.');
      return value;
    } finally { captured.controllers.delete(c); c.abort(); }
  }
  async function preflight(captured: Attempt151) {
    if (!scope || !alive(captured)) throw Error('Sessão não confirmada.');
    function changedIdentity() {
      if (attemptRef.current === captured && tokenRef.current === token) {
        scopeRef.current = null; token.active = false;
      }
      throw Error('Identidade alterada.');
    }
    try {
      const a = await read(signal => utils.client.auth.me.query(undefined, { signal }), captured);
      if (!alive(captured)) throw Error('Resposta revogada.');
      if (!a || a.id !== scope.ownerId || a.dataGeneration131 !== scope.generation || a.maintenance131 || !['user', 'admin'].includes(a.role) || (a as { isCron?: boolean }).isCron === true) changedIdentity();
      const s = scope151.parse(await read(signal => utils.client.leads151.sessao.query(undefined, { signal }), captured));
      if (!alive(captured)) throw Error('Resposta revogada.');
      if (exato151(s) !== exato151(scope)) changedIdentity();
    } catch (error) {
      if (attemptRef.current === captured && tokenRef.current === token && token.mounted && captured.active) {
        revoke151(captured); setPreflightError(true);
      }
      throw error;
    }
  }
  async function readList(captured: Attempt151, etapa: Etapa151 | null, cursor: Lista151['nextCursor']) {
    const estado = closed ? 'encerrados' as const : 'aberto' as const;
    const input = listarInput151.parse({ ...scope!, estado, etapa, filtros: filters, cursor });
    return validarListaUI151(await read(signal => utils.client.leads151.listar.query(input, { signal }), captured), scope!, estado, etapa);
  }
  async function refresh(captured = attempt) {
    if (!alive(captured)) return false;
    const sequence = ++boardSequence.current;
    patchView({ reading: true, error: '', board: null, closed: null, detail: null, candidates: null }, captured);
    try {
      await preflight(captured);
      if (closed) {
        const result = await readList(captured, null, null);
        await preflight(captured);
        if (sequence === boardSequence.current) patchView({ closed: result, reading: false }, captured);
      } else {
        const results = await Promise.all(etapas151.map(e => readList(captured, e.id, null)));
        await preflight(captured);
        if (results.some(r => exato151(r.counts) !== exato151(results[0].counts))) throw Error('Quadro mudou durante a leitura.');
        if (sequence === boardSequence.current) patchView({ board: { novo: results[0], em_contato: results[1], documentacao: results[2], em_analise: results[3] }, reading: false }, captured);
      }
      return alive(captured) && sequence === boardSequence.current;
    } catch { if (sequence === boardSequence.current) patchView({ reading: false, error: 'Não foi possível confirmar o quadro. Atualize para consultar novamente; isto não é uma lista vazia.' }, captured); return false; }
  }
  useEffect(() => { if (fresh) void refresh(attempt); }, [attempt, fresh]);
  async function more(etapa: Etapa151 | null) {
    const key = etapa ?? 'encerrados', captured = attempt;
    const v = viewRef.current;
    const current = etapa ? v.board?.[etapa] : v.closed;
    if (!alive() || v.ticket !== captured || !current?.nextCursor || memoryRef.current.pending || mutex.current.busy || pageMutex.current.has(key)) return;
    pageMutex.current.add(key); patchView({ reading: true, error: '' });
    try {
      await preflight(captured);
      const next = await readList(captured, etapa, current.nextCursor);
      await preflight(captured);
      if (exato151(next.counts) !== exato151(current.counts)) throw Error('Contagens mudaram. Atualize o quadro.');
      const combined = { ...next, items: juntarPagina151(current.items, next.items) };
      if (etapa && viewRef.current.board) patchView({ board: { ...viewRef.current.board, [etapa]: combined }, reading: false }, captured);
      else patchView({ closed: combined, reading: false }, captured);
    } catch { patchView({ reading: false, error: 'Página não confirmada. Os cartões anteriores não foram substituídos. Atualize o quadro.' }, captured); }
    finally { pageMutex.current.delete(key); }
  }
  async function openDetail(id: string, moreHistory = false) {
    const captured = attempt, sequence = ++detailSequence.current;
    selectedId.current = id;
    if (!alive()) return;
    const old = moreHistory && viewRef.current.detail?.registro.id === id ? viewRef.current.detail : null;
    if (moreHistory && !old?.nextCursor) return;
    patchView({ detail: moreHistory ? old : null, detailReading: true, error: '' });
    try {
      await preflight(captured);
      const input = detalheInput151.parse({ ...scope!, id, cursor: old?.nextCursor ?? null });
      const result = validarDetalheUI151(await read(signal => utils.client.leads151.detalhe.query(input, { signal }), captured), scope!, id);
      await preflight(captured);
      if (old && result.registro.versao !== old.registro.versao) throw Error('Ficha mudou.');
      if (sequence === detailSequence.current && selectedId.current === id) patchView({ detail: old ? { ...result, eventos: juntarPagina151(old.eventos, result.eventos) } : result, detailReading: false }, captured);
    } catch { if (sequence === detailSequence.current) patchView({ detail: null, detailReading: false, error: 'Ficha ou histórico não confirmados. Use Reler ficha para consultar a versão atual.' }, captured); }
  }
  function closeDetail() { selectedId.current = null; detailSequence.current++; candidateSequence.current++; patchView({ detail: null, candidates: null, detailReading: false, candidatesReading: false, error: '' }); }
  async function candidates(id: string, busca: string, offset = 0) {
    const captured = attempt, sequence = ++candidateSequence.current;
    const key = exato151([id, busca]);
    patchView({ candidates: null, candidateKey: key, candidatesReading: true, error: '' });
    try {
      await preflight(captured);
      const input = candidatosInput151.parse({ ...scope!, id, busca: busca.trim(), offset });
      const result = validarCandidatosUI151(await read(signal => utils.client.leads151.candidatos.query(input, { signal }), captured), scope!, offset);
      await preflight(captured);
      if (sequence === candidateSequence.current) patchView({ candidates: result, candidateKey: key, candidatesReading: false }, captured);
    } catch { if (sequence === candidateSequence.current) patchView({ candidates: null, candidatesReading: false, error: 'Não foi possível conferir os candidatos desta empresa. Tente consultar novamente.' }, captured); }
  }
  async function accept(raw: unknown, pending: Intencao151, captured: Attempt151) {
    const result = validarComandoUI151(raw, pending);
    if (!alive(captured)) return null;
    patchMemory({ pending: null, checked: null, refusal: null, uncertain: false }, captured);
    patchView({ notice: pending.request.acao === 'mover' ? 'Etapa alterada e confirmada.' : 'Ação confirmada. Nenhum empréstimo ou movimento financeiro foi criado.' }, captured);
    await refresh(captured);
    if (alive(captured) && selectedId.current === result.registro.id) await openDetail(result.registro.id);
    return alive(captured) ? result : null;
  }
  async function execute(command?: Comando151, retry = false) {
    if (!alive() || !scope || mutex.current.busy || memoryRef.current.pending && (!retry || memoryRef.current.checked !== attempt || memoryRef.current.refusal)) return null;
    if (command && (viewRef.current.ticket !== attempt || viewRef.current.reading || viewRef.current.detailReading || viewRef.current.candidatesReading || !!viewRef.current.error || !viewRef.current.board && !viewRef.current.closed)) return null;
    // Lock síncrono antes de UUID, preflight ou qualquer await.
    const lock = mutex.current; lock.busy = true; const captured = attempt;
    patchMemory({ busy: true }); patchView({ notice: '', error: '' });
    let responseRefusal: Refusal151 | null = null;
    let dispatched = false;
    let priorUncertain = memoryRef.current.uncertain;
    try {
      let pending = memoryRef.current.pending;
      if (!pending) {
        if (!command) throw Error('Ação ausente.');
        pending = congelarIntencao151(scope, command);
        patchMemory({ pending, checked: null, uncertain: false, refusal: null });
      }
      await preflight(captured);
      if (!alive(captured)) return null;
      priorUncertain = memoryRef.current.uncertain;
      // Se a sessão mascarar antes da resposta, o dispatch continua incerto em RAM.
      patchMemory({ checked: null, uncertain: true }, captured);
      // Raw client: intenção e PII não entram no mutation cache.
      dispatched = true;
      const response = utils.client.leads151.executar.mutate(pending);
      // Somente rejeição entregue por ESTE transporte, nunca timeout local ou preflight.
      const raw = await esperar151(response.catch(error => { responseRefusal = refusal151(error); throw error; }));
      if (!alive(captured)) return null;
      await preflight(captured);
      return await accept(raw, pending, captured);
    } catch (error) {
      if (alive(captured)) {
        // Um retry recusado não comprova rollback de tentativa anterior incerta.
        const refusal = priorUncertain ? null : responseRefusal;
        patchMemory({ checked: null, refusal, uncertain: priorUncertain || dispatched && !responseRefusal }, captured);
        patchView({ notice: refusal ? refusalMessage151(refusal, memoryRef.current.pending?.request.acao) : memoryRef.current.pending ? 'Resultado não confirmado. O pedido original foi preservado em memória. Confira o resultado antes de qualquer reenvio; timeout não comprova cancelamento.' : 'Confira os campos. Nenhuma alteração foi confirmada.' }, captured);
      }
      return null;
    } finally {
      lock.busy = false;
      if (tokenRef.current === token && token.active && token.mounted) {
        const next = { ...memoryRef.current, busy: false }; memoryRef.current = next; setMemory(next);
      }
    }
  }
  async function check() {
    if (!alive() || mutex.current.busy || !memoryRef.current.pending) return null;
    const lock = mutex.current; lock.busy = true; const captured = attempt; const pending = memoryRef.current.pending;
    patchMemory({ busy: true, checked: null });
    try {
      await preflight(captured);
      const input = resultadoInput151.parse(pending);
      // POST é somente transporte no corpo. Resultado nunca chama executar.
      const result = validarRecuperacaoUI151(await read(signal => utils.client.leads151.resultado.mutate(input, { signal }), captured), pending);
      await preflight(captured);
      if (!alive(captured)) return null;
      if (result.status === 'confirmado') return await accept(result.resultado, pending, captured);
      patchMemory({ checked: captured }, captured);
      patchView({ notice: memoryRef.current.refusal ? 'Recusa definitiva recebida e consulta exata sem recibo. Releia os dados para corrigir e reconfirmar; nenhuma nova ação será enviada automaticamente.' : 'Resultado ainda ausente. Isso não prova não execução. Você pode reenviar somente a mesma UUID e o mesmo pedido.' }, captured);
      return null;
    } catch { patchMemory({ checked: null }, captured); patchView({ notice: 'Consulta exata indisponível. Mantenha este pedido; não gere uma nova UUID.' }, captured); return null; }
    finally {
      lock.busy = false;
      if (tokenRef.current === token && token.active && token.mounted) {
        const next = { ...memoryRef.current, busy: false }; memoryRef.current = next; setMemory(next);
      }
    }
  }
  async function releaseRefusal() {
    if (!alive() || mutex.current.busy || !memoryRef.current.refusal || memoryRef.current.checked !== attempt || !memoryRef.current.pending) return false;
    const captured = attempt;
    const pending = memoryRef.current.pending;
    const lock = mutex.current; lock.busy = true; patchMemory({ busy: true });
    try {
      if (!await refresh(captured)) return false;
      // Releituras atuais, sem reaproveitar ficha/candidatos anteriores à recusa.
      async function currentDetail(id: string) {
        const input = detalheInput151.parse({ ...scope!, id, cursor: null });
        try { return validarDetalheUI151(await read(signal => utils.client.leads151.detalhe.query(input, { signal }), captured), scope!, id); }
        catch (error) { if (refusal151(error) === 'NOT_FOUND') return null; throw error; }
      }
      const request = pending.request;
      if (request.acao !== 'criar') {
        const detail = await currentDetail(request.id);
        if (request.acao === 'duplicar' && request.tipoAlvo === 'lead') await currentDetail(request.alvoId);
        if (detail && (request.acao === 'converter' || request.acao === 'duplicar' && request.tipoAlvo === 'cliente')) {
          const input = candidatosInput151.parse({ ...scope!, id: request.id, busca: '', offset: 0 });
          validarCandidatosUI151(await read(signal => utils.client.leads151.candidatos.query(input, { signal }), captured), scope!, 0);
        }
        if (selectedId.current === request.id) patchView({ detail, candidates: null }, captured);
      }
      await preflight(captured);
      if (!alive(captured) || memoryRef.current.pending !== pending || memoryRef.current.checked !== captured) return false;
      patchMemory({ pending: null, checked: null, refusal: null, uncertain: false }, captured);
      patchView({ notice: 'Recusa conferida e dados relidos. Revise os campos e confirme uma nova ação na versão atual.' }, captured);
      return true;
    } catch { patchView({ notice: 'Releitura não confirmada. O pedido recusado continua preservado; tente reler novamente.' }, captured); return false;
    } finally { lock.busy = false; patchMemory({ busy: false }, captured); }
  }
  return { token, epoch: attempt.nonce, fresh, scope, filters, closed, view, pending: memory.pending, busy: memory.busy,
    checked: memory.checked === attempt && fresh, conflict: memory.refusal === 'CONFLICT', refusal: memory.refusal,
    refusalMessage: refusalMessage151(memory.refusal, memory.pending?.request.acao),
    readLocked: !fresh || memory.busy || view.reading || view.detailReading || view.candidatesReading,
    locked: !fresh || memory.busy || !!memory.pending || view.reading || view.detailReading || view.candidatesReading || !!view.error || !view.board && !view.closed,
    changeFilters(value: FiltrosUI151) { if (alive() && !mutex.current.busy && !memoryRef.current.pending) setFilters({ token, value }); },
    changeClosed(value: boolean) { if (alive() && !mutex.current.busy && !memoryRef.current.pending) setClosed({ token, value }); },
    refresh: () => refresh(), more, openDetail, closeDetail, candidates, execute, check, releaseRefusal, releaseConflict: releaseRefusal,
    navigationBlocked() { return memoryRef.current.token === tokenRef.current && tokenRef.current?.active === true && (!!memoryRef.current.pending || mutex.current.busy); },
    hasPending() { return !!memoryRef.current.pending || mutex.current.busy; },
    report(message: string) { patchView({ notice: message }); },
    confirmSession: async () => {
      const a = await auth.refetch();
      if (a.isError || a.isFetching || !a.data || a.data.maintenance131) return;
      const s = await session.refetch();
      const result = scope151.safeParse(s.data);
      if (!s.isError && !s.isFetching && result.success && result.data.ownerId === a.data.id && result.data.generation === a.data.dataGeneration131) setPreflightError(false);
    },
  };
}
export type LeadsController151 = ReturnType<typeof useLeads151>;
