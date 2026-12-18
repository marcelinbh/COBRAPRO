import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'wouter';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import AutocadastroClientes122 from '@/components/AutocadastroClientes122';
import { useAutocadastroBridge152, type AutocadastroBridgeController152 } from '@/components/leads151/useAutocadastroBridge152';
import { retainNavigation151 } from '@/components/leads151/navigation151';
import { generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';

/** Read ONLY the existing bridge's technical queries. Its controller has no scope getter.
 * Bind to this mount (not a later bridge), keep both cookies in their own domains, and
 * observe settled changes even while only one of the three queries masks the bridge. */
function useBridgeFence152() {
  const cache = useQueryClient().getQueryCache();
  const mount = useRef<number | null>(null);
  if (mount.current === null) {
    for (const query of cache.getAll()) {
      try {
        const key = JSON.parse(query.queryHash) as unknown[];
        if (key[0] === 'bridge152-private' && typeof key[1] === 'number') mount.current = Math.max(mount.current ?? 0, key[1]);
      } catch { /* Other query hashes are not this bridge. */ }
    }
  }
  const snapshot = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, () => null);
  const observed = useRef({ revision: 0, settled: new Map<string, string>() });
  const capture = () => {
    const snapshot = generationSnapshot131();
    const values: Record<string, unknown> = {};
    for (const query of cache.getAll()) {
      try {
        const key = JSON.parse(query.queryHash) as unknown[];
        if (key[0] !== 'bridge152-private' || key[1] !== mount.current || key[2] !== snapshot?.owner || key[3] !== snapshot?.generation) continue;
        const path = (query.queryKey[0] as string[]).join('.');
        if (!['auth.me', 'leads151.sessao', 'autocadastro122.sessao'].includes(path)) continue;
        const d = query.state.data as { id?: number; role?: string; isCron?: boolean; dataGeneration131?: number; ownerId?: number; generation?: number; sessionScope?: string } | null | undefined;
        values[path] = { settled: query.state.status === 'success' && query.state.fetchStatus === 'idle',
          data: path === 'auth.me' ? d && { id: d.id, role: d.role, isCron: d.isCron, generation: d.dataGeneration131 }
            : d && { ownerId: d.ownerId, generation: d.generation, sessionScope: d.sessionScope } };
      } catch { /* No projection, request, secret or public source is read. */ }
    }
    const ledger = observed.current;
    for (const [path, value] of Object.entries(values)) {
      const state = value as { settled: boolean; data?: unknown };
      if (!state.settled) continue;
      const next = JSON.stringify(state.data ?? null), before = ledger.settled.get(path);
      if (before !== undefined && before !== next) ledger.revision++;
      ledger.settled.set(path, next);
    }
    if (snapshot) {
      const next = JSON.stringify([snapshot.owner, snapshot.generation]), before = ledger.settled.get('generation131');
      if (before !== undefined && before !== next) ledger.revision++;
      ledger.settled.set('generation131', next);
    }
    return JSON.stringify({ values, revision: ledger.revision });
  };
  // Observe EACH cache/generation notification before React batches renders. The
  // local fence serial detects A→B→A; it is NOT a cookie, owner or invented g.
  const states = useSyncExternalStore(listener => {
    const changed = () => { capture(); listener(); };
    const offQuery = cache.subscribe(changed), offGeneration = subscribeGeneration131(changed);
    return () => { offQuery(); offGeneration(); };
  }, capture, () => '{"values":{},"revision":0}');
  const confirmed = useRef<{ ownerId: number; generation: number; sessionScope151: string; sessionScope122: string } | null>(null);
  const state = JSON.parse(states) as { revision: number; values: Record<string, { settled: boolean; data?: { id?: number; role?: string; isCron?: boolean; ownerId?: number; generation?: number; sessionScope?: string } | null }> };
  const q = state.values;
  const a = q['auth.me'], s151 = q['leads151.sessao'], s122 = q['autocadastro122.sessao'];
  const prior = confirmed.current;
  if (prior && (snapshot && (snapshot.owner !== prior.ownerId || snapshot.generation !== prior.generation)
    || a?.settled && (!a.data || a.data.id !== prior.ownerId || a.data.generation !== prior.generation || !['user', 'admin'].includes(a.data.role ?? '') || a.data.isCron)
    || s151?.settled && (!s151.data || s151.data.ownerId !== prior.ownerId || s151.data.generation !== prior.generation || s151.data.sessionScope !== prior.sessionScope151)
    || s122?.settled && (!s122.data || s122.data.ownerId !== prior.ownerId || s122.data.sessionScope !== prior.sessionScope122))) confirmed.current = null;
  if (a?.settled && s151?.settled && s122?.settled && a.data && s151.data && s122.data
    && Number.isInteger(a.data.id) && Number.isInteger(a.data.generation) && ['user', 'admin'].includes(a.data.role ?? '') && !a.data.isCron
    && !!snapshot && a.data.id === snapshot.owner && a.data.generation === snapshot.generation
    && s151.data.ownerId === a.data.id && s151.data.generation === a.data.generation && s122.data.ownerId === a.data.id
    && /^[a-f0-9]{64}$/.test(s151.data.sessionScope ?? '') && /^[a-f0-9]{64}$/.test(s122.data.sessionScope ?? '')) {
    confirmed.current = { ownerId: a.data.id!, generation: a.data.generation!, sessionScope151: s151.data.sessionScope!, sessionScope122: s122.data.sessionScope! };
  }
  return { key: confirmed.current ? JSON.stringify([state.revision, confirmed.current]) : `unconfirmed:${state.revision}`, confirmed: !!confirmed.current, scope122: confirmed.current?.sessionScope122 };
}

export default function AutocadastroLeads151() {
  const { i18n } = useTranslation();
  const es = i18n.language.startsWith('es');
  // Ownership is outside the disposable panel122/private QueryClient. Its PII never enters this hook.
  const bridge = useAutocadastroBridge152();
  const fence = useBridgeFence152();
  const live = useRef(bridge); live.current = bridge;
  const clientesNav = useRef<() => boolean>(() => false);
  useLayoutEffect(() => retainNavigation151(() => ({ blocked: live.current.navigationBlocked() || clientesNav.current(),
    notify: () => live.current.report('Há uma importação preservada. Confira o resultado antes de sair; não gere outra UUID.') })), []);
  return <div className="min-w-0 space-y-5 [&_button]:min-h-11 [&_button]:whitespace-normal [&_button]:h-auto">
    <Link href="/leads" className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />{es ? 'Volver a leads' : 'Voltar para leads'}
    </Link>
    <header className="space-y-1">
      <h1 className="text-2xl font-semibold tracking-tight">{es ? 'Autoregistro' : 'Autocadastro'}</h1>
      <p className="text-sm text-muted-foreground">{es ? 'Administra las invitaciones y revisa las solicitudes de tu empresa.' : 'Gerencie convites e confira as solicitações da sua empresa.'}</p>
      <p className="text-sm text-muted-foreground">Importar leva a solicitação uma única vez para Novo, sem aprovar e sem criar cliente. O prazo original não muda.</p>
    </header>
    {!bridge.fresh && <section className="rounded-xl border bg-card text-card-foreground p-4 space-y-3" aria-label="Autorização da ponte"><p role="status">Conferindo empresa, geração e autorizações separadas de Autocadastro e Leads. Dados estão ocultos; uma intenção incerta da mesma autoridade permanece somente em RAM.</p><Button type="button" variant="outline" onClick={() => void bridge.confirmSession()}>Conferir autorizações</Button></section>}
    <div hidden={!bridge.fresh} aria-hidden={!bridge.fresh} inert={!bridge.fresh || undefined}>
      <BridgePending152 controller={bridge} />
      {bridge.notice && <p role="status" className="rounded-lg border p-3">{bridge.notice}</p>}
      {bridge.result && ['aplicado', 'ja_importado'].includes(bridge.result.desfecho) && !bridge.locked && <Button asChild variant="outline"><Link href={`/leads/${bridge.result.leadId}`}>Abrir lead importado</Link></Button>}
    </div>
    <AutocadastroClientes122 masked={!bridge.fresh || !fence.confirmed} authorityFence={fence.key} expectedScope122={fence.scope122} registerNavigation={read => { clientesNav.current = read; }} leadSlot={({ solicitacaoId, ownerId, sessionScope122, disabled }) => <Button type="button" variant="outline" disabled={disabled || bridge.locked || !bridge.matchesPanel(ownerId, sessionScope122)} onClick={() => void bridge.execute({ acao: 'importar_autocadastro', solicitacaoId })}>Importar ou localizar lead</Button>} />
  </div>;
}
export function BridgePending152({ controller: c }: { controller: AutocadastroBridgeController152 }) {
  if (!c.fresh || !c.pending) return null;
  return <section aria-label="Importação preservada" className="rounded-lg border-2 p-4 space-y-3"><h2 className="font-semibold">Pedido preservado</h2><p className="break-all text-sm">{c.pending.request.acao} · UUID {c.pending.requestId}</p><p className="text-sm">Somente IDs e intenção ficam nesta memória. Timeout não cancela a operação. Consulte antes de reenviar; não feche esta página enquanto houver dúvida.</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={c.busy} onClick={() => void c.check()}>Conferir resultado exato</Button><Button type="button" variant="outline" disabled={c.busy || !c.checked || !!c.refusal} onClick={() => void c.execute(undefined, true)}>Reenviar mesmo pedido</Button>{c.refusal && <Button type="button" variant="outline" disabled={c.busy || !c.checked} onClick={() => void c.releaseRefusal()}>Reler após recusa</Button>}</div></section>;
}
