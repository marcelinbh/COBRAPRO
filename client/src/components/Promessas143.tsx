// Ownership: AUTHOR-promessas / 143. Painel exclusivamente operacional.
import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { generationBlock131, generationSnapshot131, subscribeGeneration131 } from '@/lib/dataGeneration131';
import { intencaoInput143, listarInput143, recuperacao143, jsonbCanonical143, validarLista143, validarResultado143,
  type Intencao143, type Lista143, type Registro143, type Resultado143, type Request143 } from '../../../shared/promessas143';

type Props143 = { ownerId: number; sessionScope: string; contratoId: number; scopeConfirmed?: boolean };
type Token143 = { key: string; active: boolean; nonce: number; life: { active: boolean; controllers: Set<AbortController> } };
type Attempt143 = { token: Token143; epoch: number; active: boolean; reading: boolean; listKey: string; controllers: Set<AbortController> };
type Draft143 = { base: Registro143 | null; tipo: 'promessa' | 'acordo'; dataPrometida: string; descricao: string; estado: Registro143['estado'] };
type State143 = { token: Token143; lista: Lista143 | null; listaKey: string | null; listaTicket: Attempt143 | null;
  draft: Draft143 | null; pending: Intencao143 | null; checked: boolean; checkedTicket: Attempt143 | null;
  conflict: boolean; busy: boolean; busyTicket: Attempt143 | null; message: string; messageTicket: Attempt143 | null };
let nonce143 = 0;
const initial143 = (token: Token143): State143 => ({ token, lista: null, listaKey: null, listaTicket: null, draft: null,
  pending: null, checked: false, checkedTicket: null, conflict: false, busy: false, busyTicket: null, message: '', messageTicket: null });
/** Timeout da UI não prova cancelamento nem rollback no servidor. */
export async function wait143<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([promise, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Error('Sem confirmação143.')), 30_000); })]); }
  finally { if (timer !== undefined) clearTimeout(timer); }
}
async function hash143(request: Request143) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(jsonbCanonical143(request)));
  return Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
}
export async function confirm143(raw: unknown, input: Intencao143): Promise<Resultado143> {
  const r = validarResultado143(raw, input);
  if (r.payloadHash !== await hash143(input.request)) throw Error('Hash143 divergente.');
  return r;
}
function revoke143(ticket: Attempt143) {
  ticket.active = false;
  ticket.controllers.forEach(c => c.abort());
}
export function Promessas143(props: Props143) {
  const { ownerId, sessionScope, contratoId, scopeConfirmed = true } = props;
  const { i18n } = useTranslation();
  const es = i18n.language?.startsWith('es');
  const text = (pt: string, spanish: string) => es ? spanish : pt;
  const id = useId();
  const snapshot = useSyncExternalStore(subscribeGeneration131, generationSnapshot131, () => null);
  const block = useSyncExternalStore(subscribeGeneration131, generationBlock131, () => null);
  const generation = snapshot?.generation ?? -1;
  // Presentation props never enter the frozen strict RPC schemas.
  const input = { ownerId, sessionScope, contratoId, generation };
  const validScope = scopeConfirmed && listarInput143.safeParse(input).success && snapshot?.owner === ownerId && !block;
  const authNonce = useRef(++nonce143);
  const auth = trpc.auth.me.useQuery(undefined, { enabled: validScope, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: true, refetchOnReconnect: false,
    queryKeyHashFn: key => hashKey(['promessas143-auth', authNonce.current, ownerId, sessionScope, contratoId, generation, key]),
    trpc: { abortOnUnmount: true } });
  const fresh = validScope && auth.isSuccess && !auth.isFetching && !auth.isPending && !auth.isError && auth.fetchStatus !== 'paused' &&
    auth.data?.id === ownerId && auth.data.dataGeneration131 === generation && auth.data.maintenance131 === false;
  // Identity owns only RAM. A temporary mask must not destroy the intention/draft.
  const identity = hashKey([ownerId, sessionScope, contratoId, generation]);
  const current = useRef<Token143 | null>(null);
  if (!current.current || current.current.key !== identity) {
    if (current.current) { current.current.active = false; current.current.life.active = false; current.current.life.controllers.forEach(c => c.abort()); }
    current.current = { key: identity, active: true, nonce: ++nonce143, life: { active: true, controllers: new Set() } };
  }
  const token = current.current;
  const [stored, setState] = useState(() => initial143(token));
  const rawState = stored.token === token ? stored : initial143(token);
  const [pagination, setPagination] = useState<{ token: Token143; cursor: string | null; eventosCursor: number | null }>({ token, cursor: null, eventosCursor: null });
  const page = pagination.token === token ? pagination : { token, cursor: null, eventosCursor: null };
  const queryInput = { ...input, cursor: page.cursor, eventosCursor: page.eventosCursor };
  const listKey = hashKey([token.nonce, page.cursor, page.eventosCursor]);
  const query = trpc.promessas143.listar.useQuery(queryInput, { enabled: fresh, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false, refetchOnReconnect: false,
    initialData: undefined, placeholderData: undefined,
    queryKeyHashFn: key => hashKey(['promessas143-privado', token.nonce, ownerId, sessionScope, contratoId, generation, key]),
    trpc: { abortOnUnmount: true } });
  const mutation = trpc.promessas143.salvar.useMutation({ retry: false, gcTime: 0 });
  const utils = trpc.useUtils();
  const listFresh = fresh && !query.isError && !query.isFetching && !query.isPending && query.fetchStatus !== 'paused' && query.data !== undefined;
  const hardMask = `${!!query.isError}:${!!query.isPending}:${query.fetchStatus === 'paused'}`;
  const attemptRef = useRef<Attempt143 | null>(null);
  const gate = useRef({ fresh, listFresh, hardMask, listKey });
  const previous = gate.current;
  let ticket = attemptRef.current;
  // Revoke synchronously, before effects or any late continuation can observe A again.
  // Only this ticket's explicit refetch may temporarily mask the list without killing READ.
  const ownFetch = ticket?.reading && ticket.listKey === listKey && query.isFetching && !query.isPending && query.fetchStatus !== 'paused';
  if (!ticket || ticket.token !== token || (!fresh && ticket.active) || (fresh && !previous.fresh) ||
      (previous.listFresh && !listFresh && !ownFetch) ||
      (hardMask !== previous.hardMask && hardMask !== 'false:false:false') || ticket.listKey !== listKey) {
    if (ticket) revoke143(ticket);
    ticket = { token, epoch: ++nonce143, active: fresh, reading: false, listKey, controllers: new Set() };
    attemptRef.current = ticket;
  }
  gate.current = { fresh, listFresh, hardMask, listKey };
  const attempt = ticket;
  // Old checked/busy/message/list eligibility cannot revive after A-mask-A.
  const state = { ...rawState,
    checked: rawState.checked && rawState.checkedTicket === attempt && listFresh,
    busy: rawState.busy && rawState.busyTicket === attempt,
    message: rawState.messageTicket === attempt && listFresh ? rawState.message : '' };
  // Visibility is derived; do not erase a confirmed event message during its own list fetch.
  const live = useRef(rawState); live.current = rawState;
  const mutex = useRef({ ticket: attempt, busy: false });
  if (mutex.current.ticket !== attempt) mutex.current = { ticket: attempt, busy: false };
  const active = (captured = attempt, requireList = true) => current.current === token && token.active && token.life.active &&
    attemptRef.current === captured && captured.active && gate.current.fresh && gate.current.listKey === captured.listKey &&
    (!requireList || gate.current.listFresh) && !generationBlock131() &&
    generationSnapshot131()?.owner === ownerId && generationSnapshot131()?.generation === generation;
  function update(patch: Partial<State143>, captured = attempt, requireList = true) {
    if (!active(captured, requireList)) return;
    const next = { ...live.current, ...patch, token,
      ...('checked' in patch ? { checkedTicket: patch.checked ? captured : null } : {}),
      ...('busy' in patch ? { busyTicket: patch.busy ? captured : null } : {}),
      ...('message' in patch ? { messageTicket: captured } : {}),
      ...('lista' in patch ? { listaTicket: patch.lista ? captured : null } : {}) };
    live.current = next; setState(next);
  }
  useEffect(() => {
    const life = { active: true, controllers: new Set<AbortController>() }; token.life = life;
    return () => {
      life.active = false; life.controllers.forEach(c => c.abort());
      if (attemptRef.current?.token === token) revoke143(attemptRef.current);
    };
  }, [token]);
  useEffect(() => {
    if (!active(attempt) || query.data === undefined) return;
    try { update({ lista: validarLista143(query.data, listarInput143.parse(queryInput)), listaKey: listKey }, attempt); }
    catch { update({ lista: null, message: text('Leitura não validada. Não há confirmação de lista vazia.', 'Lectura no validada. No se confirma una lista vacía.') }, attempt); }
  }, [token, attempt, fresh, query.data, query.isError, query.isFetching, query.isPending, query.fetchStatus, listKey]);
  async function readPrivate143<T>(run: (signal: AbortSignal) => Promise<T>, captured: Attempt143, requireList = true) {
    if (!active(captured, requireList)) throw Error('Tentativa143 revogada.');
    const controller = new AbortController(); captured.controllers.add(controller); token.life.controllers.add(controller);
    let onAbort!: () => void;
    try {
      const aborted = new Promise<never>((_, reject) => { onAbort = () => reject(Error('Tentativa143 revogada.')); controller.signal.addEventListener('abort', onAbort, { once: true }); });
      const result = await wait143(Promise.race([run(controller.signal), aborted]));
      if (!active(captured, requireList)) throw Error('Tentativa143 revogada.');
      return result;
    } finally {
      controller.signal.removeEventListener('abort', onAbort); captured.controllers.delete(controller); token.life.controllers.delete(controller); controller.abort();
    }
  }
  async function preflight(captured: Attempt143, requireList = true) {
    const a = await readPrivate143(signal => utils.client.auth.me.query(undefined, { signal }), captured, requireList);
    if (!active(captured, requireList) || !a || a.id !== ownerId || a.dataGeneration131 !== generation || a.maintenance131) throw Error('Sessão143 mudou.');
    const s = await readPrivate143(signal => utils.client.contratos.historicoSessao.query(undefined, { signal }), captured, requireList);
    if (!active(captured, requireList) || !s || s.ownerId !== ownerId || s.sessionScope !== sessionScope) throw Error('Sessão143 mudou.');
  }
  function edit(base: Registro143 | null) {
    if (!active() || mutex.current.busy || live.current.pending || !live.current.lista || live.current.listaTicket !== attempt || base?.estado && base.estado !== 'pendente') return;
    update({ draft: { base, tipo: base?.tipo ?? 'promessa', dataPrometida: base?.dataPrometida ?? '', descricao: base?.descricao ?? '', estado: 'pendente' }, message: '' });
  }
  // Scope authorization and final DTO freshness are separate: refetch itself is fetching.
  async function readList(captured: Attempt143) {
    if (!active(captured, false)) throw Error('Tentativa143 revogada.');
    captured.reading = true;
    try {
      // Abort the wait on scope revocation; no cancellation is claimed as server rollback.
      const r = await readPrivate143(() => query.refetch(), captured, false);
      if (!active(captured, false)) throw Error('Tentativa143 revogada.');
      if (r.isError || r.isPending || r.isFetching || r.fetchStatus === 'paused' || r.data === undefined) throw Error('Leitura143 indisponível.');
      const lista = validarLista143(r.data, listarInput143.parse(queryInput));
      if (!active(captured, false)) throw Error('Tentativa143 revogada.');
      return lista;
    } finally { captured.reading = false; }
  }
  async function save(retry = false) {
    if (!active() || mutex.current.busy || live.current.conflict || (live.current.pending && (!retry || !live.current.checked || live.current.checkedTicket !== attempt))) return;
    const lock = mutex.current; lock.busy = true; const captured = attempt;
    update({ busy: true, message: '' }, captured);
    let dispatched = false;
    try {
      let pending = live.current.pending;
      if (!pending) {
        const d = live.current.draft; if (!d) throw Error('Rascunho143 ausente.');
        const fields = { contratoId, tipo: d.tipo, dataPrometida: d.dataPrometida, descricao: d.descricao };
        const request = d.base ? { ...fields, acao: 'alterar' as const, id: d.base.id, revisaoEsperada: d.base.revisao, estado: d.estado } : { ...fields, acao: 'criar' as const };
        pending = intencaoInput143.parse({ ...input, requestId: globalThis.crypto.randomUUID(), request });
        update({ pending, checked: false }, captured);
      }
      await preflight(captured); if (!active(captured)) return;
      update({ checked: false }, captured); dispatched = true;
      const result = await wait143(mutation.mutateAsync(pending));
      if (!active(captured)) return;
      await confirm143(result, pending); if (!active(captured)) return;
      update({ pending: null, draft: null, checked: false, conflict: false,
        message: text('Registro confirmado. Cumprida é declaração manual, não recebimento.', 'Registro confirmado. Cumplida es declaración manual, no cobro.') }, captured);
      try {
        const lista = await readList(captured); if (!active(captured, false)) return;
        update({ lista, listaKey: listKey }, captured, false);
      } catch { /* O evento já confirmado permanece confirmado; releitura pode falhar. */ }
    } catch (error) {
      if (!active(captured)) return;
      const conflict = dispatched && (error as { data?: { code?: string } })?.data?.code === 'CONFLICT';
      update({ conflict: conflict || live.current.conflict, message: live.current.pending ?
        text('Resultado não confirmado. Preserve este painel: UUID e pedido ficam só na memória. Confira a intenção antes de repetir; não há rollback comprovado.', 'Resultado no confirmado. Mantenga este panel: UUID y solicitud quedan solo en memoria. Consulte la intención antes de repetir; no hay rollback confirmado.') :
        text('Confira tipo, data civil e descrição. Nenhum sucesso confirmado.', 'Revise tipo, fecha civil y descripción. No se confirmó éxito.') }, captured);
    } finally { lock.busy = false; update({ busy: false }, captured, false); }
  }
  async function check() {
    if (!active() || mutex.current.busy || !live.current.pending) return;
    const lock = mutex.current; lock.busy = true; const captured = attempt; const pending = live.current.pending;
    update({ busy: true, message: '' }, captured);
    try {
      await preflight(captured); if (!active(captured)) return;
      const raw = await readPrivate143(signal => utils.client.promessas143.consultarIntencao.query(pending, { signal }), captured);
      if (!active(captured)) return;
      const r = recuperacao143.parse(raw);
      const payloadHash = await hash143(pending.request); if (!active(captured)) return;
      if (r.ownerId !== ownerId || r.generation !== generation || r.contratoId !== contratoId || r.requestId !== pending.requestId ||
        r.payloadHash !== payloadHash || jsonbCanonical143(r.request) !== jsonbCanonical143(pending.request)) throw Error('Consulta143 divergente.');
      if (r.status === 'confirmada') {
        const { status, ...result } = r; await confirm143(result, pending); if (!active(captured)) return;
        update({ pending: null, draft: null, checked: false, conflict: false,
          message: text('Intenção confirmada pelo evento persistido. Nenhuma parcela foi quitada.', 'Intención confirmada por el evento persistido. Ninguna cuota fue liquidada.') }, captured);
        try {
          const lista = await readList(captured); if (!active(captured, false)) return;
          update({ lista, listaKey: listKey }, captured, false);
        } catch { /* Recovery já confirmou este evento; não transformar em resultado incerto. */ }
      } else {
        update({ checked: true, message: text('Evento ainda não confirmado. Isso não prova não execução. Só é permitido repetir manualmente o mesmo UUID e payload. Em conflito, releia e reconfirme.', 'Evento aún no confirmado. No prueba que no se ejecutó. Solo se permite repetir manualmente el mismo UUID y contenido. En conflicto, relea y reconfirme.') }, captured);
      }
    } catch { update({ checked: false, message: text('Consulta exata indisponível. Pedido mantido; não repetir com novo UUID.', 'Consulta exacta no disponible. Solicitud conservada; no repita con nuevo UUID.') }, captured); }
    finally { lock.busy = false; update({ busy: false }, captured, false); }
  }
  async function reread() {
    if (!active(attempt, false) || mutex.current.busy || query.fetchStatus === 'paused') return;
    const lock = mutex.current; lock.busy = true; const captured = attempt;
    const releaseProof = live.current.conflict && live.current.checked && live.current.checkedTicket === captured;
    update({ busy: true }, captured, false);
    try {
      await preflight(captured, false); if (!active(captured, false)) return;
      const lista = await readList(captured); if (!active(captured, false)) return;
      // Conflito + lookup exato deste ticket + releitura concluída: nunca muda CAS/UUID.
      const release = releaseProof && live.current.conflict && live.current.pending !== null;
      update({ lista, listaKey: listKey, ...(release ? { pending: null, draft: null, checked: false, conflict: false } : {}),
        message: release ? text('Conflito relido. Selecione novamente a promessa e reconfirme os campos na revisão atual.', 'Conflicto releído. Seleccione otra vez la promesa y confirme los campos en la revisión actual.') : '' }, captured, false);
    } catch { update({ lista: null, message: text('Promessas indisponíveis: leitura não confirmada. Migração, base ou autorização podem estar indisponíveis.', 'Promesas no disponibles: lectura no confirmada. Migración, base o autorización pueden no estar disponibles.') }, captured, false); }
    finally { lock.busy = false; update({ busy: false }, captured, false); }
  }
  function change(patch: Partial<Draft143>) { if (active() && !mutex.current.busy && !live.current.pending && live.current.draft) update({ draft: { ...live.current.draft, ...patch } }); }
  function next(kind: 'registros' | 'eventos') {
    if (!active() || mutex.current.busy || live.current.pending || live.current.draft || !live.current.lista || live.current.listaTicket !== attempt) return;
    const lista = live.current.lista;
    update({ lista: null });
    setPagination({ ...page, ...(kind === 'registros' ? { cursor: lista.nextCursor } : { eventosCursor: lista.nextEventosCursor }) });
  }
  const disabled = !listFresh || state.busy;
  const listaExibivel = listFresh && state.lista !== null && state.listaKey === listKey && state.listaTicket === attempt;
  const status = (value: Registro143['estado']) => ({ pendente: text('Pendente', 'Pendiente'), cumprida: text('Cumprida', 'Cumplida'), descumprida: text('Descumprida', 'Incumplida'), cancelada: text('Cancelada', 'Cancelada') })[value];
  return <section className="min-w-0 space-y-3 rounded-lg border border-border bg-card p-4 text-card-foreground" aria-labelledby={`${id}-title`} aria-busy={state.busy}>
    <h2 id={`${id}-title`} className="text-lg font-semibold">{text('Promessas e acordos', 'Promesas y acuerdos')}</h2>
    <p className="text-sm text-muted-foreground">{text('Registro operacional manual. Não renegocia dívida, não recebe dinheiro e não quita parcelas ou altera o saldo. Data passada não muda o estado automaticamente.', 'Registro operativo manual. No renegocia deuda, no cobra dinero ni liquida cuotas o modifica el saldo. Una fecha pasada no cambia el estado automáticamente.')}</p>
    {!fresh && <p role="status">{text('Promessas indisponíveis até confirmar empresa, sessão e geração da base.', 'Promesas no disponibles hasta confirmar empresa, sesión y generación de la base.')}</p>}
    {fresh && (query.isError ? <p role="alert">{text('Promessas indisponíveis: migração, base ou autorização não confirmadas. Não há confirmação de lista vazia nem sucesso.', 'Promesas no disponibles: migración, base o autorización no confirmadas. No se confirma lista vacía ni éxito.')}</p> : !listaExibivel && <p role="status">{text('Aguardando leitura persistida validada…', 'Esperando lectura persistida validada…')}</p>)}
    {listaExibivel && state.lista && <>
      <p className="text-xs text-muted-foreground">{text('Página de registros; histórico também paginado.', 'Página de registros; historial también paginado.')}</p>
      {state.lista.registros.length === 0 ? <p>{text('Nenhum registro nesta página confirmada.', 'Ningún registro en esta página confirmada.')}</p> : <ul className="space-y-2">{state.lista.registros.map(r => <li key={r.id} className="rounded-md border border-border p-3 text-sm space-y-1">
        <p className="font-medium">{r.tipo === 'acordo' ? text('Acordo', 'Acuerdo') : text('Promessa', 'Promesa')} · {r.dataPrometida} · {status(r.estado)}</p>
        <p className="whitespace-pre-wrap break-words">{r.descricao}</p><p>{text('Revisão', 'Revisión')} {r.revisao}</p>
        {r.estado === 'pendente' && <Button variant="outline" type="button" disabled={disabled || !!state.pending || !!state.draft} onClick={() => edit(r)}>{text('Editar / declarar estado', 'Editar / declarar estado')}</Button>}
      </li>)}</ul>}
      <Button variant="outline" type="button" disabled={disabled || !!state.pending || !!state.draft} onClick={() => edit(null)}>{text('Nova promessa / acordo', 'Nueva promesa / acuerdo')}</Button>
      {state.lista.nextCursor && <Button variant="outline" type="button" disabled={disabled || !!state.pending || !!state.draft} onClick={() => next('registros')}>{text('Próximos registros', 'Próximos registros')}</Button>}
      <details><summary className="min-h-11 cursor-pointer">{text('Eventos persistidos — página parcial', 'Eventos persistidos — página parcial')}</summary>
        {state.lista.eventos.length === 0 ? <p>{text('Nenhum evento nesta página.', 'Ningún evento en esta página.')}</p> : <ol className="space-y-2">{state.lista.eventos.map(e => <li key={e.ordem} className="break-words text-sm">#{e.ordem} · {e.registradoEm} · {e.request.acao === 'criar' ? text('Criada', 'Creada') : text('Alterada', 'Modificada')} · {status(e.registro.estado)} · {text('Revisão', 'Revisión')} {e.registro.revisao}<p>{e.registro.descricao}</p></li>)}</ol>}
        {state.lista.nextEventosCursor && <Button variant="outline" type="button" disabled={disabled || !!state.pending || !!state.draft} onClick={() => next('eventos')}>{text('Próximos eventos', 'Próximos eventos')}</Button>}
      </details>
    </>}
    {fresh && state.draft && <fieldset disabled={disabled || !!state.pending} className="space-y-3">
      <legend className="font-medium">{text('Declaração operacional', 'Declaración operativa')}</legend>
      <label className="block" htmlFor={`${id}-tipo`}>{text('Tipo', 'Tipo')}<select id={`${id}-tipo`} className="block w-full rounded border bg-background p-2 text-foreground" value={state.draft.tipo} onChange={e => change({ tipo: e.target.value as Draft143['tipo'] })}><option value="promessa">{text('Promessa', 'Promesa')}</option><option value="acordo">{text('Acordo', 'Acuerdo')}</option></select></label>
      <label className="block" htmlFor={`${id}-data`}>{text('Data prometida', 'Fecha prometida')}<input id={`${id}-data`} type="date" min="0001-01-01" max="9999-12-31" className="block w-full rounded border bg-background p-2 text-foreground" value={state.draft.dataPrometida} onChange={e => change({ dataPrometida: e.target.value })} /></label>
      <label className="block" htmlFor={`${id}-descricao`}>{text('Descrição (até 1000 caracteres)', 'Descripción (hasta 1000 caracteres)')}<textarea id={`${id}-descricao`} maxLength={1000} className="block w-full rounded border bg-background p-2 text-foreground" value={state.draft.descricao} onChange={e => change({ descricao: e.target.value })} /></label>
      {state.draft.base && <label className="block" htmlFor={`${id}-estado`}>{text('Estado manual', 'Estado manual')}<select id={`${id}-estado`} className="block w-full rounded border bg-background p-2 text-foreground" value={state.draft.estado} onChange={e => change({ estado: e.target.value as Draft143['estado'] })}>{(['pendente','cumprida','descumprida','cancelada'] as const).map(s => <option key={s} value={s}>{status(s)}</option>)}</select></label>}
      <p className="text-sm">{text('Estados finais não reabrem. Cumprida NÃO é recebimento.', 'Los estados finales no se reabren. Cumplida NO es cobro.')}</p>
      <div className="flex flex-wrap gap-2"><Button type="button" disabled={disabled || !!state.pending} onClick={() => void save()}>{text('Salvar declaração', 'Guardar declaración')}</Button><Button variant="outline" type="button" disabled={disabled || !!state.pending} onClick={() => { if (active() && !mutex.current.busy && !live.current.pending) update({ draft: null }); }}>{text('Cancelar edição', 'Cancelar edición')}</Button></div>
    </fieldset>}
    {fresh && state.pending && <div className="space-y-2"><p className="break-all text-xs">UUID: {state.pending.requestId}</p>
      <Button variant="outline" type="button" disabled={disabled} onClick={() => void check()}>{text('Conferir intenção exata', 'Consultar intención exacta')}</Button>
      <Button variant="outline" type="button" disabled={disabled || !state.checked || state.conflict} onClick={() => void save(true)}>{text('Repetir mesmo UUID / payload', 'Repetir mismo UUID / contenido')}</Button>
    </div>}
    <Button variant="outline" type="button" disabled={!fresh || state.busy || query.isFetching || query.fetchStatus === 'paused'} onClick={() => void reread()}>{text('Reler promessas', 'Releer promesas')}</Button>
    {(page.cursor || page.eventosCursor) && <Button variant="outline" type="button" disabled={disabled || !!state.pending || !!state.draft} onClick={() => { if (active() && !mutex.current.busy) { update({ lista: null }); setPagination({ token, cursor: null, eventosCursor: null }); } }}>{text('Primeira página', 'Primera página')}</Button>}
    {state.message && <p role="status" aria-live="polite" className="break-words text-sm">{state.message}</p>}
  </section>;
}
