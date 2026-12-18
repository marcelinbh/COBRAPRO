// @vitest-environment node
/** Autoria152: não executado. SSR/React reais; tRPC substituído só na fronteira de rede
 * por link observable em memória. Host88 só serve para Probe<p>, não certifica layout,
 * teclado, modal/body-scroll, viewport320/1440, CSS/tema, browser, SQL ou produção.
 * O pai deve incluir explicitamente este .test.tsx no runner privado152 (o config
 * histórico descobre apenas .test.ts). Execute este arquivo em processo isolado:
 * o fence131 é singleton deliberadamente não resetável. Nenhum config/teste151 é alterado.
 */
import * as React from 'react';
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { observable } from '@trpc/server/observable';
import { describe, expect, it, vi } from 'vitest';
import { trpc } from '@/lib/trpc';
import { memoryDom88 } from '@/lib/loan88.memory-dom';
import { prepareGeneration131 } from '@/lib/dataGeneration131';
import { dados151, registro151, scope151, type Registro151, type Intencao151 } from '@shared/leads151';
import { intencaoBridge152, type Fonte152, type LeituraFonte152, type ReciboBridge152 } from '@shared/leadsBridge152';
import { draft151, dadosDraft151, identificacaoFonteUI152, propostaCliente152, validarFonteUI152,
  validarResultadoUI152, validarRecuperacaoUI152, conversaoCanonicaUI152, mensagemResultado152, exato151 } from '@/lib/leads151';
import { IntentRAM152, useAutocadastroBridge152, type AutocadastroBridgeController152 } from './useAutocadastroBridge152';
import { LeadFields151 } from './LeadFields151';
import { Conversion151 } from './Conversion151';
import { SourceSummary152, SourceDetails152, Pending151, LeadCard151 } from '@/pages/Leads151';
import { BridgePending152 } from '@/pages/AutocadastroLeads151';
import { useLeads151, type LeadsController151 } from './useLeads151';

const LEAD = '10000000-0000-4000-8000-000000000001';
const REQUEST = '20000000-0000-4000-8000-000000000001';
const SOURCE = '30000000-0000-4000-8000-000000000001';
const EVENT = '40000000-0000-4000-8000-000000000001';
const ORIGIN_EVENT = '50000000-0000-4000-8000-000000000001';
const scope = scope151.parse({ ownerId: 41, generation: 7, sessionScope: 'a'.repeat(64) });
const instant = '2026-12-17T18:00:00.000000Z';
const future = '2099-12-17T18:00:00.000000Z';
function lead(patch: Partial<Registro151> = {}) {
  return registro151.parse({ id: LEAD, userId: 41, nome: 'Autocadastro pendente', documento: null, whatsapp: null, email: null,
    origem: 'autocadastro', origemDescricao: null, observacao: null, proximaDescricao: null, proximaEm: null, etapa: 'novo', estado: 'aberto',
    entradaEtapa: instant, createdAt: instant, updatedAt: instant, versao: 1, clienteId: null, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null, ...patch });
}
function source(patch: Partial<Fonte152> = {}): Fonte152 {
  return { ownerId: 41, generation: 7, solicitacaoId: SOURCE, leadId: LEAD, versaoFonte: 1, criadoEmFonte: instant, expiraEmFonte: future,
    estadoOrigem: 'pendente', decisaoNecessaria: false, decisaoContinuidade: null, clienteCanonico122Id: null, clienteContinuidadeId: null,
    identificacao: { nome: 'Pessoa Pública Temporária', telefone: '123', email: 'origem@example.com' }, sincronizacaoPendente: false, ...patch };
}
function reading(f = source()): LeituraFonte152 {
  return { versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, leadId: LEAD, fonte: f, cliente: null, eventos: [], nextCursor: null };
}
function conversion(clienteId: number | null = null): Intencao151 & { request: Extract<Intencao151['request'], { acao: 'converter' }> } {
  return { ...scope, requestId: REQUEST, request: { acao: 'converter', id: LEAD, versaoEsperada: 1,
    modo: clienteId === null ? 'criar' : 'vincular', clienteId, candidatosRevisados: true } };
}
function receipt(patch: Partial<ReciboBridge152> = {}): ReciboBridge152 {
  return { versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, requestId: REQUEST, request: conversion().request,
    solicitacaoId: SOURCE, leadId: LEAD, versaoFonte: 2, desfecho: 'aplicado', clienteId: 9, clienteCanonico122Id: 9, clienteContinuidadeId: null,
    estadoSolicitacao: 'aprovado', eventoOrigemId: ORIGIN_EVENT, eventoLeadId: EVENT, versaoLead: 2, ...patch };
}
function controller(patch: Record<string, unknown> = {}): LeadsController151 {
  // Explicit component boundary: no fake React/hooks. This object supplies controller
  // state/actions only for SSR; transport and retention are exercised separately.
  return { fresh: true, locked: false, readLocked: false, pending: null, busy: false, checked: false, refusal: null, refusalMessage: '',
    token: { nonce: 1 }, view: { sources: { [LEAD]: { data: reading(), error: '', reading: false } }, candidates: { versao: 'leads151_v1', ownerId: 41, generation: 7, items: [], offset: 0, hasMore: false }, candidateKey: exato151([LEAD, '']) },
    execute: vi.fn(), check: vi.fn(), source: vi.fn(), candidates: vi.fn(), releaseRefusal: vi.fn(), ...patch } as unknown as LeadsController151;
}

describe('UI152 · contratos exatos e contraprovas de dados', () => {
  it('C01/C10/C20: edição semeia apenas registro técnico e criação manual não fabrica origem', () => {
    const publicData = source();
    const draft = draft151(lead());
    expect(draft.nome).toBe('Autocadastro pendente');
    expect(JSON.stringify(draft)).not.toContain(publicData.identificacao!.nome);
    expect(JSON.stringify(draft)).not.toContain('123');
    expect(dadosDraft151(draft).origem).toBe('autocadastro');
    expect(dados151.safeParse(dadosDraft151(draft)).success).toBe(false);
  });
  it('C09/C10/C11: telefone122 não vira WhatsApp e prazo original limita somente display', () => {
    const f = source({ expiraEmFonte: '2026-12-18T18:00:00.000000Z' });
    const before = Date.parse('2026-12-18T17:59:59Z'), after = Date.parse(f.expiraEmFonte);
    expect(propostaCliente152(lead(), f, before)).toEqual({ nome: f.identificacao!.nome, cpf_cnpj: null, telefone: '123', whatsapp: null, email: 'origem@example.com', observacoes: null });
    expect(identificacaoFonteUI152(f, after)).toBeNull();
    expect(propostaCliente152(lead(), f, after)).toEqual({ nome: null, cpf_cnpj: null, telefone: null, whatsapp: null, email: null, observacoes: null });
    expect(f.estadoOrigem).toBe('pendente'); // local clock is not SQL certification
    expect(f.versaoFonte).toBe(1);
  });
  it('C11/C13: campos privados prevalecem e continuidade vencida não usa PII física', () => {
    const r = lead({ nome: 'Nome Comercial Privado', email: 'privado@example.com', whatsapp: '11999999999', observacao: 'Observação deliberada' });
    expect(propostaCliente152(r, source()).email).toBe('privado@example.com');
    const f = source({ estadoOrigem: 'expirado', decisaoContinuidade: 'continuar_privado', decisaoNecessaria: false });
    expect(propostaCliente152(r, f)).toEqual({ nome: r.nome, cpf_cnpj: null, telefone: null, whatsapp: r.whatsapp, email: r.email, observacoes: r.observacao });
    expect(propostaCliente152(lead(), f).nome).toBeNull();
    expect(identificacaoFonteUI152(f)).toBeNull();
  });
  it('C16/C19: fonte/cursor/owner/geração/lead divergentes são erro, não vazio', () => {
    expect(validarFonteUI152(reading(), scope, LEAD).fonte!.solicitacaoId).toBe(SOURCE);
    for (const raw of [null, {}, { ...reading(), ownerId: 42 }, { ...reading(), generation: 8 }, { ...reading(), leadId: SOURCE },
      { ...reading(), nextCursor: { instante: instant, id: EVENT } }, { ...reading(), fonte: { ...source(), estadoOrigem: 'expirado' } }]) {
      expect(() => validarFonteUI152(raw, scope, LEAD)).toThrow();
    }
  });
  it('C02/C05/C06: recibo strict rejeita intenção/PII/evento/destino divergentes', () => {
    expect(validarResultadoUI152(receipt(), conversion()).versao).toBe('leads_bridge152_v1');
    for (const raw of [{ ...receipt(), requestId: SOURCE }, { ...receipt(), ownerId: 42 }, { ...receipt(), identificacao: source().identificacao },
      { ...receipt(), versaoLead: 3 }, { ...receipt(), clienteCanonico122Id: 11 }, { ...receipt(), eventoLeadId: null }]) {
      expect(() => validarResultadoUI152(raw, conversion())).toThrow();
    }
    expect(() => validarResultadoUI152(receipt({ request: conversion(9).request }), conversion(10))).toThrow();
  });
  it('C06/C12: convergência não exige falso versãoEsperada+1 e só convertido canônico é sucesso', () => {
    const input = conversion(9);
    const r = receipt({ request: input.request, desfecho: 'convergente', eventoOrigemId: null, eventoLeadId: null, versaoLead: 5 });
    expect(validarResultadoUI152(r, input)).toEqual(r);
    expect(conversaoCanonicaUI152(r, lead({ estado: 'convertido', clienteId: 9, versao: 5 }))).toBe(true);
    expect(conversaoCanonicaUI152(r, lead())).toBe(false);
    expect(conversaoCanonicaUI152(r, lead({ estado: 'perdido', motivo: 'sem_retorno' }))).toBe(false);
    expect(conversaoCanonicaUI152(r, lead({ estado: 'convertido', clienteId: 10 }))).toBe(false);
    expect(() => validarResultadoUI152({ ...r, eventoLeadId: EVENT }, input)).toThrow();
  });
  it('C08/C13: recusa confirmada não aprova, não encerra e conflito informa canônico sem clienteD troca', () => {
    const decision = receipt({ desfecho: 'decisao_necessaria', clienteId: null, clienteCanonico122Id: null, estadoSolicitacao: 'pendente', eventoLeadId: null, versaoLead: 1 });
    expect(validarResultadoUI152(decision, conversion())).toEqual(decision);
    expect(conversaoCanonicaUI152(decision, lead())).toBe(false);
    expect(mensagemResultado152(decision)).toContain('não foi encerrado');
    const input = conversion(10);
    const conflict = receipt({ request: input.request, desfecho: 'conflito_destino', eventoLeadId: null, eventoOrigemId: null, versaoLead: 1 });
    expect(validarResultadoUI152(conflict, input)).toEqual(conflict);
    expect(conversaoCanonicaUI152(conflict, lead({ estado: 'convertido', clienteId: 9 }))).toBe(false);
    expect(mensagemResultado152(conflict)).toContain('Nenhum cliente foi substituído');
  });
  it('C15/C20: recuperação152 externa preserva recibo manual151 literal e ausência não executa', () => {
    const input = conversion();
    const manual = { versao: 'leads151_v1' as const, ownerId: 41, generation: 7, requestId: REQUEST, request: input.request,
      registro: lead({ origem: 'manual', nome: 'Manual', estado: 'convertido', clienteId: 9, versao: 2 }),
      evento: { id: EVENT, userId: 41, leadId: LEAD, tipo: 'converter' as const, instante: instant, versao: 2, descricao: 'Convertido' } };
    const r = validarRecuperacaoUI152({ versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, status: 'confirmado', resultado: manual }, input);
    expect(r.status).toBe('confirmado'); if (r.status === 'confirmado') expect(r.resultado).toEqual(manual);
    const absent = { versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, status: 'ausente', requestId: REQUEST, request: input.request };
    expect(validarRecuperacaoUI152(absent, input).status).toBe('ausente');
    expect(() => validarRecuperacaoUI152({ ...absent, requestId: SOURCE }, input)).toThrow();
    expect(() => validarRecuperacaoUI152({ ...absent, versao: 'leads151_v1' }, input)).toThrow();
  });
});

describe('UI152 · RAM152 e respostas ABA', () => {
  it('Ilustração RAM152 e quatro posições locais: não exercita raiz122 nem scheduler151', () => {
    const ram = new IntentRAM152(); ram.fence(exato151(scope), true);
    const pending = ram.begin(scope, { acao: 'importar_autocadastro', solicitacaoId: SOURCE }, REQUEST)!;
    ram.fence(exato151(scope), false); expect(ram.pending).toBe(pending);
    ram.fence(exato151(scope), true); expect(ram.pending).toBe(pending);
    expect(Object.keys(pending.request)).toEqual(['acao', 'solicitacaoId']);
    const active = new Set<string>(), queued = new Map<string, () => Promise<void>>();
    for (let i = 0; i < 8; i++) queued.set(`id-${i}`, async () => undefined);
    while (active.size < 4 && queued.size) { const id = queued.keys().next().value as string; queued.delete(id); active.add(id); }
    expect(active.size).toBe(4); expect(queued.size).toBe(4);
  });
  it('C18: máscara mesma authority preserva só intenção incerta; troca owner/cookie/g destrói', () => {
    const ram = new IntentRAM152(); ram.fence(exato151(scope), true);
    const pending = ram.begin(scope, { acao: 'importar_autocadastro', solicitacaoId: SOURCE }, REQUEST)!;
    ram.uncertain = true; ram.checked = true;
    const epoch = ram.epoch; ram.fence(exato151(scope), false);
    expect(ram.pending).toBe(pending); expect(ram.checked).toBe(false); expect(ram.alive(epoch)).toBe(false);
    expect(Object.keys(pending).sort()).toEqual(['generation', 'ownerId', 'request', 'requestId', 'sessionScope']);
    expect(Object.keys(pending.request).sort()).toEqual(['acao', 'solicitacaoId']);
    expect(Object.isFrozen(pending)).toBe(true); expect(Object.isFrozen(pending.request)).toBe(true);
    ram.fence(exato151(scope), true); expect(ram.pending).toBe(pending); expect(ram.alive(epoch)).toBe(false);
    for (const changed of [{ ...scope, ownerId: 42 }, { ...scope, sessionScope: 'b'.repeat(64) }, { ...scope, generation: 8 }]) {
      ram.fence(exato151(changed), true); expect(ram.pending).toBeNull(); ram.clear();
    }
    ram.fence(exato151(scope), true); expect(ram.alive(epoch)).toBe(false); // A→B→A old response discarded
  });
  it('C02/C15/C18: unresolved intent cannot mint second UUID; unmount destroys no data persistently', () => {
    const ram = new IntentRAM152(); ram.fence('owner41-cookieA-g7', true);
    const pending = ram.begin(scope, { acao: 'importar_autocadastro', solicitacaoId: SOURCE }, REQUEST);
    expect(ram.begin(scope, { acao: 'importar_autocadastro', solicitacaoId: LEAD }, EVENT)).toBeNull();
    expect(ram.pending).toBe(pending);
    ram.destroy(); expect(ram.pending).toBeNull(); expect(ram.visible).toBe(false); expect(ram.mounted).toBe(false);
    expect(intencaoBridge152.safeParse({ ...scope, requestId: REQUEST, request: { acao: 'importar_autocadastro', solicitacaoId: SOURCE, nome: 'PII' } }).success).toBe(false);
  });
});

describe('UI152 · SSR dos componentes atuais, sem simular React', () => {
  it('C10/C19: cartão mostra identificação temporária separada e nunca PII vencida ou erro como vazio', () => {
    const render = (data: LeituraFonte152 | null, error = '') => renderToStaticMarkup(<LeadCard151 row={lead()} source={{ data, reading: false, error }} disabled={false} open={() => {}} move={() => {}} startDrag={() => {}} cancelDrag={() => {}} />);
    expect(render(reading())).toContain('Pessoa Pública Temporária');
    const expired = reading(source({ expiraEmFonte: '2026-12-18T18:00:00Z' }));
    const html = renderToStaticMarkup(<SourceSummary152 source={{ data: expired, reading: false, error: '' }} now={Date.parse('2026-12-18T18:00:00Z')} disabled={false} />);
    expect(html).toContain('identificação ocultada'); expect(html).toContain('Estado efetivo consultado: Pendente');
    const rev = source({ estadoOrigem: 'revogado', identificacao: null, decisaoNecessaria: true });
    expect(render(reading(rev))).not.toContain('Pessoa Pública Temporária');
    const failed = render(null, 'Fonte indisponível: releia');
    expect(failed).toContain('role="alert"'); expect(failed).toContain('Reler origem'); expect(failed).not.toContain('Pessoa Pública Temporária');
  });
  it('C20: campos privados exibem origem bloqueada e nome reservado sem semear contato122', () => {
    const html = renderToStaticMarkup(<LeadFields151 value={draft151(lead())} disabled={false} onChange={() => {}} />);
    expect(html).toContain('Origem Autocadastro vinculada e imutável'); expect(html).toContain('Autocadastro pendente');
    expect(html).not.toContain('Pessoa Pública Temporária'); expect(html).not.toContain('origem@example.com');
    expect(html).toContain('nunca preenche este formulário');
  });
  it('C11/C13: comparação real mostra telefone122 separado, defaults zero e continua bloqueada sem revisão', () => {
    const c = controller(); const html = renderToStaticMarkup(<Conversion151 lead={lead()} controller={c} onDone={() => {}} />);
    expect(html).toContain('Telefone original122'); expect(html).toContain('123'); expect(html).toContain('WhatsApp privado'); expect(html).toContain('limite disponível zero');
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Confirmar conversão<\/button>/);
    const expired = controller({ view: { ...c.view, sources: { [LEAD]: { data: reading(source({ estadoOrigem: 'expirado', identificacao: null, decisaoNecessaria: true })), error: '', reading: false } } } });
    const blocked = renderToStaticMarkup(<Conversion151 lead={lead()} controller={expired} onDone={() => {}} />);
    expect(blocked).not.toContain('Pessoa Pública Temporária'); expect(blocked).toContain('decisão comercial explícita'); expect(blocked).toContain('não é nome para criar cliente privado');
  });
  it('C13/C19: histórico origem tem cursor próprio e continuidade exige sincronização/CAS explícitos', () => {
    const c = controller(); const html = renderToStaticMarkup(<SourceDetails152 controller={c} lead={lead()} />);
    expect(html).toContain('Histórico de origem'); expect(html).toContain('Cursor próprio'); expect(html).toContain('Sincronizar origem');
    expect(html).toContain('Telefone original (não WhatsApp)'); expect(html).not.toContain('Confirmar decisão na versão');
    const f = source({ estadoOrigem: 'expirado', identificacao: null, decisaoNecessaria: true, sincronizacaoPendente: true, versaoFonte: 3 });
    const c2 = controller({ view: { ...c.view, sources: { [LEAD]: { data: reading(f), reading: false, error: '' } } } });
    const changed = renderToStaticMarkup(<SourceDetails152 controller={c2} lead={lead()} />);
    expect(changed).toContain('Confirmar decisão na versão 3'); expect(changed).toContain('Sincronize a origem antes de decidir'); expect(changed).not.toContain('Pessoa Pública Temporária');
  });
  it('C15/C18: recuperação e reenvio explícitos renderizam sem executar e máscara não exibe intenção', () => {
    const pending = intencaoBridge152.parse({ ...scope, requestId: REQUEST, request: { acao: 'importar_autocadastro', solicitacaoId: SOURCE } });
    const check = vi.fn(), execute = vi.fn();
    const c = { fresh: true, pending, busy: false, checked: false, refusal: null, check, execute } as unknown as AutocadastroBridgeController152;
    const html = renderToStaticMarkup(<BridgePending152 controller={c} />);
    expect(html).toContain('Conferir resultado exato'); expect(html).toMatch(/<button[^>]*disabled[^>]*>Reenviar mesmo pedido<\/button>/);
    expect(check).not.toHaveBeenCalled(); expect(execute).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(<BridgePending152 controller={{ ...c, fresh: false }} />)).toBe('');
    expect(renderToStaticMarkup(<Pending151 controller={controller({ pending: conversion() })} onConfirmed={() => {}} />)).toContain('Conferir resultado');
  });
});

describe('UI152 · hook React19 + TanStack/tRPC reais em host Probe<p>', () => {
  it('C01/C15/C18: preflights separados, timeout preserva IDs, recuperação só POST e sem fallback/cachePII', async () => {
    const dom = memoryDom88(), qc = new QueryClient(), seen: { path: string; type: string; input: unknown }[] = [], errors: unknown[] = [];
    let current: AutocadastroBridgeController152 | undefined;
    let transportLost = true;
    let cookieScope = scope.sessionScope, authorizationMasked = false;
    const denied = vi.fn(() => { throw Error('Fronteira proibida UI152'); });
    const client = trpc.createClient({ links: [() => ({ op }) => observable<any>(sink => {
      seen.push({ path: op.path, type: op.type, input: op.input });
      if (op.path === 'auth.me') sink.next({ result: { data: { id: 41, role: 'user', dataGeneration131: 7, maintenance131: false } } });
      else if (op.path === 'leads151.sessao') sink.next({ result: { data: { ...scope, sessionScope: cookieScope } } });
      else if (op.path === 'autocadastro122.sessao') {
        if (authorizationMasked) sink.error(Error('Autorização temporariamente indisponível'));
        else sink.next({ result: { data: { ownerId: 41, sessionScope: 'c'.repeat(64) } } });
      }
      else if (op.path === 'leads151.importarAutocadastro') {
        if (transportLost) sink.error(Error('Transporte perdeu a confirmação'));
        else sink.next({ result: { data: receipt({ request: (op.input as typeof scope & { request: ReciboBridge152['request'] }).request, requestId: (op.input as { requestId: string }).requestId,
          desfecho: 'aplicado', clienteId: null, clienteCanonico122Id: null, estadoSolicitacao: 'pendente', versaoLead: 1 }) } });
      } else if (op.path === 'leads151.resultado') {
        const q = op.input as { requestId: string; request: unknown };
        sink.next({ result: { data: { versao: 'leads_bridge152_v1', ownerId: 41, generation: 7, status: 'ausente', requestId: q.requestId, request: q.request } } });
      }
      else { denied(); return; }
      sink.complete(); return () => undefined;
    })] });
    function Probe() { current = useAutocadastroBridge152(); return <p>{current.fresh ? 'ready' : 'masked'}:{current.pending?.requestId ?? 'none'}:{current.notice}</p>; }
    const drain = async () => { for (let i = 0; i < 4; i++) { await Promise.resolve(); await new Promise<void>(resolve => setTimeout(resolve, 0)); } };
    let root: ReturnType<typeof createRoot> | undefined;
    try {
      vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
      for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage']) vi.stubGlobal(name, new Proxy(denied, { get: () => denied }));
      prepareGeneration131({ id: 41, dataGeneration131: 7, maintenance131: false }, []);
      root = createRoot(dom.container as unknown as Element, { onUncaughtError: e => errors.push(e), onRecoverableError: e => errors.push(e) });
      await act(async () => { root!.render(<trpc.Provider client={client} queryClient={qc}><QueryClientProvider client={qc}><Probe /></QueryClientProvider></trpc.Provider>); await drain(); });
      await act(drain); expect(current!.fresh).toBe(true);
      seen.length = 0;
      await act(async () => { await current!.execute({ acao: 'importar_autocadastro', solicitacaoId: SOURCE }); await drain(); });
      const exact = current!.pending!; expect(exact.request).toEqual({ acao: 'importar_autocadastro', solicitacaoId: SOURCE });
      expect(seen.slice(0, 4).map(x => x.path)).toEqual(['auth.me', 'leads151.sessao', 'autocadastro122.sessao', 'leads151.importarAutocadastro']);
      expect(current!.navigationBlocked()).toBe(true); expect(current!.checked).toBe(false);
      expect(qc.getMutationCache().getAll()).toHaveLength(0);
      await act(async () => { await current!.check(); await drain(); });
      expect(current!.pending).toBe(exact); expect(current!.checked).toBe(true);
      const recovery = seen.find(x => x.path === 'leads151.resultado')!; expect(recovery.type).toBe('mutation'); expect(recovery.input).toEqual(exact);
      expect(seen.filter(x => x.path === 'leads151.importarAutocadastro')).toHaveLength(1);
      transportLost = false;
      await act(async () => { await current!.execute(undefined, true); await drain(); });
      const calls = seen.filter(x => x.path === 'leads151.importarAutocadastro'); expect(calls).toHaveLength(2); expect(calls[1].input).toEqual(calls[0].input);
      expect(current!.pending).toBeNull(); expect(current!.result!.leadId).toBe(LEAD); expect(current!.navigationBlocked()).toBe(false);
      transportLost = true;
      await act(async () => { await current!.execute({ acao: 'importar_autocadastro', solicitacaoId: SOURCE }); await drain(); });
      const retained = current!.pending!;
      authorizationMasked = true;
      await act(async () => { await current!.confirmSession(); await drain(); });
      expect(current!.fresh).toBe(false); expect(current!.pending).toBe(retained); expect(current!.result).toBeNull(); expect(current!.notice).toBe('');
      authorizationMasked = false;
      await act(async () => { await current!.confirmSession(); await drain(); });
      expect(current!.fresh).toBe(true); expect(current!.pending).toBe(retained); expect(current!.checked).toBe(false);
      cookieScope = 'b'.repeat(64);
      await act(async () => { await current!.confirmSession(); await drain(); });
      expect(current!.pending).toBeNull(); expect(current!.result).toBeNull();
      expect(JSON.stringify(qc.getQueryCache().getAll().map(x => [x.queryKey, x.state.data]))).not.toContain(SOURCE);
      expect(denied).not.toHaveBeenCalled(); expect(errors).toEqual([]);
    } finally { if (root) await act(async () => { root!.unmount(); await drain(); }); qc.clear(); vi.unstubAllGlobals(); }
  });
});

describe('APP152-02 · controlador151 real, scheduler e consumidores (autoria, não executado)', () => {
  it('F02: global4 inclui fonte pública/detalhe, coalesce, paginação cumulativa e invalidação no início de refresh', async () => {
    const dom = memoryDom88(), qc = new QueryClient(), errors: unknown[] = [];
    let current: LeadsController151 | undefined;
    const id = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const initial = Array.from({ length: 25 }, (_, n) => lead({ id: id(n + 1) }));
    const page = lead({ id: id(26) });
    let replacement = false, delayLists = false, maxActive = 0, activeSources = 0;
    const lists: (() => void)[] = [];
    const sources: { id: string; finish: (fail?: boolean) => void; done: boolean }[] = [];
    const denied = vi.fn(() => { throw Error('Fronteira proibida APP152-02'); });
    const client = trpc.createClient({ links: [() => ({ op }) => observable<any>(sink => {
      const reply = (data: unknown) => { sink.next({ result: { data } }); sink.complete(); };
      if (op.path === 'auth.me') reply({ id: 41, role: 'user', dataGeneration131: 7, maintenance131: false });
      else if (op.path === 'leads151.sessao') reply(scope);
      else if (op.path === 'leads151.listar') {
        const input = op.input as { etapa: string; cursor: unknown };
        const send = () => reply({ versao: 'leads151_v1', ownerId: 41, generation: 7,
          items: input.etapa !== 'novo' ? [] : replacement ? [lead({ versao: 2 })] : input.cursor ? [page] : initial,
          counts: { novo: replacement ? 1 : 26, em_contato: 0, documentacao: 0, em_analise: 0, encerrados: 0 },
          nextCursor: !replacement && input.etapa === 'novo' && !input.cursor ? { instante: instant, id: id(25) } : null });
        if (delayLists) lists.push(send); else send();
      } else if (op.path === 'leads151.detalhe') {
        const input = op.input as { id: string };
        reply({ versao: 'leads151_v1', ownerId: 41, generation: 7, registro: lead({ id: input.id, versao: replacement ? 2 : 1 }), eventos: [], nextCursor: null });
      } else if (op.path === 'leads151.fonteAutocadastro') {
        const input = op.input as { id: string };
        const stale = !replacement;
        activeSources++; maxActive = Math.max(maxActive, activeSources);
        const job = { id: input.id, done: false, finish: (fail = false) => {
          if (job.done) return; job.done = true; activeSources--;
          if (fail) { sink.error(Error('Fonte indisponível')); return; }
          reply({ ...reading(), leadId: input.id, fonte: source({ leadId: input.id,
            identificacao: { nome: stale ? 'PII OBSOLETA A' : 'FONTE NOVA B', telefone: '123', email: 'origem@example.com' } }) });
        } };
        sources.push(job);
      } else denied();
      // Deliberately ignore unsubscribe: a local abort is not evidence that a RPC
      // finished. Board replacement must not artificially free its global slot.
      return () => undefined;
    })] });
    function Probe() { current = useLeads151(); return <p>{current.fresh ? 'ready' : 'masked'}:{Object.keys(current.view.sources).length}</p>; }
    const drain = async () => { for (let n = 0; n < 6; n++) { await Promise.resolve(); await new Promise<void>(yes => setTimeout(yes, 0)); } };
    let root: ReturnType<typeof createRoot> | undefined;
    let explicit: Promise<LeituraFonte152 | null> | undefined, detail: Promise<void> | undefined, refresh: Promise<boolean> | undefined;
    try {
      vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
      for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage']) vi.stubGlobal(name, new Proxy(denied, { get: () => denied }));
      prepareGeneration131({ id: 41, dataGeneration131: 7, maintenance131: false }, []);
      root = createRoot(dom.container as unknown as Element, { onUncaughtError: e => errors.push(e), onRecoverableError: e => errors.push(e) });
      await act(async () => { root!.render(<trpc.Provider client={client} queryClient={qc}><QueryClientProvider client={qc}><Probe /></QueryClientProvider></trpc.Provider>); await drain(); });
      await act(drain);
      expect(current!.fresh).toBe(true); expect(current!.view.reading).toBe(false);
      expect(sources.map(x => x.id)).toEqual(initial.slice(0, 4).map(x => x.id));
      expect(activeSources).toBe(4);
      await act(async () => { explicit = current!.source(LEAD); await drain(); });
      expect(sources.filter(x => x.id === LEAD)).toHaveLength(1); // active compatible consumer attaches
      await act(async () => { await current!.more('novo'); await drain(); });
      expect(current!.view.board!.novo.items).toHaveLength(26);
      expect(current!.view.board!.novo.items.slice(0, 25)).toEqual(initial);
      await act(async () => { detail = current!.openDetail(page.id); await drain(); });
      expect(sources).toHaveLength(4); expect(maxActive).toBe(4); // explicit detail uses SAME scheduler
      replacement = true; delayLists = true;
      await act(async () => { refresh = current!.refresh(); await drain(); });
      expect(current!.view.reading).toBe(true); expect(current!.view.sources).toEqual({});
      await act(async () => { for (const job of sources.slice()) job.finish(); await drain(); });
      expect(await explicit!).toBeNull(); await detail!;
      expect(sources).toHaveLength(4); // no A queued ID starts while replacement list is delayed
      expect(current!.view.sources).toEqual({});
      delayLists = false;
      await act(async () => { for (const send of lists.splice(0)) send(); await refresh!; await drain(); });
      expect(sources).toHaveLength(5); expect(sources[4].id).toBe(LEAD); // B does not skip A's active ID
      await act(async () => { sources[4].finish(); await drain(); });
      expect(current!.view.sources[LEAD].data!.fonte!.identificacao!.nome).toBe('FONTE NOVA B');
      expect(JSON.stringify(current!.view.sources)).not.toContain('PII OBSOLETA A');
      await act(async () => { explicit = current!.source(LEAD); await drain(); sources.at(-1)!.finish(true); await explicit; await drain(); });
      expect(current!.view.sources[LEAD].data).toBeNull();
      expect(current!.view.sources[LEAD].error).toContain('falha não significa ausência');
      expect(maxActive).toBe(4); expect(denied).not.toHaveBeenCalled(); expect(errors).toEqual([]);
      expect(qc.getMutationCache().getAll()).toHaveLength(0);
      // A valid card must publish the shared source even when the newer detail
      // consumer B is closed before transport settlement (reviewAPP05/F02).
      await act(async () => { await current!.refresh(); await drain(); });
      const sharedJob = sources.at(-1)!, sharedCalls = sources.length;
      expect(sharedJob.id).toBe(LEAD); expect(sharedJob.done).toBe(false);
      await act(async () => { detail = current!.openDetail(LEAD); await drain(); });
      expect(current!.view.detail!.registro.id).toBe(LEAD);
      expect(sources).toHaveLength(sharedCalls);
      await act(async () => { current!.closeDetail(); await drain(); });
      expect(current!.view.detail).toBeNull();
      await act(async () => { sharedJob.finish(); await detail!; await drain(); });
      expect(current!.view.sources[LEAD].reading).toBe(false);
      expect(current!.view.sources[LEAD].error).toBe('');
      expect(current!.view.sources[LEAD].data!.fonte!.identificacao!.nome).toBe('FONTE NOVA B');
      expect(maxActive).toBe(4); expect(denied).not.toHaveBeenCalled(); expect(errors).toEqual([]);
    } finally {
      for (const send of lists.splice(0)) send(); for (const job of sources) job.finish();
      if (root) await act(async () => { root!.unmount(); await drain(); }); qc.clear(); vi.unstubAllGlobals();
    }
  });
});
