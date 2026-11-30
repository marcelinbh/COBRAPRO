// @vitest-environment node
/** PREPARADO, NÃO EXECUTADO. Links tRPC reais; fetch memória, sem rede/APP. */
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { createTRPCReact } from '@trpc/react-query';
import { httpLink, httpBatchLink, splitLink, TRPCClientError } from '@trpc/client';
import { initTRPC, TRPCError } from '@trpc/server';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import superjson from 'superjson';
import { ast90, nodes90, compile90, loader90, originalText90, candidateText90 } from './parcelasCobertura90.harness';
import { dto90, deferred, SCOPE_A90 } from './parcelasCobertura90.ui-fixture';
const load = loader90(false), path90 = 'parcelas.listCobertura90';
const { shouldIsolateReadOnlyQuery } = load('client/src/lib/readOnlyTransport.ts');
const { createAvailabilityRead71Fetch, availabilityRead71Paths } = load('client/src/lib/availabilityRead71.ts');
function transport90() {
  const endpoint = 'https://parcelas-ui01.memory.invalid/api/trpc';
  const seen: any[] = [], batchStarted = deferred(), fifoStarted = deferred(), releaseBatch = deferred(), releaseFifo = deferred();
  let error: 'UNAUTHORIZED' | 'CONFLICT' | 'PRECONDITION_FAILED' | 'INTERNAL_SERVER_ERROR' | undefined;
  const t = initTRPC.create({ transformer: superjson });
  const router = t.router({
    parcelas: t.router({ listCobertura90: t.procedure.query(() => { if (error) throw new TRPCError({ code: error }); return dto90(); }) }),
    contratos: t.router({ historicoSessao: t.procedure.query(() => ({ ownerId: 41, sessionScope: SCOPE_A90 })) }),
    caixa: t.router({ contas: t.procedure.query(async () => { batchStarted.resolve(); await releaseBatch.promise; return []; }) }),
    contasPagar: t.router({ capacidadesCancelamentoPendente: t.procedure.query(async () => { fifoStarted.resolve(); await releaseFifo.promise; return {}; }) }),
  });
  const memoryFetch: typeof fetch = async (input, init) => {
    const request = input instanceof Request ? input : undefined;
    const url = new URL(request?.url ?? String(input)); const method = init?.method ?? request?.method ?? 'GET';
    expect(url.origin).toBe(new URL(endpoint).origin); expect(method).toBe('GET'); expect(init?.body).toBeUndefined();
    expect(init?.credentials).toBe('include'); seen.push({ path: url.pathname.split('/api/trpc/')[1], method, batch: url.searchParams.get('batch') });
    return fetchRequestHandler({ endpoint: '/api/trpc', req: new Request(url, init), router, createContext: () => ({}) });
  };
  const trpcAST = ast90('client/src/lib/trpc.ts');
  const body = trpcAST.statements.filter(s => !ts.isImportDeclaration(s)).map(s => s.getText(trpcAST).replace(/^export\s+/, '')).join('\n');
  const real = compile90(body + '\nreturn { trpc, isParcelasCobertura90Query };', {
    createTRPCReact, splitLink, superjson, httpLink: (options: any) => httpLink({ ...options, url: endpoint }), globalThis: { fetch: memoryFetch },
  });
  // main.tsx base88 é corpo integral pinado; só extrai options reais, não modifica.
  const main = ts.createSourceFile('main.tsx', originalText90('client/src/main.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const decl = nodes90(main, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'trpcClient')[0] as ts.VariableDeclaration;
  const options = (decl.initializer as ts.CallExpression).arguments[0].getText(main);
  const client = compile90('return trpc.createClient(' + options + ');', {
    trpc: real.trpc, splitLink, superjson, shouldIsolateReadOnlyQuery,
    httpLink: (o: any) => httpLink({ ...o, url: endpoint }), httpBatchLink: (o: any) => httpBatchLink({ ...o, url: endpoint }),
    availabilityFetch: createAvailabilityRead71Fetch(memoryFetch, endpoint), globalThis: { fetch: memoryFetch },
  });
  return { client, real, seen, batchStarted, fifoStarted, releaseBatch, releaseFifo, setError(code: typeof error) { error = code; } };
}
describe('Transporte90: allowlist individual readonly exata, financial/FIFO sem reclassificação', () => {
  it('somente path literal query aceita; mutations e near matches negados', () => {
    const f = transport90();
    expect(f.real.isParcelasCobertura90Query({ type: 'query', path: path90 })).toBe(true);
    for (const type of ['mutation', 'subscription']) expect(f.real.isParcelasCobertura90Query({ type, path: path90 })).toBe(false);
    for (const path of ['parcelas.list', 'parcelas.listCobertura90.extra', 'parcelas.listCobertura90 ', 'x.parcelas.listCobertura90', 'parcelas.ListCobertura90', 'parcelas.listCobertura90,caixa.contas', 'obrigacoes51.executar', ...availabilityRead71Paths])
      expect(f.real.isParcelasCobertura90Query({ type: 'query', path })).toBe(false);
    expect(availabilityRead71Paths).not.toContain(path90);
  });
  it('GET individual novo independe de batch e FIFO financeiro pendentes', async () => {
    const f = transport90(), slow = f.client.caixa.contas.query(), fifo = f.client.contasPagar.capacidadesCancelamentoPendente.query();
    try {
      await Promise.all([f.batchStarted.promise, f.fifoStarted.promise]);
      expect(await f.client.parcelas.listCobertura90.query({ arquivo: 'todos', sessionScope: SCOPE_A90 })).toEqual(dto90());
      expect(f.seen.filter(x => x.path === path90)).toEqual([{ path: path90, method: 'GET', batch: null }]);
      expect(await f.client.contratos.historicoSessao.query()).toEqual({ ownerId: 41, sessionScope: SCOPE_A90 });
    } finally { f.releaseBatch.resolve(); f.releaseFifo.resolve(); await Promise.allSettled([slow, fifo]); }
  });
  it.each([['UNAUTHORIZED', 401], ['CONFLICT', 409], ['PRECONDITION_FAILED', 412], ['INTERNAL_SERVER_ERROR', 500]] as const)
  ('SDK real preserva %s/%s; nunca sucesso vazio', async (code, httpStatus) => {
    const f = transport90(); f.setError(code); let error: any;
    try { await f.client.parcelas.listCobertura90.query({ sessionScope: SCOPE_A90 }); } catch (e) { error = e; }
    expect(error).toBeInstanceOf(TRPCClientError); expect(error.data).toMatchObject({ code, httpStatus });
    expect(f.seen).toEqual([{ path: path90, method: 'GET', batch: null }]);
  });
  it('router inverso remove somente import e query; todos os writers/restante ficam byte-exatos', () => {
    const base = originalText90('server/routers.ts'); let candidate = candidateText90('server/routers.ts');
    const queryAST = ast90('server/routers.ts');
    const property = nodes90(queryAST, n => ts.isPropertyAssignment(n) && n.name.getText(queryAST) === 'listCobertura90')[0];
    expect(property).toBeDefined();
    const start = candidate.indexOf('\n  // Leitura aditiva90. Owner vem EXCLUSIVAMENTE da sessão protegida.');
    const end = candidate.indexOf('\n\n  registrarPagamento:', start);
    expect(start).toBeGreaterThan(0); expect(end).toBeGreaterThan(start);
    candidate = candidate.slice(0, start) + candidate.slice(end + 1);
    candidate = candidate.replace('import { listarParcelasCobertura90 } from "./services/parcelas90Leitura";\nimport { date51 } from "../shared/obrigacoes51";\n', '');
    expect(candidate).toBe(base); // inclui todos os handlers writer, diário/PDF/cobrança.
    const transport = candidateText90('client/src/lib/trpc.ts');
    expect(transport).toContain('false: options.links'); expect(transport).not.toContain('availabilityRead71');
    expect(transport).not.toContain('defaultOptions'); expect(transport).not.toContain('setDefaultOptions');
  });
});

// HARNESS-FINAL02: terceiro destino condicional, contraprovas SOMENTE ADITIVAS.
// Sete casos acima byte-exatos; old80 permanece histórico, não certificado do Proxy.
import * as React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getQueryKey } from '@trpc/react-query';
import { getUntypedClient } from '@trpc/client';
import { observable } from '@trpc/server/observable';
import { vi } from 'vitest';
import { memoryDom88 } from './loan88.memory-dom';
import { ReactTree, text } from './parcelasCobertura90.ui-fixture';

async function drainProxy90() {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve(); await new Promise<void>(resolve => setTimeout(resolve, 0));
  }
}
describe('HARNESS-FINAL02: contraprova atual separada de old80 histórico', () => {
  it('text concatena JSX inline sem espaços fabricados; vazio/boolean/arrays e espaços literais preservados', () => {
    const tree = ReactTree.createElement('p', null, 'Contrato #', 1, ':', false, null,
      [' ', ReactTree.createElement('span', null, 'revisão')]);
    expect(text(tree)).toBe('Contrato #1: revisão');
    expect(text(['sem', 'espaço', 0, true, undefined])).toBe('semespaço0');
    expect(text(ReactTree.createElement('p', null, '  literal ', ' ', 'fim  '))).toBe('  literal  fim  ');
  });
  it('Proxy candidato: getQueryKey, hooks e Provider reais com client main tipado e alternativo untyped; auth stale/refetch preservados', async () => {
    const f = transport90(), trpc = f.real.trpc;
    const input = { arquivo: 'todos', sessionScope: SCOPE_A90 };
    const coverageKey = getQueryKey(trpc.parcelas.listCobertura90, input, 'query');
    const sessionKey = getQueryKey(trpc.contratos.historicoSessao, undefined, 'query');
    const authKey = getQueryKey(trpc.auth.me, undefined, 'query');
    expect(coverageKey).toEqual([['parcelas', 'listCobertura90'], { input, type: 'query' }]);
    expect(sessionKey).toEqual([['contratos', 'historicoSessao'], { type: 'query' }]);
    expect(authKey).toEqual([['auth', 'me'], { type: 'query' }]);
    expect(typeof trpc.Provider).toBe('function');
    const main = ts.createSourceFile('main.tsx', originalText90('client/src/main.tsx'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const decl = nodes90(main, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'queryClient')[0] as ts.VariableDeclaration;
    expect(decl.initializer!.getText(main)).toBe('new QueryClient()');
    const qc = compile90('return ' + decl.initializer!.getText(main) + ';', { QueryClient }) as QueryClient;
    const authQc = new QueryClient();
    expect(qc.getDefaultOptions()).toEqual({}); expect(authQc.getDefaultOptions()).toEqual({});
    const dom = memoryDom88(), errors: unknown[] = [], trace: any[] = [], authSeen: any[] = [];
    const forbiddenProxy = vi.fn((...args: any[]): never => { throw Error('Proxy90 fronteira proibida: ' + args.join(' ')); });
    let owner = 17, authResult: any;
    const alternate = trpc.createClient({ links: [() => ({ op }: any) => observable<any>(sink => {
      if (op.type !== 'query' || op.path !== 'auth.me') return forbiddenProxy(op.type, op.path);
      authSeen.push({ path: op.path, type: op.type });
      sink.next({ result: { data: { id: owner } } }); sink.complete();
      return () => undefined;
    })] });
    const untyped = getUntypedClient(alternate);
    function CurrentProbe() {
      const coverage = trpc.parcelas.listCobertura90.useQuery(input, { retry: false, refetchOnWindowFocus: false });
      const session = trpc.contratos.historicoSessao.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
      trace.push({ coverage, session });
      return React.createElement('p', null, coverage.isSuccess && session.isSuccess ? 'Proxy90 ready' : 'Proxy90 pending');
    }
    function AuthProbe() {
      authResult = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnMount: false, refetchOnWindowFocus: true });
      return React.createElement('p', null, authResult.data ? 'auth:' + authResult.data.id : 'auth pending');
    }
    let renderer: ReturnType<typeof createRoot> | undefined;
    try {
      vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document);
      vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
      for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'localStorage', 'sessionStorage', 'navigator', 'crypto'])
        vi.stubGlobal(name, new Proxy(forbiddenProxy, { get: () => forbiddenProxy }));
      renderer = createRoot(dom.container as any, { onUncaughtError: e => { errors.push(e); }, onRecoverableError: e => { errors.push(e); } });
      // Arranjo de main: namespace ATUAL, client criado pelo Proxy e pelas options reais de main.
      await act(async () => { renderer!.render(React.createElement(trpc.Provider, { client: f.client, queryClient: qc },
        React.createElement(QueryClientProvider, { client: qc }, React.createElement(CurrentProbe)))); await drainProxy90(); });
      await act(async () => { await drainProxy90(); });
      expect(dom.container.textContent).toBe('Proxy90 ready');
      expect(trace.at(-1).coverage.data).toEqual(dto90());
      expect(trace.at(-1).session.data).toEqual({ ownerId: 41, sessionScope: SCOPE_A90 });
      expect(qc.getQueryData(coverageKey)).toEqual(dto90());
      expect(qc.getQueryData(sessionKey)).toEqual({ ownerId: 41, sessionScope: SCOPE_A90 });
      expect(f.seen.filter(x => x.path === path90)).toEqual([{ path: path90, method: 'GET', batch: null }]);
      expect(f.seen.every(x => x.method === 'GET')).toBe(true);
      // Client alternativo criado pelo Proxy ATUAL; auth vai aos links originais, não HTTP90.
      await authQc.fetchQuery({ queryKey: authKey, queryFn: () => alternate.auth.me.query() });
      expect(authQc.getQueryCache().find({ queryKey: authKey, exact: true })!.isStaleByTime(0)).toBe(true);
      const renderAuth = (client: any, key: string) => renderer!.render(React.createElement(trpc.Provider, { client, queryClient: authQc },
        React.createElement(QueryClientProvider, { client: authQc }, React.createElement(AuthProbe, { key }))));
      await act(async () => { renderAuth(untyped, 'untyped'); await drainProxy90(); });
      await act(async () => { renderAuth(alternate, 'typed-remount'); await drainProxy90(); });
      expect(dom.container.textContent).toBe('auth:17');
      expect(authSeen).toEqual([{ path: 'auth.me', type: 'query' }]);
      expect(authResult.isFetching).toBe(false); expect(authResult.isSuccess).toBe(true);
      owner = 28;
      await act(async () => { await authResult.refetch(); await drainProxy90(); });
      expect(dom.container.textContent).toBe('auth:28');
      expect(authQc.getQueryData(authKey)).toEqual({ id: 28 });
      expect(authSeen).toEqual([{ path: 'auth.me', type: 'query' }, { path: 'auth.me', type: 'query' }]);
      expect(qc.getDefaultOptions()).toEqual({}); expect(authQc.getDefaultOptions()).toEqual({});
      expect(errors).toEqual([]); expect(forbiddenProxy).not.toHaveBeenCalled();
    } finally {
      try { if (renderer) await act(async () => { renderer!.unmount(); await drainProxy90(); }); }
      finally { qc.clear(); authQc.clear(); vi.unstubAllGlobals(); }
    }
  });
});
