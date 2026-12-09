import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Only the durable-RPC boundary is synthetic. registerAutocadastro122Http,
// guard122, express.json, the Express tRPC adapter, parsers/formatters and
// ingresso122/publico122 all remain the CURRENT, imported production functions.
const boundary = vi.hoisted(() => ({ rpc: vi.fn(), getClient: vi.fn() }));
vi.mock('./db', () => ({ getSupabaseClientAsync: boundary.getClient }));
import { registerAutocadastro122Http } from './autocadastro122Http';

const HTTP_SHA122 = '8a3ba9dfb2d4462656ff725430c91c79a98beb3274000eccc417bacac04c095a';
const source = fs.readFileSync(new URL('./autocadastro122Http.ts', import.meta.url), 'utf8');
const token = 'A'.repeat(43), chave = '11111111-1111-4111-8111-111111111111';
const syntheticPII = { nome: 'Pessoa Totalmente Ficticia122', telefone: '+55 11 00000-0000', email: 'pessoa122@example.invalid' };
const ingressFacade = 'rpc_ingresso_autocadastro122', publicFacade = 'rpc_publico_autocadastro122';
const unavailable = { error: 'AUTOCADASTRO_INDISPONIVEL' };
const fixedTRPC = 'Autocadastro indisponível. Confira o link ou tente o mesmo pedido mais tarde.';
function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const tick = () => new Promise<void>(resolve => setImmediate(resolve));
async function flush() { for (let i = 0; i < 5; i++) await tick(); }
let app: Express;
let entry: ReturnType<typeof vi.fn>, parent: ReturnType<typeof vi.fn>;
let durable: Array<{ id: number; committed: boolean }>;
let events: string[];
let holdIngress: ReturnType<typeof deferred<{ data: unknown; error: null }>> | undefined;
let publicFailure: unknown;
let ingressoPermitido: boolean;
let active: Array<{ req: IncomingMessage; res: ServerResponse; socket: Duplex }>;
let logSpies: Array<ReturnType<typeof vi.spyOn>>;

type Reply122 = { status: number; headers: Record<string, string>; body: string; wire: Buffer };
type Input122 = { method?: string; path?: string; body?: string; chunks?: string[]; chunked?: boolean; headers?: Record<string, string | undefined> };
/** Socket-free request/response adapter. Node's real IncomingMessage stream and
 * ServerResponse HTTP serialization, Express router and tRPC adapter execute.
 * The Duplex is an in-memory wire sink, never net.Socket/listen/connect/fetch.
 * This tests transfer-encoding metadata + decoded stream chunks, NOT Node's raw
 * HTTP chunk framing parser, TCP behavior, browser/CORS or PostgreSQL durability.
 */
function dispatch(input: Input122 = {}) {
  const body = input.body ?? JSON.stringify({ token });
  const chunks = (input.chunks ?? [body]).map(value => Buffer.from(value));
  const bytes = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const wire: Buffer[] = [];
  const socket = new Duplex({ read() {}, write(chunk, _encoding, done) { wire.push(Buffer.from(chunk)); done(); } });
  Object.defineProperty(socket, 'remoteAddress', { value: '127.0.0.1' });
  const req = new IncomingMessage(socket as any);
  req.method = input.method ?? 'POST'; req.url = input.path ?? '/api/autocadastro122/contexto';
  req.httpVersion = '1.1'; req.httpVersionMajor = 1; req.httpVersionMinor = 1;
  req.headers = { host: 'synthetic.example.invalid', 'content-type': 'application/json',
    origin: 'https://synthetic.example.invalid', 'sec-fetch-site': 'same-origin',
    ...(input.chunked ? { 'transfer-encoding': 'chunked' } : { 'content-length': String(bytes) }),
    ...input.headers,
  };
  for (const name of Object.keys(req.headers)) if (req.headers[name] === undefined) delete req.headers[name];
  req.rawHeaders = Object.entries(req.headers).flatMap(([name, value]) => [name, String(value)]);
  let reads = 0, sent = false, readBeforeCommit = false;
  req._read = () => {
    reads++;
    if (durable.length === 0 || !durable.at(-1)!.committed) readBeforeCommit = true;
    if (sent) return;
    sent = true;
    // Distinct stream turns preserve chunk boundaries and exercise the streaming
    // limit even in namespaces where binding 127.0.0.1 is forbidden.
    let index = 0;
    const feed = () => {
      if (req.destroyed) return;
      if (index < chunks.length) { req.push(chunks[index++]); setImmediate(feed); }
      else { req.complete = true; req.push(null); }
    };
    setImmediate(feed);
  };
  const res = new ServerResponse(req);
  res.assignSocket(socket as any);
  active.push({ req, res, socket });
  let settled = false;
  const response = new Promise<Reply122>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('STREAM122_TIMEOUT: no response from the real register')), 2000);
    const stop = (error: Error) => { clearTimeout(timer); reject(error); };
    res.once('error', stop); socket.once('error', stop);
    res.once('finish', () => {
      clearTimeout(timer); settled = true;
      const headers = Object.fromEntries(Object.entries(res.getHeaders()).map(([name, value]) => [name, String(value)]));
      const all = Buffer.concat(wire);
      const separator = all.indexOf('\r\n\r\n');
      // Avoid a parallel HTTP decoder: the response object exposes headers/status;
      // collect the entity bytes at ServerResponse.write/end below instead.
      if (separator < 0) return reject(new Error('STREAM122: missing real serialized HTTP headers'));
      resolve({ status: res.statusCode, headers, body: Buffer.concat(entity).toString('utf8'), wire: all });
    });
  });
  const entity: Buffer[] = [];
  const originalWrite = res.write.bind(res), originalEnd = res.end.bind(res);
  // Tee ONLY: forward all calls and preserve Node finish/backpressure semantics.
  res.write = ((chunk: any, encoding?: any, callback?: any) => {
    if (chunk !== undefined && chunk !== null) entity.push(Buffer.isBuffer(chunk) ? Buffer.from(chunk) : Buffer.from(chunk, typeof encoding === 'string' ? encoding : undefined));
    return originalWrite(chunk, encoding, callback);
  }) as typeof res.write;
  res.end = ((chunk?: any, encoding?: any, callback?: any) => {
    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') entity.push(Buffer.isBuffer(chunk) ? Buffer.from(chunk) : Buffer.from(chunk, typeof encoding === 'string' ? encoding : undefined));
    return originalEnd(chunk, encoding, callback);
  }) as typeof res.end;
  app(req as any, res as any);
  return { req, res, response, reads: () => reads, readBeforeCommit: () => readBeforeCommit, settled: () => settled };
}
function commonHeaders(reply: Reply122) {
  expect(reply.headers).toMatchObject({
    'cache-control': 'no-store, max-age=0', pragma: 'no-cache', 'referrer-policy': 'no-referrer',
    'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
    'cross-origin-resource-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  });
  expect(reply.headers['set-cookie']).toBeUndefined();
  expect(reply.headers['access-control-allow-origin']).toBeUndefined();
}
function safe(reply: Reply122, extra: string[] = []) {
  const all = JSON.stringify({ body: reply.body, headers: reply.headers });
  for (const value of [token, syntheticPII.nome, syntheticPII.telefone, syntheticPII.email, 'RAW122_SQL_CANARY', ...extra]) expect(all).not.toContain(value);
  expect(all).not.toMatch(/stack|node_modules|autocadastro122Http\.ts|PostgresError|ZodError/);
}
function rpcCalls(name: string) { return boundary.rpc.mock.calls.filter(call => call[0] === name); }

beforeEach(() => {
  durable = []; events = []; active = []; holdIngress = undefined; publicFailure = undefined; ingressoPermitido = true;
  boundary.rpc.mockReset(); boundary.getClient.mockReset();
  boundary.getClient.mockResolvedValue({ rpc: boundary.rpc });
  boundary.rpc.mockImplementation(async (name: string, args: any) => {
    if (name === ingressFacade) {
      events.push('ingress.begin');
      const held = holdIngress; holdIngress = undefined;
      const answer = held ? await held.promise : { data: { permitido: ingressoPermitido }, error: null };
      // Synthetic autocommit ledger is independent of domain parsing/response.
      // It is never rolled back when the real parser rejects the body.
      durable.push({ id: durable.length + 1, committed: true }); events.push('ingress.commit');
      return answer;
    }
    if (name === publicFacade) {
      events.push('public.rpc'); expect(durable.at(-1)?.committed).toBe(true);
      if (publicFailure) throw publicFailure;
      return { data: { status: args.p_acao === 'contexto' ? 'ready' : 'received' }, error: null };
    }
    throw new Error('Unexpected database facade');
  });
  app = express(); app.disable('x-powered-by');
  entry = vi.fn((req: Request, _res: Response, next: NextFunction) => { expect(req.body).toBeUndefined(); next(); });
  app.use(entry);
  registerAutocadastro122Http(app);
  // General parser/auth/SPA canary AFTER the real registration, as in index.ts.
  // Any fallthrough fails the test, even if it would otherwise return 200.
  parent = vi.fn((_req: Request, res: Response) => res.status(598).json({ error: 'PARENT122_CANARY' }));
  app.use(parent); app.use(express.json({ limit: '1mb' }));
  logSpies = ['log', 'info', 'warn', 'error', 'debug'].map(name => vi.spyOn(console, name as 'log').mockImplementation(() => {}));
});
afterEach(() => {
  try {
    expect(parent).not.toHaveBeenCalled();
    for (const spy of logSpies) expect(spy.mock.calls).toEqual([]);
  } finally {
    for (const { req, res, socket } of active) { res.destroy(); req.destroy(); socket.destroy(); }
    vi.restoreAllMocks();
  }
});

describe('registerAutocadastro122Http — Express/tRPC reais + streams Node22, sem rede/SQL', () => {
  it('fixa candidato HTTP atual e testa o registro importado, não um contrato paralelo', () => {
    expect(createHash('sha256').update(source).digest('hex')).toBe(HTTP_SHA122);
    expect(typeof registerAutocadastro122Http).toBe('function');
  });

  it('aguarda ingresso autocommit ANTES de ler/parser; JSON malformado não desfaz consumo', async () => {
    const held = deferred<{ data: unknown; error: null }>(); holdIngress = held;
    const request = dispatch({ body: '{"nome":"' + syntheticPII.nome + '"' });
    await flush();
    expect(events).toEqual(['ingress.begin']); expect(durable).toEqual([]);
    expect(request.reads()).toBe(0); expect((request.req as any).body).toBeUndefined(); expect(request.settled()).toBe(false);
    held.resolve({ data: { permitido: true }, error: null });
    const reply = await request.response;
    expect(reply.status).toBe(400); expect(JSON.parse(reply.body)).toEqual(unavailable);
    expect(request.reads()).toBeGreaterThan(0); expect(request.readBeforeCommit()).toBe(false);
    expect(durable).toEqual([{ id: 1, committed: true }]); expect(rpcCalls(publicFacade)).toHaveLength(0);
    commonHeaders(reply); safe(reply);
    const domain = await dispatch({ body: JSON.stringify({ token, payload: syntheticPII, extra: 'RAW122_SQL_CANARY' }) }).response;
    expect(domain.status).toBe(400); expect(JSON.parse(domain.body).error.message).toBe(fixedTRPC);
    expect(durable).toHaveLength(2); expect(rpcCalls(publicFacade)).toHaveLength(0); safe(domain);
  });

  it('limite 8KiB vale para tamanho declarado e para stream chunked; 8192 bytes nominais passam', async () => {
    const nominal = JSON.stringify({ token });
    const exact = nominal + ' '.repeat(8192 - Buffer.byteLength(nominal));
    expect(Buffer.byteLength(exact)).toBe(8192);
    const allowed = dispatch({ body: exact }); const ok = await allowed.response;
    expect(ok.status).toBe(200); expect(JSON.parse(ok.body)).toEqual({ result: { data: { status: 'ready' } } });
    expect(allowed.readBeforeCommit()).toBe(false); commonHeaders(ok); safe(ok);
    const committed = durable.length;
    const declared = dispatch({ body: exact + ' ' }); const tooLarge = await declared.response;
    expect(tooLarge.status).toBe(413); expect(JSON.parse(tooLarge.body)).toEqual(unavailable);
    expect(declared.reads()).toBe(0); expect(durable).toHaveLength(committed); commonHeaders(tooLarge); safe(tooLarge);
    const streamed = dispatch({ chunked: true, chunks: [exact.slice(0, 4096), exact.slice(4096), ' '] });
    const rejected = await streamed.response;
    expect(rejected.status).toBe(400); expect(JSON.parse(rejected.body)).toEqual(unavailable);
    expect(streamed.readBeforeCommit()).toBe(false); expect(durable).toHaveLength(committed + 1);
    expect(rpcCalls(publicFacade)).toHaveLength(1); commonHeaders(rejected); safe(rejected);
    const chunked = await dispatch({ chunked: true, chunks: [nominal.slice(0, 15), nominal.slice(15)] }).response;
    expect(chunked.status).toBe(200); expect(rpcCalls(publicFacade)).toHaveLength(2); commonHeaders(chunked); safe(chunked);
  });

  it.each([
    { label: 'GET', method: 'GET' }, { label: 'PUT', method: 'PUT' }, { label: 'OPTIONS', method: 'OPTIONS' }, { label: 'HEAD', method: 'HEAD' },
    { label: 'batch por vírgula', path: '/api/autocadastro122/contexto,submeter' },
    { label: 'batch query', path: '/api/autocadastro122/contexto?batch=1' },
    { label: 'token query', path: '/api/autocadastro122/contexto?token=' + token },
    { label: 'rota extra', path: '/api/autocadastro122/privado' },
    { label: 'media type', headers: { 'content-type': 'text/plain' } },
    { label: 'compressão', headers: { 'content-encoding': 'gzip' } },
    { label: 'origem estrangeira', headers: { origin: 'https://foreign.example.invalid' } },
    { label: 'same-site não same-origin', headers: { 'sec-fetch-site': 'same-site' } },
  ])('$label termina antes de ingresso/parser/parent', async input => {
    const request = dispatch(input); const reply = await request.response;
    expect(reply.status).toBe(input.label === 'origem estrangeira' ? 403 : 400);
    if (input.method !== 'HEAD') expect(JSON.parse(reply.body)).toEqual(unavailable);
    else expect(reply.body).toBe('');
    expect(request.reads()).toBe(0); expect(durable).toEqual([]); expect(boundary.rpc).not.toHaveBeenCalled();
    commonHeaders(reply); safe(reply);
  });

  it.each(['[]', 'null', '"' + syntheticPII.email + '"', '[{"token":"' + token + '"}]'])('JSON não objeto/batch %s consome somente ingresso, sem vazar conteúdo', async body => {
    const reply = await dispatch({ body, chunked: true }).response;
    expect(reply.status).toBe(400); expect(JSON.parse(reply.body)).toEqual(unavailable);
    expect(durable).toHaveLength(1); expect(rpcCalls(publicFacade)).toHaveLength(0); commonHeaders(reply); safe(reply);
  });

  it('nominal contexto/submeter usa router registrado e hash do token, nunca URL/query/token bruto no RPC', async () => {
    const first = await dispatch().response;
    const second = await dispatch({ path: '/api/autocadastro122/submeter', body: JSON.stringify({ token, chave, payload: syntheticPII }) }).response;
    expect(first.status).toBe(200); expect(JSON.parse(first.body)).toEqual({ result: { data: { status: 'ready' } } });
    expect(second.status).toBe(200); expect(JSON.parse(second.body)).toEqual({ result: { data: { status: 'received' } } });
    const hash = createHash('sha256').update(`autocadastro122:token:v1:${token}`).digest('hex');
    expect(rpcCalls(publicFacade).map(call => call[1])).toEqual([
      { p_acao: 'contexto', p_token_hash: hash, p_chave: null, p_payload: null },
      { p_acao: 'submeter', p_token_hash: hash, p_chave: chave, p_payload: syntheticPII },
    ]);
    expect(JSON.stringify(boundary.rpc.mock.calls)).not.toContain(token);
    expect(entry.mock.calls.map(call => call[0].originalUrl)).toEqual(['/api/autocadastro122/contexto', '/api/autocadastro122/submeter']);
    expect(events).toEqual(['ingress.begin', 'ingress.commit', 'public.rpc', 'ingress.begin', 'ingress.commit', 'public.rpc']);
    commonHeaders(first); commonHeaders(second); safe(first); safe(second);
  });

  it('ingresso negado/erro e erro RPC público falham fechados sem causa/PII/log bruto', async () => {
    ingressoPermitido = false;
    const deniedRequest = dispatch(); const denied = await deniedRequest.response;
    expect(denied.status).toBe(429); expect(JSON.parse(denied.body)).toEqual(unavailable); expect(deniedRequest.reads()).toBe(0);
    expect(durable).toHaveLength(1); expect(rpcCalls(publicFacade)).toHaveLength(0);
    const held = deferred<{ data: unknown; error: null }>(); holdIngress = held;
    const failedRequest = dispatch(); await flush();
    held.reject(new Error('RAW122_SQL_CANARY ' + syntheticPII.email + ' ' + token));
    const failed = await failedRequest.response;
    expect(failed.status).toBe(503); expect(JSON.parse(failed.body)).toEqual(unavailable); expect(failedRequest.reads()).toBe(0);
    ingressoPermitido = true; publicFailure = new Error('RAW122_SQL_CANARY ' + JSON.stringify(syntheticPII) + token);
    const rpcError = await dispatch({ path: '/api/autocadastro122/submeter', body: JSON.stringify({ token, chave, payload: syntheticPII }) }).response;
    expect(rpcError.status).toBe(500); expect(JSON.parse(rpcError.body).error.message).toBe(fixedTRPC);
    for (const reply of [denied, failed, rpcError]) { commonHeaders(reply); safe(reply); }
  });

  it('HTML servido tem nonce único ligado ao CSP; captura/remove fragmento antes do DOM/fetch e só usa primeira parte', async () => {
    const page = await dispatch({ method: 'GET', path: '/api/autocadastro122/form', body: '', headers: { 'content-type': undefined, 'content-length': undefined } }).response;
    const second = await dispatch({ method: 'GET', path: '/api/autocadastro122/form', body: '' }).response;
    expect(page.status).toBe(200); expect(page.headers['content-type']).toContain('text/html'); commonHeaders(page);
    const csp = page.headers['content-security-policy'];
    const nonce = /script-src 'nonce-([^']+)'/.exec(csp)?.[1]; expect(nonce).toMatch(/^[A-Za-z0-9+/]{32}$/);
    expect(csp).toContain(`style-src 'nonce-${nonce}'`); expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'"); expect(csp).toContain("worker-src 'none'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:|\*/);
    expect(second.headers['content-security-policy']).not.toBe(csp);
    expect(page.body.match(/<script\b/g)).toHaveLength(1); expect(page.body.match(/<style\b/g)).toHaveLength(1);
    expect(page.body).not.toMatch(/\bsrc\s*=|<link\b|<iframe\b|https?:|@import|innerHTML|localStorage|sessionStorage|console\.|analytics|MetaPixel/);
    const scriptTag = /<script nonce="([^"]+)">([\s\S]*?)<\/script>/.exec(page.body);
    expect(scriptTag?.[1]).toBe(nonce);
    const script = scriptTag?.[2];
    expect(script).toBeDefined(); expect(page.body).toContain(`<style nonce="${nonce}">`);
    const order: string[] = [], listeners: Array<() => void> = [];
    const location = { hash: '#t=' + token };
    const history = { replaceState: vi.fn((_state: unknown, _title: string, url: string) => { order.push('fragment-removed'); expect(url).toBe('/api/autocadastro122/form'); location.hash = ''; }) };
    const controls = new Map<string, any>();
    for (const id of ['cadastro', 'aviso', 'enviar', 'conferir', 'repetir']) controls.set(id, {
      textContent: '', disabled: false, hidden: false, addEventListener: vi.fn(), querySelectorAll: () => [], reportValidity: () => true,
    });
    const pending = deferred<never>();
    const fetch = vi.fn((_url: string, init: any) => {
      order.push('fetch'); expect(location.hash).toBe(''); expect(init.signal).toBeInstanceOf(AbortSignal);
      return pending.promise;
    });
    let timeoutId = 0;
    vm.runInNewContext(script!, {
      location, history,
      window: { addEventListener: (name: string, callback: () => void) => { order.push('listener'); expect(name).toBe('DOMContentLoaded'); listeners.push(callback); } },
      document: { getElementById: (id: string) => controls.get(id) },
      fetch, AbortController, setTimeout: () => ++timeoutId, clearTimeout: vi.fn(),
    }, { filename: 'autocadastro122.served-script.vm.js', timeout: 1000 });
    expect(order).toEqual(['fragment-removed', 'listener']); expect(fetch).not.toHaveBeenCalled();
    expect(history.replaceState).toHaveBeenCalledWith(null, '', '/api/autocadastro122/form');
    expect(listeners).toHaveLength(1); listeners[0]();
    expect(order).toEqual(['fragment-removed', 'listener', 'fetch']); expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/autocadastro122/contexto'); expect(url).not.toContain(token); expect(url).not.toContain('?');
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error', headers: { 'Content-Type': 'application/json' } });
    expect(JSON.parse(init.body)).toEqual({ token });
    expect(boundary.rpc).not.toHaveBeenCalled();
    for (const path of ['/api/autocadastro122/form?token=' + token, '/api/autocadastro122/form/extra', '/api/autocadastro122/form/', '/api/autocadastro122/Form', '/api/autocadastro122/formulario', '/api/autocadastro122/form%2Fextra', '/autocadastro', '/autocadastro?token=' + token, '/autocadastro/extra']) {
      const bad = await dispatch({ method: 'GET', path, body: '' }).response;
      expect(bad.status).toBe(400); expect(JSON.parse(bad.body)).toEqual(unavailable); commonHeaders(bad); safe(bad);
    }
    expect(boundary.rpc).not.toHaveBeenCalled(); expect(parent).not.toHaveBeenCalled();
  });

  it.each(['POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'])('form %s não entra no router JSON/ingresso nem cai na SPA', async method => {
    const request = dispatch({ method, path: '/api/autocadastro122/form', body: '{"token":"' + token + '"' });
    const reply = await request.response;
    expect(reply.status).toBe(400);
    if (method === 'HEAD') expect(reply.body).toBe('');
    else expect(JSON.parse(reply.body)).toEqual(unavailable);
    expect(request.reads()).toBe(0); expect(boundary.rpc).not.toHaveBeenCalled(); expect(parent).not.toHaveBeenCalled();
    commonHeaders(reply); safe(reply);
  });
});
