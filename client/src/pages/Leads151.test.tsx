// Preparado151, NÃO EXECUTADO. Contratos/SSR e lifecycle React19 em host de memória.
// Não substitui validação visual, eventos nativos de DnD, foco Radix ou E2E do pai.
import React, { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { observable } from '@trpc/server/observable';
import { TRPCClientError } from '@trpc/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { memoryDom88 } from '../lib/loan88.memory-dom';

const generation = vi.hoisted(() => ({ snapshot: { owner: 41, generation: 0 } as { owner: number; generation: number } | null, block: null as string | null, listeners: new Set<() => void>() }));
const shell151 = vi.hoisted(() => ({ mobile: false, loading: false, error: null as Error | null, delayPrepare: false, release: null as (() => void) | null }));
vi.mock('@/lib/dataGeneration131', () => ({
  generationSnapshot131: () => generation.snapshot,
  generationBlock131: () => generation.block,
  subscribeGeneration131: (fn: () => void) => { generation.listeners.add(fn); return () => generation.listeners.delete(fn); },
}));
vi.mock('@/lib/trpc', async () => { const { createTRPCReact } = await import('@trpc/react-query'); return { trpc: createTRPCReact() }; });
// Somente fronteiras externas de shell/auth e a superfície DOM da página são
// substituídas. Controller151, wrapper151, portal/Activity143 e React são reais.
vi.mock('@/_core/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: owner, dataGeneration131: generation.snapshot?.generation ?? 0, maintenance131: false }, loading: shell151.loading, error: shell151.error }) }));
vi.mock('@/components/DashboardLayout', () => ({ default: function Shell151({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(!shell151.delayPrepare);
  // Fronteira sintética reproduz a publicação sem notificação da barreira real.
  shell151.release = () => { generation.snapshot = { owner, generation: 0 }; setReady(true); };
  return shell151.error ? <p>AUTH_SHELL_ERROR151</p> : shell151.loading ? <p>AUTH_SHELL_LOADING151</p> : !ready ? <p>BARRIER_NOT_READY151</p> : shell151.mobile ? <div><article>{children}</article></div> : <section><main>{children}</main></section>;
} }));
vi.mock('./Leads151', async importOriginal => {
  const actual = await importOriginal<typeof import('./Leads151')>();
  return { ...actual, default: ({ controller }: { controller: LeadsController151 }) => <RetentionSurface151 key={controller.token.nonce} controller={controller} /> };
});
import { trpc as applicationTRPC } from '@/lib/trpc';
import { useLeads151, type LeadsController151 } from '@/components/leads151/useLeads151';
import { useDetailSession151 } from '@/components/leads151/useDetailSession151';
import { LeadFields151 } from '@/components/leads151/LeadFields151';
import { Conversion151 } from '@/components/leads151/Conversion151';
import { LeadCard151, LeadsMask151 } from './Leads151';
import Leads151Retention from '@/components/leads151/Leads151Retention';
import { congelarIntencao151, dadosDraft151, draft151, esperar151, juntarPagina151, validarComandoUI151, validarListaUI151, validarRecuperacaoUI151 } from '@/lib/leads151';
import { resultadoInput151, type Intencao151, type Registro151 } from '@shared/leads151';
const trpc = applicationTRPC as any;
const id = '11111111-1111-4111-8111-111111111111', eventId = '22222222-2222-4222-8222-222222222222', requestId = '33333333-3333-4333-8333-333333333333';
const time = '2026-12-17T16:00:00.000Z';
const scope = { ownerId: 41, sessionScope: 'a'.repeat(64), generation: 0 };
const row: Registro151 = { id, userId: 41, nome: 'Pessoa Fictícia UI151', documento: null, whatsapp: null, email: null, origem: 'manual', origemDescricao: null, observacao: null, proximaDescricao: null, proximaEm: null, etapa: 'novo', estado: 'aberto', entradaEtapa: time, createdAt: time, updatedAt: time, versao: 1, clienteId: null, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null };
const counts = { novo: 1, em_contato: 0, documentacao: 0, em_analise: 0, encerrados: 0 };
function confirmed(raw: unknown) {
  const input = resultadoInput151.parse(raw);
  return { versao: 'leads151_v1', ownerId: input.ownerId, generation: input.generation, requestId: input.requestId, request: input.request,
    registro: { ...row, etapa: 'em_contato', versao: 2 }, evento: { id: eventId, leadId: id, userId: 41, tipo: 'mover', instante: time, versao: 2, descricao: 'Movimento fictício de teste.' } };
}
function deferred<T>() { let resolve!: (v: T) => void, reject!: (e: unknown) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
let root: Root | undefined, queryClient: QueryClient, host: ReturnType<typeof memoryDom88>;
let current: LeadsController151;
let owner = 41, cookie = scope.sessionScope;
let command: ReturnType<typeof vi.fn>, recovery: ReturnType<typeof vi.fn>, detail: ReturnType<typeof vi.fn>, candidate: ReturnType<typeof vi.fn>, listing: ReturnType<typeof vi.fn>;
let authHold: ReturnType<typeof deferred<unknown>> | null;
let operations: { path: string; input: any; type: string }[];
let rerender151: () => Promise<void>, setDraft151: (s: string) => void, retainedDraft151: string;
let menuId151: string | null = null, routeId151: string | null = null;
function RetentionSurface151({ controller }: { controller: LeadsController151 }) {
  current = controller;
  const [draft, setDraft] = React.useState('draft inicial'); retainedDraft151 = draft; setDraft151 = setDraft;
  return <p>{controller.fresh ? controller.view.board?.novo.items.map(x => x.nome).join(',') || 'Lendo' : 'MASCARA151'}</p>;
}
function Probe151() {
  current = useLeads151();
  useDetailSession151(current, routeId151, menuId151, value => { menuId151 = value; });
  return <p>{current.fresh ? current.view.board?.novo.items.map(x => x.nome).join(',') || 'Lendo' : 'MASCARA151'}</p>;
}
async function flush() { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 1)); }); }
async function mount(strict = false, retention = false) {
  const client = trpc.createClient({ links: [() => ({ op }: any) => observable((observer: any) => {
    operations.push({ path: op.path, input: op.input, type: op.type });
    let result: Promise<unknown>;
    if (op.path === 'auth.me') { const held = authHold; authHold = null; result = held?.promise ?? Promise.resolve({ id: owner, role: 'user', dataGeneration131: 0, maintenance131: false }); }
    else if (op.path === 'leads151.sessao') result = Promise.resolve({ ownerId: owner, sessionScope: cookie, generation: 0 });
    else if (op.path === 'leads151.listar') result = Promise.resolve().then(() => listing(op.input));
    else if (op.path === 'leads151.detalhe') result = Promise.resolve().then(() => detail(op.input));
    else if (op.path === 'leads151.candidatos') result = Promise.resolve().then(() => candidate(op.input));
    else if (op.path === 'leads151.executar') result = Promise.resolve().then(() => command(op.input));
    else if (op.path === 'leads151.resultado') result = Promise.resolve().then(() => recovery(op.input));
    else result = Promise.reject(Error(`Unexpected ${op.path}`));
    // Hostile transport may attempt late delivery after abort/unsubscribe.
    void result.then(data => { observer.next({ result: { data } }); observer.complete(); }, error => observer.error(error));
    return () => {};
  })] });
  root = createRoot(host.container as any);
  const tree = () => <trpc.Provider client={client} queryClient={queryClient}><QueryClientProvider client={queryClient}>{retention ? <Leads151Retention /> : <Probe151 />}</QueryClientProvider></trpc.Provider>;
  rerender151 = async () => { await act(async () => root!.render(strict ? <React.StrictMode>{tree()}</React.StrictMode> : tree())); await flush(); };
  await rerender151();
}
async function maskCycle() {
  const held = deferred<unknown>(); authHold = held;
  let done!: Promise<void>;
  await act(async () => { done = queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); });
  await flush(); expect(current.fresh).toBe(false); expect(host.container.textContent).toBe('MASCARA151');
  await act(async () => held.resolve({ id: owner, role: 'user', dataGeneration131: 0, maintenance131: false }));
  await done; await flush();
}
beforeEach(() => {
  owner = 41; cookie = scope.sessionScope; operations = []; authHold = null;
  shell151.mobile = false; shell151.loading = false; shell151.error = null;
  shell151.delayPrepare = false; shell151.release = null;
  menuId151 = null; routeId151 = null;
  generation.snapshot = { owner: 41, generation: 0 }; generation.block = null;
  host = memoryDom88();
  host.document.body.blur = vi.fn();
  vi.stubGlobal('React', React); vi.stubGlobal('window', host.window); vi.stubGlobal('document', host.document); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('Node', host.window.HTMLElement); vi.stubGlobal('HTMLElement', host.window.HTMLElement);
  vi.stubGlobal('crypto', { randomUUID: vi.fn(() => requestId) });
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } } });
  command = vi.fn(async (input: Intencao151) => confirmed(input));
  recovery = vi.fn(async (input: Intencao151) => ({ versao: 'leads151_v1', ownerId: input.ownerId, generation: input.generation, status: 'ausente', requestId: input.requestId, request: input.request }));
  listing = vi.fn(async (input: any) => ({ versao: 'leads151_v1', ownerId: owner, generation: 0, items: input.etapa === 'novo' ? [{ ...row, userId: owner }] : [], counts, nextCursor: null }));
  detail = vi.fn(async (input: any) => ({ versao: 'leads151_v1', ownerId: owner, generation: 0, registro: { ...row, id: input.id, userId: owner }, eventos: [], nextCursor: null }));
  candidate = vi.fn(async (input: any) => ({ versao: 'leads151_v1', ownerId: owner, generation: 0, items: [], offset: input.offset, hasMore: false }));
});
afterEach(async () => { if (root) await act(async () => root!.unmount()); root = undefined; await queryClient.cancelQueries(); queryClient.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('UI151 contratos e SSR', () => {
  it('cadastro somente nome; opcionais nulos e próxima ação em Brasília', () => {
    const data = dadosDraft151({ ...draft151(null), nome: 'Pessoa Fictícia' });
    expect(data.documento).toBeNull(); expect(data.whatsapp).toBeNull(); expect(data.proximaEm).toBeNull();
    const next = dadosDraft151({ ...draft151(null), nome: 'Pessoa Fictícia', proximaDescricao: 'Rever ficha', proximaLocal: '2026-12-18T10:30' });
    expect(next.proximaEm).toBe('2026-12-18T13:30:00.000Z');
    expect(() => dadosDraft151({ ...draft151(null), nome: 'Pessoa Fictícia', proximaDescricao: 'Sem data' })).toThrow();
  });
  it('intenção imutável e retorno exato; outro owner/UUID/payload rejeitados', () => {
    const intent = congelarIntencao151(scope, { acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }, requestId);
    expect(Object.isFrozen(intent)).toBe(true); expect(Object.isFrozen(intent.request)).toBe(true);
    const result = confirmed(intent); expect(validarComandoUI151(result, intent).registro.versao).toBe(2);
    expect(() => validarComandoUI151({ ...result, ownerId: 82 }, intent)).toThrow();
    expect(() => validarComandoUI151({ ...result, requestId: eventId }, intent)).toThrow();
    expect(() => validarRecuperacaoUI151({ versao: 'leads151_v1', ownerId: 41, generation: 0, status: 'ausente', requestId, request: { ...intent.request, etapa: 'novo' } }, intent)).toThrow();
  });
  it('contagens completas não são tamanho da página e páginas duplicadas não são anexadas', () => {
    const raw = { versao: 'leads151_v1', ownerId: 41, generation: 0, items: [row], counts: { ...counts, novo: 90 }, nextCursor: null };
    expect(validarListaUI151(raw, scope, 'aberto', 'novo').counts.novo).toBe(90);
    expect(() => validarListaUI151({ ...raw, ownerId: 82 }, scope, 'aberto', 'novo')).toThrow();
    expect(() => juntarPagina151([row], [row])).toThrow();
  });
  it('timeout só encerra espera; não cancela nem confirma a operação do servidor', async () => {
    vi.useFakeTimers();
    try {
      const late = deferred<string>();
      const observed = esperar151(late.promise).catch(error => error as Error);
      await vi.advanceTimersByTimeAsync(30_001);
      expect(await observed).toBeInstanceOf(Error);
      late.resolve('Confirmado posteriormente');
      expect(await late.promise).toBe('Confirmado posteriormente');
    } finally { vi.useRealTimers(); }
  });
  it('SSR da máscara, formulário e cartão usa componentes reais sem PII no estado fechado', () => {
    const mask = renderToStaticMarkup(<LeadsMask151 onRetry={() => {}} />);
    expect(mask).toContain('Conferir sessão'); expect(mask).not.toContain(row.nome);
    const form = renderToStaticMarkup(<LeadFields151 value={draft151(null)} disabled={false} onChange={() => {}} />);
    expect(form).toContain('Só o nome é obrigatório'); expect(form).not.toContain('type="file"');
    const card = renderToStaticMarkup(<LeadCard151 row={row} disabled={false} open={() => {}} move={() => {}} startDrag={() => {}} cancelDrag={() => {}} />);
    expect(card).toContain(row.nome); expect(card).toContain('Sem contato'); expect(card).toContain('Ações de'); expect(card).toContain('Mover para');
  });
  it('fontes não possuem storage, escritores financeiros, dados fictícios ou envio automático', () => {
    const page = fs.readFileSync(new URL('./Leads151.tsx', import.meta.url), 'utf8');
    const hook = fs.readFileSync(new URL('../components/leads151/useLeads151.ts', import.meta.url), 'utf8');
    expect(page + hook).not.toMatch(/localStorage|sessionStorage|clientes\.create|parcelas\.|contratos\.|window\.confirm|innerHTML|console\./);
    expect(page).toContain('/leads/autocadastro'); expect(page).toContain('Conferir resultado');
    expect(page).toContain("e.key === 'Escape'"); expect(hook).toContain('lock.busy = true'); expect(hook).toContain('utils.client.leads151.executar.mutate(pending)');
  });
});
describe('UI151 lifecycle real do controlador', () => {
  it('StrictMode conclui leitura após cleanup sem reaproveitar ticket revogado', async () => {
    await mount(true); expect(current.fresh).toBe(true); expect(current.view.board?.novo.items[0].nome).toBe(row.nome);
  });
  it('duplo clique antes do await envia uma única intenção', async () => {
    await mount(); const held = deferred<unknown>(); command.mockImplementation(() => held.promise);
    let first!: ReturnType<LeadsController151['execute']>, second!: ReturnType<LeadsController151['execute']>;
    await act(async () => { first = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); second = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); });
    await flush(); expect(command).toHaveBeenCalledTimes(1); expect(await second).toBeNull();
    const frozen = command.mock.calls[0][0]; await act(async () => held.resolve(confirmed(frozen))); await first; await flush(); expect(current.pending).toBeNull();
  });
  it('erro preserva UUID; exige consulta exata antes de reenviar o mesmo payload', async () => {
    await mount(); command.mockRejectedValueOnce(Error('Sem confirmação'));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const pending = current.pending!; expect(pending.requestId).toBe(requestId); expect(current.checked).toBe(false);
    await act(async () => { await current.execute(undefined, true); }); expect(command).toHaveBeenCalledTimes(1);
    await act(async () => { await current.check(); }); await flush(); expect(current.checked).toBe(true);
    await act(async () => { await current.execute(undefined, true); }); await flush();
    expect(command).toHaveBeenCalledTimes(2); expect(command.mock.calls[1][0]).toEqual(pending); expect(current.pending).toBeNull();
    expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
    expect(JSON.stringify(queryClient.getQueryCache().getAll().map(q => q.state.data))).not.toContain(row.nome);
  });
  it('A→máscara→A revoga continuação tardia mas conserva a intenção congelada', async () => {
    await mount(); const late = deferred<unknown>(); command.mockImplementation(() => late.promise);
    let done!: ReturnType<LeadsController151['execute']>;
    await act(async () => { done = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const pending = current.pending!; await maskCycle();
    await act(async () => late.resolve(confirmed(pending))); await done; await flush();
    expect(current.pending).toEqual(pending); expect(current.checked).toBe(false); expect(current.view.notice).not.toContain('Ação confirmada');
  });
  it('cookie scope B e retorno A não ressuscitam pedido da sessão anterior', async () => {
    await mount(); command.mockRejectedValueOnce(Error('Incerto'));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush(); expect(current.pending).not.toBeNull();
    cookie = 'b'.repeat(64);
    await act(async () => { await queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('sessao') }); }); await flush(); expect(current.pending).toBeNull();
    cookie = scope.sessionScope;
    await act(async () => { await queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('sessao') }); }); await flush(); expect(current.pending).toBeNull();
  });
  it('owner B confirmado apaga intenção A e retorno A não a readota', async () => {
    await mount(); command.mockRejectedValueOnce(Error('Incerto'));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    expect(current.pending).not.toBeNull();
    owner = 82;
    await act(async () => { await queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); }); await flush();
    expect(current.fresh).toBe(false); expect(current.pending).toBeNull();
    owner = 41;
    await act(async () => { await queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); }); await flush();
    expect(current.pending).toBeNull();
  });
  it('geração bloqueada mascara e não dispara comandos novos', async () => {
    await mount(); await act(async () => { generation.block = 'Base alterada'; generation.listeners.forEach(fn => fn()); }); await flush();
    expect(current.fresh).toBe(false); expect(host.container.textContent).toBe('MASCARA151');
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); expect(command).not.toHaveBeenCalled();
  });
});

// Novos cenários fix-app151-02. Transporte tRPC observable em RAM (não HTTP/PG).
const operationalError151 = (code: 'BAD_REQUEST' | 'NOT_FOUND' | 'CONFLICT') => TRPCClientError.from({ error: { code: -32600, message: 'raw database detail must never render', data: { code } } });
describe('UI151 recusas definitivas e leitura recuperável', () => {
  it.each(['BAD_REQUEST', 'NOT_FOUND', 'CONFLICT'] as const)('%s só libera após resposta definitiva, ausência exata e releitura atual', async code => {
    await mount(); command.mockRejectedValueOnce(operationalError151(code));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const original = current.pending!; expect(current.refusal).toBe(code);
    expect(current.refusalMessage).not.toContain('raw database'); expect(current.view.notice).not.toContain('raw database');
    await act(async () => { await current.releaseRefusal(); }); expect(current.pending).toBe(original);
    await act(async () => { await current.check(); }); await flush();
    expect(operations.filter(op => op.path === 'leads151.resultado').map(op => op.type)).toEqual(['mutation']);
    expect(current.checked).toBe(true);
    listing.mockRejectedValueOnce(Error('list unavailable'));
    await act(async () => { await current.releaseRefusal(); }); await flush(); expect(current.pending).toBe(original);
    detail.mockRejectedValueOnce(Error('detail unavailable'));
    await act(async () => { await current.releaseRefusal(); }); await flush(); expect(current.pending).toBe(original);
    await act(async () => { await current.releaseRefusal(); }); await flush();
    expect(current.pending).toBeNull(); expect(current.refusal).toBeNull(); expect(command).toHaveBeenCalledTimes(1);
    vi.mocked(globalThis.crypto.randomUUID).mockReturnValueOnce(eventId);
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    expect(command.mock.calls[1][0].requestId).toBe(eventId); expect(command.mock.calls[0][0]).toEqual(original);
  });
  it('duplicidade em duas abas relê o alvo agora duplicado antes de permitir corrigir ciclo', async () => {
    await mount();
    const other = '44444444-4444-4444-8444-444444444444';
    command.mockRejectedValueOnce(operationalError151('BAD_REQUEST'));
    await act(async () => { await current.execute({ acao: 'duplicar', id, versaoEsperada: 1, tipoAlvo: 'lead', alvoId: other, justificativa: 'Cadastro repetido' }); }); await flush();
    expect(current.refusalMessage).toContain('ciclo');
    detail.mockImplementation(async (input: any) => ({ versao: 'leads151_v1', ownerId: 41, generation: 0,
      registro: input.id === other ? { ...row, id: other, estado: 'duplicado', tipoAlvo: 'lead', alvoId: id, justificativa: 'Outra aba', versao: 2 } : row, eventos: [], nextCursor: null }));
    await act(async () => { await current.check(); await current.releaseRefusal(); }); await flush();
    expect(detail.mock.calls.map(([input]) => input.id)).toContain(other); expect(current.pending).toBeNull();
    expect(command).toHaveBeenCalledTimes(1); expect(current.view.notice).toContain('confirme uma nova ação');
  });
  it('ausência não libera chamada ainda em andamento nem transporte incerto seguido de recusa', async () => {
    await mount(); const held = deferred<unknown>(); command.mockImplementationOnce(() => held.promise);
    let inFlight!: ReturnType<LeadsController151['execute']>;
    await act(async () => { inFlight = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const original = current.pending!;
    await act(async () => { await current.check(); await current.releaseRefusal(); });
    expect(recovery).not.toHaveBeenCalled(); expect(current.pending).toBe(original);
    await act(async () => held.reject(Error('transport unknown'))); await inFlight; await flush();
    await act(async () => { await current.check(); }); await flush();
    command.mockRejectedValueOnce(operationalError151('CONFLICT'));
    await act(async () => { await current.execute(undefined, true); }); await flush();
    expect(current.refusal).toBeNull(); expect(current.pending).toBe(original);
    await act(async () => { await current.check(); await current.releaseRefusal(); }); await flush();
    expect(current.pending).toBe(original); expect(command.mock.calls[1][0]).toEqual(original);
  });
  it('timeout com recusa tardia não converte ausência em rollback', async () => {
    await mount(); const held = deferred<unknown>(); command.mockImplementationOnce(() => held.promise);
    let inFlight!: ReturnType<LeadsController151['execute']>;
    vi.useFakeTimers();
    try {
      await act(async () => { inFlight = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); await vi.advanceTimersByTimeAsync(1); });
      await act(async () => { await vi.advanceTimersByTimeAsync(30_001); await inFlight; });
      const original = current.pending!; expect(original).not.toBeNull();
      await act(async () => held.reject(operationalError151('BAD_REQUEST')));
      expect(current.refusal).toBeNull();
      await act(async () => { await current.check(); await current.releaseRefusal(); });
      expect(current.pending).toEqual(original); expect(current.checked).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('recibo confirmado recupera a mesma intenção sem segunda escrita, inclusive texto multibyte', async () => {
    await mount(); command.mockRejectedValueOnce(Error('lost reply'));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const original = current.pending!;
    recovery.mockImplementationOnce(async () => ({ versao: 'leads151_v1', ownerId: 41, generation: 0, status: 'confirmado', resultado: confirmed(original) }));
    await act(async () => { await current.check(); }); await flush();
    expect(current.pending).toBeNull(); expect(command).toHaveBeenCalledTimes(1);
    command.mockRejectedValueOnce(Error('lost multibyte reply'));
    await act(async () => { await current.execute({ acao: 'nota', id, versaoEsperada: 1, texto: 'á'.repeat(4000) }); }); await flush();
    const note = current.pending!;
    await act(async () => { await current.check(); }); await flush();
    const post = operations.filter(op => op.path === 'leads151.resultado').at(-1)!;
    expect(post.type).toBe('mutation'); expect(post.input).toEqual(note); expect(JSON.stringify(post.input)).toContain('á'.repeat(4000));
    expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
  });
  it('falha de ficha/candidatos bloqueia escrita mas mantém retry de leitura habilitado', async () => {
    await mount(); detail.mockRejectedValueOnce(Error('detail failed'));
    await act(async () => { await current.openDetail(id); }); await flush();
    expect(current.view.detail).toBeNull(); expect(current.locked).toBe(true); expect(current.readLocked).toBe(false);
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); expect(command).not.toHaveBeenCalled();
    await act(async () => { await current.openDetail(id); }); await flush(); expect(current.view.detail?.registro.id).toBe(id); expect(current.locked).toBe(false);
    candidate.mockRejectedValueOnce(Error('candidates failed'));
    await act(async () => { await current.candidates(id, '', 0); }); await flush(); expect(current.locked).toBe(true); expect(current.readLocked).toBe(false);
    const conversion = renderToStaticMarkup(<Conversion151 lead={row} controller={current} onDone={() => {}} />);
    const lookupTag = conversion.match(/(<button\b[^>]*>)Consultar candidatos<\/button>/)?.[1];
    const confirmTag = conversion.match(/(<button\b[^>]*>)Confirmar conversão<\/button>/)?.[1];
    expect(lookupTag).toBeDefined(); expect(confirmTag).toBeDefined();
    expect(lookupTag).not.toMatch(/\sdisabled(?:=|\s|>)/);
    expect(confirmTag).toMatch(/\sdisabled(?:=|\s|>)/);
    await act(async () => { await current.execute({ acao: 'converter', id, versaoEsperada: 1, modo: 'criar', clienteId: null, candidatosRevisados: true }); }); expect(command).not.toHaveBeenCalled();
    await act(async () => { await current.candidates(id, '', 0); }); await flush(); expect(current.view.candidates?.items).toEqual([]); expect(current.locked).toBe(false);
  });
});

describe('UI151 wrapper real acima do shell — fronteiras RAM explícitas', () => {
  it('snapshot inicialmente nulo só libera sessão151 após slot143 real, sem notificação131 ou confirmação fake', async () => {
    generation.snapshot = null; shell151.delayPrepare = true;
    await mount(false, true);
    expect(operations.filter(op => op.path === 'leads151.sessao')).toHaveLength(0);
    expect(operations.filter(op => op.path === 'leads151.listar')).toHaveLength(0);
    await act(async () => shell151.release!()); await flush();
    expect(current.fresh).toBe(true);
    expect(current.view.board?.novo.items[0].nome).toBe(row.nome);
    expect(operations.some(op => op.path === 'leads151.sessao')).toBe(true);
    expect(command).not.toHaveBeenCalled();
  });
  it('troca 800→700→800 e auth outer não perdem UUID, payload ou draft e resposta tardia não confirma', async () => {
    await mount(false, true); const token = current.token;
    await act(async () => setDraft151('draft RAM preservado'));
    const held = deferred<unknown>(); command.mockImplementationOnce(() => held.promise);
    let flight!: ReturnType<LeadsController151['execute']>;
    await act(async () => { flight = current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush();
    const original = current.pending!;
    for (const mobile of [true, false]) { shell151.mobile = mobile; await rerender151(); expect(current.token).toBe(token); expect(current.pending).toBe(original); expect(retainedDraft151).toBe('draft RAM preservado'); }
    shell151.error = Error('outer auth failure'); await rerender151();
    const parked = host.document.body.childNodes.flatMap(function walk(n: any): any[] { return [n, ...n.childNodes.flatMap(walk)]; }).find((n: any) => n.hasAttribute('data-auth-lifecycle143-parking'));
    expect(parked?.hasAttribute('hidden')).toBe(true); expect(parked?.hasAttribute('inert')).toBe(true);
    expect(current.pending).toBe(original);
    shell151.error = null; await rerender151();
    await maskCycle(); await act(async () => held.resolve(confirmed(original))); await flight; await flush();
    expect(current.pending).toBe(original); expect(current.checked).toBe(false); expect(retainedDraft151).toBe('draft RAM preservado');
    expect(command).toHaveBeenCalledTimes(1);
  });
  it('cookie ABA destrói workspace/draft antigo, não apenas seus botões', async () => {
    await mount(false, true); await act(async () => setDraft151('draft A privado'));
    command.mockRejectedValueOnce(Error('unknown'));
    await act(async () => { await current.execute({ acao: 'mover', id, versaoEsperada: 1, etapa: 'em_contato' }); }); await flush(); const first = current.token;
    for (const next of ['b'.repeat(64), scope.sessionScope]) {
      cookie = next; await act(async () => { await queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('sessao') }); }); await flush();
      expect(current.token).not.toBe(first); expect(current.pending).toBeNull(); expect(retainedDraft151).toBe('draft inicial');
    }
  });
});

describe('UI151 revalidação real do modal após auth', () => {
  it.each(['menu', 'deep-link'] as const)('%s relê automaticamente com ticket novo e rejeita detalhe tardio', async origin => {
    await mount(); const late = deferred<unknown>(); detail.mockImplementationOnce(() => late.promise);
    if (origin === 'menu') menuId151 = id; else routeId151 = id;
    await rerender151();
    // Menu abre por evento; deep link abre pelo efeito real da página.
    let first!: Promise<void>;
    if (origin === 'menu') await act(async () => { first = current.openDetail(id); });
    await flush(); const before = detail.mock.calls.length;
    const held = deferred<unknown>(); authHold = held;
    let refetch!: Promise<void>;
    await act(async () => { refetch = queryClient.refetchQueries({ predicate: q => JSON.stringify(q.queryKey).includes('auth') }); }); await flush();
    expect(current.fresh).toBe(false); expect(current.view.detail).toBeNull();
    await act(async () => late.resolve({ versao: 'leads151_v1', ownerId: 41, generation: 0, registro: { ...row, nome: 'PII TARDIA REVOGADA' }, eventos: [], nextCursor: null }));
    if (first) await first; await flush(); expect(current.view.detail).toBeNull();
    await act(async () => held.resolve({ id: owner, role: 'user', dataGeneration131: 0, maintenance131: false }));
    await refetch; await flush();
    expect(detail.mock.calls.length).toBeGreaterThan(before); expect(current.view.detail?.registro.nome).toBe(row.nome);
    expect(current.view.detail?.registro.nome).not.toBe('PII TARDIA REVOGADA'); expect(command).not.toHaveBeenCalled();
    const stable = detail.mock.calls.length; await rerender151(); expect(detail.mock.calls).toHaveLength(stable);
  });
});
