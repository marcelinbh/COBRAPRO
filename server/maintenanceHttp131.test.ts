import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express, { type Express, type RequestHandler } from 'express';
import compression from 'compression';
import { createServer, request, type Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHmac, createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import ts from 'typescript';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { TRPCError } from '@trpc/server';
import { maintenanceHttp131, MAINTENANCE_HTTP_ERROR131, getDrainMetrics131 } from './services/maintenanceHttp131';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131 } from '../shared/dataGeneration131';
import { router, protectedProcedure, publicProcedure } from './_core/trpc';
import { registerAutocadastro122Http } from './autocadastro122Http';
import { registerOAuthRoutes } from './_core/oauth';
import { registerAuthRoutes } from './authRoutes';
import { registerWebhookRoutes } from './webhookRoutes';
import { registerKiwifyWebhookRoutes } from './kiwifyWebhook';
import { registerNotificacoesScheduledRoutes } from './notificacoesScheduledRoutes';
import { registerDespesasRecorrenciaScheduledRoutes } from './despesasRecorrenciaScheduledRoutes';
import { registerBlackListPhotoRoutes } from './blacklistPhotoRoutes';
import { cabecalhosSeguranca } from './securityHeaders';
import { LIMITE_CORPO_PADRAO, LIMITE_CORPO_UPLOAD, LIMITE_FORMULARIO } from './requestLimits';

const h = vi.hoisted(() => ({
  get: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), is: vi.fn(), limit: vi.fn(), rpc: vi.fn(),
  sdk: vi.fn(), sign: vi.fn(), email: vi.fn(), storage: vi.fn(), db: vi.fn(), login: vi.fn(),
  kiwify: vi.fn(), queue: vi.fn(), worker: vi.fn(), recurring: vi.fn(), cronSecret: vi.fn(), github: vi.fn(),
  entitlement: vi.fn(), download: vi.fn(), next: vi.fn(), parser: vi.fn(), compression: vi.fn(), handler: vi.fn(),
}));
vi.mock('./db', () => ({ getSupabaseClientAsync: h.get, getDb: h.db, upsertUser: vi.fn() }));
vi.mock('./_core/sdk', () => ({ sdk: { authenticateRequest: h.sdk, signSession: h.sign } }));
vi.mock('./_core/env', () => ({ ENV: { evolutionWebhookToken: 'synthetic-evolution-only', evolutionWebhookAllowLegacyQuery: false, enableSessionRevocation: false } }));
vi.mock('./_core/email', () => ({ enviarEmail: h.email }));
vi.mock('./storage', () => ({ storagePut: h.storage }));
vi.mock('./loginLogger', () => ({ registrarLoginLog: h.login }));
vi.mock('./services/kiwifySubscriptionRuntime', () => ({ processVerifiedKiwifySubscription: h.kiwify }));
vi.mock('./services/notificacoesAutomaticas', () => ({ enfileirarLembretesAutomaticos: h.queue, enfileirarMensagemWhatsApp: h.queue, processarFilaWhatsApp: h.worker }));
vi.mock('./routers/relatorioDiario', () => ({ gerarMensagemRelatorio: vi.fn() }));
vi.mock('./services/despesasRecorrencia68', () => ({ fonte68: h.recurring, gerar68: h.recurring }));
vi.mock('./services/cronAuth', () => ({ possuiSegredoDeAutomacaoValido: h.cronSecret, possuiTokenGithubActionsValido: h.github }));
vi.mock('./services/blacklistEntitlement', () => ({ requireBlacklistEnabled: vi.fn(), requireBlacklistEntitlement: h.entitlement }));
vi.mock('./services/blacklistPrivateStorage', () => ({ validatedBlacklistPhotoKey: vi.fn(), downloadPrivateBlacklistPhoto: h.download }));

const chain = { select: h.select, eq: h.eq, is: h.is, limit: h.limit };
function state(generation = 0, maintenance = false) {
  h.get.mockResolvedValue({ from: h.from, rpc: h.rpc }); h.from.mockReturnValue(chain);
  for (const fn of [h.select, h.eq, h.is]) fn.mockReturnValue(chain);
  h.limit.mockResolvedValue({ data: [{ valor: JSON.stringify({ generation, maintenance }) }], error: null });
}
const source = readFileSync(new URL('./_core/index.ts', import.meta.url), 'utf8');
const fixtureRouter = router({
  financial: protectedProcedure.mutation(({ ctx }) => { h.handler(); return { owner: ctx.user!.id }; }),
  publicRead: publicProcedure.query(() => { h.handler(); return { ok: true }; }),
});

/** Execute the real index registration statements, not a reordered test app.
 * Only startup/listening and Vite/SPA are excluded; all HTTP register functions
 * are real. tRPC business router/context are local fixtures using real guards.
 */
function registeredApp(gated = true): Express {
  const ast = ts.createSourceFile('index.ts', source, ts.ScriptTarget.Latest, true);
  const start = ast.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'startServer') as ts.FunctionDeclaration;
  const end = start.body!.statements.findIndex(s => ts.isIfStatement(s) && s.expression.getText(ast).includes('NODE_ENV'));
  expect(end).toBeGreaterThan(0);
  const statements = start.body!.statements.slice(0, end).map(s => s.getText(ast)).join('\n');
  expect(statements.match(/app\.use\(maintenanceHttp131\)/g)).toHaveLength(1);
  expect(statements.indexOf('app.use(maintenanceHttp131)')).toBeLessThan(statements.indexOf('registerAutocadastro122Http(app)'));
  expect(statements.indexOf('app.use(maintenanceHttp131)')).toBeLessThan(statements.indexOf('compression()'));
  expect(statements.indexOf('app.use(maintenanceHttp131)')).toBeLessThan(statements.indexOf('express.json('));
  const instrumentedExpress = Object.assign(() => express(), express, {
    json: (options: Parameters<typeof express.json>[0]) => {
      const parser = express.json(options);
      return ((req, res, next) => { h.parser(); parser(req, res, next); }) as RequestHandler;
    },
  });
  const gate: RequestHandler = (req, res, next) => {
    const proceed = () => { h.next(); next(); };
    if (gated) void maintenanceHttp131(req, res, proceed); else proceed();
  };
  const dependencies = {
    express: instrumentedExpress, createServer, maintenanceHttp131: gate,
    getDrainMetrics131,
    compression: () => { const layer = compression(); return ((req, res, next) => { h.compression(); layer(req, res, next); }) as RequestHandler; },
    registerAutocadastro122Http, registerOAuthRoutes, registerAuthRoutes, registerWebhookRoutes, registerKiwifyWebhookRoutes,
    registerBlackListPhotoRoutes, registerNotificacoesScheduledRoutes, registerDespesasRecorrenciaScheduledRoutes,
    cabecalhosSeguranca, LIMITE_CORPO_PADRAO, LIMITE_CORPO_UPLOAD, LIMITE_FORMULARIO,
    possuiSegredoDeAutomacaoValido: h.cronSecret, possuiTokenGithubActionsValido: h.github,
    sdk: { authenticateRequest: h.sdk }, createExpressMiddleware, appRouter: fixtureRouter,
    createContext: ({ req, res }: { req: express.Request; res: express.Response }) => ({ req, res, user: req.headers.cookie === 'synthetic-session' ? { id: 7, role: 'user' } : null }),
  };
  const code = ts.transpileModule(statements + '\nreturn app;', { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  const app = new Function(...Object.keys(dependencies), code)(...Object.values(dependencies)) as Express;
  app.use((_req, res) => res.status(404).send('static-original-fixture'));
  return app;
}
const servers: Server[] = [];
async function listen(app = registeredApp()): Promise<number> {
  const server = createServer(app); servers.push(server);
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return (server.address() as { port: number }).port;
}
async function http(port: number, path: string, method = 'POST', body = '{}', headers: Record<string, string> = {}) {
  return new Promise<{ status: number; body: string; headers: import('node:http').IncomingHttpHeaders }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers: { 'content-type': 'application/json', ...headers } }, res => {
      let data = ''; res.setEncoding('utf8'); res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolve({ status: res.statusCode!, body: data, headers: res.headers }));
    });
    req.setTimeout(5000, () => req.destroy(Error('local HTTP fixture timeout')));
    req.once('error', reject); req.end(method === 'HEAD' || method === 'GET' ? undefined : body);
  });
}
function blocked(out: Awaited<ReturnType<typeof http>>, head = false) {
  expect(out.status).toBe(503); expect(out.headers['retry-after']).toBe('30'); expect(out.headers['cache-control']).toBe('no-store');
  expect(out.body).toBe(head ? '' : JSON.stringify({ error: MAINTENANCE_HTTP_ERROR131 }));
  expect(out.body).not.toMatch(/synthetic|credential|password|token|stack|provider/i);
}
function noSideEffects() {
  for (const fn of [h.rpc, h.sdk, h.sign, h.email, h.storage, h.db, h.login, h.kiwify, h.queue, h.worker, h.recurring, h.cronSecret, h.github, h.entitlement, h.download, h.handler]) expect(fn).not.toHaveBeenCalled();
}
beforeEach(() => {
  vi.resetAllMocks(); state(); h.db.mockResolvedValue(null);
  h.sdk.mockRejectedValue(Error('Invalid session cookie')); h.cronSecret.mockReturnValue(false); h.github.mockResolvedValue(false);
  h.rpc.mockResolvedValue({ data: { permitido: true }, error: null });
  vi.stubEnv('KIWIFY_WEBHOOK_TOKEN', 'synthetic-kiwify-only'); vi.stubEnv('ENABLE_KIWIFY_SUBSCRIPTIONS', 'true');
  vi.stubEnv('ENABLE_LEGACY_MANUS_OAUTH', 'false');
});
afterEach(async () => {
  await Promise.all(servers.splice(0).map(server => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))));
  vi.unstubAllEnvs();
});

const externalRoutes: [string, string][] = [
  ['POST', '/api/autocadastro122/contexto'], ['POST', '/api/autocadastro122/submeter'], ['GET', '/api/autocadastro122/form'],
  ['POST', '/api/auth/login'], ['POST', '/api/auth/register'], ['POST', '/api/auth/forgot-password'], ['POST', '/api/auth/reset-password'],
  ['POST', '/api/upload'], ['POST', '/api/webhook/evolution'], ['GET', '/api/webhook/evolution'],
  ['POST', '/api/webhook/kiwify'], ['GET', '/api/webhook/kiwify'], ['GET', '/api/oauth/callback'], ['GET', '/api/blacklist/photos/1'],
  ['POST', '/api/scheduled/notificacoes'], ['POST', '/api/scheduled/notificacoes/health'], ['POST', '/api/scheduled/despesas-recorrentes'],
  ['POST', '/api/scheduled/atualizar-parcelas'], ['POST', '/api/scheduled/supabase-keepalive'],
  ['POST', '/api/trpc/financial'], ['GET', '/api/trpc/publicRead'], ['POST', '/api/unknown'], ['GET', '/api'],
];
describe('HTTP131 early real Express ingress', () => {
  it.each(externalRoutes)('maintenance fences %s %s before parsers/auth/providers', async (method, path) => {
    state(1, true); blocked(await http(await listen(), path, method, '{broken-json', { cookie: 'synthetic-session', 'x-cobrapro-webhook-token': 'synthetic-evolution-only' }));
    expect(h.get).toHaveBeenCalledTimes(1); expect(h.next).not.toHaveBeenCalled(); expect(h.parser).not.toHaveBeenCalled(); expect(h.compression).not.toHaveBeenCalled(); noSideEffects();
    expect(h.from).toHaveBeenCalledWith('configuracoes'); expect(h.select).toHaveBeenCalledWith('valor');
    expect(h.eq).toHaveBeenCalledWith('chave', DATA_GENERATION_KEY131); expect(h.is).toHaveBeenCalledWith('user_id', null); expect(h.limit).toHaveBeenCalledWith(2);
  });
  it.each(['GET', 'HEAD'])('exact health %s remains original liveness and never reads failed state', async method => {
    h.get.mockRejectedValue(Error('synthetic-provider-secret')); const out = await http(await listen(), '/api/health', method);
    expect(out.status).toBe(200);
    if (method === 'HEAD') expect(out.body).toBe('');
    else expect(JSON.parse(out.body)).toEqual({ ok: true, service: 'cobrapro', drain131: getDrainMetrics131() });
    expect(out.headers['cache-control']).toBe('no-store'); expect(h.get).not.toHaveBeenCalled(); expect(h.next).toHaveBeenCalledTimes(1); noSideEffects();
  });
  it.each(['/dashboard', '/assets/main.js', '/', '/apiary', '/autocadastro'])('non-API %s keeps original response without reading state', async path => {
    h.get.mockRejectedValue(Error('synthetic-provider-secret')); const port = await listen(), control = await listen(registeredApp(false));
    const out = await http(port, path, 'GET'), original = await http(control, path, 'GET');
    expect(out.status).toBe(original.status); expect(out.body).toBe(original.body); expect(h.get).not.toHaveBeenCalled(); expect(h.next).toHaveBeenCalledTimes(2); noSideEffects();
  });
  it.each([
    ['provider throws', null, () => h.get.mockRejectedValue(Error('synthetic-provider-secret'))],
    ['provider absent', null, () => h.get.mockResolvedValue(null)],
    ['reserved row absent', [], null], ['reserved data absent', null, null],
    ['duplicate reserved row', [{ valor: { generation: 0, maintenance: false } }, { valor: { generation: 0, maintenance: false } }], null],
    ['invalid JSON', [{ valor: '{broken' }], null], ['invalid maintenance', [{ valor: { generation: 0, maintenance: 'false' } }], null],
    ['extra key', [{ valor: { generation: 0, maintenance: false, secret: 'synthetic' } }], null],
    ['invalid generation', [{ valor: { generation: -1, maintenance: false } }], null],
  ] as const)('%s fails closed with safe fixed response and no handler', async (_name, data, setup) => {
    if (setup) setup(); else h.limit.mockResolvedValue({ data, error: null });
    blocked(await http(await listen(), '/api/upload')); expect(h.next).not.toHaveBeenCalled(); expect(h.parser).not.toHaveBeenCalled(); noSideEffects();
  });
  it('reserved query error is not absence or bootstrap fallback', async () => {
    h.limit.mockResolvedValue({ data: [{ valor: { generation: 0, maintenance: false } }], error: { message: 'synthetic-provider-secret' } });
    blocked(await http(await listen(), '/api/auth/register')); noSideEffects();
  });
  it('reads afresh across open, maintenance, unavailable and reopened requests', async () => {
    const port = await listen(); expect((await http(port, '/api/unknown')).status).toBe(404);
    state(0, true); blocked(await http(port, '/api/unknown'));
    h.get.mockRejectedValueOnce(Error('synthetic-provider-secret')); blocked(await http(port, '/api/unknown'));
    state(1, false); expect((await http(port, '/api/unknown')).status).toBe(404);
    expect(h.get).toHaveBeenCalledTimes(4); expect(h.next).toHaveBeenCalledTimes(2); noSideEffects();
  });
});

describe.each([0, 1])('HTTP131 open generation %i, no external generation header', generation => {
  it('passes next once and preserves JSON parsing/origin/auth and scheduled guards', async () => {
    state(generation); const port = await listen();
    expect((await http(port, '/api/auth/login')).status).toBe(400);
    expect((await http(port, '/api/auth/register', 'POST', '{}', { origin: 'https://synthetic.example.invalid' })).status).toBe(403);
    expect((await http(port, '/api/upload')).status).toBe(401); expect(h.sdk).toHaveBeenCalledTimes(1);
    expect((await http(port, '/api/scheduled/despesas-recorrentes')).status).toBe(403);
    expect((await http(port, '/api/scheduled/notificacoes')).status).toBe(403);
    expect(h.get).toHaveBeenCalledTimes(5); expect(h.next).toHaveBeenCalledTimes(5); expect(h.storage).not.toHaveBeenCalled(); expect(h.recurring).not.toHaveBeenCalled(); expect(h.queue).not.toHaveBeenCalled();
  });
  it('autocadastro original guard consumes its own RPC before rejecting malformed JSON', async () => {
    state(generation); const out = await http(await listen(), '/api/autocadastro122/contexto', 'POST', '{broken');
    expect(out.status).toBe(400); expect(out.body).toBe('{"error":"AUTOCADASTRO_INDISPONIVEL"}');
    expect(h.get).toHaveBeenCalledTimes(2); expect(h.rpc).toHaveBeenCalledWith('rpc_ingresso_autocadastro122', {}); expect(h.next).toHaveBeenCalledTimes(1);
    expect(h.compression).not.toHaveBeenCalled();
  });
  it('keeps Evolution token validation and Kiwify raw-byte HMAC unchanged', async () => {
    state(generation); const port = await listen();
    expect((await http(port, '/api/webhook/evolution')).status).toBe(401);
    expect((await http(port, '/api/webhook/evolution', 'POST', '{}', { 'x-cobrapro-webhook-token': 'synthetic-evolution-only' })).status).toBe(202);
    const body = '{ "synthetic": true }'; const signature = createHmac('sha1', 'synthetic-kiwify-only').update(body).digest('hex');
    h.kiwify.mockResolvedValue({ outcome: 'consumed', invitation: 'accepted' });
    expect((await http(port, '/api/webhook/kiwify?signature=' + signature, 'POST', body)).status).toBe(200);
    expect(h.kiwify).toHaveBeenCalledWith(Buffer.from(body));
    expect((await http(port, '/api/webhook/kiwify?signature=' + signature, 'POST', JSON.stringify(JSON.parse(body)))).status).toBe(401);
    expect(h.kiwify).toHaveBeenCalledTimes(1); expect(h.get).toHaveBeenCalledTimes(4); expect(h.next).toHaveBeenCalledTimes(4);
  });
  it('retains the second protected tRPC read and original authentication/version guard', async () => {
    state(generation); const port = await listen();
    const out = await http(port, '/api/trpc/financial', 'POST', '{}', { cookie: 'synthetic-session', [DATA_GENERATION_HEADER131]: String(generation) });
    expect(out.status).toBe(200); expect(h.handler).toHaveBeenCalledTimes(1); expect(h.get).toHaveBeenCalledTimes(2); expect(h.next).toHaveBeenCalledTimes(1);
    h.handler.mockClear(); h.get.mockClear();
    expect((await http(port, '/api/trpc/financial', 'POST', '{}', { cookie: 'synthetic-session' })).status).toBe(412);
    expect(h.handler).not.toHaveBeenCalled(); expect(h.get).toHaveBeenCalledTimes(2);
    h.get.mockClear(); expect((await http(port, '/api/trpc/financial')).status).toBe(401); expect(h.get).toHaveBeenCalledTimes(1);
  });
});

describe('HTTP131 raw paths, Express matching and forwarding cannot bypass', () => {
  it.each([
    ['POST', '/API/UPLOAD/'], ['POST', '/Api/Auth/Login'], ['POST', '/api/upload/'], ['GET', '/api/health/'],
    ['GET', '/API/HEALTH'], ['POST', '/api/health'], ['HEAD', '/api/health/'], ['GET', '/api/health/extra'],
    ['POST', '/api/unknown%2fpath'], ['POST', '/api/autocadastro122/contexto/'], ['POST', '/api//upload'],
    ['POST', '/api/%75pload'], ['POST', '/api/upload%2f..'], ['POST', '/api/upload?to=/api/health'],
    ['POST', 'http://synthetic.invalid/api/upload'],
  ])('%s raw path %s is fenced, including normal case/trailing route matches', async (method, path) => {
    state(1, true); blocked(await http(await listen(), path, method, '{}', { 'x-original-url': '/api/health', 'x-forwarded-uri': '/api/health' }), method === 'HEAD');
    expect(h.next).not.toHaveBeenCalled(); expect(h.parser).not.toHaveBeenCalled(); noSideEffects();
  });
  it.each(['/%61pi/upload', '/api%2fupload', '/apiary/upload', '//api/upload', '/api;upload', '/\\api/upload'])('nonmatching encoded/prefix path %s also cannot reach original Express handler', async path => {
    state(1, true); const port = await listen(), originalPort = await listen(registeredApp(false));
    const out = await http(port, path), original = await http(originalPort, path);
    expect(out.status).toBe(404); expect(original.status).toBe(404); expect(out.body).toBe(original.body); expect(h.get).not.toHaveBeenCalled(); noSideEffects();
  });
  it('ignores forwarded API paths on static requests and preserves exact health with query', async () => {
    h.get.mockRejectedValue(Error('synthetic-provider-secret')); const port = await listen();
    expect((await http(port, '/assets/main.js', 'GET', '', { 'x-original-url': '/api/upload' })).status).toBe(404);
    expect((await http(port, '/api/health?probe=1', 'GET')).status).toBe(200); expect(h.get).not.toHaveBeenCalled(); noSideEffects();
  });
  it('normal Express accepts case/trailing upload in the ungated control, proving the classifier must cover it', async () => {
    expect((await http(await listen(registeredApp(false)), '/API/UPLOAD/')).status).toBe(401);
    expect(h.sdk).toHaveBeenCalledTimes(1); expect(h.get).not.toHaveBeenCalled();
  });
});


describe('HTTP131 process-local drain observation', () => {
  function responseEvents() {
    const res = Object.assign(new EventEmitter(), { writableFinished: true, set: vi.fn(), status: vi.fn(), json: vi.fn() });
    res.set.mockReturnValue(res); res.status.mockReturnValue(res); res.json.mockReturnValue(res);
    return res;
  }
  afterEach(() => { expect(getDrainMetrics131().inFlight).toBe(0); });

  it('exports a frozen memory-only exact snapshot with revision-specific literal and hostname hash', () => {
    const snapshot = getDrainMetrics131();
    expect(Object.keys(snapshot).sort()).toEqual(['abortedBeforeFinish', 'drainable', 'inFlight', 'node', 'protocol', 'runtimePin', 'scope']);
    expect(snapshot).toEqual({ protocol: '131', inFlight: 0, abortedBeforeFinish: 0, drainable: true, scope: 'http-responses', runtimePin: 'APP131-RETIREMENT-DRAIN-02', node: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(Object.isFrozen(snapshot)).toBe(true); expect(Number.isInteger(snapshot.inFlight)).toBe(true);
    expect(h.get).not.toHaveBeenCalled();
  });

  it.each([['finish', 'close'], ['close', 'finish'], ['finish', 'finish'], ['close', 'close']])('counts before state await and decrements once for %s then %s', async (first, second) => {
    let release!: (value: any) => void;
    h.get.mockImplementation(() => new Promise(resolve => { release = resolve; }));
    const res = responseEvents(), next = vi.fn();
    const pending = maintenanceHttp131({ path: '/API/unknown', method: 'POST' } as any, res as any, next);
    expect(getDrainMetrics131().inFlight).toBe(1); expect(next).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    release({ from: h.from }); await pending;
    expect(next).toHaveBeenCalledTimes(1); expect(getDrainMetrics131().inFlight).toBe(1);
    res.emit(first); expect(getDrainMetrics131().inFlight).toBe(0);
    res.emit(second); expect(getDrainMetrics131().inFlight).toBe(0);
    expect(res.listenerCount('finish')).toBe(0); expect(res.listenerCount('close')).toBe(0);
  });

  it.each(['provider failure', 'maintenance', 'invalid state'])('%s remains counted until response finish/close, with no next', async mode => {
    if (mode === 'provider failure') h.get.mockRejectedValue(Error('synthetic-provider-private'));
    if (mode === 'maintenance') state(1, true);
    if (mode === 'invalid state') h.limit.mockResolvedValue({ data: [], error: null });
    const res = responseEvents(), next = vi.fn();
    const pending = maintenanceHttp131({ path: '/api/unknown', method: 'POST' } as any, res as any, next);
    expect(getDrainMetrics131().inFlight).toBe(1); await pending;
    expect(next).not.toHaveBeenCalled(); expect(res.status).toHaveBeenCalledWith(503);
    expect(getDrainMetrics131().inFlight).toBe(1); res.emit('finish'); res.emit('close');
    expect(getDrainMetrics131().inFlight).toBe(0);
  });

  it('concurrent accepted APIs stay individually counted after middleware returns and close exactly once', async () => {
    const first = responseEvents(), second = responseEvents(), next = vi.fn();
    // Both responses remain open concurrently; avoid racing Vitest's mocked dynamic import.
    await maintenanceHttp131({ path: '/api/one', method: 'GET' } as any, first as any, next);
    await maintenanceHttp131({ path: '/api/two', method: 'POST' } as any, second as any, next);
    expect(next).toHaveBeenCalledTimes(2); expect(getDrainMetrics131().inFlight).toBe(2);
    first.emit('finish'); first.emit('close'); expect(getDrainMetrics131().inFlight).toBe(1);
    second.emit('close'); second.emit('finish'); expect(getDrainMetrics131().inFlight).toBe(0);
  });

  it('client close during state await releases observation once without claiming request cancellation', async () => {
    let release!: (value: any) => void;
    h.get.mockImplementation(() => new Promise(resolve => { release = resolve; }));
    const res = responseEvents(); res.writableFinished = false;
    const before = getDrainMetrics131().abortedBeforeFinish;
    const pending = maintenanceHttp131({ path: '/api/unknown', method: 'POST' } as any, res as any, vi.fn());
    expect(getDrainMetrics131().inFlight).toBe(1); res.emit('close'); expect(getDrainMetrics131().inFlight).toBe(0);
    expect(getDrainMetrics131()).toMatchObject({ abortedBeforeFinish: before + 1, drainable: false });
    res.emit('close'); expect(getDrainMetrics131().abortedBeforeFinish).toBe(before + 1);
    await vi.waitFor(() => expect(release).toBeTypeOf('function'));
    release({ from: h.from }); await pending; res.emit('finish'); expect(getDrainMetrics131().inFlight).toBe(0);
    expect(getDrainMetrics131()).toMatchObject({ abortedBeforeFinish: before + 1, drainable: false });
  });

  it.each([['/api/health', 'GET'], ['/api/health', 'HEAD'], ['/assets/static.js', 'GET']])('bypass %s %s neither reads nor registers response counters', async (path, method) => {
    const res = responseEvents(), next = vi.fn();
    await maintenanceHttp131({ path, method } as any, res as any, next);
    expect(next).toHaveBeenCalledTimes(1); expect(h.get).not.toHaveBeenCalled(); expect(getDrainMetrics131().inFlight).toBe(0);
    expect(res.eventNames()).toEqual([]); res.emit('finish'); res.emit('close'); expect(getDrainMetrics131().inFlight).toBe(0);
  });

  it('original health observes API pending fresh read, never performs own read, then sees finish zero', async () => {
    const port = await listen(); let release!: (value: any) => void;
    h.get.mockImplementation(() => new Promise(resolve => { release = resolve; }));
    const pending = http(port, '/api/unknown');
    await vi.waitFor(() => expect(getDrainMetrics131().inFlight).toBe(1));
    const health = await http(port, '/api/health', 'GET');
    expect(health.status).toBe(200); expect(health.headers['cache-control']).toBe('no-store');
    expect(JSON.parse(health.body)).toEqual({ ok: true, service: 'cobrapro', drain131: { ...getDrainMetrics131(), inFlight: 1 } });
    expect(h.get).toHaveBeenCalledTimes(1);
    release({ from: h.from }); expect((await pending).status).toBe(404);
    const done = await http(port, '/api/health', 'GET');
    expect(JSON.parse(done.body).drain131.inFlight).toBe(0); expect(h.get).toHaveBeenCalledTimes(1);
  });

  it('real Express handler error releases on finish/close without changing the state gate', async () => {
    const app = express(); app.use(maintenanceHttp131);
    app.get('/api/synthetic-error', () => { throw Error('synthetic downstream failure'); });
    app.use((_error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => { res.status(500).json({ error: 'synthetic' }); });
    expect((await http(await listen(app), '/api/synthetic-error', 'GET')).status).toBe(500);
    expect(getDrainMetrics131().inFlight).toBe(0); expect(h.get).toHaveBeenCalledTimes(1);
  });

  it('negative preserved HTTP131 baseline lacks the new observation even while API is accepted', async () => {
    const before = String.raw`import type { RequestHandler, Response } from 'express';
import { readDataGeneration131 } from './dataGeneration131';

export const MAINTENANCE_HTTP_ERROR131 = 'Serviço temporariamente indisponível para manutenção. Tente novamente em instantes.';

function unavailable131(res: Response): void {
  res.set({ 'Retry-After': '30', 'Cache-Control': 'no-store' });
  res.status(503).json({ error: MAINTENANCE_HTTP_ERROR131 });
}

/**
 * Register before every API ingress, including autocadastro and body parsers.
 * req.path is Express's raw pathname, not forwarded headers or a normalized URL.
 * Match the API segment case-insensitively, as Express's default routes do.
 * Only exact GET/HEAD health bypasses the read; UI/static paths remain untouched.
 *
 * One fresh reserved-state read per API request; no cache or generation fallback.
 * Protected tRPC may read again at its existing boundary: intentionally unchanged.
 * This is ingress only, not a drain. Before purge, the operator must confirm all
 * nodes ready and drain accepted requests, transactions, workers and providers.
 * Delayed provider events after reopening remain subject to the original routes.
 */
export const maintenanceHttp131: RequestHandler = async (req, res, next) => {
  const path = req.path;
  if (!/^\/api(?:\/|$)/i.test(path) ||
      (path === '/api/health' && (req.method === 'GET' || req.method === 'HEAD'))) {
    next();
    return;
  }

  let state;
  try {
    state = await readDataGeneration131();
  } catch {
    // Never disclose/log provider errors, request payloads, identities or secrets.
    unavailable131(res);
    return;
  }
  if (state.maintenance) {
    unavailable131(res);
    return;
  }
  next();
};
`;
    expect(createHash('sha256').update(before).digest('hex')).toBe('8a3ca999741fc65ab5a26336df8a1683684b61e08bbc8b2b899ee78f6c684830');
    const code = ts.transpileModule(before, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    const exports: any = {};
    new Function('require', 'exports', code)((id: string) => {
      expect(id).toBe('./dataGeneration131'); return { readDataGeneration131: async () => ({ generation: 0, maintenance: false }) };
    }, exports);
    const res = responseEvents(), next = vi.fn();
    await exports.maintenanceHttp131({ path: '/api/unknown', method: 'POST' }, res, next);
    expect(next).toHaveBeenCalledTimes(1); expect(res.eventNames()).toEqual([]);
    expect(exports.getDrainMetrics131).toBeUndefined(); expect(getDrainMetrics131().inFlight).toBe(0);
  });
});


describe('HTTP131 aborted responses are not a work-drained claim', () => {
  it('finish then close never marks aborted, even with a synthetic false writableFinished', async () => {
    const res = Object.assign(new EventEmitter(), { writableFinished: false });
    const before = getDrainMetrics131().abortedBeforeFinish;
    await maintenanceHttp131({ path: '/api/known-finished', method: 'POST' } as any, res as any, vi.fn());
    expect(getDrainMetrics131().inFlight).toBe(1);
    res.emit('finish'); res.emit('close'); res.emit('close');
    expect(getDrainMetrics131().inFlight).toBe(0); expect(getDrainMetrics131().abortedBeforeFinish).toBe(before);
  });

  it('close before blocked handler/I/O resolves remains non-drainable at zero and exposes only memory scope on health', async () => {
    const res = Object.assign(new EventEmitter(), { writableFinished: false });
    let resolveIO!: () => void, done = false;
    const blockedIO = new Promise<void>(resolve => { resolveIO = resolve; });
    let handlerTask!: Promise<void>;
    const before = getDrainMetrics131().abortedBeforeFinish;
    await maintenanceHttp131({ path: '/api/blocked-handler', method: 'POST' } as any, res as any, () => {
      handlerTask = (async () => { await blockedIO; done = true; })();
    });
    expect(getDrainMetrics131().inFlight).toBe(1); expect(done).toBe(false);
    res.emit('close'); res.emit('close');
    expect(getDrainMetrics131()).toMatchObject({ inFlight: 0, abortedBeforeFinish: before + 1, drainable: false, scope: 'http-responses' });
    expect(done).toBe(false);
    const reads = h.get.mock.calls.length;
    const out = await http(await listen(), '/api/health', 'GET');
    expect(JSON.parse(out.body)).toEqual({ ok: true, service: 'cobrapro', drain131: getDrainMetrics131() });
    expect(h.get).toHaveBeenCalledTimes(reads);
    resolveIO(); await handlerTask; res.emit('finish');
    expect(done).toBe(true);
    expect(getDrainMetrics131()).toMatchObject({ inFlight: 0, abortedBeforeFinish: before + 1, drainable: false });
  });
});
