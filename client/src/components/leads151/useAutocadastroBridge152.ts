import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';
import { scope151, type Scope151 } from '@shared/leads151';
import { intencaoBridge152, resultadoInputBridge152, importarInput152, sincronizarInput152, decidirInput152, type ComandoBridge152, type IntencaoBridge152, type ReciboBridge152 } from '@shared/leadsBridge152';
import { exato151, esperar151, validarResultadoUI152, validarRecuperacaoUI152, bridgeResultado152, mensagemResultado152 } from '@/lib/leads151';

type Authority152 = { scope: Scope151; scope122: string };
type Refusal152 = 'BAD_REQUEST' | 'NOT_FOUND' | 'CONFLICT';
const refusal152 = (e: unknown): Refusal152 | null => {
  const code = (e as { data?: { code?: string } } | null)?.data?.code;
  return code === 'BAD_REQUEST' || code === 'NOT_FOUND' || code === 'CONFLICT' ? code : null;
};
/** Only the exact private command survives masking; never source rows or projections. */
export class IntentRAM152 {
  authority = ''; epoch = 0; visible = false; mounted = true;
  pending: IntencaoBridge152 | null = null; checked = false; refusal: Refusal152 | null = null; busy = false; uncertain = false;
  fence(authority: string, visible: boolean) {
    if (authority !== this.authority) { this.clear(); this.authority = authority; this.epoch++; }
    if (this.visible !== visible) { this.epoch++; this.checked = false; }
    this.visible = visible;
  }
  clear() { this.pending = null; this.checked = false; this.refusal = null; this.uncertain = false; this.busy = false; }
  alive(epoch: number) { return this.mounted && this.visible && this.epoch === epoch; }
  destroy() { this.clear(); this.visible = false; this.mounted = false; this.epoch++; }
  begin(scope: Scope151, request: ComandoBridge152, requestId = globalThis.crypto.randomUUID()) {
    if (this.pending || this.busy || !this.visible) return null;
    const intent = intencaoBridge152.parse({ ...scope, requestId, request });
    Object.freeze(intent.request); this.pending = Object.freeze(intent); this.checked = false; return this.pending;
  }
}
let mount152 = 0;
export function useAutocadastroBridge152() {
  const utils = trpc.useUtils();
  const snapshot = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, () => null);
  const block = useSyncExternalStore(subscribeGeneration131, generationBlock131, () => null);
  const mount = useRef(++mount152);
  const options = { retry: false as const, staleTime: 0, gcTime: 0, refetchOnMount: 'always' as const, refetchOnWindowFocus: true, refetchOnReconnect: false,
    queryKeyHashFn: (key: readonly unknown[]) => hashKey(['bridge152-private', mount.current, snapshot?.owner, snapshot?.generation, key]), trpc: { abortOnUnmount: true } };
  const auth = trpc.auth.me.useQuery(undefined, options);
  const authFresh = !block && auth.isSuccess && !auth.isFetching && !auth.isPending && !auth.isError && auth.fetchStatus !== 'paused' &&
    !!auth.data && auth.data.maintenance131 === false && ['user', 'admin'].includes(auth.data.role) && (auth.data as { isCron?: boolean }).isCron !== true &&
    snapshot?.owner === auth.data.id && snapshot?.generation === auth.data.dataGeneration131;
  const s151 = trpc.leads151.sessao.useQuery(undefined, { ...options, enabled: authFresh });
  const s122 = trpc.autocadastro122.sessao.useQuery(undefined, { ...options, enabled: authFresh });
  const parsed = scope151.safeParse(s151.data);
  const [preflightFailed, setPreflightFailed] = useState(false);
  const fresh = !!(!preflightFailed && authFresh && parsed.success && parsed.data.ownerId === snapshot?.owner && parsed.data.generation === snapshot?.generation &&
    s151.isSuccess && !s151.isFetching && !s151.isPending && !s151.isError && s151.fetchStatus !== 'paused' &&
    s122.isSuccess && !s122.isFetching && !s122.isPending && !s122.isError && s122.fetchStatus !== 'paused' && s122.data.ownerId === snapshot?.owner && /^[a-f0-9]{64}$/.test(s122.data.sessionScope));
  const authority = useRef<Authority152 | null>(null);
  if (fresh && parsed.success && s122.data) authority.current = { scope: parsed.data, scope122: s122.data.sessionScope };
  if (authority.current && (snapshot && (snapshot.owner !== authority.current.scope.ownerId || snapshot.generation !== authority.current.scope.generation) ||
    auth.isSuccess && !auth.isFetching && (!auth.data || auth.data.id !== authority.current.scope.ownerId || auth.data.dataGeneration131 !== authority.current.scope.generation) ||
    s151.isSuccess && !s151.isFetching && parsed.success && exato151(parsed.data) !== exato151(authority.current.scope) ||
    s122.isSuccess && !s122.isFetching && s122.data.sessionScope !== authority.current.scope122)) authority.current = null;
  const ram = useRef(new IntentRAM152()).current;
  const authorityKey = authority.current ? exato151(authority.current) : '';
  ram.fence(authorityKey, fresh && !!authority.current);
  const [, repaint] = useState(0);
  const [view, setView] = useState<{ epoch: number; notice: string; result: ReciboBridge152 | null }>({ epoch: -1, notice: '', result: null });
  const live = useRef({ fresh, authority: authority.current }); live.current = { fresh, authority: authority.current };
  const controllers = useRef(new Set<AbortController>());
  useEffect(() => { ram.mounted = true; repaint(v => v + 1); return () => { ram.mounted = false; ram.epoch++; ram.visible = false; controllers.current.forEach(c => c.abort()); }; }, [ram]);
  useEffect(() => { if (!fresh) controllers.current.forEach(c => c.abort()); }, [fresh]);
  useEffect(() => { setView({ epoch: -1, notice: '', result: null }); }, [authorityKey, fresh]);
  const alive = (epoch: number) => ram.alive(epoch) && live.current.fresh && !generationBlock131() && !!live.current.authority &&
    generationSnapshot131()?.owner === live.current.authority.scope.ownerId && generationSnapshot131()?.generation === live.current.authority.scope.generation;
  function notify(notice: string, result: ReciboBridge152 | null = null, epoch = ram.epoch) { if (alive(epoch)) setView({ epoch, notice, result }); }
  async function read<T>(run: (signal: AbortSignal) => Promise<T>, epoch: number) {
    if (!alive(epoch)) throw Error('Sessão mascarada.');
    const c = new AbortController(); controllers.current.add(c);
    try { const r = await esperar151(run(c.signal), c.signal); if (!alive(epoch)) throw Error('Resposta antiga descartada.'); return r; }
    finally { controllers.current.delete(c); c.abort(); }
  }
  async function preflight(epoch: number) {
    const expected = live.current.authority;
    if (!expected || !alive(epoch)) throw Error('Autorização não confirmada.');
    try {
      const a = await read(signal => utils.client.auth.me.query(undefined, { signal }), epoch);
      const s = scope151.parse(await read(signal => utils.client.leads151.sessao.query(undefined, { signal }), epoch));
      const p = await read(signal => utils.client.autocadastro122.sessao.query(undefined, { signal }), epoch);
      if (!a || a.id !== expected.scope.ownerId || a.dataGeneration131 !== expected.scope.generation || a.maintenance131 !== false || !['user', 'admin'].includes(a.role) ||
        (a as { isCron?: boolean }).isCron === true || exato151(s) !== exato151(expected.scope) || p.ownerId !== expected.scope.ownerId || p.sessionScope !== expected.scope122) {
        ram.fence('', false); authority.current = null; setPreflightFailed(true); repaint(v => v + 1); throw Error('Autoridade alterada.');
      }
    } catch (e) {
      if (ram.epoch === epoch) { ram.fence(ram.authority, false); setPreflightFailed(true); repaint(v => v + 1); }
      throw e;
    }
  }
  function accept(raw: unknown, pending: IntencaoBridge152, epoch: number) {
    const r = validarResultadoUI152(raw, pending);
    if (!bridgeResultado152(r)) throw Error('Recibo152 obrigatório.');
    if (!alive(epoch) || ram.pending !== pending) return null;
    ram.clear(); repaint(v => v + 1); notify(mensagemResultado152(r), r, epoch); return r;
  }
  async function execute(request?: ComandoBridge152, retry = false) {
    if (!alive(ram.epoch) || ram.busy || ram.pending && (!retry || !ram.checked || !!ram.refusal)) return null;
    const epoch = ram.epoch;
    const pending = ram.pending ?? (request && ram.begin(live.current.authority!.scope, request));
    if (!pending) return null;
    ram.busy = true; repaint(v => v + 1);
    let dispatched = false, rejected: Refusal152 | null = null;
    const wasUncertain = ram.uncertain;
    try {
      await preflight(epoch); if (!alive(epoch)) return null;
      ram.checked = false; ram.uncertain = true; dispatched = true;
      // Raw tRPC: intent never enters mutation cache. Never call approval122 or clientes.create.
      const q = pending.request.acao;
      const promise = q === 'importar_autocadastro' ? utils.client.leads151.importarAutocadastro.mutate(importarInput152.parse(pending)) :
        q === 'sincronizar_autocadastro' ? utils.client.leads151.sincronizarAutocadastro.mutate(sincronizarInput152.parse(pending)) : utils.client.leads151.decidirContinuidadeAutocadastro.mutate(decidirInput152.parse(pending));
      const raw = await esperar151(promise.catch(e => { rejected = refusal152(e); throw e; }));
      await preflight(epoch); return accept(raw, pending, epoch);
    } catch {
      if (ram.pending === pending && ram.epoch === epoch) {
        ram.refusal = wasUncertain ? null : rejected; ram.uncertain = wasUncertain || dispatched && !rejected;
        notify(rejected && !wasUncertain ? 'Pedido recusado. Consulte o resultado exato e releia antes de reconfirmar.' : 'Resultado incerto. A mesma UUID e intenção estão preservadas em RAM; ausência não comprova cancelamento.', null, epoch);
      }
      return null;
    } finally { if (ram.pending === pending || ram.epoch === epoch) ram.busy = false; repaint(v => v + 1); }
  }
  async function check() {
    if (!alive(ram.epoch) || ram.busy || !ram.pending) return null;
    const epoch = ram.epoch, pending = ram.pending; ram.busy = true; ram.checked = false; repaint(v => v + 1);
    try {
      await preflight(epoch);
      const r = validarRecuperacaoUI152(await read(signal => utils.client.leads151.resultado.mutate(resultadoInputBridge152.parse(pending), { signal }), epoch), pending);
      await preflight(epoch);
      if (!alive(epoch) || ram.pending !== pending) return null;
      if (r.status === 'confirmado') return accept(r.resultado, pending, epoch);
      ram.checked = true; notify('Resultado ausente nesta leitura. Reenvio somente com a mesma UUID e intenção; não há fallback.', null, epoch); return null;
    } catch { notify('Recuperação indisponível. Preserve a intenção; isso não é resultado ausente.', null, epoch); return null; }
    finally { if (ram.pending === pending || ram.epoch === epoch) ram.busy = false; repaint(v => v + 1); }
  }
  async function releaseRefusal() {
    if (!ram.refusal || !ram.checked || ram.busy || !alive(ram.epoch) || !ram.pending) return false;
    const epoch = ram.epoch, pending = ram.pending;
    ram.busy = true; repaint(v => v + 1);
    try {
      await preflight(epoch);
      if (pending.request.acao === 'importar_autocadastro') {
        const r = await read(signal => utils.client.autocadastro122.executar.mutate({ sessionScope: live.current.authority!.scope122, pedido: { acao: 'pendentes', offset: 0 } }, { signal }), epoch);
        if (r.status !== 'pending' || r.ownerId !== pending.ownerId) throw Error('Releitura não confirmada.');
      } else {
        const id = pending.request.id;
        await read(signal => utils.client.leads151.detalhe.query({ ...live.current.authority!.scope, id, cursor: null }, { signal }), epoch);
      }
      await preflight(epoch); if (!alive(epoch) || ram.pending !== pending) return false;
      ram.clear(); notify('Recusa conferida. Releia o painel e confirme uma nova intenção deliberadamente.', null, epoch); repaint(v => v + 1); return true;
    } catch { notify('Releitura indisponível. A intenção recusada continua preservada.', null, epoch); return false; }
    finally { if (ram.pending === pending || ram.epoch === epoch) ram.busy = false; repaint(v => v + 1); }
  }
  return { fresh, pending: ram.pending, busy: ram.busy, checked: fresh && ram.checked, refusal: ram.refusal,
    notice: fresh && view.epoch === ram.epoch ? view.notice : '', result: fresh && view.epoch === ram.epoch ? view.result : null,
    locked: !fresh || ram.busy || !!ram.pending,
    execute, check, releaseRefusal, navigationBlocked: () => !!ram.pending || ram.busy,
    matchesPanel: (ownerId: number, scope122: string) => fresh && live.current.authority?.scope.ownerId === ownerId && live.current.authority.scope122 === scope122,
    report: (message: string) => notify(message),
    confirmSession: async () => { await auth.refetch(); await s151.refetch(); await s122.refetch(); setPreflightFailed(false); },
  };
}
export type AutocadastroBridgeController152 = ReturnType<typeof useAutocadastroBridge152>;
