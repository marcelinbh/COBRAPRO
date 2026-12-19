// @vitest-environment node
/** AUTORIA153 NÃO EXECUTADA. React19 + controller151 + tRPC/TanStack reais.
 * Só o link de transporte é fake, sem HTTP/provider/SQL. Host88 suporta Probe<p>:
 * não certifica layout, eventos de usuário, focus/Tab/Escape nem browser.
 * INTEGRATION usa o pai de posse real e efeito151 real, não a página/Radix inteira.
 * Pai: incluir explicitamente .test.tsx (config histórico só .test.ts), processo
 * isolado de outros gates131: fence singleton NÃO é resetado nestes ensaios. */
import * as React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { observable } from '@trpc/server/observable';
import { createHash, webcrypto } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { trpc } from '@/lib/trpc';
import { memoryDom88 } from '@/lib/loan88.memory-dom';
import { prepareGeneration131 } from '@/lib/dataGeneration131';
import { scope151, registro151, type Registro151 } from '@shared/leads151';
import { serializarPedido153, type PrepararInput153, type Resultado153 } from '@shared/leadsEvolution153';
import { useLeads151, type LeadsController151 } from '@/components/leads151/useLeads151';
import { retainNavigation151 } from '@/components/leads151/navigation151';
import { useDetailSession151 } from '@/components/leads151/useDetailSession151';
import { Leads151Owner153 } from '@/components/leads151/Leads151Retention';
import { useLeadsEvolution153, type LeadsEvolutionController153 } from './useLeadsEvolution153';
import { delegarController153 } from './contracts153';

const LEAD = '10000000-0000-4000-8000-000000000001', PREP = '30000000-0000-4000-8000-000000000001';
const scope = scope151.parse({ ownerId: 41, generation: 7, sessionScope: 'a'.repeat(64) });
const instant = '2026-12-18T18:00:00.000000Z';
const future = '2099-12-18T18:00:00.000000Z';
function lead(patch: Partial<Registro151> = {}): Registro151 {
  return registro151.parse({ id: LEAD, userId: 41, nome: 'Lead privado', documento: null, whatsapp: '11999999999', email: null, origem: 'manual', origemDescricao: null,
    observacao: null, proximaDescricao: null, proximaEm: null, etapa: 'novo', estado: 'aberto', entradaEtapa: instant, createdAt: instant, updatedAt: instant,
    versao: 1, clienteId: null, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null, ...patch });
}
type Seen153 = { path: string; type: string; input: unknown };
const drain = async () => { for (let i = 0; i < 5; i++) { await Promise.resolve(); await new Promise<void>(resolve => setTimeout(resolve, 0)); } };
class ControlledRAF153 {
  private serial = 0;
  private callbacks = new Map<number, FrameRequestCallback>();
  request = (callback: FrameRequestCallback) => { const id = ++this.serial; this.callbacks.set(id, callback); return id; };
  cancel = (id: number) => { this.callbacks.delete(id); };
  flush = () => { const callbacks = [...this.callbacks.values()]; this.callbacks.clear(); for (const callback of callbacks) callback(0); };
  snapshot = () => [...this.callbacks.values()];
  get size() { return this.callbacks.size; }
}
async function harness153(run: (h: Awaited<ReturnType<typeof createHarness153>>) => Promise<void>, patch: Partial<Registro151> = {}, strict = false) {
  const h = await createHarness153(patch, strict);
  try { await run(h); }
  finally { await h.cleanup(); }
}
async function createHarness153(patch: Partial<Registro151>, strict: boolean, route = false, holdBoard = false, navigation = false) {
  const dom = memoryDom88(), qc = new QueryClient(), seen: Seen153[] = [], errors: unknown[] = [], records = new Map<string, Resultado153>();
  const raf = new ControlledRAF153(), boardHeld: (() => void)[] = [];
  const detailHeld: (() => void)[] = [], authHeld: (() => void)[] = [], sourceHeld: (() => void)[] = [];
  let holdDetail = false, holdSource = false, authHolds = 0, sourceActive = 0, sourceMax = 0;
  let routeId: string | null = LEAD, clearModal = () => {};
  const forbidden = vi.fn(() => { throw Error('Fronteira não autorizada153'); });
  let current!: LeadsEvolutionController153, c151!: LeadsController151, delegated!: LeadsController151;
  let row = lead(patch), outer = { confirmed: true, settled: true, owner: 41 as number | null, generation: 7 as number | null };
  let owner = 41, session = scope.sessionScope, prepareMode: 'ok' | 'hold' | 'lost' | 'badOwner' = 'ok';
  let confirmMode: 'accepted' | 'unknown' | 'lost' | 'notRequested' | 'hold' = 'accepted', readMode: 'ok' | 'absent' | 'lost' = 'ok';
  let boardLost = false;
  let ttl = future;
  const held: (() => void)[] = [];
  function base(q: PrepararInput153) {
    const ownScope = { ownerId: q.ownerId, generation: q.generation, sessionScope: q.sessionScope };
    return { ...ownScope, versao: 'leads_evolution153_v1' as const, requestId: q.requestId, leadId: q.pedido.leadId,
      pedidoHash: createHash('sha256').update(serializarPedido153(ownScope, q.pedido)).digest('hex') };
  }
  const client = trpc.createClient({ links: [() => ({ op }) => observable<any>(sink => {
    seen.push({ path: op.path, type: op.type, input: op.input });
    const ok = (data: unknown) => { sink.next({ result: { data } }); sink.complete(); };
    const fail = () => sink.error(Error('Confirmação de transporte perdida'));
    if (op.path === 'auth.me') {
      const send = () => ok({ id: owner, role: 'user', dataGeneration131: 7, maintenance131: false });
      if (authHolds > 0) { authHolds--; authHeld.push(send); } else send();
    }
    else if (op.path === 'leads151.sessao') ok({ ...scope, ownerId: owner, sessionScope: session });
    else if (op.path === 'leads151.listar') {
      const q = op.input as { etapa: string | null }; const counts = { novo: 1, em_contato: 0, documentacao: 0, em_analise: 0, encerrados: 0 };
      const send = () => boardLost ? fail() : ok({ versao: 'leads151_v1', ownerId: 41, generation: 7, items: q.etapa === row.etapa ? [row] : [], counts, nextCursor: null });
      if (holdBoard) boardHeld.push(send); else send();
    } else if (op.path === 'leads151.detalhe') {
      const id = (op.input as { id: string }).id, registro = row.id === id ? row : lead({ id });
      const send = () => ok({ versao: 'leads151_v1', ownerId: 41, generation: 7, registro, eventos: [], nextCursor: null });
      if (holdDetail) detailHeld.push(send); else send();
    }
    else if (op.path === 'leads151.fonteAutocadastro') {
      const id = (op.input as { id: string }).id;
      sourceActive++; sourceMax = Math.max(sourceMax, sourceActive);
      const send = () => { sourceActive--; ok({ versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, leadId: id,
      fonte: { ownerId: 41, generation: 7, solicitacaoId: PREP, leadId: id, versaoFonte: 1, criadoEmFonte: instant, expiraEmFonte: future, estadoOrigem: 'pendente',
        decisaoNecessaria: false, decisaoContinuidade: null, clienteCanonico122Id: null, clienteContinuidadeId: null, sincronizacaoPendente: false,
        identificacao: { nome: 'Nome publico122', telefone: '11999999999', email: 'publico122@example.com' } }, cliente: null, eventos: [], nextCursor: null }); };
      if (holdSource) sourceHeld.push(send); else send();
    }
    else if (op.path === 'leads151.prepararEnvioTexto') {
      const q = op.input as PrepararInput153;
      const send = () => {
        if (prepareMode === 'lost') { fail(); return; }
        records.set(q.requestId, { ...base(q), estado: 'preparado', preparoId: PREP, messageId: null, instante: instant, motivo: null });
        ok({ ...base(q), ownerId: prepareMode === 'badOwner' ? 42 : q.ownerId, versaoEsperada: q.pedido.versaoEsperada, preparoId: PREP,
          estado: 'preparado', expiraEm: ttl, destinoMascarado: '+55 •••••• 1234', motivo: null });
      };
      if (prepareMode === 'hold') held.push(send); else send();
    } else if (op.path === 'leads151.confirmarEnvioTexto') {
      const q = op.input as PrepararInput153;
      const send = () => {
        if (confirmMode === 'lost') { fail(); return; }
        const estado = confirmMode === 'notRequested' ? 'nao_solicitado' : confirmMode === 'unknown' ? 'desconhecido' : 'aceito_evolution';
        const value: Resultado153 = { ...base(q), estado, preparoId: PREP, messageId: estado === 'aceito_evolution' ? 'provider-own-id' : null, instante: instant, motivo: null };
        records.set(q.requestId, value); ok(value);
      };
      if (confirmMode === 'hold') held.push(send); else send();
    } else if (op.path === 'leads151.resultadoEnvioTexto') {
      const q = op.input as PrepararInput153;
      if (readMode === 'lost') fail();
      else { const value = readMode === 'absent' ? null : records.get(q.requestId) ?? null; ok({ ...base(q), estado: value ? 'presente' : 'ausente', resultado: value }); }
    } else if (op.path === 'leads151.historicoEnvioTexto') {
      const q = op.input as { leadId: string }; ok({ ...scope, versao: 'leads_evolution153_v1', leadId: q.leadId, itens: [...records.values()].slice(0, 25), proximoCursor: null });
    } else if (op.path === 'leads151.executar' || op.path === 'leads151.sincronizarAutocadastro') {
      fail(); // Transport loss retains the REAL original pending151/152, no fake receipt.
    } else { forbidden(); }
    return () => undefined;
  })] });
  function Probe() {
    c151 = useLeads151(outer); current = useLeadsEvolution153(c151); delegated = delegarController153(c151, current);
    return <p>{current.fresh ? 'fresh' : 'mask'}:{current.view.input?.requestId ?? 'none'}:{current.view.fase}</p>;
  }
  function RouteProbe({ c, wa }: { c: LeadsController151; wa: LeadsEvolutionController153 }) {
    c151 = delegated = c; current = wa;
    const [modal, setModal] = React.useState<string | null>(null);
    useDetailSession151(c, LEAD, modal, setModal);
    return <p>{c.fresh && c.view.detail?.registro.id === LEAD ? 'slot153-disponivel' : 'aguardando-ficha'}:{wa.view.input?.requestId ?? 'none'}</p>;
  }
  function NavigationProbe({ c, wa }: { c: LeadsController151; wa: LeadsEvolutionController153 }) {
    c151 = delegated = c; current = wa;
    const [modal, setModal] = React.useState<string | null>(null);
    clearModal = () => setModal(null);
    useDetailSession151(c, routeId, modal, setModal);
    return <p>{c.view.detail?.registro.id ?? 'aguardando-ficha'}:{wa.view.input?.requestId ?? 'none'}</p>;
  }
  vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', raf.request); vi.stubGlobal('cancelAnimationFrame', raf.cancel);
  const uuid = vi.fn(() => webcrypto.randomUUID());
  vi.stubGlobal('crypto', { subtle: webcrypto.subtle, randomUUID: uuid });
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage']) vi.stubGlobal(name, new Proxy(forbidden, { get: () => forbidden }));
  prepareGeneration131({ id: 41, dataGeneration131: 7, maintenance131: false }, []);
  const root = createRoot(dom.container as unknown as Element, { onUncaughtError: e => errors.push(e), onRecoverableError: e => errors.push(e) });
  const frame = async () => { await act(async () => { raf.flush(); await drain(); }); };
  const mount = async () => { await act(async () => {
    const tree = <trpc.Provider client={client} queryClient={qc}><QueryClientProvider client={qc}>{route ? <Leads151Owner153 outer={outer}>{(c, wa) => navigation ? <NavigationProbe c={c} wa={wa} /> : <RouteProbe c={c} wa={wa} />}</Leads151Owner153> : <Probe />}</QueryClientProvider></trpc.Provider>;
    root.render(strict ? <React.StrictMode>{tree}</React.StrictMode> : tree); await drain();
  }); await act(drain); if (route && !navigation) { await frame(); await frame(); } };
  const readDetail = async () => {
    let pending!: Promise<void>;
    await act(async () => { pending = delegated.openDetail(LEAD); await drain(); });
    await frame(); await act(async () => { await pending; await drain(); });
  };
  await mount();
  if (!route) await act(async () => { await c151.openDetail(LEAD); await drain(); });
  seen.length = 0; uuid.mockClear();
  return {
    get wa() { return current; }, get c() { return c151; }, get delegate() { return delegated; }, qc, seen, uuid, records, errors, forbidden,
    get row() { return row; }, set row(value: Registro151) { row = value; },
    set prepareMode(value: typeof prepareMode) { prepareMode = value; }, set confirmMode(value: typeof confirmMode) { confirmMode = value; },
    set readMode(value: typeof readMode) { readMode = value; }, set ttl(value: string) { ttl = value; },
    set boardLost(value: boolean) { boardLost = value; },
    set owner(value: number) { owner = value; }, set session(value: string) { session = value; },
    set holdDetail(value: boolean) { holdDetail = value; }, set holdSource(value: boolean) { holdSource = value; },
    holdNextPreflight: () => { authHolds++; },
    get sourceActive() { return sourceActive; }, get sourceMax() { return sourceMax; },
    get detailHeldCount() { return detailHeld.length; }, get authHeldCount() { return authHeld.length; },
    settleDetail: async () => { await act(async () => { detailHeld.shift()?.(); await drain(); }); },
    settlePreflight: async () => { await act(async () => { authHeld.shift()?.(); await drain(); }); },
    settleSource: async () => { await act(async () => { sourceHeld.shift()?.(); await drain(); }); },
    navigate: async (id: string) => { routeId = id; await mount(); },
    closeRoute: async () => { routeId = null; await act(async () => { delegated.closeDetail(); clearModal(); await drain(); }); await mount(); },
    rerender: mount, frame, raf, readDetail,
    get text() { return dom.container.textContent; },
    releaseBoard: async () => { holdBoard = false; await act(async () => { for (const send of boardHeld.splice(0)) send(); await drain(); }); },
    unmountTree: async () => { await act(async () => { root.render(null); await drain(); }); },
    reload: async () => { await act(async () => { root.render(null); await drain(); }); await mount(); if (!route) await readDetail(); },
    generationChanged: async () => { outer = { ...outer, generation: 8 }; await mount(); },
    generationRestored: async () => { outer = { ...outer, generation: 7 }; await mount(); },
    sourcePrivate: async () => { await act(async () => {
      row = lead({ origem: 'autocadastro' }); c151.view.detail!.registro = row;
      c151.view.sources[LEAD] = { error: '', reading: false, data: { versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, leadId: LEAD,
        fonte: { ownerId: 41, generation: 7, solicitacaoId: PREP, leadId: LEAD, versaoFonte: 2, criadoEmFonte: instant, expiraEmFonte: future,
          estadoOrigem: 'rejeitado', decisaoNecessaria: false, decisaoContinuidade: 'continuar_privado', clienteCanonico122Id: null,
          clienteContinuidadeId: null, identificacao: null, sincronizacaoPendente: false }, cliente: null, eventos: [], nextCursor: null } };
      current.expand(row); await drain();
    }); },
    decisionChanged: async () => { await act(async () => {
      const source = c151.view.sources[LEAD];
      if (source?.data?.fonte) source.data.fonte = { ...source.data.fonte, versaoFonte: source.data.fonte.versaoFonte + 1, decisaoNecessaria: true };
      current.checkbox(false); await drain();
    }); },
    mask: async () => { outer = { ...outer, confirmed: false, settled: false }; await mount(); },
    unmask: async () => { outer = { ...outer, confirmed: true, settled: true }; await mount(); if (!route) await readDetail(); },
    ownerB: async () => { outer = { ...outer, confirmed: true, settled: true, owner: 42 }; await mount(); },
    ownerA: async () => { outer = { ...outer, confirmed: true, settled: true, owner: 41 }; await mount(); if (!route) await readDetail(); },
    settle: async () => { await act(async () => { for (const send of held.splice(0)) send(); await drain(); }); },
    edit: async (text: string) => { await act(async () => { current.expand(row); current.edit(text); await drain(); }); },
    prepare: async () => { await act(async () => { await current.prepare(); await drain(); }); },
    confirm: async () => { await act(async () => { current.checkbox(true); await drain(); }); await act(async () => { await current.confirm(); await drain(); }); },
    check: async () => { await act(async () => { await current.check(); await drain(); }); },
    history: async () => { await act(async () => { await current.history(); await drain(); }); },
    cleanup: async () => { await act(async () => { root.unmount(); await drain(); }); qc.clear(); vi.unstubAllGlobals(); },
  };
}
const whatsappCalls = (seen: Seen153[]) => seen.filter(x => /EnvioTexto$/.test(x.path));

describe('LIFECYCLE153 · autoridade/RAM/mutex/consulta em React real', () => {
  it('zero autoWhatsApp em mount/StrictMode/abrir/editar, duplex mutex antes digest e uma UUID', async () => {
    await harness153(async h => {
      expect(h.wa.fresh).toBe(true); expect(h.wa.eligible).toBe(true); expect(h.wa.view.draft).toBe(''); expect(whatsappCalls(h.seen)).toHaveLength(0);
      await h.edit('Texto manual\nlinha 2'); expect(whatsappCalls(h.seen)).toHaveLength(0); expect(h.uuid).not.toHaveBeenCalled();
      const old = h.wa; let one: Promise<void>, two: Promise<void>;
      await act(async () => { one = old.prepare(); two = old.prepare(); expect(old.blocked()).toBe(true); await Promise.all([one, two]); await drain(); });
      expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.seen.filter(x => x.path === 'leads151.prepararEnvioTexto')).toHaveLength(1);
      expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0); expect(h.wa.view.checked).toBe(false); expect(h.wa.canConfirm).toBe(false);
      const exact = h.wa.view.input!; await act(async () => { h.wa.checkbox(true); await drain(); });
      const before = h.wa;
      await act(async () => { await Promise.all([before.confirm(), before.confirm()]); await drain(); });
      const calls = h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto'); expect(calls).toHaveLength(1);
      expect(calls[0].input).toEqual({ ...exact, preparoId: PREP, confirmado: true }); expect(h.uuid).toHaveBeenCalledTimes(1);
      expect(h.wa.view.resultado?.estado).toBe('aceito_evolution'); expect(h.wa.view.resultado?.estado).not.toBe('entregue');
      expect(h.qc.getMutationCache().getAll()).toHaveLength(0);
      expect(JSON.stringify(h.qc.getQueryCache().getAll().map(q => q.state.data))).not.toContain('Texto manual');
      expect(h.forbidden).not.toHaveBeenCalled(); expect(h.errors).toEqual([]);
    }, {}, true);
  });
  it('texto trim/max4000 antes UUID, texto editado invalida preparo e versões/TTL/ownerB bloqueiam', async () => {
    await harness153(async h => {
      for (const text of ['', '   ', ' '.repeat(4001), '\u0000']) { await h.edit(text); await h.prepare(); }
      expect(h.uuid).not.toHaveBeenCalled(); expect(whatsappCalls(h.seen)).toHaveLength(0);
      await h.edit('Uma mensagem'); await h.prepare(); const initial = h.wa.view.input;
      await h.edit('Texto diferente'); expect(h.wa.view.preparo).toBeNull(); expect(h.wa.canConfirm).toBe(false); expect(h.wa.view.input).toBeNull();
      h.ttl = '2000-01-01T00:00:00.000000Z'; await h.prepare(); expect(h.wa.view.invalid).toBe(true); await h.confirm();
      expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0); expect(h.wa.view.input?.requestId).not.toBe(initial?.requestId);
      await h.edit('Outra mensagem'); h.ttl = future; await h.prepare();
      h.row = lead({ versao: 2 }); await act(async () => { await h.c.openDetail(LEAD); await drain(); });
      expect(h.wa.view.invalid).toBe(true); expect(h.wa.canConfirm).toBe(false); await h.confirm();
      await h.ownerB(); expect(h.wa.fresh).toBe(false); expect(h.wa.view.input).toBeNull();
      expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0);
    });
  });
  it('telefone122 e cliente convertido não habilitam/preenchem WA; nada financeiro nem fonte nova153', async () => {
    await harness153(async h => {
      expect(h.wa.eligible).toBe(false); expect(h.wa.view.draft).toBe('');
      await h.edit('Manual'); await h.prepare(); expect(h.uuid).not.toHaveBeenCalled(); expect(whatsappCalls(h.seen)).toHaveLength(0);
      expect(h.seen.filter(x => x.path === 'leads151.fonteAutocadastro')).toHaveLength(0); // initial controller151 read cleared; hook153 never reads source.
      expect(h.forbidden).not.toHaveBeenCalled();
    }, { origem: 'autocadastro', whatsapp: null });
    await harness153(async h => {
      expect(h.wa.eligible).toBe(false); await h.edit('Não enviar a cliente'); await h.prepare(); expect(h.uuid).not.toHaveBeenCalled(); expect(whatsappCalls(h.seen)).toHaveLength(0);
    }, { estado: 'convertido', clienteId: 9 });
  });
  it('timeout/unknown só consulta exata POST; ausência/falha não libera nem gera nova UUID', async () => {
    await harness153(async h => {
      await h.edit('Mensagem incerta'); await h.prepare(); const exact = h.wa.view.input!; h.confirmMode = 'lost'; await h.confirm();
      expect(h.wa.view.fase).toBe('desconhecido'); expect(h.wa.blocked()).toBe(true); expect(h.wa.canLeave).toBe(false);
      const attempts = h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto').length;
      h.readMode = 'lost'; await h.check(); h.readMode = 'absent'; await h.check();
      await h.confirm(); await h.prepare(); await act(async () => { h.wa.newDraft(); h.wa.edit('contorno'); await drain(); });
      expect(h.wa.view.input).toBe(exact); expect(h.wa.view.draft).toBe('Mensagem incerta'); expect(h.wa.blocked()).toBe(true);
      expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(attempts);
      for (const op of h.seen.filter(x => x.path === 'leads151.resultadoEnvioTexto')) { expect(op.type).toBe('mutation'); expect(op.input).toEqual(exact); }
      h.readMode = 'ok'; await h.check(); // persisted preparado is NOT proof that an ambiguous confirmation rolled back.
      expect(h.wa.view.resultado?.estado).toBe('preparado'); expect(h.wa.view.fase).toBe('desconhecido'); expect(h.wa.canConfirm).toBe(false);
      expect(h.qc.getMutationCache().getAll()).toHaveLength(0); expect(h.forbidden).not.toHaveBeenCalled();
    });
  });
  it('nao_solicitado provado exige check humano e mesmo UUID/pedido/preparo; unknown nunca repete', async () => {
    await harness153(async h => {
      await h.edit('Mesma intenção'); await h.prepare(); h.confirmMode = 'notRequested'; await h.confirm();
      const exact = h.wa.view.input!, first = h.seen.find(x => x.path === 'leads151.confirmarEnvioTexto')!;
      expect(h.wa.view.resultado?.estado).toBe('nao_solicitado'); expect(h.wa.canConfirm).toBe(false);
      await h.confirm(); expect(h.seen.filter(x => x.path === first.path)).toHaveLength(1);
      await h.check(); expect(h.wa.view.retryChecked).toBe(true); h.confirmMode = 'unknown'; await h.confirm();
      const calls = h.seen.filter(x => x.path === first.path); expect(calls).toHaveLength(2); expect(calls[1].input).toEqual(first.input);
      expect(h.wa.view.input).toBe(exact); expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.wa.view.fase).toBe('desconhecido');
      await h.check(); await h.confirm(); await h.prepare(); expect(h.seen.filter(x => x.path === first.path)).toHaveLength(2);
    });
  });
  it('F01 máscara mesma autoridade retém intenção unknown, ABA A→B→A não publica resposta antiga', async () => {
    await harness153(async h => {
      await h.edit('RAM F01'); await h.prepare(); h.confirmMode = 'hold';
      let sending: Promise<void>;
      await act(async () => { h.wa.checkbox(true); await drain(); });
      await act(async () => { sending = h.wa.confirm(); await drain(); });
      const exact = h.wa.view.input!; await h.mask(); expect(h.wa.fresh).toBe(false); expect(h.wa.view.input).toBeNull();
      expect(h.wa.readDetailLead?.()).toBeNull(); const readsMasked = h.seen.filter(op => op.path === 'leads151.detalhe').length;
      await act(async () => { await h.delegate.openDetail(LEAD); await drain(); }); await h.frame();
      expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(readsMasked);
      h.confirmMode = 'unknown'; await h.settle(); await act(async () => { await sending!; await drain(); });
      await h.unmask(); expect(h.wa.view.input).toBe(exact); expect(h.wa.view.fase).toBe('desconhecido'); expect(h.wa.view.preparo).not.toBeNull();
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.delegate.locked).toBe(true); expect(h.delegate.readLocked).toBe(false);
      expect(h.wa.readDetailLead?.()).toBe(LEAD);
      expect(h.wa.view.invalid).toBe(true); expect(h.wa.canConfirm).toBe(false); await h.check(); expect(h.wa.view.resultado?.estado).toBe('desconhecido');
      await h.ownerB(); expect(h.wa.view.input).toBeNull(); await h.ownerA(); expect(h.wa.view.input).toBeNull(); expect(h.wa.view.resultado).toBeNull();
      expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(1);
    });
    await harness153(async h => {
      await h.edit('ABA antigo'); h.prepareMode = 'hold'; let preparing: Promise<void>;
      await act(async () => { preparing = h.wa.prepare(); await drain(); });
      expect(h.wa.readDetailLead?.()).toBeNull();
      await h.ownerB(); await h.ownerA(); h.prepareMode = 'ok'; await h.settle(); await act(async () => { await preparing!; await drain(); });
      expect(h.wa.view.input).toBeNull(); expect(h.wa.view.preparo).toBeNull(); expect(h.wa.view.resultado).toBeNull();
    });
  });
  it('controllerdelegate bloqueia 151/152/Back síncrono; saída exige metadata histórica exata deliberada', async () => {
    await harness153(async h => {
      await h.edit('Guarda conjunta'); h.prepareMode = 'hold'; let preparing: Promise<void>;
      const old = h.delegate;
      await act(async () => { preparing = h.wa.prepare(); expect(old.navigationBlocked()).toBe(true); expect(old.hasPending()).toBe(true);
        await old.execute({ acao: 'sincronizar_autocadastro', id: LEAD }); old.changeClosed(true); old.closeDetail(); await drain(); });
      expect(h.c.closed).toBe(false); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.seen.some(x => /sincronizarAutocadastro|executar/.test(x.path))).toBe(false);
      h.prepareMode = 'ok'; await h.settle(); await act(async () => { await preparing!; await drain(); }); h.confirmMode = 'unknown'; await h.confirm();
      expect(h.wa.canLeave).toBe(false); await act(async () => { h.wa.allowLeave(); await drain(); }); expect(h.wa.blocked()).toBe(true);
      await h.history(); expect(h.wa.canLeave).toBe(true); expect(h.wa.blocked()).toBe(true);
      const exact = h.wa.view.input; await act(async () => { h.wa.allowLeave(); await drain(); });
      expect(h.wa.navigationBlocked()).toBe(false); expect(h.wa.view.input).toBe(exact); expect(h.wa.view.fase).toBe('desconhecido');
      await h.prepare(); await h.confirm(); expect(h.uuid).toHaveBeenCalledTimes(1);
      expect(h.qc.getMutationCache().getAll()).toHaveLength(0);
    });
  });
  it('timeout local mantém UUID e fronteira tardia não publica; reload histórico metadata sem reenvio', async () => {
    await harness153(async h => {
      await h.edit('Timeout explícito'); await h.prepare(); const exact = h.wa.view.input!;
      h.confirmMode = 'hold';
      const nativeTimeout = globalThis.setTimeout;
      const timer = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((handler: Parameters<typeof setTimeout>[0], delay?: number, ...args: any[]) =>
        nativeTimeout(handler, delay === 30_000 ? 0 : delay, ...args)) as typeof setTimeout);
      try { await h.confirm(); } finally { timer.mockRestore(); }
      expect(h.wa.view.fase).toBe('desconhecido'); expect(h.wa.view.input).toBe(exact); expect(h.wa.blocked()).toBe(true);
      h.confirmMode = 'accepted'; await h.settle();
      expect(h.wa.view.resultado).toBeNull(); expect(h.wa.view.fase).toBe('desconhecido');
      await h.check(); expect(h.wa.view.resultado?.estado).toBe('aceito_evolution');
      const sends = h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto').length;
      await h.reload(); expect(h.wa.view.input).toBeNull(); expect(h.wa.view.draft).toBe(''); expect(h.wa.canConfirm).toBe(false);
      await h.history(); expect(h.wa.view.historico?.itens[0].requestId).toBe(exact.requestId);
      expect(JSON.stringify(h.wa.view.historico)).not.toContain('Timeout explícito');
      expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(sends);
      expect(h.qc.getMutationCache().getAll()).toHaveLength(0);
    });
  });
  it('unmount abandona apenas publicações; versão geração e contexto152 invalidam preview sem autoenvio', async () => {
    await harness153(async h => {
      await h.edit('Desmontar com preparo'); h.prepareMode = 'hold'; let pending: Promise<void>;
      await act(async () => { pending = h.wa.prepare(); await drain(); });
      const old = h.wa; await h.unmountTree(); h.prepareMode = 'ok'; await h.settle(); await pending!;
      expect(old.view.preparo).toBeNull(); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0); expect(h.errors).toEqual([]);
    });
    await harness153(async h => {
      await h.edit('Geração alterada'); await h.prepare(); await h.generationChanged();
      expect(h.wa.fresh).toBe(false); expect(h.wa.view.input).toBeNull(); expect(h.wa.canConfirm).toBe(false);
    });
  });
  it('mudança metadata decisão152 invalida preview privado sem ler fonte adicional', async () => {
    await harness153(async h => {
      await h.sourcePrivate(); expect(h.wa.eligible).toBe(true);
      await h.edit('Privado consciente'); await h.prepare(); expect(h.wa.view.preparo).not.toBeNull();
      await h.decisionChanged(); expect(h.wa.view.invalid).toBe(true); expect(h.wa.eligible).toBe(false); expect(h.wa.canConfirm).toBe(false);
      await h.confirm(); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0);
      expect(h.seen.filter(x => x.path === 'leads151.fonteAutocadastro')).toHaveLength(0);
      expect(JSON.stringify(h.wa.view.input)).not.toContain('identificacao'); expect(h.uuid).toHaveBeenCalledTimes(1);
    });
  });
  it('preview ownerB recusado e atualização de sessão invalida, sem falsa PASS ou envio', async () => {
    await harness153(async h => {
      await h.edit('Owner correto'); h.prepareMode = 'badOwner'; await h.prepare(); expect(h.wa.view.preparo).toBeNull(); expect(h.wa.view.fase).toBe('desconhecido');
      expect(h.wa.canConfirm).toBe(false); await h.confirm(); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0);
    });
    await harness153(async h => {
      await h.edit('Sessão alterada'); await h.prepare(); h.session = 'b'.repeat(64); await h.confirm();
      expect(h.wa.fresh).toBe(false); expect(h.wa.view.input).toBeNull(); expect(h.seen.filter(x => x.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0);
    });
  });
});

describe('INTEGRATION153 · posse pai real + useDetailSession151 + ControlledRAF (sem SSR)', () => {
  it('cold deep-link/reload aguarda quadro151 real e restaura ficha sem inputRAM ou autoWhatsApp', async () => {
    const h = await createHarness153({}, true, true, true);
    try {
      expect(h.c.view.reading).toBe(true); expect(h.c.view.detailReading).toBe(false); expect(h.c.view.detail).toBeNull();
      expect(h.wa.view.input).toBeNull(); expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(0);
      await h.frame(); expect(h.raf.size).toBe(0); // no RAF polling while network is held.
      await h.releaseBoard(); await h.frame();
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false); expect(h.c.locked).toBe(false);
      expect(h.text).toContain('slot153-disponivel'); expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(1);
      let first!: Promise<void>, second!: Promise<void>;
      await act(async () => { first = h.delegate.openDetail(LEAD); second = h.delegate.openDetail(LEAD); expect(second).toBe(first); await drain(); });
      await h.frame(); await act(async () => { await Promise.all([first, second]); await drain(); });
      expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(2);
      await h.edit('Metadata depois reload'); await h.prepare(); const exact = h.wa.view.input!;
      await h.reload(); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.readLocked).toBe(false);
      expect(h.wa.view.input).toBeNull(); expect(h.wa.view.draft).toBe(''); await h.history();
      expect(h.wa.view.historico?.itens[0].requestId).toBe(exact.requestId);
      expect(h.seen.filter(op => op.path === 'leads151.prepararEnvioTexto')).toHaveLength(1);
      expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0); expect(h.errors).toEqual([]);
    } finally { await h.cleanup(); }
  });
  it('F01 pai/effect reais recuperam somente lead original UNKNOWN, sem replay, outra UUID ou liberar Back', async () => {
    const h = await createHarness153({}, false, true);
    try {
      expect(h.c.view.detail?.registro.id).toBe(LEAD);
      await h.edit('Unknown original'); await h.prepare(); h.confirmMode = 'unknown'; await h.confirm(); const exact = h.wa.view.input!;
      await h.mask(); expect(h.wa.readDetailLead?.()).toBeNull(); await h.unmask();
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false); expect(h.text).toContain('slot153-disponivel');
      expect(h.wa.view.input).toBe(exact); expect(h.wa.view.invalid).toBe(true); expect(h.wa.canConfirm).toBe(false);
      const reads = h.seen.filter(op => op.path === 'leads151.detalhe').length;
      await act(async () => { await h.delegate.openDetail(PREP); h.delegate.closeDetail(); h.delegate.changeClosed(true);
        h.delegate.changeFilters(h.c.filters); await h.delegate.execute(undefined, true); await h.delegate.refresh(); await drain(); });
      await h.frame(); expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(reads);
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.delegate.navigationBlocked()).toBe(true); expect(h.c.closed).toBe(false);
      await h.check(); await h.history(); await h.prepare(); await h.confirm();
      expect(h.wa.view.input).toBe(exact); expect(h.uuid).toHaveBeenCalledTimes(1);
      expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(1);
      expect(h.forbidden).not.toHaveBeenCalled(); expect(h.errors).toEqual([]);
    } finally { await h.cleanup(); }
  });
  it('same-auth sem UNKNOWN e com preparo inválido restaura ficha pelo efeito real, nunca preview autorizante', async () => {
    const h = await createHarness153({}, false, true);
    try {
      await h.mask(); await h.unmask(); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.readLocked).toBe(false);
      expect(h.wa.view.input).toBeNull(); expect(whatsappCalls(h.seen)).toHaveLength(0);
      await h.edit('Preparo antes máscara'); await h.prepare(); const exact = h.wa.view.input!;
      await h.mask(); await h.unmask(); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false);
      expect(h.wa.view.input).toBe(exact); expect(h.wa.view.invalid).toBe(true); expect(h.wa.canConfirm).toBe(false);
      await h.confirm(); expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0);
      expect(h.seen.filter(op => op.path === 'leads151.prepararEnvioTexto')).toHaveLength(1);
    } finally { await h.cleanup(); }
  });
  it('UNKNOWN fresh recupera ficha original mesmo se listar falhar, sem transformar erro em quadro vazio', async () => {
    const h = await createHarness153({}, false, true);
    try {
      await h.edit('Status sem quadro'); await h.prepare(); h.confirmMode = 'unknown'; await h.confirm(); const exact = h.wa.view.input!;
      await h.mask(); h.boardLost = true; await h.unmask();
      expect(h.c.view.board).toBeNull(); expect(h.c.view.closed).toBeNull(); expect(h.c.view.detail?.registro.id).toBe(LEAD);
      expect(h.c.locked).toBe(true); expect(h.c.view.detailReading).toBe(false); expect(h.wa.view.input).toBe(exact);
      await h.check(); expect(h.wa.view.resultado?.estado).toBe('desconhecido'); expect(h.uuid).toHaveBeenCalledTimes(1);
      expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(1);
    } finally { await h.cleanup(); }
  });
  it('pending originais151/152 não são liberados ou trocados por recuperação153', async () => {
    for (const bridge of [false, true]) {
      const h = await createHarness153({}, false, true);
      try {
        await act(async () => { await h.c.execute(bridge ? { acao: 'sincronizar_autocadastro', id: LEAD } : { acao: 'mover', id: LEAD, versaoEsperada: 1, etapa: 'em_contato' }); await drain(); });
        const exact = h.c.pending; expect(exact).not.toBeNull(); expect(h.c.hasPending()).toBe(true);
        await h.mask(); await h.unmask(); expect(h.c.pending).toBe(exact); expect(h.c.navigationBlocked()).toBe(true);
        expect(h.wa.readDetailLead?.()).toBeNull(); await h.edit('153 não contorna pending'); await h.prepare();
        expect(whatsappCalls(h.seen)).toHaveLength(0); expect(h.c.pending).toBe(exact); expect(h.uuid).toHaveBeenCalledTimes(1);
        expect(h.forbidden).not.toHaveBeenCalled();
      } finally { await h.cleanup(); }
    }
  });
  it('fresh volta antes de settle153: não lê durante voo e retoma uma ficha original após liberação real do mutex', async () => {
    const h = await createHarness153({}, false, true);
    try {
      await h.edit('Retorno antes settle'); await h.prepare(); h.confirmMode = 'hold'; let sending!: Promise<void>;
      await act(async () => { h.wa.checkbox(true); await drain(); });
      await act(async () => { sending = h.wa.confirm(); await drain(); }); const exact = h.wa.view.input!;
      await h.mask(); await h.unmask(); expect(h.wa.busy).toBe(true); expect(h.wa.readDetailLead?.()).toBeNull();
      expect(h.c.view.detail).toBeNull(); const reads = h.seen.filter(op => op.path === 'leads151.detalhe').length;
      await h.frame(); expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(reads);
      h.confirmMode = 'unknown'; await h.settle(); await act(async () => { await sending; await drain(); }); await h.frame();
      expect(h.wa.busy).toBe(false); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false);
      expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(reads + 1);
      expect(h.wa.view.input).toBe(exact); expect(h.wa.canConfirm).toBe(false); expect(h.uuid).toHaveBeenCalledTimes(1);
      expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(1);
    } finally { await h.cleanup(); }
  });
  it('fila de detalhe cold revogada por owner B não reaparece após settle do quadro antigo', async () => {
    const h = await createHarness153({}, false, true, true);
    try {
      expect(h.c.view.detail).toBeNull(); await h.ownerB(); await h.releaseBoard(); await h.frame();
      expect(h.c.view.detail).toBeNull(); expect(h.wa.view.input).toBeNull();
      expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(0); expect(whatsappCalls(h.seen)).toHaveLength(0);
    } finally { await h.cleanup(); }
  });
  it('owner/session/generation ABA revogam pedido de ficha e resposta153 tardia no pai real', async () => {
    for (const boundary of ['owner', 'session', 'generation'] as const) {
      const h = await createHarness153({}, false, true);
      try {
        await h.edit(`ABA ${boundary}`); h.prepareMode = 'hold'; let preparing!: Promise<void>;
        await act(async () => { preparing = h.wa.prepare(); await drain(); });
        const old = h.wa, reads = h.seen.filter(op => op.path === 'leads151.detalhe').length;
        await act(async () => { await h.delegate.openDetail(LEAD); await drain(); }); await h.frame();
        expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(reads);
        if (boundary === 'owner') { await h.ownerB(); await h.ownerA(); }
        else if (boundary === 'generation') { await h.generationChanged(); await h.generationRestored(); }
        else {
          h.session = 'b'.repeat(64); await h.mask(); await h.unmask();
          h.session = scope.sessionScope; await h.mask(); await h.unmask();
        }
        h.prepareMode = 'ok'; await h.settle(); await act(async () => { await preparing; await old.confirm(); await drain(); });
        expect(h.wa.view.input).toBeNull(); expect(h.wa.view.preparo).toBeNull(); expect(h.wa.view.resultado).toBeNull();
        expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(0); expect(h.uuid).toHaveBeenCalledTimes(1);
      } finally { await h.cleanup(); }
    }
  });
});

describe('BACK153/152 · dispatcher existente e vereditos de todas as posses', () => {
  it('153 nunca instala outro dispatcher: wrappers usam retainNavigation151 e preservam bloqueio152', () => {
    // Browser fake is only the explicitly injected navigation boundary, not a fake
    // React/DOM form. Exercises the ACTUAL retainNavigation151 with two owners.
    const listeners = new Map<string, Set<(event: any) => void>>();
    const nativePush = vi.fn(), nativeReplace = vi.fn();
    const browser = { location: { href: '/leads' }, history: { state: null, pushState: nativePush, replaceState: nativeReplace }, document: {
      addEventListener: (key: string, fn: (event: any) => void) => { const set = listeners.get('doc:' + key) ?? new Set(); set.add(fn); listeners.set('doc:' + key, set); },
      removeEventListener: (key: string, fn: (event: any) => void) => listeners.get('doc:' + key)?.delete(fn),
    }, addEventListener: (key: string, fn: (event: any) => void) => { const set = listeners.get(key) ?? new Set(); set.add(fn); listeners.set(key, set); },
    removeEventListener: (key: string, fn: (event: any) => void) => listeners.get(key)?.delete(fn) } as unknown as Window;
    let blocked153 = true, blocked152 = true; const notify153 = vi.fn(), notify152 = vi.fn();
    const release153 = retainNavigation151(() => ({ blocked: blocked153, notify: notify153 }), browser);
    const release152 = retainNavigation151(() => ({ blocked: blocked152, notify: notify152 }), browser);
    try {
      browser.history.pushState(null, '', '/leads/autocadastro'); expect(nativePush).not.toHaveBeenCalled(); expect(notify152).toHaveBeenCalled();
      blocked152 = false; browser.history.pushState(null, '', '/clientes'); expect(nativePush).not.toHaveBeenCalled(); expect(notify153).toHaveBeenCalled();
      blocked153 = false; browser.history.pushState(null, '', '/clientes'); expect(nativePush).toHaveBeenCalledTimes(1);
      blocked152 = true; const event = { preventDefault: vi.fn(), stopImmediatePropagation: vi.fn(), target: { closest: () => ({ hasAttribute: () => false, getAttribute: () => null }) } };
      for (const fn of listeners.get('doc:click')!) fn(event); expect(event.preventDefault).toHaveBeenCalled();
      const back = { stopImmediatePropagation: vi.fn() }; browser.location.href = '/leads/autocadastro';
      for (const fn of listeners.get('popstate')!) fn(back);
      expect(back.stopImmediatePropagation).toHaveBeenCalled(); expect(nativeReplace).toHaveBeenCalled();
      expect(notify152).toHaveBeenCalled(); // 153 deliberate leave never clears the independent152 owner.
    } finally { release152(); release153(); }
  });
});


describe('APP153-P2-02 · close/reopen pela fachada do pai real (AUTORIA, NÃO EXECUTADO)', () => {
  const OTHER = '10000000-0000-4000-8000-000000000002';
  it('close antes RAF resolve waiter, revoga callback antigo e permite uma nova leitura A ou B', async () => {
    for (const id of [LEAD, OTHER]) {
      const h = await createHarness153({}, false, true, false, true);
      try {
        let old!: Promise<void>, oldDone = false;
        await act(async () => { old = h.delegate.openDetail(LEAD); void old.then(() => { oldDone = true; }); await drain(); });
        const callbacks = h.raf.snapshot(); expect(callbacks).toHaveLength(1);
        await h.closeRoute(); expect(oldDone).toBe(true); expect(h.c.view.detail).toBeNull();
        expect(h.c.view.detailReading).toBe(false); expect(h.delegate.navigationBlocked()).toBe(false);
        await h.navigate(id); let next!: Promise<void>;
        await act(async () => { next = h.delegate.openDetail(id); expect(next).not.toBe(old);
          expect(h.delegate.openDetail(id)).toBe(next); for (const callback of callbacks) callback(0); await drain(); });
        expect(h.seen.filter(op => op.path === 'leads151.detalhe')).toHaveLength(0);
        await h.frame(); await act(async () => { await next; await drain(); });
        expect(h.c.view.detail?.registro.id).toBe(id); expect(h.c.view.detailReading).toBe(false);
        expect(h.seen.filter(op => op.path === 'leads151.detalhe').map(op => (op.input as { id: string }).id)).toEqual([id]);
        expect(whatsappCalls(h.seen)).toHaveLength(0); expect(h.uuid).not.toHaveBeenCalled(); expect(h.errors).toEqual([]);
      } finally { await h.cleanup(); }
    }
  });
  it('preflight/detalhe A held: close autorizado não perde B nem reabertura A, e old finally preserva fila posterior', async () => {
    for (const phase of ['preflight', 'detalhe'] as const) for (const id of [LEAD, OTHER]) {
      const h = await createHarness153({}, false, true, false, true);
      try {
        if (phase === 'preflight') h.holdNextPreflight(); else h.holdDetail = true;
        let old!: Promise<void>, oldDone = false;
        await act(async () => { old = h.delegate.openDetail(LEAD); void old.then(() => { oldDone = true; }); await drain(); });
        await h.frame(); expect(h.c.view.detailReading).toBe(true); expect(h.delegate.hasPending()).toBe(false);
        expect(phase === 'preflight' ? h.authHeldCount : h.detailHeldCount).toBe(1);
        await h.closeRoute(); expect(oldDone).toBe(true); expect(h.c.view.detailReading).toBe(false);
        h.row = lead({ id, versao: 2 }); h.holdDetail = true;
        await h.navigate(id); let next!: Promise<void>, nextDone = false;
        await act(async () => { next = h.delegate.openDetail(id); void next.then(() => { nextDone = true; });
          expect(next).not.toBe(old); expect(h.delegate.openDetail(id)).toBe(next); await drain(); });
        if (phase === 'preflight') {
          await h.settlePreflight(); expect(h.detailHeldCount).toBe(1); await h.settleDetail();
          // Old finally must not erase the not-yet-started replacement queue.
          expect(h.c.view.detail).toBeNull(); expect(nextDone).toBe(false);
          await act(async () => { expect(h.delegate.openDetail(id)).toBe(next); await drain(); }); await h.frame();
        } else {
          await h.frame(); expect(h.detailHeldCount).toBe(2); await h.settleDetail();
          // Nor may it clear the replacement while its original151 read is live.
          expect(h.c.view.detail).toBeNull(); expect(h.c.view.detailReading).toBe(true); expect(nextDone).toBe(false);
          await act(async () => { expect(h.delegate.openDetail(id)).toBe(next); await drain(); });
        }
        expect(h.detailHeldCount).toBe(1); await h.settleDetail(); await act(async () => { await next; await drain(); });
        expect(nextDone).toBe(true); expect(h.c.view.detail?.registro.id).toBe(id); expect(h.c.view.detail?.registro.versao).toBe(2);
        expect(h.c.view.detailReading).toBe(false); await h.frame();
        expect(h.seen.filter(op => op.path === 'leads151.detalhe').map(op => (op.input as { id: string }).id)).toEqual([LEAD, id]);
        expect(whatsappCalls(h.seen)).toHaveLength(0); expect(h.uuid).not.toHaveBeenCalled(); expect(h.forbidden).not.toHaveBeenCalled(); expect(h.errors).toEqual([]);
      } finally { await h.cleanup(); }
    }
  });
  it('source152 A held conserva pool4 real; close/reopen B e A compartilha origem sem apagar nova Promise', async () => {
    const h = await createHarness153({}, false, true, false, true);
    try {
      h.row = lead({ origem: 'autocadastro' }); h.holdSource = true;
      let old!: Promise<void>, oldDone = false;
      await act(async () => { old = h.delegate.openDetail(LEAD); void old.then(() => { oldDone = true; }); await drain(); }); await h.frame();
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false);
      expect(h.c.view.sources[LEAD]?.reading).toBe(true); expect(h.sourceActive).toBe(1);
      await h.closeRoute(); expect(oldDone).toBe(true); expect(h.sourceActive).toBe(1);
      const fillers = [3, 4, 5, 6].map(n => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`);
      const sources: Promise<unknown>[] = [];
      await act(async () => { for (const id of fillers) sources.push(h.delegate.source(id)); await drain(); });
      expect(h.sourceActive).toBe(4); expect(h.sourceMax).toBe(4);
      expect(h.seen.filter(op => op.path === 'leads151.fonteAutocadastro')).toHaveLength(4);
      h.row = lead({ id: OTHER }); await h.navigate(OTHER); let other!: Promise<void>;
      await act(async () => { other = h.delegate.openDetail(OTHER); await drain(); }); await h.frame(); await act(async () => { await other; await drain(); });
      expect(h.c.view.detail?.registro.id).toBe(OTHER); expect(h.sourceActive).toBe(4);
      await h.closeRoute(); h.row = lead({ origem: 'autocadastro' }); await h.navigate(LEAD);
      let next!: Promise<void>, nextDone = false;
      await act(async () => { next = h.delegate.openDetail(LEAD); void next.then(() => { nextDone = true; }); expect(next).not.toBe(old); await drain(); }); await h.frame();
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.detailReading).toBe(false); expect(nextDone).toBe(false);
      expect(h.seen.filter(op => op.path === 'leads151.fonteAutocadastro' && (op.input as { id: string }).id === LEAD)).toHaveLength(1);
      expect(h.sourceActive).toBe(4); await h.settleSource(); await act(async () => { await next; await drain(); });
      expect(nextDone).toBe(true); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.view.sources[LEAD]?.reading).toBe(false);
      expect(h.sourceActive).toBe(4); expect(h.sourceMax).toBe(4);
      for (let i = 0; i < 4; i++) await h.settleSource(); await act(async () => { await Promise.all(sources); await drain(); });
      expect(h.sourceActive).toBe(0); expect(h.sourceMax).toBe(4);
      expect(h.seen.filter(op => op.path === 'leads151.detalhe').map(op => (op.input as { id: string }).id)).toEqual([LEAD, OTHER, LEAD]);
      expect(h.seen.filter(op => op.path === 'leads151.fonteAutocadastro')).toHaveLength(5);
      expect(whatsappCalls(h.seen)).toHaveLength(0); expect(h.uuid).not.toHaveBeenCalled(); expect(h.errors).toEqual([]);
    } finally { await h.cleanup(); }
  });
  it('UNKNOWN153 bloqueia close da fila original; seu waiter só resolve no settlement real', async () => {
    const h = await createHarness153({}, false, true, false, true);
    try {
      await h.frame(); await h.edit('Unknown não fecha'); await h.prepare(); h.confirmMode = 'unknown'; await h.confirm();
      const exact = h.wa.view.input!; h.holdDetail = true;
      let reading!: Promise<void>, done = false;
      await act(async () => { reading = h.delegate.openDetail(LEAD); void reading.then(() => { done = true; }); await drain(); }); await h.frame();
      expect(h.c.view.detailReading).toBe(true); expect(h.delegate.navigationBlocked()).toBe(true);
      await act(async () => { h.delegate.closeDetail(); expect(h.delegate.openDetail(LEAD)).toBe(reading); await drain(); });
      expect(done).toBe(false); expect(h.c.view.detailReading).toBe(true); expect(h.wa.view.input).toBe(exact);
      await h.settleDetail(); await act(async () => { await reading; await drain(); });
      expect(done).toBe(true); expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.wa.view.input).toBe(exact);
      expect(h.wa.view.fase).toBe('desconhecido'); expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.wa.canConfirm).toBe(false);
      expect(h.seen.filter(op => op.path === 'leads151.confirmarEnvioTexto')).toHaveLength(1);
    } finally { await h.cleanup(); }
  });
  it('pending151/152 e mutex153 reais vetam close sem revogar coalescência ou RAM', async () => {
    for (const bridge of [false, true]) {
      const h = await createHarness153({}, false, true, false, true);
      try {
        h.row = lead({ origem: 'autocadastro' }); h.holdSource = true;
        let reading!: Promise<void>, readingDone = false;
        await act(async () => { reading = h.delegate.openDetail(LEAD); void reading.then(() => { readingDone = true; }); await drain(); });
        await h.frame(); await act(async () => { await h.delegate.execute(bridge ? { acao: 'sincronizar_autocadastro', id: LEAD } : { acao: 'mover', id: LEAD, versaoEsperada: 1, etapa: 'em_contato' }); await drain(); });
        const exact = h.c.pending; expect(exact).not.toBeNull();
        await act(async () => { h.delegate.closeDetail(); await drain(); });
        expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.c.pending).toBe(exact); expect(h.c.hasPending()).toBe(true);
        expect(h.delegate.navigationBlocked()).toBe(true); expect(h.uuid).toHaveBeenCalledTimes(1);
        expect(readingDone).toBe(false); expect(h.sourceActive).toBe(1); expect(h.c.view.sources[LEAD]?.reading).toBe(true);
        await h.settleSource(); await act(async () => { await reading; await drain(); });
        expect(readingDone).toBe(true); expect(h.c.pending).toBe(exact); expect(h.c.view.detail?.registro.id).toBe(LEAD);
      } finally { await h.cleanup(); }
    }
    const h = await createHarness153({}, false, true, false, true);
    try {
      await h.frame(); await h.edit('Mutex153 preservado'); h.prepareMode = 'hold'; let preparing!: Promise<void>;
      await act(async () => { preparing = h.wa.prepare(); await drain(); }); const exact = h.wa.view.input;
      await act(async () => { h.delegate.closeDetail(); await drain(); });
      expect(h.c.view.detail?.registro.id).toBe(LEAD); expect(h.wa.busy).toBe(true); expect(h.wa.view.input).toBe(exact);
      h.prepareMode = 'ok'; await h.settle(); await act(async () => { await preparing; await drain(); });
      expect(h.wa.view.input).toBe(exact); expect(h.uuid).toHaveBeenCalledTimes(1); expect(h.wa.view.preparo).not.toBeNull();
    } finally { await h.cleanup(); }
  });
});
