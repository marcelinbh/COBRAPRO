import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';
import { uuid122, type PrivateRequest122, type PrivateResponse122, type DecisionIntent122 } from '../../../shared/autocadastro122';

type Link = Extract<PrivateResponse122, { status: 'links' }>['links'][number];
type Pending = Extract<PrivateResponse122, { status: 'pending' }>['solicitacoes'][number];
type Intent = { tipo: 'emissao'; chave: string } | { tipo: 'decisao'; chave: string; intent?: DecisionIntent122 };
type IntentMemory122 = { current: { owner: number; scope: string; intent: Intent } | null };
type Confirmation = { tipo: 'revogar'; link: Link } | { tipo: 'decidir'; row: Pending; acao: 'aprovar' | 'rejeitar' };
export type AutocadastroSlot152 = (input: { solicitacaoId: string; ownerId: number; sessionScope122: string; disabled: boolean }) => ReactNode;
type RootLife122 = { epoch: number; allowed: boolean; generation?: number; flights: Set<symbol>; notify: () => void };
type AutocadastroProps122 = { leadSlot?: AutocadastroSlot152; masked?: boolean; authorityFence?: string; expectedScope122?: string;
  registerNavigation?: (read: () => boolean) => void; onNavigationChange?: (blocked: boolean) => void };

export default function AutocadastroClientes122({ leadSlot, masked = false, authorityFence, expectedScope122, registerNavigation, onNavigationChange }: AutocadastroProps122 = {}) {
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 0, refetchOnWindowFocus: true });
  const outerUtils = trpc.useUtils();
  // ONLY original UUID/type/decision IDs/action survive a disposable child. No PII.
  const intentMemory = useRef<IntentMemory122['current']>(null);
  useEffect(() => () => { intentMemory.current = null; }, []);
  const root = useRef<RootLife122>({ epoch: 0, allowed: false, flights: new Set(), notify: () => undefined }).current;
  const readNavigation = useRef(() => !!intentMemory.current || root.flights.size > 0).current;
  root.notify = () => onNavigationChange?.(readNavigation());
  registerNavigation?.(readNavigation);
  const fence = useRef(authorityFence);
  const ownAuthority = useRef<{ owner: number; generation: number | undefined } | null>(null);
  const authSettled = !auth.isFetching && !auth.isPending && !auth.isError;
  const authValid = !!auth.data && Number.isInteger(auth.data.id) && auth.data.id > 0
    && ['user', 'admin'].includes(auth.data.role) && (auth.data as { isCron?: boolean }).isCron !== true;
  const changed = fence.current !== authorityFence || authSettled && (!authValid
    || ownAuthority.current && (ownAuthority.current.owner !== auth.data!.id || ownAuthority.current.generation !== auth.data!.dataGeneration131))
    || !!expectedScope122 && !!intentMemory.current && expectedScope122 !== intentMemory.current.scope;
  if (changed) {
    intentMemory.current = null; root.epoch++; root.flights.clear(); ownAuthority.current = null;
  }
  fence.current = authorityFence;
  if (authSettled && authValid) { ownAuthority.current = { owner: auth.data!.id, generation: auth.data!.dataGeneration131 }; root.generation = auth.data!.dataGeneration131; }
  const allowed = !masked && authSettled && authValid && (authorityFence === undefined || !!authorityFence);
  if (root.allowed !== allowed) { root.epoch++; root.allowed = allowed; }
  useEffect(() => { root.notify(); }, [allowed, authorityFence, auth.data]);
  useLayoutEffect(() => { root.allowed = allowed; return () => { intentMemory.current = null; root.allowed = false; root.epoch++; root.flights.clear(); root.notify(); }; }, [root]);
  // Original auth-mask122: cache/panel are disposable even without a bridge prop.
  // The root NEVER retains a private cache on auth refetch/error or missing auth.
  if (auth.isFetching || auth.isPending || auth.isError || !auth.data || !Number.isInteger(auth.data.id) || auth.data.id <= 0
    || !['user', 'admin'].includes(auth.data.role) || (auth.data as { isCron?: boolean }).isCron === true) {
    return <section className="rounded-xl border p-4 space-y-2"><h2 className="font-semibold">Autocadastro de clientes</h2>
      <p role="status">Confirme a sessão para consultar links e solicitações da sua empresa.</p>
      <Button variant="outline" disabled={auth.isFetching} onClick={() => void auth.refetch()}>Conferir sessão</Button></section>;
  }
  return <>
    {!allowed && <section className="rounded-xl border p-4 space-y-2" aria-label="Conferência Autocadastro122"><h2 className="font-semibold">Autocadastro de clientes</h2><p role="status">Conferindo autorização. Dados privados e segredo foram descartados; somente o pedido técnico da mesma autoridade pode permanecer em RAM.</p><Button variant="outline" onClick={() => void auth.refetch()}>Conferir sessão</Button></section>}
    <div key={authorityFence ?? ''} hidden={!allowed} aria-hidden={!allowed} inert={!allowed || undefined}>
      {allowed && <CachePrivado122 key={auth.data.id} owner={auth.data.id} intentMemory={intentMemory} root={root} expectedScope122={expectedScope122} leadSlot={leadSlot} invalidarClientes={() => outerUtils.clientes.list.invalidate()} />}
    </div>
  </>;
}
function CachePrivado122({ owner, intentMemory, invalidarClientes, leadSlot, root, expectedScope122 }: { owner: number; intentMemory: IntentMemory122; invalidarClientes: () => Promise<unknown>; leadSlot?: AutocadastroSlot152; root: RootLife122; expectedScope122?: string }) {
  const { client } = trpc.useUtils();
  const [privateQueryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false }, mutations: { retry: false, gcTime: 0 } } }));
  useEffect(() => () => { void privateQueryClient.cancelQueries(); privateQueryClient.clear(); }, [privateQueryClient]);
  return <trpc.Provider client={client} queryClient={privateQueryClient} abortOnUnmount><QueryClientProvider client={privateQueryClient}>
    <Sessao122 owner={owner} intentMemory={intentMemory} invalidarClientes={invalidarClientes} leadSlot={leadSlot} root={root} expectedScope122={expectedScope122} />
  </QueryClientProvider></trpc.Provider>;
}
function Sessao122({ owner, intentMemory, invalidarClientes, leadSlot, root, expectedScope122 }: { owner: number; intentMemory: IntentMemory122; invalidarClientes: () => Promise<unknown>; leadSlot?: AutocadastroSlot152; root: RootLife122; expectedScope122?: string }) {
  const session = trpc.autocadastro122.sessao.useQuery(undefined, { retry: false, staleTime: 0, refetchOnWindowFocus: true });
  const panelAllowed = !session.isFetching && !session.isPending && !session.isError && session.data?.ownerId === owner && !!session.data?.sessionScope && (!expectedScope122 || session.data.sessionScope === expectedScope122);
  const ownScope = useRef<string | null>(null);
  if (!session.isFetching && !session.isPending && !session.isError) {
    const next = session.data?.ownerId === owner ? session.data.sessionScope : null;
    if (ownScope.current !== null && ownScope.current !== next) {
      intentMemory.current = null; root.epoch++; root.flights.clear();
    }
    ownScope.current = next;
  }
  const priorPanel = useRef(panelAllowed);
  if (priorPanel.current !== panelAllowed) { root.epoch++; priorPanel.current = panelAllowed; }
  if (!session.isFetching && !session.isPending && !session.isError
    && (session.data?.ownerId !== owner || intentMemory.current && session.data?.sessionScope !== intentMemory.current.scope)) intentMemory.current = null;
  useEffect(() => { root.notify(); }, [owner, session.isFetching, session.isPending, session.isError, session.data, root]);
  if (!panelAllowed || !session.data) {
    return <section className="rounded-xl border p-4 space-y-2"><h2 className="font-semibold">Autocadastro de clientes</h2>
      <p role="status">Autorização indisponível ou em conferência. Nenhuma solicitação é exibida.</p>
      <Button variant="outline" disabled={session.isFetching} onClick={() => void session.refetch()}>Conferir autorização</Button></section>;
  }
  return <Painel122 key={session.data.sessionScope} owner={owner} scope={session.data.sessionScope} intentMemory={intentMemory} invalidarClientes={invalidarClientes} leadSlot={leadSlot} root={root} sessaoInvalida={() => { void session.refetch(); }} />;
}

export function Painel122({ owner, scope, intentMemory, invalidarClientes: invalidarClientesRaiz, sessaoInvalida, leadSlot, root, onNavigationChange }: { owner: number; scope: string; intentMemory: IntentMemory122; invalidarClientes: () => Promise<unknown>; sessaoInvalida: () => void; leadSlot?: AutocadastroSlot152; root?: RootLife122; onNavigationChange?: (blocked: boolean) => void }) {
  const { i18n } = useTranslation();
  const es = i18n.language.startsWith('es');
  const tx = (pt: string, sp: string) => es ? sp : pt;
  const utils = trpc.useUtils();
  const [links, setLinks] = useState<Link[] | null>(null);
  const [rows, setRows] = useState<Pending[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [secret, setSecret] = useState('');
  const [intent, setIntentState] = useState<Intent | null>(() => intentMemory.current?.owner === owner && intentMemory.current.scope === scope ? intentMemory.current.intent : null);
  function setIntent(next: Intent | null) {
    intentMemory.current = next ? { owner, scope, intent: next } : null;
    root?.notify(); onNavigationChange?.(!!intentMemory.current || !!root?.flights.size);
    setIntentState(next);
  }
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [recoverKey, setRecoverKey] = useState('');
  const [recoverType, setRecoverType] = useState<'emissao' | 'decisao'>('emissao');
  const active = useRef(false);
  const generation = useRef(0);
  const inFlight = useRef(false);
  const controllers = useRef(new Set<AbortController>());
  const rootEpoch = useRef(root?.epoch);
  const permitted = () => !root || root.allowed && rootEpoch.current === root.epoch;
  async function invalidarClientes() {
    if (!permitted()) return;
    await invalidarClientesRaiz();
  }
  useEffect(() => { active.current = true; rootEpoch.current = root?.epoch; generation.current++; return () => { active.current = false; generation.current++; inFlight.current = false; for (const controller of controllers.current) controller.abort(); controllers.current.clear(); }; }, []);
  async function bounded<T>(call: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController(); controllers.current.add(controller);
    const timer = setTimeout(() => controller.abort(), 20000);
    try { return await call(controller.signal); }
    finally { clearTimeout(timer); controllers.current.delete(controller); }
  }
  // No payload, token or PII goes through mutation/query caches, keys, storage or logs.
  // Authoritative session is checked before requests AND after each awaited response, not just against a closure.
  async function authoritative(epoch: number) {
    if (!active.current || epoch !== generation.current || !permitted()) return false;
    try {
      const auth = await bounded(signal => utils.client.auth.me.query(undefined, { signal }));
      // An ignored abort must never start a second operation after revocation.
      if (!active.current || epoch !== generation.current || !permitted()) return false;
      if (auth?.id !== owner || root?.generation !== undefined && auth.dataGeneration131 !== root.generation || !['user', 'admin'].includes(auth.role) || (auth as { isCron?: boolean }).isCron === true) {
        setSecret(''); setLinks(null); setRows(null); setConfirmation(null); setIntent(null); sessaoInvalida(); return false;
      }
      const session = await bounded(signal => utils.client.autocadastro122.sessao.query(undefined, { signal }));
      if (!active.current || epoch !== generation.current || !permitted()) return false;
      if (session.ownerId !== owner || session.sessionScope !== scope) {
        setSecret(''); setLinks(null); setRows(null); setConfirmation(null); setIntent(null); sessaoInvalida(); return false;
      }
      return true;
    } catch {
      if (active.current && epoch === generation.current && permitted()) { setSecret(''); setLinks(null); setRows(null); setConfirmation(null); setNotice(''); sessaoInvalida(); }
      return false;
    }
  }
  async function request(pedido: PrivateRequest122, epoch: number) {
    if (!active.current || epoch !== generation.current || !permitted()) return null;
    if (!(await authoritative(epoch))) return null;
    if (!active.current || epoch !== generation.current || !permitted()) return null;
    const result = await bounded(signal => utils.client.autocadastro122.executar.mutate({ sessionScope: scope, pedido }, { signal }));
    if (!active.current || epoch !== generation.current || !permitted()) return null;
    if (!(await authoritative(epoch)) || result.ownerId !== owner) return null;
    if (!active.current || epoch !== generation.current || !permitted()) return null;
    return result;
  }
  async function refresh(page = offset) {
    if (!active.current || inFlight.current || !permitted()) return;
    inFlight.current = true; setBusy(true); setRows(null); setLinks(null);
    const epoch = generation.current;
    const lease = Symbol(); root?.flights.add(lease); root?.notify();
    try {
      const ls = await request({ acao: 'listar' }, epoch);
      if (!ls || !active.current || epoch !== generation.current || !permitted()) return;
      const ps = await request({ acao: 'pendentes', offset: page }, epoch);
      if (!ps || !active.current || epoch !== generation.current || !permitted()) return;
      if (!(await authoritative(epoch))) return;
      if (!active.current || epoch !== generation.current || !permitted()) return;
      if (ls.status !== 'links' || ps.status !== 'pending' || ps.offset !== page) throw new Error('INVALID122');
      setLinks(ls.links); setRows(ps.solicitacoes); setTotal(ps.total); setOffset(page);
    } catch { if (active.current && epoch === generation.current && permitted()) setNotice(tx('Consulta indisponível. Use Atualizar painel para conferir novamente.', 'Consulta no disponible. Actualice el panel.')); }
    finally { root?.flights.delete(lease); root?.notify(); if (active.current && epoch === generation.current && permitted()) { inFlight.current = false; setBusy(false); } }
  }
  useEffect(() => { void refresh(0); }, []);
  async function accept(result: Awaited<ReturnType<typeof request>>, expected: Intent, epoch: number) {
    if (!result || !(await authoritative(epoch))) return;
    if (!active.current || epoch !== generation.current || !permitted()) return;
    if (expected.tipo === 'emissao' && result.status === 'issued' && result.link.emissaoChave === expected.chave) {
      setLinks(current => [result.link, ...(current ?? []).filter(l => l.id !== result.link.id)].slice(0, 10));
      if ('token' in result && typeof result.token === 'string') {
        // Origin is the browser's current first-party document origin, never an HTTP header or profile field.
        setSecret(`${window.location.origin}/api/autocadastro122/form#t=${result.token}`);
        setNotice(tx('Link emitido. Copie agora: o segredo não pode ser recuperado depois.', 'Enlace creado. Cópielo ahora: el secreto no se puede recuperar.'));
      } else setNotice(tx('Emissão localizada, mas o segredo não é recuperável. Revogue o link indicado abaixo e só então emita outro.', 'Emisión encontrada sin secreto recuperable. Revoque ese enlace antes de crear otro.'));
      setIntent(null);
    } else if (expected.tipo === 'decisao' && result.status === 'confirmed' && (!expected.intent || result.result.solicitacaoId === expected.intent.solicitacaoId)) {
      setRows(current => current?.filter(r => r.id !== result.result.solicitacaoId) ?? null);
      setIntent(null); setConfirmation(null);
      setNotice(result.result.estado === 'aprovado' ? tx('Cliente aprovado. Nenhuma dívida ou pagamento foi criado. Resultado canônico da solicitação, com cliente confirmado: pode ter sido estabelecido por outro canal; não afirma que esta ação venceu.', 'Cliente aprobado. No se creó deuda ni pago. Resultado canónico de la solicitud, con cliente confirmado: puede haber sido establecido por otro canal; no afirma que esta acción ganó.') : tx('Solicitação rejeitada. O resultado canônico não afirma que esta ação venceu; não aprova cadastro nem encerra silenciosamente um lead.', 'Solicitud rechazada. El resultado canónico no afirma que esta acción ganó; no aprueba el registro ni cierra un lead silenciosamente.'));
      if (result.result.estado === 'aprovado' && await authoritative(epoch)) {
        if (!active.current || epoch !== generation.current) return;
        await invalidarClientes();
      }
    } else if (result.status === 'not_found') setNotice(tx('Resultado não encontrado. Isso não confirma cancelamento. Preserve a mesma UUID; não crie outro pedido.', 'Resultado no encontrado. No confirma cancelación. Conserve la misma UUID.'));
    else throw new Error('INVALID122');
  }
  async function execute(pedido: PrivateRequest122, expected?: Intent) {
    if (!active.current || inFlight.current || !permitted()) return;
    inFlight.current = true; setBusy(true); const epoch = generation.current;
    const lease = Symbol(); root?.flights.add(lease); root?.notify();
    if (expected) { setIntent(expected); setSecret(''); }
    try {
      const result = await request(pedido, epoch);
      if (!result) return;
      if (!active.current || epoch !== generation.current || !permitted()) return;
      if (expected) await accept(result, expected, epoch);
      else if (pedido.acao === 'revogar' && result.status === 'revoked' && result.linkId === pedido.linkId) {
        setSecret(''); setLinks(current => current?.filter(l => l.id !== pedido.linkId) ?? null); setConfirmation(null);
        setNotice(tx('Link revogado. Novos envios e novas aprovações desse link estão bloqueados.', 'Enlace revocado. Se bloquearon envíos y nuevas aprobaciones.'));
      }
    } catch { if (active.current && epoch === generation.current && permitted()) setNotice(tx('Operação sem confirmação. Preserve a mesma UUID e consulte o resultado. Não inicie outra intenção.', 'Operación sin confirmar. Conserve la UUID y consulte el resultado.')); }
    finally { root?.flights.delete(lease); root?.notify(); if (active.current && epoch === generation.current && permitted()) { inFlight.current = false; setBusy(false); } }
  }
  function emitir() {
    if (busy || intent) return;
    const chave = crypto.randomUUID();
    void execute({ acao: 'emitir', chave }, { tipo: 'emissao', chave });
  }
  function confirmar() {
    if (busy || intent || !confirmation) return;
    if (confirmation.tipo === 'revogar') { void execute({ acao: 'revogar', linkId: confirmation.link.id }); return; }
    const decision: DecisionIntent122 = { chave: crypto.randomUUID(), solicitacaoId: confirmation.row.id, acao: confirmation.acao };
    void execute({ acao: 'decidir', intent: decision }, { tipo: 'decisao', chave: decision.chave, intent: decision });
  }
  async function recoverManual() {
    if (intent || busy || !uuid122.safeParse(recoverKey).success) return;
    // Manual decisions have no original action/person payload: query only.
    const expected: Intent = recoverType === 'emissao' ? { tipo: 'emissao', chave: recoverKey } : { tipo: 'decisao', chave: recoverKey };
    await execute({ acao: 'recuperar', chave: recoverKey, tipo: recoverType }, expected);
  }
  async function copySecret() {
    const epoch = generation.current;
    if (!secret || !(await authoritative(epoch))) return;
    if (!active.current || epoch !== generation.current || !permitted()) return;
    try { await navigator.clipboard.writeText(secret); if (await authoritative(epoch) && active.current && epoch === generation.current && permitted()) setNotice(tx('Link copiado. Compartilhe apenas com quem vai solicitar cadastro.', 'Enlace copiado. Compártalo solo con quien solicitará registro.')); }
    catch { if (await authoritative(epoch) && active.current && epoch === generation.current && permitted()) setNotice(tx('Cópia indisponível. Selecione o link e copie manualmente.', 'Copia no disponible. Seleccione y copie el enlace manualmente.')); }
  }
  return <section className="rounded-xl border bg-card text-card-foreground p-4 sm:p-6 space-y-4" aria-label="Autocadastro de clientes">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">{tx('Autocadastro com aprovação', 'Registro con aprobación')}</h2>
      <p className="text-sm text-muted-foreground">{tx('Links secretos válidos por 7 dias. Pendências por 30 dias. Só nome e contato; sem dívida, dinheiro ou login.', 'Enlaces secretos por 7 días. Solicitudes por 30 días. Solo nombre y contacto; sin deuda, dinero ni login.')}</p></div>
      <Button variant="outline" disabled={busy} onClick={() => void refresh()}>{tx('Atualizar painel', 'Actualizar panel')}</Button></div>
    {notice && <p role="status" className="rounded border p-3">{notice}</p>}
    {intent && <div className="rounded border p-3 space-y-2"><p>{tx('Pedido original: ', 'Pedido original: ')}<code className="break-all">{intent.chave}</code></p>
      <p>{tx('Copie essa UUID para retomar após fechar a tela. Não use outra chave se houver dúvida. O pedido fica apenas na memória desta tela.', 'Copie la UUID para retomar después. No use otra clave si hay duda. El pedido permanece solo en memoria.')}</p>
      <Button disabled={busy} onClick={() => void execute({ acao: 'recuperar', chave: intent.chave, tipo: intent.tipo }, intent)}>{tx('Consultar resultado da mesma UUID', 'Consultar resultado de la misma UUID')}</Button>
      {intent.tipo === 'decisao' && intent.intent && <Button variant="outline" disabled={busy} onClick={() => { if (intent.intent) void execute({ acao: 'decidir', intent: intent.intent }, intent); }}>{tx('Reenviar exatamente a mesma decisão', 'Reenviar la misma decisión')}</Button>}
    </div>}
    <div className="space-y-3"><h3 className="font-semibold">{tx('Links de convite', 'Enlaces de invitación')}</h3>
      <Button disabled={busy || !!intent || links === null || links.length >= 10} onClick={emitir}>{tx('Emitir link secreto', 'Crear enlace secreto')}</Button>
      {secret && <div className="space-y-2"><label className="block text-sm" htmlFor="segredo122">{tx('Copie agora; não aparecerá na listagem', 'Copie ahora; no aparecerá en la lista')}</label><input id="segredo122" className="w-full rounded border bg-background p-2" readOnly value={secret} autoComplete="off" />
        <Button disabled={busy} onClick={() => void copySecret()}>{tx('Copiar link', 'Copiar enlace')}</Button> <Button variant="outline" onClick={() => setSecret('')}>{tx('Ocultar segredo', 'Ocultar secreto')}</Button></div>}
      {links === null ? <p>{tx('Listagem indisponível ou em consulta.', 'Lista no disponible o en consulta.')}</p> : links.length === 0 ? <p>{tx('Nenhum link ativo.', 'No hay enlaces activos.')}</p> : <ul className="space-y-2">{links.map(l => <li key={l.id} className="rounded border p-3"><p className="break-all">{l.id}</p><p>{tx('Expira: ', 'Vence: ')}{new Date(l.expiraEm).toLocaleString()}</p><p className="text-xs break-all">UUID: {l.emissaoChave}</p><Button variant="outline" disabled={busy || !!intent} onClick={() => setConfirmation({ tipo: 'revogar', link: l })}>{tx('Revogar este link', 'Revocar este enlace')}</Button></li>)}</ul>}
    </div>
    <div className="space-y-3"><h3 className="font-semibold">{tx('Solicitações pendentes', 'Solicitudes pendientes')}</h3>
      {rows === null ? <p>{tx('Fila indisponível ou em consulta.', 'Cola no disponible o en consulta.')}</p> : rows.length === 0 ? <p>{tx('Nenhuma solicitação nesta página.', 'No hay solicitudes en esta página.')}</p> : <ul className="space-y-3">{rows.map(r => <li key={r.id} className="rounded border p-3 space-y-1"><p className="font-medium break-words">{r.nome}</p><p className="break-words">{r.telefone || '—'} · {r.email || '—'}</p><p className="text-xs">{tx('Pendente até: ', 'Pendiente hasta: ')}{new Date(r.expiraEm).toLocaleString()}</p><div className="flex flex-wrap gap-2"><Button disabled={busy || !!intent} onClick={() => setConfirmation({ tipo: 'decidir', row: r, acao: 'aprovar' })}>{tx('Aprovar este cadastro', 'Aprobar este registro')}</Button><Button variant="outline" disabled={busy || !!intent} onClick={() => setConfirmation({ tipo: 'decidir', row: r, acao: 'rejeitar' })}>{tx('Rejeitar esta solicitação', 'Rechazar esta solicitud')}</Button>{leadSlot?.({ solicitacaoId: r.id, ownerId: owner, sessionScope122: scope, disabled: busy || !!intent })}</div></li>)}</ul>}
      <div className="flex flex-wrap items-center gap-3"><Button variant="outline" disabled={busy || !!intent || offset === 0} onClick={() => void refresh(Math.max(0, offset - 25))}>{tx('Anterior', 'Anterior')}</Button><span>{offset + 1}–{Math.min(offset + 25, total)} / {total}</span><Button variant="outline" disabled={busy || !!intent || offset + 25 >= total} onClick={() => void refresh(offset + 25)}>{tx('Próxima', 'Siguiente')}</Button></div>
    </div>
    {confirmation && !intent && <div role="group" aria-label="Confirmação específica" className="rounded border-2 p-4 space-y-3">
      <h3 className="font-semibold">{tx('Confirme esta ação', 'Confirme esta acción')}</h3>
      {confirmation.tipo === 'revogar' ? <p className="break-all">{tx('Revogar o link ', 'Revocar el enlace ')}{confirmation.link.id}{tx(' e impedir novos envios e aprovações pendentes desse link?', ' e impedir nuevos envíos y aprobaciones pendientes?')}</p> : <p className="break-words">{confirmation.acao === 'aprovar' ? tx('Aprovar ', 'Aprobar ') : tx('Rejeitar ', 'Rechazar ')}{confirmation.row.nome} · {confirmation.row.telefone || '—'} · {confirmation.row.email || '—'}? {confirmation.acao === 'aprovar' ? tx('Isso criará somente um cliente na sua empresa, sem dívida ou pagamento.', 'Se creará solo un cliente en su empresa, sin deuda ni pago.') : tx('Nenhum cliente será criado por esta rejeição.', 'Este rechazo no creará cliente.')}</p>}
      <Button disabled={busy} onClick={confirmar}>{tx('Confirmar somente esta ação', 'Confirmar solo esta acción')}</Button> <Button variant="outline" disabled={busy} onClick={() => setConfirmation(null)}>{tx('Cancelar', 'Cancelar')}</Button>
    </div>}
    <details className="rounded border p-3"><summary>{tx('Consultar uma UUID anotada anteriormente', 'Consultar una UUID anotada antes')}</summary><div className="space-y-2 pt-3"><label className="block">UUID<input className="block w-full rounded border bg-background p-2" value={recoverKey} onChange={e => setRecoverKey(e.target.value)} maxLength={36} autoComplete="off" /></label><label className="block">{tx('Tipo do pedido', 'Tipo de pedido')}<select className="block rounded border bg-background p-2" value={recoverType} onChange={e => setRecoverType(e.target.value as 'emissao' | 'decisao')}><option value="emissao">{tx('Emissão de link', 'Emisión de enlace')}</option><option value="decisao">{tx('Decisão sobre cadastro', 'Decisión sobre registro')}</option></select></label><Button variant="outline" disabled={busy || !!intent || !uuid122.safeParse(recoverKey).success} onClick={() => void recoverManual()}>{tx('Consultar sem executar de novo', 'Consultar sin ejecutar de nuevo')}</Button></div></details>
  </section>;
}
