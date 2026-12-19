import { useEffect, useRef, useState } from 'react';
import { trpc } from '@/lib/trpc';
import { generationBlock131, generationSnapshot131 } from '@/lib/dataGeneration131';
import { scope151, type Scope151, type Registro151 } from '@shared/leads151';
import { pedido153, prepararInput153, confirmarInput153, resultadoInput153, historicoInput153,
  type PrepararInput153, type Preparacao153, type Resultado153, type Historico153,
} from '@shared/leadsEvolution153';
import type { LeadsController151 } from '@/components/leads151/useLeads151';
import { hashPedidoUI153, validarPreparoUI153, validarResultadoUI153, validarLeituraUI153, validarHistoricoUI153, autoridade153 } from './contracts153';

export type FaseUI153 = 'draft' | 'preparando' | 'preparado' | 'confirmando' | 'resultado' | 'desconhecido';
type RAM153 = {
  expanded: boolean; draft: string; fase: FaseUI153; input: PrepararInput153 | null; hash: string | null;
  preparo: Preparacao153 | null; resultado: Resultado153 | null; historico: Historico153 | null;
  checked: boolean; invalid: boolean; attempted: boolean; retryChecked: boolean; durable: boolean;
  released: boolean; reading: boolean; context: string | null; error: string; notice: string;
};
type Ticket153 = { active: boolean; token: LeadsController151['token']; epoch: number; sequence: number };
type DetailRead153 = { token: LeadsController151['token']; epoch: number; id: string; more: boolean;
  started: boolean; promise: Promise<void>; resolve: () => void };
const vazio153 = (): RAM153 => ({ expanded: false, draft: '', fase: 'draft', input: null, hash: null, preparo: null, resultado: null,
  historico: null, checked: false, invalid: false, attempted: false, retryChecked: false, durable: false, released: false, reading: false, context: null, error: '', notice: '' });
const incerto153 = (m: RAM153) => m.fase === 'desconhecido' || m.fase === 'confirmando' || ['desconhecido', 'enviando'].includes(m.resultado?.estado ?? '');
function contexto153(lead: Registro151, controller: LeadsController151): string {
  const source = controller.view.sources[lead.id], f = source?.data?.fonte;
  // Metadata only. No identification122, public phone or destination in input153.
  return JSON.stringify([lead.id, lead.versao, lead.estado, lead.origem, f ? [f.versaoFonte, f.estadoOrigem, f.decisaoContinuidade,
    f.decisaoNecessaria, f.sincronizacaoPendente, f.clienteCanonico122Id, f.clienteContinuidadeId] : null]);
}
const terminal153 = (r: Resultado153 | null) => !!r && ['aceito_evolution', 'entregue', 'lido', 'cancelado', 'recusado'].includes(r.estado);

/** Mounted once ABOVE AuthRetention143. No effect invokes any WhatsApp procedure.
 * Text/intention are only RAM; raw tRPC client bypasses both mutation and query cache. */
export function useLeadsEvolution153(controller: LeadsController151) {
  const utils = trpc.useUtils();
  const live = useRef(controller); live.current = controller;
  const [, render] = useState(0);
  const memory = useRef({ token: controller.token, value: vazio153() });
  const mutex = useRef({ token: controller.token, busy: false });
  const mounted = useRef(true);
  const sequence = useRef(0);
  const ticket = useRef<Ticket153>({ active: true, token: controller.token, epoch: controller.epoch, sequence: ++sequence.current });
  const previousFresh = useRef(controller.fresh);
  const authorityFailed = useRef(false);
  const selected = useRef<string | null>(null);
  const detailRead = useRef<DetailRead153 | null>(null);
  if (detailRead.current && (detailRead.current.token !== controller.token || detailRead.current.epoch !== controller.epoch || !controller.fresh)) {
    detailRead.current.resolve(); detailRead.current = null;
  }
  if (memory.current.token !== controller.token) {
    memory.current = { token: controller.token, value: vazio153() };
    mutex.current = { token: controller.token, busy: false };
    selected.current = null; authorityFailed.current = false;
  }
  if (ticket.current.token !== controller.token || ticket.current.epoch !== controller.epoch || previousFresh.current !== controller.fresh) {
    ticket.current.active = false;
    ticket.current = { active: controller.fresh, token: controller.token, epoch: controller.epoch, sequence: ++sequence.current };
    authorityFailed.current = false;
    const m = memory.current.value;
    if (m.preparo || m.input) { m.checked = false; m.invalid = true; m.retryChecked = false; }
    if (m.fase === 'preparando') { m.fase = 'desconhecido'; m.notice = 'Preparação não confirmada. Consulte a referência original.'; }
    if (m.fase === 'confirmando') { m.fase = 'desconhecido'; m.notice = 'Envio não confirmado. Consulte o status sem reenviar.'; }
  }
  previousFresh.current = controller.fresh;
  const row = controller.fresh ? controller.view.detail?.registro ?? null : null;
  const priorMemory = memory.current.value;
  if (row && priorMemory.input && row.id !== priorMemory.input.pedido.leadId && !mutex.current.busy && !incerto153(priorMemory) &&
      (!priorMemory.attempted || terminal153(priorMemory.resultado))) {
    // Deliberate navigation to another validated detail never carries draft/preview.
    memory.current.value = vazio153(); selected.current = null;
  }
  const m = memory.current.value;
  if (m.input && row && (row.id !== m.input.pedido.leadId || row.versao !== m.input.pedido.versaoEsperada || row.estado !== 'aberto')) {
    m.invalid = true; m.checked = false; m.retryChecked = false;
  }
  if (m.context && row && contexto153(row, controller) !== m.context) { m.invalid = true; m.checked = false; m.retryChecked = false; }
  if (m.preparo && Date.now() >= Date.parse(m.preparo.expiraEm)) { m.invalid = true; m.checked = false; m.retryChecked = false; }
  const publish = () => { if (mounted.current) render(value => value + 1); };
  function current(captured = ticket.current): boolean {
    const c = live.current, s = c.scope, snapshot = generationSnapshot131();
    return mounted.current && !authorityFailed.current && captured === ticket.current && captured.active && captured.token === c.token && captured.epoch === c.epoch && c.token.active && c.token.mounted && c.fresh && !!s &&
      !generationBlock131() && snapshot?.owner === s.ownerId && snapshot.generation === s.generation;
  }
  function patch(value: Partial<RAM153>, captured = ticket.current) {
    if (!current(captured)) return;
    Object.assign(memory.current.value, value); publish();
  }
  function blocked() {
    const value = memory.current.value;
    return authorityFailed.current || mutex.current.busy || value.fase === 'preparando' || value.fase === 'confirmando' || incerto153(value) && !value.released;
  }
  function navigationBlocked() { return blocked(); }
  function readDetailLead(): string | null {
    const value = memory.current.value, c = live.current, input = value.input;
    // Fresh equality is the ORIGINAL authority, not a browser-selected scope.
    // Never release an in-flight153/151/152 mutex or resurrect a preview.
    if (!current() || mutex.current.busy || c.hasPending() || !input || !incerto153(value) || value.fase === 'confirmando') return null;
    const s = c.scope!;
    return s.ownerId === input.ownerId && s.generation === input.generation && s.sessionScope === input.sessionScope ? input.pedido.leadId : null;
  }
  function detailAllowed(id: string) { return current() && (!blocked() || readDetailLead() === id); }
  function openDetail(id: string, more = false): Promise<void> {
    if (!detailAllowed(id) || live.current.hasPending()) return Promise.resolve();
    const old = detailRead.current, c = live.current;
    if (old?.token === c.token && old.epoch === c.epoch && old.id === id && old.more === more) return old.promise;
    if (old) { if (old.started) return Promise.resolve(); old.resolve(); }
    let resolve!: () => void;
    const promise = new Promise<void>(done => { resolve = done; });
    detailRead.current = { token: c.token, epoch: c.epoch, id, more, started: false, promise, resolve };
    publish(); return promise;
  }
  function closeDetail() {
    const c = live.current;
    if (!current() || navigationBlocked() || c.hasPending() || c.navigationBlocked()) return;
    // Only an authorized close ends this coalescing lifetime. The original151
    // invalidates its own detail sequence; its transport/locks stay untouched.
    const request = detailRead.current;
    detailRead.current = null; request?.resolve();
    c.closeDetail(); publish();
  }
  // A fresh-return effect may have been vetoed while the original153 transport
  // was still pending. Its settlement is one lifecycle edge, not a retry loop:
  // recover only the retained UNKNOWN's own detail after the mutex is released.
  useEffect(() => {
    const id = readDetailLead();
    if (id && live.current.view.detail?.registro.id !== id && !detailRead.current) void openDetail(id);
  }, [controller.token, controller.epoch, controller.fresh, mutex.current.busy]);
  // The CHILD useDetailSession151 effect can run before the parent's automatic
  // refresh151. Queue its explicit intent; do not start detalhe against a board
  // that refresh will invalidate. One frame, then actual board/read guards; no
  // polling, retries, synthetic busy=false, or replacement controller151 graph.
  useEffect(() => {
    const request = detailRead.current;
    if (!request || request.started) return;
    const frame = requestAnimationFrame(() => {
      const c = live.current;
      if (detailRead.current !== request || request.token !== c.token || request.epoch !== c.epoch || !detailAllowed(request.id)) return;
      // A settled list error is not authority to mutate, but must not hide the
      // independently validated original detail/status. No lock is overridden.
      if (c.readLocked || c.hasPending() || !c.view.board && !c.view.closed && !c.view.error) return;
      request.started = true;
      void c.openDetail(request.id, request.more).finally(() => {
        request.resolve();
        if (detailRead.current === request) { detailRead.current = null; publish(); }
      });
    });
    return () => cancelAnimationFrame(frame);
  });
  function eligible(lead: Registro151 | null = live.current.view.detail?.registro ?? null) {
    const c = live.current, s = c.scope;
    if (!current() || !s || !lead || c.view.detail?.registro !== lead || c.locked || c.readLocked || c.hasPending() || lead.userId !== s.ownerId || lead.estado !== 'aberto' || !lead.whatsapp) return false;
    if (lead.origem !== 'autocadastro') return true;
    // No new fonte query. Private eligibility never derives from identification122.
    const source = c.view.sources[lead.id], f = source?.data?.fonte;
    return !!f && !source.reading && !source.error && !source.data?.cliente && !f.sincronizacaoPendente && !f.decisaoNecessaria &&
      f.ownerId === s.ownerId && f.generation === s.generation && f.leadId === lead.id && f.clienteCanonico122Id === null &&
      f.clienteContinuidadeId === null && f.decisaoContinuidade === 'continuar_privado' && ['rejeitado', 'expirado', 'revogado'].includes(f.estadoOrigem);
  }
  function acquire() {
    if (!current() || mutex.current.busy || live.current.hasPending()) return null;
    const lock = mutex.current; lock.busy = true; // BEFORE UUID, digest, await or render.
    publish(); return { lock, captured: ticket.current };
  }
  function finish(lock: typeof mutex.current) {
    lock.busy = false;
    if (mutex.current === lock) { memory.current.value.reading = false; publish(); }
  }
  async function timed<T>(promise: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([promise, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(Error('Transporte não confirmado.')), 30_000); })]); }
    finally { if (timer) clearTimeout(timer); }
  }
  async function preflight(captured: Ticket153, scope: Scope151) {
    if (!current(captured)) throw Error('Autoridade indisponível.');
    try {
      const auth = await timed(utils.client.auth.me.query(undefined));
      if (!current(captured) || !auth || auth.id !== scope.ownerId || auth.dataGeneration131 !== scope.generation || auth.maintenance131 || !['user', 'admin'].includes(auth.role) || (auth as { isCron?: boolean }).isCron === true) throw Error('Autoridade divergente.');
      const response = scope151.parse(await timed(utils.client.leads151.sessao.query(undefined)));
      if (!current(captured)) throw Error('Resposta revogada.');
      autoridade153(response, scope); autoridade153(live.current.scope!, scope);
    } catch (error) {
      if (current(captured)) {
        const value = memory.current.value;
        value.invalid = true; value.checked = false; value.retryChecked = false;
        if (value.fase === 'preparando' || value.fase === 'confirmando') value.fase = 'desconhecido';
        value.error = 'Autoridade não confirmada. Confira a sessão antes de consultar esta mensagem.';
        authorityFailed.current = true; captured.active = false; publish(); // mask, no stale preview/status.
        // Only an EXPLICIT session button may release this local mask.
      }
      throw error;
    }
  }
  useEffect(() => {
    mounted.current = true;
    if (!ticket.current.active && live.current.fresh) ticket.current = { active: true, token: live.current.token, epoch: live.current.epoch, sequence: ++sequence.current };
    publish();
    return () => { mounted.current = false; ticket.current.active = false; detailRead.current?.resolve(); detailRead.current = null; };
  }, []);
  useEffect(() => {
    // Display TTL invalidation only; never send, prepare, claim or certify rollback.
    const timer = setInterval(() => {
      const value = memory.current.value;
      if (value.preparo && !value.invalid && Date.now() >= Date.parse(value.preparo.expiraEm)) {
        value.invalid = true; value.checked = false; value.retryChecked = false; publish();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  function expand(lead: Registro151) {
    if (!current() || blocked()) return;
    if (selected.current !== lead.id && !memory.current.value.input) memory.current.value = vazio153();
    selected.current = lead.id; memory.current.value.expanded = true; publish();
  }
  function edit(text: string) {
    const value = memory.current.value;
    if (!current() || mutex.current.busy || value.attempted || incerto153(value)) return;
    // Prepared intention is never silently reused with a different payload.
    memory.current.value = { ...vazio153(), expanded: true, draft: text }; publish();
  }
  function checkbox(value: boolean) {
    const state = memory.current.value;
    if (!current() || mutex.current.busy || state.invalid || incerto153(state)) return;
    state.checked = value; publish();
  }
  async function prepare() {
    const value = memory.current.value, lead = live.current.view.detail?.registro;
    if (!lead || !eligible(lead) || value.input || value.attempted || incerto153(value)) return;
    const parsed = pedido153.safeParse({ leadId: lead.id, versaoEsperada: lead.versao, texto: value.draft });
    if (!parsed.success) { patch({ error: 'Escreva de 1 a 4000 caracteres válidos. Espaços sozinhos não formam uma mensagem.' }); return; }
    const lease = acquire(); if (!lease) return;
    const { lock, captured } = lease;
    let input: PrepararInput153 | null = null;
    try {
      input = prepararInput153.parse({ ...live.current.scope!, requestId: globalThis.crypto.randomUUID(), pedido: parsed.data });
      Object.freeze(input.pedido); Object.freeze(input);
      patch({ input, draft: input.pedido.texto, fase: 'preparando', error: '', notice: '', checked: false, invalid: false, released: false, context: contexto153(lead, live.current) }, captured);
      const hash = await hashPedidoUI153(input);
      if (!current(captured)) return;
      patch({ hash }, captured);
      await preflight(captured, input);
      if (!eligible(live.current.view.detail?.registro) || live.current.view.detail?.registro.versao !== input.pedido.versaoEsperada || memory.current.value.invalid) throw Error('Ficha alterada.');
      const raw = await timed(utils.client.leads151.prepararEnvioTexto.mutate(input));
      await preflight(captured, input);
      const preparo = validarPreparoUI153(raw, input, hash);
      patch({ preparo, fase: preparo.estado === 'preparado' ? 'preparado' : 'resultado', invalid: memory.current.value.invalid || Date.now() >= Date.parse(preparo.expiraEm), checked: false,
        notice: preparo.estado === 'preparado' ? 'Confira o destino e o texto. Preparar não envia.' : 'Preparação recusada. Nenhum envio foi confirmado.' }, captured);
    } catch {
      patch({ fase: input ? 'desconhecido' : 'draft', checked: false, error: 'Não foi possível confirmar a preparação. Preserve a UUID e confira o status; falha não prova ausência.' }, captured);
    } finally { finish(lock); }
  }
  function canConfirm() {
    const value = memory.current.value, lead = live.current.view.detail?.registro;
    return current() && !mutex.current.busy && eligible(lead) && !!value.input && !!value.hash && !!value.preparo && value.preparo.estado === 'preparado' && !value.invalid && value.checked &&
      Date.now() < Date.parse(value.preparo.expiraEm) && !!lead && lead.id === value.input.pedido.leadId && lead.versao === value.input.pedido.versaoEsperada &&
      (value.fase === 'preparado' && !value.attempted || value.resultado?.estado === 'nao_solicitado' && value.retryChecked);
  }
  async function confirm() {
    if (!canConfirm()) return;
    const value = memory.current.value, input = value.input!, preparo = value.preparo!, hash = value.hash!;
    const lease = acquire(); if (!lease) return;
    const { lock, captured } = lease;
    // Guard UNKNOWN synchronously before the promise: stale/double callbacks cannot replay.
    patch({ fase: 'confirmando', attempted: true, checked: false, retryChecked: false, error: '', notice: 'Aguardando resultado do envio. Não feche nem reenvie.' }, captured);
    try {
      await preflight(captured, input);
      const lead = live.current.view.detail?.registro;
      if (!lead || !eligible(lead) || lead.id !== input.pedido.leadId || lead.versao !== input.pedido.versaoEsperada || Date.now() >= Date.parse(preparo.expiraEm) || memory.current.value.invalid) throw Error('Preparação alterada.');
      const request = confirmarInput153.parse({ ...input, preparoId: preparo.preparoId, confirmado: true });
      const raw = await timed(utils.client.leads151.confirmarEnvioTexto.mutate(request));
      await preflight(captured, input);
      const result = validarResultadoUI153(raw, input, hash, input, preparo.preparoId);
      patch({ resultado: result, fase: ['preparado', 'desconhecido', 'enviando'].includes(result.estado) ? 'desconhecido' : 'resultado', durable: true,
        notice: result.estado === 'nao_solicitado' ? 'O provedor não foi solicitado. Confira o status antes de continuar a mesma intenção.' : '' }, captured);
    } catch {
      patch({ fase: 'desconhecido', error: 'Resultado do envio não confirmado. Timeout ou erro não prova cancelamento. Apenas confira o status original.' }, captured);
    } finally { finish(lock); }
  }
  async function check() {
    const value = memory.current.value;
    if (!value.input) return;
    const lease = acquire(); if (!lease) return;
    const { lock, captured } = lease, input = value.input, scope = live.current.scope!;
    patch({ reading: true, retryChecked: false, error: '' }, captured);
    try {
      const hash = value.hash ?? await hashPedidoUI153(input);
      if (!current(captured)) return;
      patch({ hash }, captured);
      await preflight(captured, scope);
      const request = resultadoInput153.parse({ ...input, ...scope });
      const raw = await timed(utils.client.leads151.resultadoEnvioTexto.mutate(request));
      await preflight(captured, scope);
      const reading = validarLeituraUI153(raw, input, hash, scope);
      if (reading.estado === 'ausente') {
        patch({ notice: 'Referência ausente nesta leitura. Isso não prova rollback nem autoriza novo envio.', retryChecked: false }, captured); return;
      }
      const result = validarResultadoUI153(reading.resultado, input, hash, scope, value.preparo?.preparoId ?? null);
      patch({ resultado: result, durable: true, fase: ['desconhecido', 'enviando'].includes(result.estado) || result.estado === 'preparado' && incerto153(value) ? 'desconhecido' : 'resultado',
        retryChecked: result.estado === 'nao_solicitado' && !!value.preparo && !value.invalid, checked: false,
        notice: result.estado === 'preparado' ? 'Preparação encontrada. Sem o preview atual não é permitido enviar; o histórico não recria o texto.' : '' }, captured);
    } catch { patch({ error: 'Consulta indisponível. Ausência de resposta não é ausência de envio; mantenha a referência.', retryChecked: false }, captured); }
    finally { finish(lock); }
  }
  async function history(more = false) {
    const value = memory.current.value, leadId = value.input?.pedido.leadId ?? live.current.view.detail?.registro.id;
    if (!leadId || more && !value.historico?.proximoCursor) return;
    const lease = acquire(); if (!lease) return;
    const { lock, captured } = lease, scope = live.current.scope!;
    patch({ reading: true, error: '' }, captured);
    try {
      const input = historicoInput153.parse({ ...scope, leadId, cursor: more ? value.historico!.proximoCursor : null, limite: 25 });
      await preflight(captured, scope);
      const raw = await timed(utils.client.leads151.historicoEnvioTexto.mutate(input));
      await preflight(captured, scope);
      const page = validarHistoricoUI153(raw, scope, leadId);
      const itens = more ? [...value.historico!.itens, ...page.itens.filter(item => !value.historico!.itens.some(old => old.requestId === item.requestId))] : page.itens;
      patch({ historico: { ...page, itens }, notice: 'Histórico técnico consultado. Não contém texto e não permite reenviar.' }, captured);
    } catch { patch({ error: 'Histórico não confirmado. Isto não é um histórico vazio.' }, captured); }
    finally { finish(lock); }
  }
  function canLeave() {
    const value = memory.current.value;
    return current() && !mutex.current.busy && value.durable && !!value.resultado && !!value.historico?.itens.some(item => item.requestId === value.resultado!.requestId && item.pedidoHash === value.resultado!.pedidoHash && item.leadId === value.resultado!.leadId);
  }
  function allowLeave() {
    if (!canLeave() || live.current.hasPending()) return;
    memory.current.value.released = true; publish(); // deliberate; does not discard RAM151/152/153.
  }
  function newDraft() {
    const value = memory.current.value;
    if (!current() || mutex.current.busy || incerto153(value) || value.input && !terminal153(value.resultado)) return;
    memory.current.value = { ...vazio153(), expanded: true, historico: value.historico }; publish();
  }
  async function revalidate() {
    if (!mounted.current || mutex.current.busy) return;
    const lock = mutex.current; lock.busy = true; publish();
    try {
      await live.current.confirmSession();
      const c = live.current, s = c.scope;
      if (mutex.current !== lock || c.token !== lock.token || !c.fresh || !c.token.active || !c.token.mounted || !s || generationBlock131()) return;
      const auth = await timed(utils.client.auth.me.query(undefined));
      const session = scope151.parse(await timed(utils.client.leads151.sessao.query(undefined)));
      const snapshot = generationSnapshot131();
      if (!auth || auth.id !== s.ownerId || auth.dataGeneration131 !== s.generation || auth.maintenance131 || !['user', 'admin'].includes(auth.role) ||
          (auth as { isCron?: boolean }).isCron === true || snapshot?.owner !== s.ownerId || snapshot.generation !== s.generation) throw Error('Autoridade não confirmada.');
      autoridade153(session, s);
      if (mutex.current === lock && live.current.token === lock.token && live.current.fresh && live.current.token.active && live.current.token.mounted && !generationBlock131()) {
        autoridade153(live.current.scope!, s);
        authorityFailed.current = false;
        ticket.current.active = false;
        ticket.current = { active: true, token: c.token, epoch: c.epoch, sequence: ++sequence.current };
        memory.current.value.checked = false; memory.current.value.retryChecked = false;
        if (memory.current.value.input) memory.current.value.invalid = true;
        publish();
      }
    } catch { /* Keep the mask and original RAM until explicit fresh validation succeeds. */ }
    finally { finish(lock); }
  }
  function dismiss() {
    if (!current() || navigationBlocked()) return false;
    memory.current.value.expanded = false; publish(); return true;
  }
  return { fresh: current(), eligible: eligible(row), row, view: current() ? memory.current.value : vazio153(), busy: mutex.current.busy,
    blocked, navigationBlocked, readDetailLead, openDetail, closeDetail, expand, edit, checkbox, prepare, confirm, check, history, canConfirm: canConfirm(), canLeave: canLeave(), allowLeave, newDraft, dismiss, revalidate };
}
type Controller153 = ReturnType<typeof useLeadsEvolution153>;
export type LeadsEvolutionController153 = Omit<Controller153, 'readDetailLead' | 'openDetail' | 'closeDetail'> & Partial<Pick<Controller153, 'readDetailLead' | 'openDetail' | 'closeDetail'>>;
