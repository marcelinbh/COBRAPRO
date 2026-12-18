// Autoria152. HTTP/1 AF_UNIX Node + httpLink/superjson/tRPC/routers/serviços reais.
// Fronteiras simuladas: autenticação fixture, leitura fresh131 e provider perfil/RPC.
// Sem appRouter, SDK, DB externa, DNS/TCP; execução cabe ao gate do pai.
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
import { canonical151, type Scope151, type Intencao151, type RespostaComando151 } from '../shared/leads151';
import { type IntencaoBridge152, type ReciboBridge152, type ResultadoInputBridge152 } from '../shared/leadsBridge152';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import { sessionScope122 } from './services/autocadastro122Rpc';
import type { TrpcContext } from './_core/context';

const boundary = vi.hoisted(() => ({
  provider: vi.fn(async (): Promise<unknown> => null),
  generation: vi.fn(async (_headers: Record<string, unknown>): Promise<void> => {}),
  user: { id: 1, role: 'user', isCron: false },
}));
vi.mock('./db', () => ({ getSupabaseClientAsync: boundary.provider }));
vi.mock('./services/dataGeneration131', () => ({ assertDataGeneration131: boundary.generation }));
import { router } from './_core/trpc';
import { leads151Router } from './routers/leads151';
import { autocadastro122Router } from './routers/autocadastro122';
const transport = router({ leads151: leads151Router, autocadastro122: autocadastro122Router });
type Transport = typeof transport;
type Fetch152 = NonNullable<Parameters<typeof httpLink<Transport>>[0]['fetch']>;
const ORIGIN = 'http://bridge152-http.invalid'; // Somente rótulo; nunca resolvido na rede.
const LEAD = '11111111-1111-4111-8111-111111111111';
const SOURCE = '22222222-2222-4222-8222-222222222222';
const EVENT = '33333333-3333-4333-8333-333333333333';
const REQUEST = '44444444-4444-4444-8444-444444444444';
const ORIGIN_EVENT = '55555555-5555-4555-8555-555555555555';
const AT = '2026-12-17T17:00:00.123456Z';
const cookie = `${COOKIE_NAME}=fixture-http152-privada`;
const scope: Scope151 = { ownerId: 1, generation: 3, sessionScope: sessionScope51(1, cookie) };
const headers = () => ({ cookie, [DATA_GENERATION_HEADER131]: '3' });
const base = { versao: 'leads_bridge152_v1' as const, ownerId: 1, generation: 3 };
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const importar = (): IntencaoBridge152 => ({ ...scope, requestId: REQUEST, request: { acao: 'importar_autocadastro', solicitacaoId: SOURCE } });
const converter = (): Intencao151 => ({ ...scope, requestId: REQUEST, request: { acao: 'converter', id: LEAD, versaoEsperada: 1, modo: 'vincular', clienteId: 21, candidatosRevisados: true } });
const continuar = (): IntencaoBridge152 => ({ ...scope, requestId: REQUEST, request: { acao: 'decidir_continuidade_autocadastro', id: LEAD, versaoFonteEsperada: 1, decisao: 'continuar_privado', justificativa: 'Revisão privada explícita152' } });
function receipt(i = importar()): ReciboBridge152 {
  return { ...base, requestId: i.requestId, request: i.request, solicitacaoId: SOURCE, leadId: LEAD, versaoFonte: i.request.acao === 'decidir_continuidade_autocadastro' ? 2 : 1, desfecho: 'aplicado',
    clienteId: null, clienteCanonico122Id: null, clienteContinuidadeId: null, estadoSolicitacao: 'pendente',
    eventoOrigemId: ORIGIN_EVENT, eventoLeadId: i.request.acao === 'importar_autocadastro' ? EVENT : null, versaoLead: 1 };
}
function manualConverter(): RespostaComando151 {
  const i = converter();
  return { versao: 'leads151_v1', ownerId: 1, generation: 3, requestId: REQUEST, request: i.request,
    registro: { id: LEAD, userId: 1, nome: 'Pessoa privada152', documento: null, whatsapp: null, email: null, origem: 'manual', origemDescricao: null,
      observacao: null, proximaDescricao: null, proximaEm: null, etapa: 'novo', estado: 'convertido', entradaEtapa: AT, createdAt: AT, updatedAt: AT,
      versao: 2, clienteId: 21, motivo: null, justificativa: null, tipoAlvo: null, alvoId: null },
    evento: { id: EVENT, leadId: LEAD, userId: 1, tipo: 'converter', instante: AT, versao: 2, descricao: 'Conversão privada152' } };
}
type Call = { name: string; args: Record<string, unknown> };
function memory(answer: unknown, rows: unknown[] = [{ id: 31, user_id: 1, perfil: 'gerente', ativo: true }]) {
  const calls: Call[] = [], profiles: unknown[][] = [];
  const state = { resposta: clone(answer), financeiro: [], clientes: [], eventos: [], recibos: [] };
  const client = {
    async rpc(name: string, args: Record<string, unknown>) { calls.push({ name, args: clone(args) }); return { data: clone(state.resposta), error: null, status: 200 }; },
    from(table: string) { profiles.push([table]); return { select(columns: string) { profiles.push(['select', columns]); return {
      eq(column: string, value: number) { profiles.push(['eq', column, value]); return { order(column: string) { profiles.push(['order', column]); return {
        async limit(count: number) { profiles.push(['limit', count]); return { data: rows, error: null, status: 200, count: null }; },
      }; } }; },
    }; } }; },
  };
  return { client, calls, profiles, snapshot: () => canonical151(state) };
}
type Wire = { method: string | undefined; url: string | undefined; headers: IncomingHttpHeaders; body: string };
function unixFetch(socketPath: string): Fetch152 {
  return async (input, init) => {
    const request = new Request(input, init as RequestInit), url = new URL(request.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/trpc/')) throw Error('Destino HTTP152 inesperado.');
    const body = Buffer.from(await request.arrayBuffer()), headers = Object.fromEntries(request.headers.entries());
    headers.host = url.host;
    if (request.body !== null) headers['content-length'] = String(body.byteLength);
    return new Promise<Response>((resolve, reject) => {
      const outgoing = nodeRequest({ socketPath, path: url.pathname + url.search, method: request.method, headers, agent: false, signal: request.signal }, incoming => {
        const chunks: Buffer[] = [];
        incoming.on('data', (chunk: Buffer) => chunks.push(chunk));
        incoming.once('error', reject); incoming.once('aborted', () => reject(Error('Resposta HTTP152 abortada.')));
        incoming.once('end', () => {
          try {
            const h = new Headers();
            for (const [key, v] of Object.entries(incoming.headers)) {
              if (Array.isArray(v)) v.forEach(x => h.append(key, x)); else if (v !== undefined) h.set(key, v);
            }
            resolve(new Response(new Uint8Array(Buffer.concat(chunks)), { status: incoming.statusCode ?? 500, headers: h }));
          } catch (e) { reject(e); }
        });
      });
      outgoing.once('error', reject); outgoing.setTimeout(5000, () => outgoing.destroy(Error('Timeout AF_UNIX152.'))); outgoing.end(body);
    });
  };
}
async function withHttp(run: (h: {
  client: ReturnType<typeof createTRPCProxyClient<Transport>>;
  makeClient: (headers?: Record<string, string>) => ReturnType<typeof createTRPCProxyClient<Transport>>;
  observed: Wire[]; fetch: Fetch152;
}) => Promise<void>) {
  const observed: Wire[] = [], path = `/tmp/l152-http-${randomUUID()}.sock`;
  const server = createHTTPServer({ router: transport, basePath: '/trpc/',
    middleware(req, _res, next) {
      const wire: Wire = { method: req.method, url: req.url, headers: { ...req.headers }, body: '' }, chunks: Buffer[] = [];
      observed.push(wire); req.on('data', (c: Buffer) => chunks.push(Buffer.from(c)));
      req.once('end', () => { wire.body = Buffer.concat(chunks).toString('utf8'); }); next();
    },
    createContext({ req, res }): TrpcContext {
      return { req, res, user: req.headers.cookie === cookie ? { ...boundary.user } : null } as unknown as TrpcContext;
    },
  });
  let listening = false, owned: Awaited<ReturnType<typeof lstat>> | undefined;
  try {
    await new Promise<void>((resolve, reject) => { const error = (e: Error) => reject(e); server.once('error', error);
      server.listen(path, () => { server.off('error', error); listening = true; resolve(); }); });
    owned = await lstat(path);
    if (!owned.isSocket() || owned.uid !== process.getuid?.()) throw Error('Socket152 não pertence ao processo.');
    await chmod(path, 0o600);
    const fetch = unixFetch(path), makeClient = (h: Record<string, string> = headers()) => createTRPCProxyClient<Transport>({ links: [httpLink({ url: `${ORIGIN}/trpc`, transformer: superjson, fetch, headers: h })] });
    await run({ client: makeClient(), makeClient, fetch, observed });
  } finally {
    if (listening) await new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve()));
    if (owned) {
      const remaining = await lstat(path).catch((e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') return undefined; throw e; });
      if (remaining) {
        if (!remaining.isSocket() || remaining.uid !== owned.uid || remaining.ino !== owned.ino || remaining.dev !== owned.dev) throw Error('Recusada limpeza de socket substituído152.');
        await unlink(path);
      }
    }
  }
}
function wirePost(wire: Wire | undefined, path: string, i: unknown) {
  expect(wire).toBeDefined(); expect(wire!.method).toBe('POST'); expect(wire!.url).toBe(`/trpc/${path}`);
  expect(new URL(wire!.url!, ORIGIN).search).toBe('');
  expect(wire!.headers.cookie).toBe(cookie); expect(wire!.headers[DATA_GENERATION_HEADER131]).toBe('3');
  expect(wire!.body).toBe(JSON.stringify(superjson.serialize(i)));
  expect(superjson.deserialize(JSON.parse(wire!.body))).toEqual(i);
}
beforeEach(() => {
  boundary.provider.mockReset().mockResolvedValue(null); boundary.user = { id: 1, role: 'user', isCron: false };
  boundary.generation.mockReset().mockImplementation(async h => {
    if (parseGenerationHeader131(h[DATA_GENERATION_HEADER131]) !== 3) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Geração fresh131 fixture152 divergente.' });
  });
});

describe('HTTP152 — recuperação POST e union histórica sem DB externa', () => {
  it.each(['ausente', 'confirmado'] as const)('recupera importação %s sem writer e intenção inteira no corpo', async status => {
    const i = importar(), answer = status === 'ausente' ? { ...base, status, requestId: REQUEST, request: i.request } : { ...base, status, resultado: receipt(i) };
    const m = memory(answer), before = m.snapshot(); boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client, observed }) => {
      expect(await client.leads151.resultado.mutate(i)).toEqual(answer); wirePost(observed[0], 'leads151.resultado', i);
      expect(observed).toHaveLength(1);
    });
    expect(m.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'resultado', requestId: REQUEST, request: i.request } } }]);
    expect(m.snapshot()).toBe(before); expect(boundary.generation).toHaveBeenCalledTimes(1);
  });
  it('recuperação converter com resultado151 presente na union externa152 preserva recibo histórico', async () => {
    const i = converter(), answer = { ...base, status: 'confirmado', resultado: manualConverter() }, m = memory(answer);
    boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client, observed }) => { expect(await client.leads151.resultado.mutate(i)).toEqual(answer); wirePost(observed[0], 'leads151.resultado', i); });
    expect(m.calls[0]!.name).toBe('rpc_leads151_consultar');
  });
  it('continuidade com justificativa privada multibyte segue POST exato sem PII na URL', async () => {
    const i = continuar(), answer = { ...base, status: 'ausente', requestId: REQUEST, request: i.request }, m = memory(answer);
    boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client, observed }) => { expect(await client.leads151.resultado.mutate(i)).toEqual(answer); wirePost(observed[0], 'leads151.resultado', i);
      expect(observed[0]!.url).not.toContain('justificativa'); expect(Buffer.byteLength(observed[0]!.body)).toBeGreaterThan(observed[0]!.body.length); });
  });
  it('GET em resultado recusa405 antes do ingresso/provider/RPC', async () => {
    await withHttp(async ({ fetch }) => { const r = await fetch(`${ORIGIN}/trpc/leads151.resultado`, { method: 'GET', headers: headers() }); expect(r.status).toBe(405); });
    expect(boundary.provider).not.toHaveBeenCalled(); expect(boundary.generation).not.toHaveBeenCalled();
  });
  it.each([{ ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }])('escopo divergente não chega ao provider %#', async patch => {
    await withHttp(async ({ client }) => { await expect(client.leads151.resultado.mutate({ ...importar(), ...patch })).rejects.toThrow(); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
  it.each(['cookie', 'generation'] as const)('%s ausente bloqueia antes de provider', async missing => {
    await withHttp(async ({ makeClient }) => { const h = headers(); if (missing === 'cookie') delete (h as Partial<typeof h>).cookie; else delete (h as Partial<typeof h>)[DATA_GENERATION_HEADER131];
      await expect(makeClient(h).leads151.resultado.mutate(importar())).rejects.toThrow(); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
  it('manutenção131 bloqueia resultado antes de provider', async () => {
    boundary.generation.mockRejectedValueOnce(new TRPCError({ code: 'PRECONDITION_FAILED', message: 'Manutenção fixture152.' }));
    await withHttp(async ({ client }) => { await expect(client.leads151.resultado.mutate(importar())).rejects.toMatchObject({ data: { code: 'PRECONDITION_FAILED' } }); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
  it.each([{ ownerId: 2 }, { generation: 4 }, { requestId: SOURCE }, { fonte: null }])('resposta malformada/alheia não vira sucesso HTTP %#', async patch => {
    const answer = { ...base, status: 'confirmado', resultado: { ...receipt(), ...patch } }, m = memory(answer), before = m.snapshot();
    boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client }) => { await expect(client.leads151.resultado.mutate(importar())).rejects.toMatchObject({ data: { code: 'INTERNAL_SERVER_ERROR' } }); });
    expect(m.calls).toHaveLength(1); expect(m.snapshot()).toBe(before);
  });
});

describe('HTTP152 — mutações mínimas, fonte separada e perfil humano', () => {
  it.each(['importar', 'sincronizar', 'decidir'] as const)('rota %s usa exatamente rpc_leads151_comando', async action => {
    const i = action === 'importar' ? importar() : action === 'decidir' ? continuar() : { ...importar(), request: { acao: 'sincronizar_autocadastro' as const, id: LEAD } };
    const m = memory(receipt(i)); boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client, observed }) => {
      if (action === 'importar') await client.leads151.importarAutocadastro.mutate(i as ReturnType<typeof importar> & { request: { acao: 'importar_autocadastro'; solicitacaoId: string } });
      else if (action === 'decidir') await client.leads151.decidirContinuidadeAutocadastro.mutate(i as ReturnType<typeof continuar> & { request: { acao: 'decidir_continuidade_autocadastro'; id: string; versaoFonteEsperada: number; decisao: 'continuar_privado'; justificativa: string } });
      else await client.leads151.sincronizarAutocadastro.mutate({ ...scope, requestId: REQUEST, request: { acao: 'sincronizar_autocadastro', id: LEAD } });
      expect(observed[0]!.method).toBe('POST');
    });
    expect(m.calls).toEqual([{ name: 'rpc_leads151_comando', args: { p_user_id: 1, p_generation: 3, p_request_id: REQUEST, p_request: i.request } }]);
  });
  it('fonte manual própria é query separada STABLE, sem fields sources em lista/detalhe', async () => {
    const answer = { ...base, leadId: LEAD, fonte: null, cliente: null, eventos: [], nextCursor: null }, m = memory(answer);
    boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client }) => { expect(await client.leads151.fonteAutocadastro.query({ ...scope, id: LEAD, cursor: null })).toEqual(answer); });
    expect(m.calls).toEqual([{ name: 'rpc_leads151_consultar', args: { p_user_id: 1, p_generation: 3, p_request: { acao: 'fonte_autocadastro', id: LEAD, cursor: null } } }]);
    expect(boundary.generation).toHaveBeenCalledTimes(1);
  });
  it.each([{ id: 1, role: 'user', isCron: true }, { id: 1, role: 'koletor', isCron: false }])('humano inválido %o nega antes do provider', async user => {
    boundary.user = user;
    await withHttp(async ({ client }) => { await expect(client.leads151.resultado.mutate(importar())).rejects.toMatchObject({ data: { code: 'FORBIDDEN' } }); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
  it.each([
    { rows: [{ id: 31, user_id: 1, perfil: 'koletor', ativo: true }] }, { rows: [{ id: 31, user_id: 1, perfil: 'admin', ativo: false }] },
    { rows: [{ id: 31, user_id: 1, perfil: 'gerente', ativo: true }, { id: 32, user_id: 1, perfil: 'admin', ativo: true }] },
  ])('perfil proibido/inativo/ambíguo nega até users.role admin sem RPC %#', async ({ rows }) => {
    boundary.user.role = 'admin'; const m = memory({ ...base, status: 'ausente', requestId: REQUEST, request: importar().request }, rows);
    boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client }) => { await expect(client.leads151.resultado.mutate(importar())).rejects.toMatchObject({ data: { code: 'FORBIDDEN' } }); });
    expect(m.calls).toHaveLength(0); expect(m.profiles).toContainEqual(['limit', 2]);
  });
});

describe('HTTP152 — compatibilidade122 com geração explícita de produção', () => {
  it('sessao122 conserva somente owner/sessionScope122 e exige geração/perfil', async () => {
    const m = memory(null); boundary.provider.mockResolvedValue(m.client);
    await withHttp(async ({ client }) => { const result = await client.autocadastro122.sessao.query();
      expect(result).toEqual({ ownerId: 1, sessionScope: sessionScope122(1, cookie) }); expect(result.sessionScope).not.toBe(scope.sessionScope); });
    expect(m.calls).toHaveLength(0); expect(boundary.generation).toHaveBeenCalledTimes(1); expect(m.profiles).toContainEqual(['limit', 2]);
  });
  it('executar122 usa fachada152 com g validada e DTO122 literal', async () => {
    const answer = { ownerId: 1, status: 'links', links: [] }, m = memory(answer); boundary.provider.mockResolvedValue(m.client);
    const input = { sessionScope: sessionScope122(1, cookie), pedido: { acao: 'listar' as const } };
    await withHttp(async ({ client, observed }) => { expect(await client.autocadastro122.executar.mutate(input)).toEqual(answer); wirePost(observed[0], 'autocadastro122.executar', input); });
    expect(m.calls).toEqual([{ name: 'rpc_privado_autocadastro152', args: { p_user_id: 1, p_generation: 3, p_pedido: { acao: 'listar' } } }]);
  });
  it('scope151 não substitui scope122 e não alcança provider', async () => {
    await withHttp(async ({ client }) => { await expect(client.autocadastro122.executar.mutate({ sessionScope: scope.sessionScope, pedido: { acao: 'listar' } })).rejects.toMatchObject({ data: { code: 'CONFLICT' } }); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
  it('sessao122 sem header fresh não obtém perfil nem fabrica g0', async () => {
    await withHttp(async ({ makeClient }) => { await expect(makeClient({ cookie }).autocadastro122.sessao.query()).rejects.toMatchObject({ data: { code: 'PRECONDITION_FAILED' } }); });
    expect(boundary.provider).not.toHaveBeenCalled();
  });
});
