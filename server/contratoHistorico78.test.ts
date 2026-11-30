// @vitest-environment node
/**
 * Fase1/78: contrato RED persistente, exclusivamente leitura.
 * Não importa appRouter/db/ENV nem avalia o monólito. Extrai por AST somente os
 * initializers REAIS de contratos.historico e contratos.historicoSessao e usa
 * router/protectedProcedure/caller tRPC reais. O helper futuro é carregado
 * SOMENTE dentro de testes, por AST/CommonJS com imports runtime allowlisted:
 * sua ausência é um expect RED, nunca um erro de resolução na coleta.
 *
 * API mínima proposta ao helper novo (não implementada por este teste):
 *   lerContratoHistorico78(fonte, ownerId, contratoId) -> Promise<Item78[]>
 * O router produz { ownerId, sessionScope, contratoId, itens } após comparar
 * input/ctx e derivar sessionScope51 ANTES de adquirir a fonte.
 */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRPCError } from '@trpc/server';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { protectedProcedure, router } from './_core/trpc';
import type { TrpcContext } from './_core/context';
import { int32_51, hash51 } from '../shared/obrigacoes51';
import * as parsers51 from '../shared/obrigacoes51';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import { COOKIE_NAME } from '../shared/const';

const mocks = vi.hoisted(() => ({
  getSupabaseClientAsync: vi.fn(), getDb: vi.fn(), resetDb: vi.fn(),
}));
vi.mock('./db', () => mocks);

const ROUTER_FILE = new URL('./routers.ts', import.meta.url);
const HELPER_FILE = new URL('./services/contratoHistoricoLeitura78.ts', import.meta.url);
const RAW = 'RAW78 segredo-fixture SQL SELECT private_table token=NAO_EXIBIR';
const OWNER = 71, CID = 12, TOKEN_A = 'cookie-A-fixture78', TOKEN_B = 'cookie-B-fixture78';
const COLUNAS = 'id,user_id,contrato_id,tipo,descricao,valor_anterior::text,valor_novo::text,created_at';
type Item78 = {
  id: number; tipo: string; descricao: string; valorAnterior: string | null;
  valorNovo: string | null; createdAt: string;
};
type Helper78 = (fonte: unknown, ownerId: number, contratoId: number) => Promise<Item78[]>;
type Endpoint78 = 'historico' | 'historicoSessao';
type Envelope78 = { data?: unknown; error?: unknown; status?: number; statusText?: string };
const proibido = vi.fn((..._args: unknown[]) => { throw new Error('Fronteira78 proibida: rede, DB alternativo ou writer'); });
const helperStub = vi.fn<Helper78>();

function context(owner: unknown = OWNER, token: string | undefined = TOKEN_A): TrpcContext {
  return {
    user: {
      id: owner, openId: 'historico78', name: 'Empresa sintética78', email: 'fixture@example.invalid',
      loginMethod: 'email', role: 'user', sessionVersion: 0, onboardingCompleto: false,
      nomeEmpresa: null, idioma: 'pt-BR', createdAt: new Date(0), updatedAt: new Date(0), lastSignedIn: new Date(0),
    } as TrpcContext['user'],
    req: { headers: token === undefined ? {} : { cookie: `${COOKIE_NAME}=${token}` } } as TrpcContext['req'],
    res: {} as TrpcContext['res'],
  };
}
const scope = (owner = OWNER, token = TOKEN_A) => sessionScope51(owner, `${COOKIE_NAME}=${token}`);
const input78 = (owner = OWNER, token = TOKEN_A, contratoId = CID) => ({ ownerId: owner, sessionScope: scope(owner, token), contratoId });
const parentRow = (owner = OWNER, id = CID) => ({ id, user_id: owner });
function historyRow(extra: Record<string, unknown> = {}) {
  return {
    id: 81, user_id: String(OWNER), contrato_id: CID, tipo: 'tipo_legado_desconhecido',
    descricao: 'Registro legado literal, não confirmação financeira', valor_anterior: null,
    valor_novo: 'referência textual antiga: 1,00 (sem cálculo)', created_at: '2026-01-01T10:00:00+00:00',
    ...extra,
  };
}
function item(row: ReturnType<typeof historyRow>): Item78 {
  return {
    id: row.id as number, tipo: row.tipo as string, descricao: row.descricao as string,
    valorAnterior: row.valor_anterior as string | null, valorNovo: row.valor_novo as string | null,
    createdAt: row.created_at as string,
  };
}
const ok = (data: unknown): Envelope78 => ({ data, error: null, status: 200, statusText: 'OK' });

function ast(url: URL) {
  return ts.createSourceFile(url.pathname, readFileSync(url, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}
function all(root: ts.Node, match: (n: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = [];
  const visit = (node: ts.Node) => { if (match(node)) found.push(node); ts.forEachChild(node, visit); };
  visit(root); return found;
}
function propertyName(node: ts.PropertyName): string | undefined {
  return ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : undefined;
}
function objectProperty(object: ts.ObjectLiteralExpression, name: string) {
  return object.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && propertyName(p.name) === name);
}
function initializerObject(node: ts.Expression): ts.ObjectLiteralExpression {
  expect(ts.isCallExpression(node), 'Composição real deve continuar sendo router({...})').toBe(true);
  const argument = (node as ts.CallExpression).arguments[0];
  expect(argument && ts.isObjectLiteralExpression(argument), 'Objeto literal real do router ausente').toBeTruthy();
  return argument as ts.ObjectLiteralExpression;
}
function endpointAst(name: Endpoint78) {
  const file = ast(ROUTER_FILE);
  const app = all(file, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === 'appRouter')[0] as ts.VariableDeclaration | undefined;
  expect(app?.initializer, 'appRouter real ausente').toBeDefined();
  const contratos = objectProperty(initializerObject(app!.initializer!), 'contratos');
  expect(contratos, 'appRouter real não expõe contratos').toBeDefined();
  let object: ts.ObjectLiteralExpression;
  if (ts.isIdentifier(contratos!.initializer)) {
    const reference = contratos!.initializer.text;
    const declaration = all(file, n => ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === reference)[0] as ts.VariableDeclaration | undefined;
    expect(declaration?.initializer, 'Binding real de contratos ausente').toBeDefined();
    object = initializerObject(declaration!.initializer!);
  } else object = initializerObject(contratos!.initializer);
  const endpoint = objectProperty(object, name);
  expect(endpoint, `RED78: contratos.${name} precisa existir no router real`).toBeDefined();
  return { file, node: endpoint!.initializer };
}

/** Guardas locais: nenhum import dinâmico, ENV ou writer do APP é avaliado. */
function assertReadOnlySource(node: ts.Node) {
  const blocked = all(node, n =>
    n.kind === ts.SyntaxKind.ImportKeyword ||
    (ts.isIdentifier(n) && ['ENV', 'process', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage'].includes(n.text)) ||
    (ts.isPropertyAccessExpression(n) && ['insert', 'update', 'upsert', 'delete', 'rpc', 'mutation', 'mutate', 'mutateAsync', 'getDb', 'resetDb', 'createServer', 'connect', 'request'].includes(n.name.text)) ||
    (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['getDb', 'resetDb', 'registrarHistorico', 'checkSession51', 'capacidade51', 'estado51', 'executar51', 'cotar51', 'bloquearOperacaoFinanceiraNaoAtomica'].includes(n.expression.text)),
  );
  expect(blocked.map(n => n.getText()), 'Histórico78 não pode chamar ENV, rede, writer, capacidade ou financeiro').toEqual([]);
}
function compile(body: string, bindings: Record<string, unknown>) {
  const result = ts.transpileModule(`function __compiled78() {\n${body}\n}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None }, reportDiagnostics: true,
  });
  expect((result.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error), 'Fonte extraída precisa compilar').toEqual([]);
  return new Function(...Object.keys(bindings), `${result.outputText}\nreturn __compiled78();`)(...Object.values(bindings));
}

/** Sem import estático do arquivo futuro; falha de presença ocorre no caso it. */
function realHelperModule(): Record<string, unknown> {
  expect(existsSync(HELPER_FILE), 'RED78: falta server/services/contratoHistoricoLeitura78.ts (ausência não deve quebrar coleta)').toBe(true);
  const file = ast(HELPER_FILE);
  assertReadOnlySource(file);
  const allowed: Record<string, unknown> = {
    '@trpc/server': { TRPCError }, 'zod': { z },
    '../../shared/obrigacoes51': parsers51, '../../shared/obrigacoes51.js': parsers51,
    './obrigacoes51Rpc': { sessionScope51 }, './obrigacoes51Rpc.js': { sessionScope51 },
  };
  for (const declaration of file.statements.filter(ts.isImportDeclaration)) {
    if (declaration.importClause?.isTypeOnly) continue;
    const named = declaration.importClause?.namedBindings;
    if (named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every(e => e.isTypeOnly)) continue;
    const moduleName = (declaration.moduleSpecifier as ts.StringLiteral).text;
    expect(Object.hasOwn(allowed, moduleName), `Helper78 deve ser injetável/puro; import runtime não autorizado: ${moduleName}`).toBe(true);
  }
  const output = ts.transpileModule(file.getFullText(), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true,
  });
  expect((output.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error)).toEqual([]);
  const module = { exports: {} as Record<string, unknown> };
  const requireAllowed = (name: string) => {
    expect(Object.hasOwn(allowed, name), `Require78 proibido: ${name}`).toBe(true);
    return allowed[name];
  };
  new Function('require', 'module', 'exports', output.outputText)(requireAllowed, module, module.exports);
  return module.exports;
}
function realHelper(): Helper78 {
  const exports = realHelperModule();
  expect(exports.lerContratoHistorico78, 'Helper futuro deve exportar lerContratoHistorico78(fonte, ownerId, contratoId)').toBeTypeOf('function');
  return exports.lerContratoHistorico78 as Helper78;
}

function endpoint(name: Endpoint78, mode: 'stub' | 'real' = 'real') {
  const { file, node } = endpointAst(name);
  assertReadOnlySource(node);
  const bindings: Record<string, unknown> = {
    protectedProcedure, router, z, TRPCError, int32_51, hash51, sessionScope51, COOKIE_NAME,
    getSupabaseClientAsync: mocks.getSupabaseClientAsync, getDb: mocks.getDb, resetDb: mocks.resetDb,
    lerContratoHistorico78: mode === 'stub' ? helperStub : undefined,
  };
  // Preserva aliases de imports reais, sem executar imports do monólito.
  for (const declaration of file.statements.filter(ts.isImportDeclaration)) {
    const moduleName = (declaration.moduleSpecifier as ts.StringLiteral).text;
    const named = declaration.importClause?.namedBindings;
    if (!named || !ts.isNamedImports(named)) continue;
    for (const specifier of named.elements) {
      if (specifier.isTypeOnly || declaration.importClause?.isTypeOnly) continue;
      const local = specifier.name.text;
      if (all(node, n => ts.isIdentifier(n) && n.text === local).length === 0) continue;
      const imported = specifier.propertyName?.text ?? local;
      if (/services\/contratoHistoricoLeitura78(?:\.js)?$/.test(moduleName)) {
        if (mode === 'stub' && imported === 'lerContratoHistorico78') bindings[local] = helperStub;
        else bindings[local] = realHelperModule()[imported];
      } else if (/services\/obrigacoes51Rpc(?:\.js)?$/.test(moduleName) && imported === 'sessionScope51') bindings[local] = sessionScope51;
      else if (/shared\/obrigacoes51(?:\.js)?$/.test(moduleName) && ['int32_51', 'hash51'].includes(imported)) bindings[local] = imported === 'int32_51' ? int32_51 : hash51;
      else if (/\/db(?:\.js)?$/.test(moduleName) && imported === 'getSupabaseClientAsync') bindings[local] = mocks.getSupabaseClientAsync;
    }
  }
  const procedure = compile(`return (${node.getText(file)});`, bindings);
  expect(procedure?._def?.type, `contratos.${name} precisa ser query, nunca mutation`).toBe('query');
  return router({ contratos: router({ [name]: procedure }) });
}
function request(input?: unknown, ctx = context(), mode: 'stub' | 'real' = 'real') {
  // Diferencia chamada sem argumentos de input undefined explícito (BAD_REQUEST).
  const actualInput = arguments.length === 0 ? input78() : input;
  const caller = endpoint('historico', mode).createCaller(ctx) as any;
  return caller.contratos.historico(actualInput);
}
function requestSession(input: unknown = undefined, ctx = context()) {
  const caller = endpoint('historicoSessao', 'stub').createCaller(ctx) as any;
  return caller.contratos.historicoSessao(input);
}

/** Thenable apenas para envelopes impossíveis/contraditórios do SDK. Sem fallback default []. */
function fakeSource(history?: unknown, parent?: unknown) {
  const actualHistory = arguments.length === 0 ? ok([]) : history;
  const actualParent = arguments.length < 2 ? ok([parentRow()]) : parent;
  const calls: unknown[][] = [];
  const from = vi.fn((table: string) => {
    calls.push(['from', table]);
    expect(['contratos', 'contrato_historico']).toContain(table);
    const chain: any = {};
    for (const method of ['select', 'eq', 'order', 'limit']) chain[method] = (...args: unknown[]) => { calls.push([table, method, ...args]); return chain; };
    for (const method of ['insert', 'update', 'upsert', 'delete', 'rpc']) chain[method] = proibido;
    chain.then = (resolve: any, reject: any) => {
      const value = table === 'contratos' ? actualParent : actualHistory;
      return (value instanceof Error ? Promise.reject(value) : Promise.resolve(value)).then(resolve, reject);
    };
    return chain;
  });
  return { client: { from, rpc: proibido }, from, calls };
}

type Http78 = { status?: number; body?: unknown; rawBody?: string; reject?: boolean };
const httpOK = (body: unknown): Http78 => ({ status: 200, body });
/** SDK Supabase 2.118 REAL, domínio reservado .invalid, só fetch injetado em memória. */
function memorySource(history: Http78 = httpOK([]), parent: Http78 = httpOK([parentRow()])) {
  const urls: URL[] = [], methods: string[] = [];
  const fetchMemory = vi.fn(async (address: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(address instanceof Request ? address.url : String(address));
    const method = (init?.method ?? (address instanceof Request ? address.method : 'GET')).toUpperCase();
    methods.push(method); urls.push(url);
    if (method !== 'GET' || init?.body != null || (address instanceof Request && address.body !== null)) return proibido(method);
    expect(url.origin).toBe('https://historico78.invalid');
    const table = url.pathname.split('/').at(-1);
    expect(url.pathname).toMatch(/^\/rest\/v1\/(contratos|contrato_historico)$/);
    const reply = table === 'contratos' ? parent : history;
    if (reply.reject) throw new TypeError(RAW);
    return new Response(reply.rawBody ?? JSON.stringify(reply.body), {
      status: reply.status ?? 200, headers: { 'Content-Type': 'application/json' },
    });
  });
  const sdk = createClient('https://historico78.invalid', 'fixture-key78-not-a-secret', {
    db: { retry: false },
    // Evita criar GoTrue/AuthClient, locks, listeners, refresh ou storage.
    accessToken: async () => 'fixture-access-token78-not-a-session',
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchMemory },
  });
  // Bloqueia os métodos escritores ANTES de qualquer execução no SDK.
  const proxies = new WeakMap<object, any>();
  function readOnly<T extends object>(target: T): T {
    if (proxies.has(target)) return proxies.get(target);
    const proxy = new Proxy(target, {
      get(object, key) {
        if (['rpc', 'insert', 'update', 'upsert', 'delete', 'auth', 'storage', 'functions', 'channel', 'schema'].includes(String(key))) return proibido;
        const value = Reflect.get(object, key, object);
        if (typeof value !== 'function') return value;
        if (key === 'then') return value.bind(object);
        return (...args: unknown[]) => {
          const result = value.apply(object, args);
          return result && typeof result === 'object' ? readOnly(result) : result;
        };
      },
    });
    proxies.set(target, proxy); return proxy;
  }
  return { client: readOnly(sdk), fetchMemory, urls, methods };
}
function useSource(source: { client: unknown }) { mocks.getSupabaseClientAsync.mockResolvedValue(source.client); }
async function rejected(run: () => unknown, code: string) {
  let caught: unknown;
  try { await run(); } catch (error) { caught = error; }
  expect(caught, `Esperado ${code}; sucesso (inclusive []) não é recusa`).toBeDefined();
  expect(caught).toMatchObject({ code });
  const error = caught as Error;
  expect(error.message).toBeTypeOf('string');
  expect(error.message.length).toBeGreaterThan(0);
  expect(error.message).not.toMatch(/RAW78|private_table|NAO_EXIBIR|segredo-fixture|SQL SELECT/);
  expect(JSON.stringify(caught)).not.toMatch(/RAW78|private_table|NAO_EXIBIR|segredo-fixture/);
  expect(error.message).not.toMatch(/journal|intenção|rollback|UUID/i);
  return caught;
}
function expectNoSource() {
  expect(mocks.getSupabaseClientAsync).not.toHaveBeenCalled();
  expect(helperStub).not.toHaveBeenCalled();
}
function assertQueries(urls: URL[], owner = OWNER, cid = CID) {
  expect(urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos', '/rest/v1/contrato_historico']);
  const [parent, history] = urls;
  expect(parent.searchParams.get('select')).toBe('id,user_id');
  expect(parent.searchParams.get('id')).toBe(`eq.${cid}`);
  expect(parent.searchParams.get('user_id')).toBe(`eq.${owner}`);
  expect(parent.searchParams.get('limit')).toBe('1');
  expect([...parent.searchParams.keys()].sort()).toEqual(['id', 'limit', 'select', 'user_id']);
  expect(history.searchParams.get('select')).toBe(COLUNAS);
  expect(history.searchParams.get('user_id')).toBe(`eq.${owner}`);
  expect(history.searchParams.get('contrato_id')).toBe(`eq.${cid}`);
  expect(history.searchParams.get('order')).toBe('created_at.desc,id.desc');
  expect(history.searchParams.get('limit')).toBe('100');
  expect([...history.searchParams.keys()].sort()).toEqual(['contrato_id', 'limit', 'order', 'select', 'user_id']);
}

beforeEach(() => {
  proibido.mockClear();
  mocks.getDb.mockReset().mockImplementation(proibido);
  mocks.resetDb.mockReset().mockImplementation(proibido);
  mocks.getSupabaseClientAsync.mockReset();
  helperStub.mockReset().mockResolvedValue([]);
  // SSR real: não inventar window, pois o SDK detectaria ambiente de navegador.
  vi.stubGlobal('window', undefined); vi.stubGlobal('document', undefined);
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, new Proxy(proibido, { get: () => proibido }));
  }
});
afterEach(() => {
  try {
    expect(proibido).not.toHaveBeenCalled();
    expect(mocks.getDb).not.toHaveBeenCalled();
    expect(mocks.resetDb).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); }
});

describe('78 origem real e controles do harness (não substituem a implementação)', () => {
  it('SDK instalado é 2.118.0, não mock de @supabase/supabase-js', () => {
    const require = createRequire(import.meta.url);
    expect(JSON.parse(readFileSync(require.resolve('@supabase/supabase-js/package.json'), 'utf8')).version).toBe('2.118.0');
  });
  it('controle: SDK real transforma GET 200 [] em envelope explícito válido', async () => {
    const source = memorySource();
    const response = await source.client.from('contrato_historico').select(COLUNAS).eq('user_id', OWNER).eq('contrato_id', CID).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100);
    expect(response).toMatchObject({ data: [], error: null, status: 200 });
    expect(source.methods).toEqual(['GET']);
    expect(source.urls[0].searchParams.get('order')).toBe('created_at.desc,id.desc');
  });
  it('ambos endpoints reais são queries protegidas; nenhum handler financeiro é compilado', async () => {
    const ctx = context(); ctx.user = null;
    await rejected(() => request(input78(), ctx, 'stub'), 'UNAUTHORIZED');
    expectNoSource();
    await rejected(() => requestSession(undefined, ctx), 'UNAUTHORIZED');
    expectNoSource();
  });
  it('router real reutiliza sessionScope51 do caminho existente e int32_51/hash51 puros', () => {
    const file = ast(ROUTER_FILE);
    const imports = file.statements.filter(ts.isImportDeclaration);
    function hasImport(module: RegExp, exported: string) {
      return imports.some(d => module.test((d.moduleSpecifier as ts.StringLiteral).text) && d.importClause?.namedBindings && ts.isNamedImports(d.importClause.namedBindings) && d.importClause.namedBindings.elements.some(e => (e.propertyName?.text ?? e.name.text) === exported));
    }
    expect(hasImport(/services\/obrigacoes51Rpc(?:\.js)?$/, 'sessionScope51')).toBe(true);
    expect(hasImport(/shared\/obrigacoes51(?:\.js)?$/, 'int32_51')).toBe(true);
    expect(hasImport(/shared\/obrigacoes51(?:\.js)?$/, 'hash51')).toBe(true);
  });
});

describe('78 sessão fresca e schema real, com somente a leitura-helper stubada', () => {
  it('historicoSessao sem argumentos devolve só owner/escopo real do cookie e zero fonte', async () => {
    await expect(requestSession()).resolves.toEqual({ ownerId: OWNER, sessionScope: scope() });
    expectNoSource();
  });
  it.each([{}, null, { ownerId: OWNER }, { sessionScope: scope() }, { contratoId: CID }, 'cookie-A-fixture78'])('historicoSessao rejeita argumentos %j antes da fonte', async value => {
    await rejected(() => requestSession(value), 'BAD_REQUEST'); expectNoSource();
  });
  it('historicoSessao diferencia mesmo owner com cookie novo e owner novo com mesmo cookie', async () => {
    const a = await requestSession(undefined, context(OWNER, TOKEN_A));
    const b = await requestSession(undefined, context(OWNER, TOKEN_B));
    const c = await requestSession(undefined, context(72, TOKEN_A));
    expect(a).toEqual({ ownerId: OWNER, sessionScope: scope(OWNER, TOKEN_A) });
    expect(b).toEqual({ ownerId: OWNER, sessionScope: scope(OWNER, TOKEN_B) });
    expect(c).toEqual({ ownerId: 72, sessionScope: scope(72, TOKEN_A) });
    expect(a.sessionScope).not.toBe(b.sessionScope); expect(a.sessionScope).not.toBe(c.sessionScope);
    expect(JSON.stringify([a, b, c])).not.toMatch(/cookie-A-fixture78|cookie-B-fixture78/); expectNoSource();
  });
  it('derivação usa o parser real do cookie, inclusive token percent-encoded', async () => {
    const ctx = context(); ctx.req.headers.cookie = `other=value; ${COOKIE_NAME}=token%20sintetico`;
    await expect(requestSession(undefined, ctx)).resolves.toEqual({ ownerId: OWNER, sessionScope: sessionScope51(OWNER, ctx.req.headers.cookie) });
    expectNoSource();
  });
  it.each([undefined, '', 'unrelated=fixture', `${COOKIE_NAME}=`])('cookie ausente/vazio %j recusa ambas queries antes da fonte', async cookie => {
    const ctx = context(); ctx.req.headers.cookie = cookie;
    await rejected(() => request(input78(), ctx, 'stub'), 'UNAUTHORIZED'); expectNoSource();
    await rejected(() => requestSession(undefined, ctx), 'UNAUTHORIZED'); expectNoSource();
  });
  it.each([0, -1, 1.5, 2147483648, '71', null, undefined])('owner do contexto inválido %j não pode criar escopo nem ler', async owner => {
    const ctx = context(); (ctx.user as any).id = owner;
    await rejected(() => request(input78(), ctx, 'stub'), 'UNAUTHORIZED'); expectNoSource();
    await rejected(() => requestSession(undefined, ctx), 'UNAUTHORIZED'); expectNoSource();
  });
  it.each([
    ['empresa A→B', input78(), context(72, TOKEN_A)],
    ['mesma empresa/cookie trocado', input78(), context(OWNER, TOKEN_B)],
    ['owner esperado adulterado', { ...input78(), ownerId: 72 }, context()],
    ['escopo esperado adulterado', { ...input78(), sessionScope: 'a'.repeat(64) }, context()],
  ] as const)('%s retorna CONFLICT ANTES de adquirir fonte/helper', async (_name, input, ctx) => {
    await rejected(() => request(input, ctx, 'stub'), 'CONFLICT'); expectNoSource();
  });
  it.each([
    ['contrato zero', { ...input78(), contratoId: 0 }],
    ['contrato negativo', { ...input78(), contratoId: -1 }],
    ['contrato fracionário', { ...input78(), contratoId: 1.5 }],
    ['contrato acima int32', { ...input78(), contratoId: 2147483648 }],
    ['contrato string', { ...input78(), contratoId: '12' }],
    ['contrato NaN', { ...input78(), contratoId: NaN }],
    ['contrato Infinity', { ...input78(), contratoId: Infinity }],
    ['owner zero', { ...input78(), ownerId: 0 }],
    ['owner negativo', { ...input78(), ownerId: -1 }],
    ['owner fracionário', { ...input78(), ownerId: 71.5 }],
    ['owner acima int32', { ...input78(), ownerId: 2147483648 }],
    ['owner string', { ...input78(), ownerId: '71' }],
    ['scope curto', { ...input78(), sessionScope: 'a'.repeat(63) }],
    ['scope longo', { ...input78(), sessionScope: 'a'.repeat(65) }],
    ['scope uppercase', { ...input78(), sessionScope: 'A'.repeat(64) }],
    ['scope não hex', { ...input78(), sessionScope: 'g'.repeat(64) }],
    ['scope null', { ...input78(), sessionScope: null }],
    ['falta owner', { contratoId: CID, sessionScope: scope() }],
    ['falta scope', { contratoId: CID, ownerId: OWNER }],
    ['input legado incompleto', { contratoId: CID }],
    ['falta contrato', { ownerId: OWNER, sessionScope: scope() }],
    ['campo extra tenant', { ...input78(), user_id: 72 }],
    ['campo extra writer', { ...input78(), executar: true }],
    ['campo extra irrelevante', { ...input78(), ignored: 'não remover silenciosamente' }],
    ['input null', null], ['input undefined', undefined], ['input array', [input78()]],
  ])('schema REAL estrito rejeita %s antes da fonte', async (_name, input) => {
    await rejected(() => request(input, context(), 'stub'), 'BAD_REQUEST'); expectNoSource();
  });
  it.each([1, 2147483647])('limite válido int32 %s usa identidade do ctx e delega só leitura', async id => {
    const source = fakeSource(ok([]), ok([parentRow(id, id)])); useSource(source);
    const ctx = context(id), input = input78(id, TOKEN_A, id);
    await expect(request(input, ctx, 'stub')).resolves.toEqual({ ownerId: id, sessionScope: scope(id), contratoId: id, itens: [] });
    expect(mocks.getSupabaseClientAsync).toHaveBeenCalledOnce();
    expect(helperStub).toHaveBeenCalledOnce();
    expect(helperStub).toHaveBeenCalledWith(source.client, id, id);
    expect(source.from).not.toHaveBeenCalled();
  });
  it('resposta encapsula itens do helper e não expõe source/user_id/token', async () => {
    const source = fakeSource(); useSource(source); const normalized = [item(historyRow())];
    helperStub.mockResolvedValue(normalized);
    await expect(request(input78(), context(), 'stub')).resolves.toEqual({ ownerId: OWNER, sessionScope: scope(), contratoId: CID, itens: normalized });
    expect(helperStub).toHaveBeenCalledOnce();
    expect(helperStub).toHaveBeenCalledWith(source.client, OWNER, CID);
  });
});

describe('78 regressões inequívocas no endpoint REAL: falha nunca é []', () => {
  it('sb null não simula histórico vazio', async () => {
    mocks.getSupabaseClientAsync.mockResolvedValue(null);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
  it('falha ao adquirir fonte é sanitizada', async () => {
    mocks.getSupabaseClientAsync.mockRejectedValue(new Error(RAW));
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
  it('throw síncrono do getter de fonte é sanitizado', async () => {
    mocks.getSupabaseClientAsync.mockImplementation(() => { throw new Error(RAW); });
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
  it('fonte sem método from não pode ser sucesso vazio', async () => {
    mocks.getSupabaseClientAsync.mockResolvedValue({});
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
  it('throw síncrono em from é sanitizado, sem expor erro bruto', async () => {
    mocks.getSupabaseClientAsync.mockResolvedValue({ from: () => { throw new Error(RAW); } });
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
  it.each([
    ['envelope ausente', undefined], ['envelope null', null],
    ['data ausente', { error: null, status: 200 }], ['data null', ok(null)],
    ['data objeto', ok({ id: 81 })], ['data string', ok('[]')],
    ['error PostgREST', { data: null, error: { code: 'PGRST999', message: RAW, details: RAW }, status: 500 }],
    ['error junto com array vazio', { data: [], error: { message: RAW }, status: 403 }],
    ['error junto com linha', { data: [historyRow()], error: { message: RAW }, status: 500 }],
    ['status403 mesmo sem error', { data: [], error: null, status: 403 }],
    ['status500 mesmo sem error', { data: [], error: null, status: 500 }],
    ['reject da consulta', new Error(RAW)],
  ])('histórico com %s retorna erro controlado, nunca []', async (_name, envelope) => {
    const configured = fakeSource(envelope);
    useSource(configured);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
  });
});

const httpFailures: [string, Http78][] = [
  ['HTTP401', { status: 401, body: { code: '42501', message: RAW, details: RAW, hint: RAW } }],
  ['HTTP403', { status: 403, body: { code: '42501', message: RAW } }],
  ['HTTP500', { status: 500, body: { code: 'XX000', message: RAW } }],
  ['PostgREST indisponível', { status: 400, body: { code: 'PGRST202', message: RAW } }],
  ['body null', httpOK(null)], ['body não-array', httpOK({ id: 81 })],
  ['body string', httpOK('[]')], ['JSON inválido', { rawBody: RAW }],
  ['reject fetch', { reject: true }],
];
describe('78 Supabase SDK real + fetchMemory: prova-pai antes do histórico', () => {
  it.each(httpFailures)('falha na prova-pai %s não consulta histórico nem retorna vazio', async (_name, reply) => {
    const source = memorySource(httpOK([]), reply); useSource(source);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
    expect(source.urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos']);
    expect(source.methods).toEqual(['GET']);
  });
  it('contrato próprio ausente é NOT_FOUND e não consulta histórico', async () => {
    const source = memorySource(httpOK([historyRow()]), httpOK([])); useSource(source);
    await rejected(() => request(), 'NOT_FOUND');
    expect(source.urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos']);
    expect(source.urls[0].searchParams.get('id')).toBe('eq.12');
    expect(source.urls[0].searchParams.get('user_id')).toBe('eq.71');
    expect(source.urls[0].searchParams.get('limit')).toBe('1');
  });
  it.each([
    ['owner alheio', parentRow(72)], ['contrato diferente', parentRow(OWNER, 13)],
  ])('contradição-pai %s é PRECONDITION_FAILED sem leitura posterior', async (_name, parent) => {
    const source = memorySource(httpOK([]), httpOK([parent])); useSource(source);
    await rejected(() => request(), 'PRECONDITION_FAILED');
    expect(source.urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos']);
  });
  it.each([
    ['id null', [{ id: null, user_id: OWNER }]], ['owner ausente', [{ id: CID }]],
    ['id string', [{ id: '12', user_id: OWNER }]], ['id fora int32', [{ id: 2147483648, user_id: OWNER }]],
    ['mais de um pai', [parentRow(), parentRow()]], ['linha null', [null]],
  ])('envelope-pai inválido %s é erro de leitura sanitizado', async (_name, parents) => {
    const source = memorySource(httpOK([]), httpOK(parents)); useSource(source);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
    expect(source.urls.map(url => url.pathname)).toEqual(['/rest/v1/contratos']);
  });
  it.each(httpFailures)('falha no histórico %s é erro após pai válido, sem fallback', async (_name, reply) => {
    const source = memorySource(reply); useSource(source);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
    assertQueries(source.urls); expect(source.methods).toEqual(['GET', 'GET']);
  });
  it('somente array vazio real com pai próprio permite itens:[] e envelope de escopo', async () => {
    const source = memorySource(); useSource(source);
    await expect(request()).resolves.toEqual({ ownerId: OWNER, sessionScope: scope(), contratoId: CID, itens: [] });
    assertQueries(source.urls); expect(source.methods).toEqual(['GET', 'GET']);
  });
  it('preserva textos legados/nulos/tipo desconhecido, sem recalcular ou inventar itens', async () => {
    const rows = [historyRow(), historyRow({ id: 80, valor_anterior: '', valor_novo: null, descricao: '' })];
    const source = memorySource(httpOK(rows)); useSource(source);
    await expect(request()).resolves.toEqual({ ownerId: OWNER, sessionScope: scope(), contratoId: CID, itens: rows.map(item) });
    assertQueries(source.urls);
  });
  it('até 100 itens íntegros mantêm ordem da fonte e projeção exata, sem paginação/backfill', async () => {
    const rows = Array.from({ length: 100 }, (_, index) => historyRow({ id: 100 - index }));
    const source = memorySource(httpOK(rows)); useSource(source);
    await expect(request()).resolves.toEqual({ ownerId: OWNER, sessionScope: scope(), contratoId: CID, itens: rows.map(item) });
    assertQueries(source.urls); expect(source.fetchMemory).toHaveBeenCalledTimes(2);
  });
  it('empresa B com mesmo contrato só recebe identidade/filtros atuais, nunca owner A', async () => {
    const rows = [historyRow({ user_id: '72' })];
    const source = memorySource(httpOK(rows), httpOK([parentRow(72)])); useSource(source);
    await expect(request(input78(72), context(72))).resolves.toEqual({ ownerId: 72, sessionScope: scope(72), contratoId: CID, itens: rows.map(item) });
    assertQueries(source.urls, 72); expect(source.urls.every(url => url.searchParams.get('user_id') !== 'eq.71')).toBe(true);
  });
  it('cookie trocado é recusado antes até do fetch de memória real', async () => {
    const source = memorySource(); useSource(source);
    await rejected(() => request(input78(), context(OWNER, TOKEN_B)), 'CONFLICT');
    expectNoSource(); expect(source.fetchMemory).not.toHaveBeenCalled();
  });
});

const invalidRows: [string, unknown[]][] = [
  ['linha null', [null]], ['linha primitiva', ['texto']],
  ['id zero', [historyRow({ id: 0 })]], ['id negativo', [historyRow({ id: -1 })]],
  ['id fracionário', [historyRow({ id: 1.5 })]], ['id acima int32', [historyRow({ id: 2147483648 })]],
  ['id string', [historyRow({ id: '81' })]], ['id ausente', [historyRow({ id: undefined })]],
  ['owner cruzado', [historyRow({ user_id: 72 })]], ['owner null', [historyRow({ user_id: null })]],
  ['owner textual não canônico', [historyRow({ user_id: '071' })]], ['owner ausente', [historyRow({ user_id: undefined })]],
  ['contrato cruzado', [historyRow({ contrato_id: 13 })]], ['contrato null', [historyRow({ contrato_id: null })]],
  ['contrato string', [historyRow({ contrato_id: '12' })]], ['contrato ausente', [historyRow({ contrato_id: undefined })]],
  ['IDs duplicados', [historyRow(), historyRow()]],
  ['lote misto válido+alheio (não filtrar silenciosamente)', [historyRow(), historyRow({ id: 82, user_id: 72 })]],
  ['tipo null', [historyRow({ tipo: null })]], ['tipo número', [historyRow({ tipo: 1 })]],
  ['tipo ausente', [historyRow({ tipo: undefined })]], ['descricao null', [historyRow({ descricao: null })]],
  ['descricao objeto', [historyRow({ descricao: { text: 'fixture' } })]], ['descricao ausente', [historyRow({ descricao: undefined })]],
  ['valor anterior número', [historyRow({ valor_anterior: 1 })]], ['valor anterior ausente', [historyRow({ valor_anterior: undefined })]],
  ['valor novo array', [historyRow({ valor_novo: [] })]], ['valor novo ausente', [historyRow({ valor_novo: undefined })]],
  ['created_at null', [historyRow({ created_at: null })]], ['created_at número', [historyRow({ created_at: 1 })]],
  ['created_at ausente', [historyRow({ created_at: undefined })]],
  ['mais que 100 (não truncar resposta inválida)', Array.from({ length: 101 }, (_, index) => historyRow({ id: index + 1 }))],
];
describe('78 validação de TODAS as linhas devolvidas pelo SDK real', () => {
  it.each(invalidRows)('%s é INTERNAL_SERVER_ERROR sanitizado; não devolve parcial/vazio', async (_name, rows) => {
    const source = memorySource(httpOK(rows)); useSource(source);
    await rejected(() => request(), 'INTERNAL_SERVER_ERROR');
    assertQueries(source.urls); expect(source.methods).toEqual(['GET', 'GET']);
  });
});

describe('78 helper futuro real lazy: ausência é assertion RED, não falha de coleta', () => {
  it('expõe leitor injetável puro no arquivo proposto', () => { expect(realHelper()).toBeTypeOf('function'); });
  it('helper null não fabrica vazio', async () => {
    const read = realHelper(); await rejected(() => read(null, OWNER, CID), 'INTERNAL_SERVER_ERROR');
  });
  it.each([0, -1, 1.5, 2147483648, '12', null, undefined])('helper rejeita contrato inválido %j antes de from', async id => {
    const read = realHelper(), source = fakeSource();
    await expect(read(source.client, OWNER, id as number)).rejects.toBeDefined();
    expect(source.from).not.toHaveBeenCalled();
  });
  it.each([0, -1, 1.5, 2147483648, '71', null, undefined])('helper rejeita owner inválido %j antes de from', async id => {
    const read = realHelper(), source = fakeSource();
    await expect(read(source.client, id as number, CID)).rejects.toBeDefined();
    expect(source.from).not.toHaveBeenCalled();
  });
  it('helper lê exatamente duas fontes próprias e devolve somente itens normalizados', async () => {
    const read = realHelper(), row = historyRow(), source = memorySource(httpOK([row]));
    await expect(read(source.client, OWNER, CID)).resolves.toEqual([item(row)]);
    assertQueries(source.urls); expect(source.methods).toEqual(['GET', 'GET']);
    expect(mocks.getSupabaseClientAsync).not.toHaveBeenCalled();
  });
  it.each([
    ['envelope undefined', undefined], ['envelope null', null],
    ['data ausente', { error: null, status: 200 }],
    ['HTTP500 sem error', { data: [parentRow()], error: null, status: 500 }],
    ['reject da prova-pai', new Error(RAW)],
  ])('helper trata pai com %s como erro, não NOT_FOUND ou vazio', async (_name, envelope) => {
    const read = realHelper(), source = fakeSource(ok([]), envelope);
    await rejected(() => read(source.client, OWNER, CID), 'INTERNAL_SERVER_ERROR');
    expect(source.calls.filter(call => call[0] === 'from')).toEqual([['from', 'contratos']]);
  });
  it('helper não mascara error no pai junto a data válida', async () => {
    const read = realHelper(), source = fakeSource(ok([]), { data: [parentRow()], error: { message: RAW }, status: 500 });
    await rejected(() => read(source.client, OWNER, CID), 'INTERNAL_SERVER_ERROR');
    expect(source.calls.filter(call => call[0] === 'from')).toEqual([['from', 'contratos']]);
  });
  it('helper não filtra owner impróprio de lote misto nem expõe texto bruto', async () => {
    const read = realHelper(), source = memorySource(httpOK([historyRow(), historyRow({ id: 82, user_id: 72, descricao: RAW })]));
    await rejected(() => read(source.client, OWNER, CID), 'INTERNAL_SERVER_ERROR'); assertQueries(source.urls);
  });
});
