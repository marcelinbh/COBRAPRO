// FIX143-PROMESSASUI02: React19/ReactDOM/TanStack reais, somente transporte RAM.
// Host88 recebe apenas suporte local mínimo para value/options; não é browser/E2E.
import React, { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQuery, useMutation, onlineManager } from '@tanstack/react-query';
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { setImmediate as immediate, setTimeout as nativeDelay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryDom88, type MemoryNode88 } from '../client/src/lib/loan88.memory-dom';
import { deferred } from '../client/src/lib/r1BoundaryHarness';
import { listarInput143, intencaoInput143, jsonbCanonical143, type Intencao143, type Lista143 } from '../shared/promessas143';

const boundary = vi.hoisted(() => ({
  listeners: new Set<() => void>(), snapshot: { owner: 1, generation: 3 }, block: null as unknown,
  auth: null as any, list: null as any, utils: null as any, mutation: null as any,
  authFlags: {} as Record<string, unknown>, listFlags: {} as Record<string, unknown>, readFlags: {} as Record<string, unknown>,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'pt-BR' } }) }));
vi.mock('../client/src/lib/dataGeneration131', () => ({
  generationSnapshot131: () => boundary.snapshot,
  generationBlock131: () => boundary.block,
  subscribeGeneration131: (fn: () => void) => { boundary.listeners.add(fn); return () => boundary.listeners.delete(fn); },
}));
vi.mock('../client/src/lib/trpc', () => ({ trpc: {
  auth: { me: { useQuery: (...args: any[]) => boundary.auth(...args) } },
  promessas143: { listar: { useQuery: (...args: any[]) => boundary.list(...args) }, salvar: { useMutation: (...args: any[]) => boundary.mutation(...args) } },
  useUtils: () => boundary.utils,
} }));
import { Promessas143 } from '../client/src/components/Promessas143';

const scope = { ownerId: 1, sessionScope: 'a'.repeat(64), contratoId: 41, generation: 3 };
const authData = () => ({ id: 1, dataGeneration131: 3, maintenance131: false });
const listData = (): Lista143 => ({ ownerId: 1, generation: 3, contratoId: 41, clienteId: 21, registros: [], eventos: [], nextCursor: null, nextEventosCursor: null });
const hash = (i: Intencao143) => createHash('sha256').update(jsonbCanonical143(i.request)).digest('hex');
const absent = (i: Intencao143) => ({ status: 'nao_confirmada', ownerId: i.ownerId, generation: i.generation, contratoId: i.contratoId,
  requestId: i.requestId, request: i.request, payloadHash: hash(i) });
const confirmed = (i: Intencao143) => ({ ownerId: i.ownerId, generation: i.generation, contratoId: i.contratoId,
  requestId: i.requestId, request: i.request, payloadHash: hash(i), evento: { ordem: 1, requestId: i.requestId,
    request: i.request, payloadHash: hash(i), anterior: null, actorId: i.ownerId, registradoEm: '2026-12-15T12:00:00+00:00', registro: {
      id: '11111111-1111-4111-8111-111111111111', ownerId: i.ownerId, generation: i.generation, contratoId: i.contratoId, clienteId: 21,
      tipo: i.request.tipo, dataPrometida: i.request.dataPrometida, descricao: i.request.descricao, estado: 'pendente', revisao: 1,
      criadoPor: i.ownerId, criadoEm: '2026-12-15T12:00:00+00:00', atualizadoEm: '2026-12-15T12:00:00+00:00' } } });
function descendants(node: MemoryNode88): MemoryNode88[] { return [node, ...node.childNodes.flatMap(descendants)]; }
function hostProps(node: MemoryNode88): any {
  const key = Object.keys(node).find(k => k.startsWith('__reactProps$'));
  if (!key) throw Error(`Props React ausentes: ${node.nodeName}`);
  return (node as any)[key];
}
let root: Root | undefined, dom: ReturnType<typeof memoryDom88>, client: QueryClient;
let props = { ownerId: scope.ownerId, sessionScope: scope.sessionScope, contratoId: scope.contratoId, scopeConfirmed: true };
let strict = false, priorOnline = true;
let authResult: any, listResult: any;
let authRequests: ReturnType<typeof deferred<any>>[], listRequests: ReturnType<typeof deferred<any>>[];
let saveRequests: Array<ReturnType<typeof deferred<any>> & { input: Intencao143 }>;
let checkRequests: Array<ReturnType<typeof deferred<any>> & { input: Intencao143; signal: AbortSignal }>;
let preAuth: ReturnType<typeof vi.fn>, preSession: ReturnType<typeof vi.fn>;
let errorSpy: ReturnType<typeof vi.spyOn>;
const text = () => dom.container.textContent;
const button = (label: string) => {
  const node = descendants(dom.container).find(n => n.nodeName === 'BUTTON' && n.textContent === label);
  if (!node) throw Error(`Botão ausente: ${label}; ${text()}`);
  return node;
};
const disabled = (label: string) => !!hostProps(button(label)).disabled;
const field = (tag: string) => descendants(dom.container).find(n => n.nodeName === tag)!;
async function flush() {
  await act(async () => {
    // Native WebCrypto runs off-thread: bounded real event-loop turns, not fake digest.
    for (let turn = 0; turn < 4; turn++) { await immediate(); await vi.advanceTimersByTimeAsync(0); }
  });
}
async function render(patch: Partial<typeof props> = {}) {
  props = { ...props, ...patch };
  await act(async () => root!.render(React.createElement(QueryClientProvider, { client },
    React.createElement(strict ? StrictMode : React.Fragment, null, React.createElement('div', null,
      React.createElement(Promessas143, props))))));
  await flush();
}
async function click(label: string) {
  expect(disabled(label)).toBe(false);
  await act(async () => { hostProps(button(label)).onClick(); }); await flush();
}
async function resolveRequest(request: ReturnType<typeof deferred<any>>, value: any) {
  await act(async () => { request.resolve(value); }); await flush();
}
async function rejectRequest(request: ReturnType<typeof deferred<any>>, error: any) {
  await act(async () => { request.reject(error); }); await flush();
}
async function reconfirm() {
  if (authResult.isFetching) await resolveRequest(authRequests.at(-1)!, authData());
  if (listResult.isFetching) await resolveRequest(listRequests.at(-1)!, listData());
  expect(authResult.isFetching).toBe(false); expect(listResult.isFetching).toBe(false);
}
async function ready() {
  await render(); expect(authRequests).toHaveLength(1);
  await resolveRequest(authRequests[0], authData()); expect(listRequests).toHaveLength(1);
  await resolveRequest(listRequests[0], listData()); expect(text()).toContain('Nenhum registro nesta página confirmada.');
}
async function draft() {
  await click('Nova promessa / acordo');
  await act(async () => {
    hostProps(field('INPUT')).onChange({ target: { value: '2026-12-31' } });
    hostProps(field('TEXTAREA')).onChange({ target: { value: 'Rascunho RAM imutável' } });
  }); await flush();
  expect((field('INPUT') as any).value).toBe('2026-12-31');
  expect((field('TEXTAREA') as any).value).toBe('Rascunho RAM imutável');
}
async function pending(conflict = false) {
  await draft(); await click('Salvar declaração'); expect(saveRequests).toHaveLength(1);
  const original = saveRequests[0].input;
  await rejectRequest(saveRequests[0], conflict ? { data: { code: 'CONFLICT' } } : Error('resultado incerto local'));
  expect(text()).toContain(original.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
  return original;
}
async function checkAbsent(i: Intencao143) {
  await click('Conferir intenção exata'); const lookup = checkRequests.at(-1)!;
  expect(lookup.input).toBe(i); await resolveRequest(lookup, absent(i));
  for (let turn = 0; turn < 50 && dom.container.firstChild?.firstChild?.getAttribute('aria-busy') === 'true'; turn++) {
    await act(async () => { await nativeDelay(1); }); await flush();
  }
  expect(text()).toContain('Evento ainda não confirmado.');
  expect(dom.container.firstChild?.firstChild?.getAttribute('aria-busy')).toBe('false');
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  priorOnline = onlineManager.isOnline(); onlineManager.setOnline(true);
  props = { ownerId: 1, sessionScope: scope.sessionScope, contratoId: 41, scopeConfirmed: true }; strict = false;
  boundary.snapshot = { owner: 1, generation: 3 }; boundary.block = null; boundary.listeners.clear();
  boundary.authFlags = {}; boundary.listFlags = {}; boundary.readFlags = {};
  authRequests = []; listRequests = []; saveRequests = []; checkRequests = [];
  preAuth = vi.fn(async () => authData()); preSession = vi.fn(async () => ({ ownerId: 1, sessionScope: scope.sessionScope }));
  boundary.utils = { client: { auth: { me: { query: preAuth } }, contratos: { historicoSessao: { query: preSession } },
    promessas143: { consultarIntencao: { query: (input: Intencao143, options: { signal: AbortSignal }) => {
      intencaoInput143.parse(input); const request = { ...deferred<any>(), input, signal: options.signal }; checkRequests.push(request); return request.promise;
    } } } } };
  boundary.auth = (_input: unknown, options: any) => {
    authResult = useQuery({ ...options, queryKey: ['auth.me'], queryFn: () => { const request = deferred<any>(); authRequests.push(request); return request.promise; } });
    return { ...authResult, ...boundary.authFlags };
  };
  boundary.list = (input: unknown, options: any) => {
    // The real parent supplies this enumerable prop. Only the explicit strict input is accepted.
    listarInput143.parse(input); expect(input).not.toHaveProperty('scopeConfirmed');
    listResult = useQuery({ ...options, queryKey: ['promessas143.listar', input], queryFn: () => { const request = deferred<any>(); listRequests.push(request); return request.promise; } });
    return { ...listResult, ...boundary.listFlags, refetch: async () => ({ ...await listResult.refetch(), ...boundary.readFlags }) };
  };
  boundary.mutation = (options: any) => useMutation({ ...options, mutationFn: (input: Intencao143) => {
    intencaoInput143.parse(input); expect(input).not.toHaveProperty('scopeConfirmed');
    const request = { ...deferred<any>(), input }; saveRequests.push(request); return request.promise;
  } });
  dom = memoryDom88();
  // Bounded test-only adaptation of Host88 for React's controlled form properties.
  const createElement = dom.document.createElement;
  dom.document.createElement = (name: string) => {
    const node: any = createElement(name); node.value = ''; node.defaultValue = ''; node.type = name === 'input' ? 'date' : '';
    node.options = []; node.selected = false; node.multiple = false; return node;
  };
  vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('crypto', webcrypto);
  errorSpy = vi.spyOn(console, 'error');
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
  root = createRoot(dom.container as any);
});
afterEach(async () => {
  await act(async () => { root?.unmount(); root = undefined; await client.cancelQueries(); client.clear(); onlineManager.setOnline(priorOnline); });
  await flush();
  expect(errorSpy.mock.calls).toEqual([]); expect(boundary.listeners.size).toBe(0);
  vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
});

describe('FIX143-PROMESSASUI02 — lifecycle do componente real sem backend/SQL', () => {
  it('scopeConfirmed=true do pai alcança lista e criação com schemas strict intactos', async () => {
    await ready(); await pending(); expect(preAuth).toHaveBeenCalledTimes(1); expect(preSession).toHaveBeenCalledTimes(1);
  });

  it('rascunho DOM permanece em RAM durante auth fetching e máscara ficha A-mask-A', async () => {
    await ready(); await draft();
    await act(async () => { void authResult.refetch(); }); await flush();
    expect(text()).not.toContain('Nenhum registro nesta página confirmada'); expect(field('TEXTAREA')).toBeUndefined();
    await render({ scopeConfirmed: false }); await resolveRequest(authRequests[1], authData());
    expect(text()).toContain('Promessas indisponíveis');
    await render({ scopeConfirmed: true });
    // Real enabled transitions revalidate auth first, then the list, never manufacture success.
    await reconfirm();
    expect((field('INPUT') as any).value).toBe('2026-12-31');
    expect((field('TEXTAREA') as any).value).toBe('Rascunho RAM imutável'); expect(saveRequests).toHaveLength(0);
  });

  it('consulta tardia é abortada no render da máscara e não restaura checked após A-mask-A', async () => {
    await ready(); const i = await pending(); await click('Conferir intenção exata'); const old = checkRequests[0];
    await render({ scopeConfirmed: false }); expect(old.signal.aborted).toBe(true);
    await resolveRequest(old, absent(i)); expect(text()).not.toContain('Evento ainda não confirmado');
    await render({ scopeConfirmed: true }); await reconfirm();
    expect(text()).toContain(i.requestId); expect((field('TEXTAREA') as any).value).toBe(i.request.descricao);
    expect(disabled('Repetir mesmo UUID / payload')).toBe(true); expect(saveRequests).toHaveLength(1);
    await checkAbsent(i); expect(disabled('Repetir mesmo UUID / payload')).toBe(false);
    await click('Repetir mesmo UUID / payload'); expect(saveRequests).toHaveLength(2);
    expect(saveRequests[1].input).toBe(i); expect(saveRequests[1].input.request).toBe(i.request);
    await rejectRequest(saveRequests[1], Error('incerto novamente'));
  });

  it('lookup confirmada tardia sob auth fetching não limpa intenção nem anuncia sucesso', async () => {
    await ready(); const i = await pending(); await click('Conferir intenção exata'); const lookup = checkRequests[0];
    await act(async () => { void authResult.refetch(); }); await flush(); expect(lookup.signal.aborted).toBe(true);
    await resolveRequest(lookup, { ...confirmed(i), status: 'confirmada' });
    expect(text()).not.toContain('Intenção confirmada pelo evento');
    await resolveRequest(authRequests[1], authData()); if (listResult.isFetching) await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    expect(text()).not.toContain('Intenção confirmada pelo evento'); expect(saveRequests).toHaveLength(1);
  });

  it('mutation tardia sob máscara não anuncia confirmação, e retry exige nova consulta manual exata', async () => {
    await ready(); await draft(); await click('Salvar declaração'); const i = saveRequests[0].input;
    await render({ scopeConfirmed: false }); await resolveRequest(saveRequests[0], confirmed(i));
    expect(text()).not.toContain('Registro confirmado.'); await render({ scopeConfirmed: true });
    await reconfirm();
    expect(text()).toContain(i.requestId); expect(text()).not.toContain('Registro confirmado.');
    expect(disabled('Repetir mesmo UUID / payload')).toBe(true); expect(saveRequests).toHaveLength(1);
  });

  it('preflight revogado depois de cada await não consulta sessão nem despacha mutation', async () => {
    await ready(); await draft(); const late = deferred<any>(); preAuth.mockImplementationOnce(() => late.promise);
    await click('Salvar declaração'); await render({ scopeConfirmed: false }); await resolveRequest(late, authData());
    expect(preSession).not.toHaveBeenCalled(); expect(saveRequests).toHaveLength(0);
    await render({ scopeConfirmed: true }); await reconfirm();
    expect(text()).toContain('UUID:'); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
  });

  it('reread autorizado conclui seu próprio fetching e só então libera conflito com prova exata deste ticket', async () => {
    await ready(); const i = await pending(true); await checkAbsent(i);
    expect(text()).toContain(i.requestId); await click('Reler promessas'); expect(listRequests).toHaveLength(2);
    expect(listResult.isFetching).toBe(true); expect(text()).not.toContain('Nenhum registro nesta página confirmada');
    expect(text()).not.toContain('Conflito relido.'); await resolveRequest(listRequests[1], listData());
    expect(text()).toContain('Conflito relido.'); expect(text()).not.toContain(i.requestId); expect(field('TEXTAREA')).toBeUndefined();
    expect(text()).toContain('Nenhum registro nesta página confirmada'); expect(saveRequests).toHaveLength(1);
  });

  it('cached paused durante reread não libera conflito; reconfirmação não refaz consulta/envio', async () => {
    await ready(); const i = await pending(true); await checkAbsent(i);
    const lateAuth = deferred<any>(); preAuth.mockImplementationOnce(() => lateAuth.promise);
    await click('Reler promessas'); await act(async () => { onlineManager.setOnline(false); });
    await resolveRequest(lateAuth, authData()); expect(listResult.fetchStatus).toBe('paused');
    expect(text()).not.toContain('Nenhum registro nesta página confirmada'); expect(text()).not.toContain('Conflito relido.');
    await act(async () => { onlineManager.setOnline(true); }); await flush();
    if (listRequests.length > 1) await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    expect(checkRequests).toHaveLength(1); expect(saveRequests).toHaveLength(1);
  });

  it('query refetch externo revoga checked, mascara lista e exige nova consulta manual', async () => {
    await ready(); const i = await pending(); await checkAbsent(i); expect(disabled('Repetir mesmo UUID / payload')).toBe(false);
    await act(async () => { void listResult.refetch(); }); await flush();
    expect(text()).not.toContain('Nenhum registro nesta página confirmada'); expect(text()).not.toContain('Evento ainda não confirmado');
    await resolveRequest(listRequests[1], listData()); expect(text()).toContain(i.requestId);
    expect(disabled('Repetir mesmo UUID / payload')).toBe(true); expect(checkRequests).toHaveLength(1); expect(saveRequests).toHaveLength(1);
  });

  it('erro auth cached preserva UUID/draft, aborta lookup e não reaproveita checked', async () => {
    await ready(); const i = await pending(); await click('Conferir intenção exata');
    await act(async () => { void authResult.refetch(); }); await flush();
    await rejectRequest(authRequests[1], Error('auth erro RAM')); expect(checkRequests[0].signal.aborted).toBe(true);
    await resolveRequest(checkRequests[0], absent(i)); expect(text()).not.toContain('Evento ainda não confirmado');
    await act(async () => { void authResult.refetch(); }); await flush(); await resolveRequest(authRequests[2], authData());
    if (listResult.isFetching) await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain(i.requestId); expect((field('TEXTAREA') as any).value).toBe(i.request.descricao);
    expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
  });

  it('generation block render revoga lookup mesmo sem alterar identidade RAM', async () => {
    await ready(); const i = await pending(); await click('Conferir intenção exata');
    await act(async () => { boundary.block = 'generation blocked'; boundary.listeners.forEach(fn => fn()); }); await flush();
    expect(checkRequests[0].signal.aborted).toBe(true); await resolveRequest(checkRequests[0], absent(i));
    await act(async () => { boundary.block = null; boundary.listeners.forEach(fn => fn()); }); await flush();
    await reconfirm();
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
  });

  it('mudança real de sessão A-B-A não revive callbacks da intenção A anterior', async () => {
    await ready(); const i = await pending(); await click('Conferir intenção exata'); const old = checkRequests[0];
    await render({ sessionScope: 'b'.repeat(64) }); expect(old.signal.aborted).toBe(true);
    await render({ sessionScope: scope.sessionScope }); await resolveRequest(old, absent(i));
    expect(text()).not.toContain(i.requestId); expect(text()).not.toContain('Evento ainda não confirmado'); expect(saveRequests).toHaveLength(1);
  });

  it('StrictMode/cleanup não revive ticket anterior nem mantém controller em unmount', async () => {
    strict = true; await ready(); const i = await pending(); await click('Conferir intenção exata'); const old = checkRequests[0];
    await act(async () => { root!.unmount(); root = undefined; }); expect(old.signal.aborted).toBe(true);
    await resolveRequest(old, absent(i)); expect(dom.container.childNodes).toHaveLength(0); expect(saveRequests).toHaveLength(1);
  });

  it.each([
    ['auth pending', 'auth', { isPending: true }], ['auth paused', 'auth', { fetchStatus: 'paused' }],
    ['query pending', 'list', { isPending: true }], ['query paused', 'list', { fetchStatus: 'paused' }],
    ['query error cached', 'list', { isError: true }],
  ] as const)('%s cached revoga lookup no render e nunca revive checked em A-mask-A', async (_name, target, flags) => {
    await ready(); const i = await pending(); await click('Conferir intenção exata'); const old = checkRequests[0];
    if (target === 'auth') boundary.authFlags = flags; else boundary.listFlags = flags;
    await render(); expect(old.signal.aborted).toBe(true);
    expect(text()).not.toContain('Nenhum registro nesta página confirmada');
    await resolveRequest(old, absent(i)); expect(text()).not.toContain('Evento ainda não confirmado');
    boundary.authFlags = {}; boundary.listFlags = {}; await render(); await reconfirm();
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    expect(saveRequests).toHaveLength(1); expect(checkRequests).toHaveLength(1);
  });

  it.each([
    ['paused', { fetchStatus: 'paused' }], ['fetching', { isFetching: true }], ['pending', { isPending: true }],
    ['error', { isError: true }], ['undefined', { data: undefined }], ['DTO inválido', { data: { ownerId: 2 } }],
  ])('resposta reread %s não libera conflito mesmo com snapshot válido anterior', async (_name, flags) => {
    await ready(); const i = await pending(true); await checkAbsent(i); boundary.readFlags = flags;
    await click('Reler promessas'); await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain(i.requestId); expect((field('TEXTAREA') as any).value).toBe(i.request.descricao);
    expect(text()).not.toContain('Conflito relido.'); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    expect(saveRequests).toHaveLength(1);
  });

  it('confirmação legítima é ocultada somente durante sua releitura própria e reaparece após leitura fresca', async () => {
    await ready(); await draft(); await click('Salvar declaração'); const i = saveRequests[0].input;
    await resolveRequest(saveRequests[0], confirmed(i));
    for (let turn = 0; turn < 100 && listRequests.length < 2; turn++) {
      await act(async () => { await nativeDelay(1); }); await flush();
    }
    expect(listRequests).toHaveLength(2); expect(listResult.isFetching).toBe(true);
    expect(text()).not.toContain('Registro confirmado.'); expect(text()).not.toContain('Nenhum registro nesta página confirmada');
    await resolveRequest(listRequests[1], listData()); expect(text()).toContain('Registro confirmado.');
    expect(text()).not.toContain(i.requestId); expect(saveRequests).toHaveLength(1);
  });

  it('preflight de sessão tardio após máscara não despacha mutation nem perde UUID', async () => {
    await ready(); await draft(); const late = deferred<any>(); preSession.mockImplementationOnce(() => late.promise);
    await click('Salvar declaração'); expect(preSession).toHaveBeenCalledTimes(1);
    await render({ scopeConfirmed: false }); await resolveRequest(late, { ownerId: 1, sessionScope: scope.sessionScope });
    expect(saveRequests).toHaveLength(0); await render({ scopeConfirmed: true }); await reconfirm();
    expect(text()).toContain('UUID:'); expect((field('TEXTAREA') as any).value).toBe('Rascunho RAM imutável');
    expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
  });

  it('releitura tardia revogada pelo pai não libera conflito em A-mask-A', async () => {
    await ready(); const i = await pending(true); await checkAbsent(i); await click('Reler promessas');
    const old = listRequests.at(-1)!; expect(listResult.isFetching).toBe(true);
    await render({ scopeConfirmed: false }); await resolveRequest(old, listData());
    expect(text()).not.toContain('Conflito relido.'); await render({ scopeConfirmed: true }); await reconfirm();
    expect(text()).toContain(i.requestId); expect((field('TEXTAREA') as any).value).toBe(i.request.descricao);
    expect(text()).not.toContain('Conflito relido.'); expect(checkRequests).toHaveLength(1); expect(saveRequests).toHaveLength(1);
    await checkAbsent(i); await click('Reler promessas'); await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain('Conflito relido.'); expect(text()).not.toContain(i.requestId);
  });

  it('erro real de refetch cached conserva intenção até recovery manual sem autoenvio', async () => {
    await ready(); const i = await pending(); await checkAbsent(i);
    await act(async () => { void listResult.refetch(); }); await flush();
    await rejectRequest(listRequests.at(-1)!, Error('lista indisponível local'));
    expect(listResult.isError).toBe(true); expect(text()).not.toContain('Nenhum registro nesta página confirmada');
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    await click('Reler promessas'); await resolveRequest(listRequests.at(-1)!, listData());
    expect(text()).toContain(i.requestId); expect(disabled('Repetir mesmo UUID / payload')).toBe(true);
    expect(checkRequests).toHaveLength(1); expect(saveRequests).toHaveLength(1);
  });

  it('host permanece acima dos retornos e fontes estritas/financeiras não recebem mudanças deste fix', () => {
    const component = readFileSync(new URL('../client/src/components/Promessas143.tsx', import.meta.url), 'utf8');
    expect(component).toContain('const input = { ownerId, sessionScope, contratoId, generation };'); expect(component).not.toContain('{ ...props, generation }');
    expect(component).not.toMatch(/localStorage|sessionStorage|parcelas\./);
    const parent = readFileSync(new URL('../client/src/pages/EmprestimoDetalhes.tsx', import.meta.url));
    expect(createHash('sha256').update(parent).digest('hex')).toBe('1d372e5cee461b3fde09b0c77481977cf6923d893f71c49cc03286abb0423732');
    const shared = readFileSync(new URL('../shared/promessas143.ts', import.meta.url));
    expect(createHash('sha256').update(shared).digest('hex')).toBe('ddc9593ebba57dcda46c8cfac37cb83be4e7c4b704475589287af5cc6ff7ec49');
  });
});
