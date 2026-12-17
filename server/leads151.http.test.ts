// HTTP151 / APP151-01 — autoria; execução fica com o integrador.
// Cliente tRPC11, superjson, adaptador Node, router/middlewares51/131 e serviço151 reais.
// Fronteiras explícitas: autenticação de fixture no createContext, ingresso131 fresh
// simulado e provider DB/RPC/perfil em RAM. Não importa appRouter, SDK, PG ou env.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTRPCProxyClient, httpLink } from '@trpc/client';
import { TRPCError } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { randomUUID } from 'node:crypto';
import { chmod, lstat, unlink } from 'node:fs/promises';
import { request as nodeRequest, type IncomingHttpHeaders } from 'node:http';
import superjson from 'superjson';
import { COOKIE_NAME } from '../shared/const';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../shared/dataGeneration131';
import {
  canonical151, intencao151, recuperacao151,
  type Comando151, type Intencao151, type Recuperacao151,
  type Registro151, type RespostaComando151, type Scope151,
} from '../shared/leads151';
import type { TrpcContext } from './_core/context';
import type { Client151, PerfilClient151 } from './services/leads151';
import { sessionScope51 } from './services/obrigacoes51Rpc';

const boundary151 = vi.hoisted(() => ({
  generation: vi.fn(async (_headers: Record<string, unknown>): Promise<void> => {}),
  provider: vi.fn(async (): Promise<unknown> => null),
}));
vi.mock('./db', () => ({ getSupabaseClientAsync: boundary151.provider }));
vi.mock('./services/dataGeneration131', () => ({ assertDataGeneration131: boundary151.generation }));
import { router } from './_core/trpc';
import { leads151Router } from './routers/leads151';

// Composição mínima preserva o path público, sem carregar routers financeiros.
const transportRouter151 = router({ leads151: leads151Router });
type TransportRouter151 = typeof transportRouter151;
type HttpFetch151 = NonNullable<Parameters<typeof httpLink<TransportRouter151>>[0]['fetch']>;
const ORIGIN = 'http://l151-http.invalid'; // Rótulo para URL; nunca é resolvido por DNS/TCP.
const PATH = '/trpc/leads151.resultado';
const ID = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const EVENT = '33333333-3333-4333-8333-333333333333';
const REQUEST = '44444444-4444-4444-8444-444444444444';
const AT = '2026-12-17T17:00:00.123456Z';
const BEFORE = '2026-12-17T16:00:00.123456Z';
const cookie = `${COOKIE_NAME}=fixture-http151-privada`;
const scope: Scope151 = { ownerId: 1, sessionScope: sessionScope51(1, cookie), generation: 3 };
const headers151 = () => ({ cookie, [DATA_GENERATION_HEADER131]: '3' });
const base151 = () => ({ versao: 'leads151_v1' as const, ownerId: 1, generation: 3 });
const clone151 = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const data151 = () => ({
  nome: 'Pessoa Fictícia151', documento: null, whatsapp: null, email: null,
  origem: 'manual' as const, origemDescricao: null, observacao: null,
  proximaDescricao: null, proximaEm: null,
});

// Seed estrito derivado de server/leads151.test.ts: row/result/base.
function row151(patch: Partial<Registro151> = {}): Registro151 {
  return {
    id: ID, userId: 1, ...data151(), etapa: 'novo', estado: 'aberto', entradaEtapa: AT,
    createdAt: AT, updatedAt: AT, versao: 1, clienteId: null, motivo: null,
    justificativa: null, tipoAlvo: null, alvoId: null, ...patch,
  };
}
function result151(i: Intencao151): RespostaComando151 {
  const q = i.request;
  if (q.acao !== 'criar' && q.acao !== 'editar' && q.acao !== 'nota') throw Error('Fixture HTTP151 fora da fatia.');
  const registro = row151(q.acao === 'criar' ? {} : {
    versao: q.versaoEsperada + 1, createdAt: BEFORE, entradaEtapa: BEFORE,
  });
  if (q.acao === 'criar' || q.acao === 'editar') Object.assign(registro, q.dados);
  return {
    ...base151(), requestId: i.requestId, request: q, registro,
    evento: {
      id: EVENT, leadId: q.id, userId: 1, tipo: q.acao, instante: AT,
      versao: registro.versao, descricao: q.acao === 'nota' ? q.texto : 'Evento comercial fictício151',
    },
  };
}
function recovery151(i: Intencao151, status: 'ausente' | 'confirmado'): Recuperacao151 {
  return recuperacao151.parse(status === 'ausente'
    ? { ...base151(), status, requestId: i.requestId, request: i.request }
    : { ...base151(), status, resultado: result151(i) });
}
const largeData151 = () => ({
  // Limites máximos dos campos de texto livre; contatos continuam válidos/canônicos.
  nome: 'á'.repeat(255), documento: '04252011000110', whatsapp: '5511999998888',
  email: 'fixture-http151@example.invalid', origem: 'outra' as const,
  origemDescricao: 'ó'.repeat(120), observacao: 'á'.repeat(4000),
  proximaDescricao: 'ç'.repeat(500), proximaEm: '2026-12-18T13:00:00.123456Z',
});
const requests151: Array<{ label: string; request: Comando151 }> = [
  { label: 'nota multibyte no limite4000', request: { acao: 'nota', id: ID, versaoEsperada: 1, texto: 'á'.repeat(4000) } },
  { label: 'criar com campos grandes máximos', request: { acao: 'criar', id: ID, dados: largeData151() } },
  { label: 'editar com campos grandes máximos', request: { acao: 'editar', id: ID, versaoEsperada: 1, dados: largeData151() } },
];
const intent151 = (request: Comando151 = requests151[0]!.request): Intencao151 =>
  intencao151.parse({ ...scope, requestId: REQUEST, request });

type RpcCall151 = { name: string; args: Record<string, unknown> };
function memory151(answer: unknown) {
  const calls: RpcCall151[] = [];
  const profileReads: unknown[][] = [];
  // A consulta não tem um escritor implementado: qualquer outra RPC falha e fica registrada.
  // O snapshot inclui a resposta/recibo e dados comerciais/financeiros sentinelas em RAM.
  const state = { registros: [row151()], eventos: [], recibo: clone151(answer), financeiro: [] };
  const client: Client151 & PerfilClient151 = {
    async rpc(name, args) {
      calls.push({ name, args: clone151(args) });
      if (name !== 'rpc_leads151_consultar') throw Error('Writer/fallback proibido no teste HTTP151.');
      return { data: clone151(state.recibo), error: null, status: 200, statusText: '' };
    },
    from(table) {
      profileReads.push([table]);
      return { select(columns) {
        profileReads.push(['select', columns]);
        return { eq(column, value) {
          profileReads.push(['eq', column, value]);
          return { order(columnName) {
            profileReads.push(['order', columnName]);
            return { async limit(count) {
              profileReads.push(['limit', count]);
              return {
                data: [{ id: 31, user_id: 1, perfil: 'gerente', ativo: true }],
                error: null, status: 200, statusText: '', count: null,
              };
            } };
          } };
        } };
      } };
    },
  };
  return { client, calls, profileReads, snapshot: () => canonical151(state) };
}
function expectedRpc151(i: Intencao151): RpcCall151[] {
  return [{ name: 'rpc_leads151_consultar', args: {
    p_user_id: scope.ownerId, p_generation: scope.generation,
    p_request: { acao: 'resultado', requestId: i.requestId, request: i.request },
  } }];
}

type Wire151 = { method: string | undefined; url: string | undefined; headers: IncomingHttpHeaders; body: string };

// Apenas a ponte Fetch -> HTTP/1 sobre AF_UNIX é própria. Método/URL/headers/JSON
// são produzidos pelo httpLink oficial; a resposta vem do servidor Node real.
// Não cria resposta tRPC nem chama createCaller/handler diretamente.
function unixFetch151(socketPath: string): HttpFetch151 {
  return async (input, init) => {
    const request = new Request(input, init as RequestInit);
    const url = new URL(request.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/trpc/')) throw Error('Destino HTTP151 inesperado.');
    const body = Buffer.from(await request.arrayBuffer());
    const headers = Object.fromEntries(request.headers.entries());
    // Headers de framing normalmente acrescentados pelo Fetch, não inputs tRPC.
    headers.host = url.host;
    if (request.body !== null) headers['content-length'] = String(body.byteLength);
    return new Promise<Response>((resolve, reject) => {
      const outgoing = nodeRequest({
        socketPath, path: url.pathname + url.search, method: request.method,
        headers, agent: false, signal: request.signal,
      }, incoming => {
        const chunks: Buffer[] = [];
        incoming.on('data', (chunk: Buffer) => { chunks.push(chunk); });
        incoming.once('error', reject);
        incoming.once('aborted', () => { reject(Error('Resposta HTTP151 abortada.')); });
        incoming.once('end', () => {
          try {
            const responseHeaders = new Headers();
            for (const [name, value] of Object.entries(incoming.headers)) {
              if (Array.isArray(value)) value.forEach(item => responseHeaders.append(name, item));
              else if (value !== undefined) responseHeaders.set(name, value);
            }
            resolve(new Response(new Uint8Array(Buffer.concat(chunks)), {
              status: incoming.statusCode ?? 500, statusText: incoming.statusMessage,
              headers: responseHeaders,
            }));
          } catch (error) { reject(error); }
        });
      });
      outgoing.once('error', reject);
      outgoing.setTimeout(5000, () => { outgoing.destroy(Error('Timeout do socket HTTP151 de teste.')); });
      outgoing.end(body);
    });
  };
}

async function withHttp151(run: (h: {
  client: ReturnType<typeof createTRPCProxyClient<TransportRouter151>>;
  makeClient: (headers?: Record<string, string>) => ReturnType<typeof createTRPCProxyClient<TransportRouter151>>;
  fetch: HttpFetch151; observed: Wire151[];
}) => Promise<void>): Promise<void> {
  const observed: Wire151[] = [];
  const socketPath = `/tmp/l151-http-${randomUUID()}.sock`;
  const server = createHTTPServer({
    router: transportRouter151, basePath: '/trpc/',
    middleware(req, _res, next) {
      const wire: Wire151 = { method: req.method, url: req.url, headers: { ...req.headers }, body: '' };
      const chunks: Buffer[] = [];
      observed.push(wire);
      // Observador passivo: não remove listeners, não substitui req.body e não
      // consome previamente o stream que o adaptador tRPC lê no mesmo next().
      req.on('data', (chunk: Buffer) => { chunks.push(Buffer.from(chunk)); });
      req.once('end', () => { wire.body = Buffer.concat(chunks).toString('utf8'); });
      next();
    },
    createContext({ req, res }): TrpcContext {
      // Única fronteira de autenticação: cookie sintético conhecido -> usuário1.
      // requireUser, scope51/cookie, owner e geração do router permanecem reais.
      const user = req.headers.cookie === cookie ? { id: 1, role: 'user' } : null;
      return { req, res, user } as unknown as TrpcContext;
    },
  });
  let listening = false;
  let owned: Awaited<ReturnType<typeof lstat>> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => { reject(error); };
      server.once('error', onError);
      server.listen(socketPath, () => { server.off('error', onError); listening = true; resolve(); });
    });
    owned = await lstat(socketPath);
    if (!owned.isSocket() || owned.uid !== process.getuid?.()) throw Error('Socket HTTP151 não pertence ao processo.');
    await chmod(socketPath, 0o600);
    const fetch = unixFetch151(socketPath);
    const makeClient = (headers: Record<string, string> = headers151()) => createTRPCProxyClient<TransportRouter151>({
      links: [httpLink({ url: `${ORIGIN}/trpc`, transformer: superjson, headers, fetch })],
    });
    await run({ client: makeClient(), makeClient, fetch, observed });
  } finally {
    if (listening) {
      await new Promise<void>((resolve, reject) => {
        server.close(error => { if (error) reject(error); else resolve(); });
      });
    }
    // Node costuma remover o socket no close. Só remover resíduo do inode próprio;
    // nunca apagar um path preexistente ou substituído por outro processo.
    if (owned) {
      const remaining = await lstat(socketPath).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return undefined;
        throw error;
      });
      if (remaining) {
        if (!remaining.isSocket() || remaining.uid !== owned.uid || remaining.dev !== owned.dev || remaining.ino !== owned.ino) {
          throw Error('Recusada limpeza de socket HTTP151 substituído.');
        }
        await unlink(socketPath);
      }
    }
  }
}

function expectWire151(wire: Wire151 | undefined, i: Intencao151) {
  expect(wire).toBeDefined();
  expect(wire!.method).toBe('POST');
  expect(wire!.url).toBe(PATH);
  const url = new URL(wire!.url!, ORIGIN);
  expect(url.search).toBe('');
  expect(url.searchParams.has('input')).toBe(false);
  for (const sensitive of [i.requestId, i.request.id, i.sessionScope, 'request', 'payload', 'texto', 'dados', 'documento', 'whatsapp', 'email', 'á', '%C3%A1']) {
    expect(wire!.url).not.toContain(sensitive);
  }
  expect(wire!.headers.cookie).toBe(cookie);
  expect(wire!.headers[DATA_GENERATION_HEADER131]).toBe('3');
  expect(wire!.headers['content-type']).toBe('application/json');
  // Igualdade integral no fio, e não apenas tamanho/substrings ou resultado stubado.
  expect(wire!.body).toBe(JSON.stringify(superjson.serialize(i)));
  expect(superjson.deserialize(JSON.parse(wire!.body))).toEqual(i);
  expect(Buffer.byteLength(wire!.body, 'utf8')).toBeGreaterThan(wire!.body.length);
}

beforeEach(() => {
  boundary151.provider.mockReset().mockResolvedValue(null);
  // Simula somente a leitura fresh do estado131: geração3 e sem manutenção.
  // O middleware real decide chamá-la pelo path e pelo tipo mutation.
  boundary151.generation.mockReset().mockImplementation(async headers => {
    if (parseGenerationHeader131(headers[DATA_GENERATION_HEADER131]) !== scope.generation) {
      throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Geração131 da fixture não confirmada.' });
    }
  });
});

const cases151 = requests151.flatMap(item => (['ausente', 'confirmado'] as const).map(status => ({ ...item, status })));
describe('HTTP151 — resultado POST grande, privado e somente leitura', () => {
  it.each(cases151)('$label / $status preserva UUID e pedido no corpo e recupera o envelope exato', async ({ request, status }) => {
    const i = intent151(request), expected = recovery151(i, status), memory = memory151(expected);
    const before = memory.snapshot();
    boundary151.provider.mockResolvedValue(memory.client);
    await withHttp151(async ({ client, observed }) => {
      const recovered = await client.leads151.resultado.mutate(i);
      expect(recovered).toEqual(expected);
      expect(recovered.status).toBe(status);
      const receipt = recovered.status === 'confirmado' ? recovered.resultado : recovered;
      expect(receipt.requestId).toBe(i.requestId);
      expect(receipt.request).toEqual(i.request);
      if (recovered.status === 'confirmado') {
        expect(recovered.resultado.registro.estado).toBe('aberto');
        expect(recovered.resultado.registro.clienteId).toBeNull();
        expect(recovered.resultado.registro).not.toHaveProperty('saldo');
        expect(recovered.resultado).not.toHaveProperty('sucessoFinanceiro');
      }
      expect(observed).toHaveLength(1);
      expectWire151(observed[0], i);
      if (request.acao === 'nota') {
        expect(request.texto).toHaveLength(4000);
        expect(Buffer.byteLength(request.texto, 'utf8')).toBe(2 * 4000);
      } else if (request.acao === 'criar' || request.acao === 'editar') {
        expect(request.dados.nome).toHaveLength(255);
        expect(request.dados.origemDescricao).toHaveLength(120);
        expect(request.dados.observacao).toHaveLength(4000);
        expect(request.dados.proximaDescricao).toHaveLength(500);
      }
    });
    expect(memory.calls).toEqual(expectedRpc151(i));
    expect(memory.calls.some(call => call.name !== 'rpc_leads151_consultar')).toBe(false);
    expect(memory.profileReads).toEqual([
      ['koletores'], ['select', 'id,user_id,perfil,ativo'], ['eq', 'user_id', 1], ['order', 'id'], ['limit', 2],
    ]);
    expect(memory.snapshot()).toBe(before);
    expect(boundary151.provider).toHaveBeenCalledTimes(1);
    expect(boundary151.generation).toHaveBeenCalledTimes(1);
    expect(boundary151.generation.mock.calls[0]![0]).toMatchObject(headers151());
  });

  it('GET na mesma path recusa com405 antes de provider/RPC e não altera os dados', async () => {
    const i = intent151(), memory = memory151(recovery151(i, 'confirmado')), before = memory.snapshot();
    boundary151.provider.mockResolvedValue(memory.client);
    await withHttp151(async ({ fetch, observed }) => {
      // Não volta a construir uma URL GET com input/PII, nem usa override de método.
      const response = await fetch(`${ORIGIN}${PATH}`, { method: 'GET', headers: headers151() });
      expect(response.ok).toBe(false);
      expect(response).toHaveProperty('status', 405);
      const payload = await response.json() as { error: ReturnType<typeof superjson.serialize> };
      expect(superjson.deserialize(payload.error)).toMatchObject({ data: { code: 'METHOD_NOT_SUPPORTED', httpStatus: 405 } });
      expect(payload).not.toHaveProperty('result');
      expect(observed).toHaveLength(1);
      expect(observed[0]).toMatchObject({ method: 'GET', url: PATH, body: '' });
    });
    expect(boundary151.generation).not.toHaveBeenCalled();
    expect(boundary151.provider).not.toHaveBeenCalled();
    expect(memory.calls).toEqual([]);
    expect(memory.profileReads).toEqual([]);
    expect(memory.snapshot()).toBe(before);
  });
});

describe('HTTP151 — middlewares reais e confirmação estrita do serviço', () => {
  it.each([
    { label: 'owner alheio', patch: { ownerId: 2 }, code: 'CONFLICT' },
    { label: 'sessão divergente', patch: { sessionScope: 'a'.repeat(64) }, code: 'CONFLICT' },
    { label: 'geração input divergente', patch: { generation: 4 }, code: 'PRECONDITION_FAILED' },
  ])('$label recusa antes do provider usando POST real', async ({ patch, code }) => {
    const memory = memory151(recovery151(intent151(), 'ausente')), before = memory.snapshot();
    boundary151.provider.mockResolvedValue(memory.client);
    await withHttp151(async ({ client, observed }) => {
      await expect(client.leads151.resultado.mutate({ ...intent151(), ...patch })).rejects.toMatchObject({ data: { code } });
      expect(observed).toHaveLength(1);
      expect(observed[0]).toMatchObject({ method: 'POST', url: PATH });
    });
    expect(boundary151.generation).toHaveBeenCalledTimes(1);
    expect(boundary151.provider).not.toHaveBeenCalled();
    expect(memory.calls).toEqual([]);
    expect(memory.snapshot()).toBe(before);
  });

  it.each([
    { label: 'cookie ausente', headers: { [DATA_GENERATION_HEADER131]: '3' }, code: 'UNAUTHORIZED', ingress: 0 },
    { label: 'header131 ausente', headers: { cookie }, code: 'PRECONDITION_FAILED', ingress: 1 },
  ])('$label não alcança a fronteira DB', async ({ headers, code, ingress }) => {
    await withHttp151(async ({ makeClient }) => {
      const selected: Record<string, string> = {};
      for (const [name, value] of Object.entries(headers)) if (typeof value === 'string') selected[name] = value;
      await expect(makeClient(selected).leads151.resultado.mutate(intent151())).rejects.toMatchObject({ data: { code } });
    });
    expect(boundary151.generation).toHaveBeenCalledTimes(ingress);
    expect(boundary151.provider).not.toHaveBeenCalled();
  });

  it('ingresso131 em manutenção barra resultado POST antes de consultar', async () => {
    boundary151.generation.mockRejectedValueOnce(new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Manutenção131 de fixture.' }));
    await withHttp151(async ({ client }) => {
      await expect(client.leads151.resultado.mutate(intent151())).rejects.toMatchObject({ data: { code: 'PRECONDITION_FAILED' } });
    });
    expect(boundary151.generation).toHaveBeenCalledTimes(1);
    expect(boundary151.provider).not.toHaveBeenCalled();
  });

  it.each(['UUID divergente', 'pedido divergente', 'campo financeiro estranho'] as const)('%s no recibo RPC não vira confirmação HTTP', async label => {
    const i = intent151(), expected = recovery151(i, 'confirmado');
    if (expected.status !== 'confirmado') throw Error('Fixture esperava recibo.');
    const answer = label === 'UUID divergente'
      ? { ...expected, resultado: { ...expected.resultado, requestId: OTHER } }
      : label === 'pedido divergente'
        ? { ...expected, resultado: { ...expected.resultado, request: { ...i.request, texto: 'Outro pedido fictício151' } } }
        : { ...expected, resultado: { ...expected.resultado, sucessoFinanceiro: true } };
    const memory = memory151(answer), before = memory.snapshot();
    boundary151.provider.mockResolvedValue(memory.client);
    await withHttp151(async ({ client, observed }) => {
      await expect(client.leads151.resultado.mutate(i)).rejects.toMatchObject({ data: { code: 'INTERNAL_SERVER_ERROR', httpStatus: 500 } });
      expect(observed).toHaveLength(1);
      expectWire151(observed[0], i);
    });
    expect(memory.calls).toEqual(expectedRpc151(i));
    expect(memory.snapshot()).toBe(before);
  });
});
