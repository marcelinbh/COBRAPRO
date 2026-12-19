// Autoria153, execução do pai. HTTP Node+tRPC reais; AF_UNIX privado, zero rede/PG/provider real.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTRPCProxyClient, httpLink } from '@trpc/client';
import { TRPCError } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { request as nodeRequest } from 'node:http';
import { randomUUID } from 'node:crypto';
import { chmod, lstat, unlink } from 'node:fs/promises';
import superjson from 'superjson';
import { COOKIE_NAME } from '../shared/const';
import { DATA_GENERATION_HEADER131, parseGenerationHeader131 } from '../shared/dataGeneration131';
import { canonical151, type Scope151 } from '../shared/leads151';
import { type Resultado153, type PrepararInput153 } from '../shared/leadsEvolution153';
import { sessionScope51 } from './services/obrigacoes51Rpc';
import { hashPedido153 } from './services/leadsEvolution153';
import type { TrpcContext } from './_core/context';
const h = vi.hoisted(() => ({ db: vi.fn(), sdk: vi.fn(), generation: vi.fn(), send: vi.fn() }));
vi.mock('./db', () => ({ getSupabaseClientAsync: h.db }));
vi.mock('./_core/sdk', () => ({ sdk: { authenticateRequest: h.sdk } }));
vi.mock('./services/dataGeneration131', () => ({ assertDataGeneration131: h.generation }));
vi.mock('./services/evolutionClient', () => ({ enviarMensagemEvolution: h.send }));
import { router } from './_core/trpc';
import { leads151Router } from './routers/leads151';
const app = router({ leads151: leads151Router });
type App = typeof app;
type HttpFetch = NonNullable<Parameters<typeof httpLink<App>>[0]['fetch']>;
const ORIGIN = 'http://l153-http.invalid'; // Rótulo, jamais resolvido por DNS.
const LEAD = '11111111-1111-4111-8111-111111111111', REQUEST = '22222222-2222-4222-8222-222222222222';
const PREP = '33333333-3333-4333-8333-333333333333', ATTEMPT = '44444444-4444-4444-8444-444444444444';
const cookie = `${COOKIE_NAME}=fixture-http153`;
const scope: Scope151 = { ownerId: 1, generation: 3, sessionScope: sessionScope51(1, cookie) };
const headers = () => ({ cookie, [DATA_GENERATION_HEADER131]: '3' });
const intent = (): PrepararInput153 => ({ ...scope, requestId: REQUEST, pedido: { leadId: LEAD, versaoEsperada: 1, texto: 'Texto privado153\n' + 'á'.repeat(3982) } });
const confirm = () => ({ ...intent(), preparoId: PREP, confirmado: true as const });
const result = (state: Resultado153['estado'] = 'enviando'): Resultado153 => ({ ...scope, versao: 'leads_evolution153_v1', requestId: REQUEST, pedidoHash: hashPedido153(scope, intent()), leadId: LEAD, estado: state, preparoId: PREP, messageId: null, instante: new Date().toISOString(), motivo: null });
function database() {
  const calls: Array<{ name: string; args: Record<string, unknown> }> = [], profileReads: number[] = [];
  const state = { result: null as Resultado153 | null, claimed: false, profiles: [] as Array<Record<string, unknown>>, changed: false, failed: '', ambiguousRead: false, financeiro: [], eventos151: [], versao151: 1 };
  const client = {
    async rpc(name: string, args: Record<string, unknown>) {
      calls.push({ name, args: JSON.parse(JSON.stringify(args)) });
      const q = args.p_request as Record<string, unknown>;
      if (state.failed && q.acao === state.failed) throw Error('falha fake');
      if (name === 'rpc_leads_evolution153_consultar') return { data: { ...scope, versao: 'leads_evolution153_v1', requestId: REQUEST, pedidoHash: hashPedido153(scope, intent()), leadId: LEAD, estado: state.result ? 'presente' : 'ausente', resultado: state.ambiguousRead && state.result ? { ...state.result, messageId: 'ID-divergente' } : state.result }, error: null };
      if (name === 'rpc_leads_evolution153_historico') return { data: { ...scope, versao: 'leads_evolution153_v1', leadId: LEAD, itens: state.result ? [state.result] : [], proximoCursor: null }, error: null };
      if (name !== 'rpc_leads_evolution153_comando') throw Error('Writer151/financeiro proibido');
      if (q.acao === 'preparar') return { data: { ...scope, versao: 'leads_evolution153_v1', requestId: REQUEST, pedidoHash: hashPedido153(scope, intent()), leadId: LEAD, versaoEsperada: 1, preparoId: PREP, expiraEm: new Date(Date.now() + 600000).toISOString(), destinoMascarado: '+55 ** *****-1234', estado: 'preparado', motivo: null }, error: null };
      if (q.acao === 'reivindicar') {
        if (state.claimed) return { data: { resultado: state.result, claimed: false, attemptId: null, destino: null, leaseAte: null }, error: null };
        state.claimed = true; state.result = result();
        return { data: { resultado: state.result, claimed: true, attemptId: ATTEMPT, destino: '5511999991234', leaseAte: new Date(Date.now() + 60000).toISOString() }, error: null };
      }
      if (q.acao === 'fronteira') return { data: { autorizado: !state.changed, resultado: state.changed ? { ...state.result, estado: 'nao_solicitado' } : state.result }, error: null };
      if (q.acao === 'finalizar') {
        state.result = { ...result(q.disposition === 'aceito' ? 'aceito_evolution' : q.disposition === 'nao_solicitado' ? 'nao_solicitado' : 'desconhecido'), messageId: q.messageId as string | null, motivo: q.motivo as Resultado153['motivo'] };
        if (state.result.estado === 'nao_solicitado') state.claimed = false;
        return { data: state.result, error: null };
      }
      throw Error('Ação desconhecida');
    },
    from(table: string) {
      if (table !== 'koletores') throw Error('Tabela inesperada');
      return { select(columns: string) {
        expect(columns).toBe('id,user_id,perfil,ativo');
        return { eq(column: string, uid: number) {
          expect(column).toBe('user_id'); profileReads.push(uid);
          return { order: (columnName: string) => { expect(columnName).toBe('id'); return { limit: async (count: number) => { expect(count).toBe(2); return { data: state.profiles, error: null }; } }; } };
        } };
      } };
    },
  };
  return { client, calls, profileReads, state };
}
function unixFetch(socketPath: string): HttpFetch {
  return async (input, init) => {
    const req = new Request(input, init as RequestInit), url = new URL(req.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith('/trpc/')) throw Error('URL inesperada');
    const body = Buffer.from(await req.arrayBuffer()), hdr = Object.fromEntries(req.headers.entries());
    hdr.host = url.host; if (req.body !== null) hdr['content-length'] = String(body.byteLength);
    return new Promise<Response>((resolve, reject) => {
      const outgoing = nodeRequest({ socketPath, method: req.method, path: url.pathname + url.search, headers: hdr, agent: false }, incoming => {
        const chunks: Buffer[] = []; incoming.on('data', chunk => chunks.push(Buffer.from(chunk)));
        incoming.once('error', reject); incoming.once('aborted', () => reject(Error('Resposta abortada')));
        incoming.once('end', () => { const responseHeaders = new Headers(); for (const [k, v] of Object.entries(incoming.headers)) { if (Array.isArray(v)) v.forEach(x => responseHeaders.append(k, x)); else if (v !== undefined) responseHeaders.set(k, v); }
          resolve(new Response(new Uint8Array(Buffer.concat(chunks)), { status: incoming.statusCode ?? 500, headers: responseHeaders })); });
      });
      outgoing.once('error', reject); outgoing.setTimeout(5000, () => outgoing.destroy(Error('timeout AF_UNIX153'))); outgoing.end(body);
    });
  };
}
async function withHttp(run: (x: { client: ReturnType<typeof createTRPCProxyClient<App>>; make: (hdr: Record<string, string>) => ReturnType<typeof createTRPCProxyClient<App>>; fetch: HttpFetch; wire: Array<{ method?: string; url?: string; body: string }> }) => Promise<void>, actor: { id: number; role: string; isCron?: boolean } = { id: 1, role: 'user' }) {
  const wire: Array<{ method?: string; url?: string; body: string }> = [], socket = `/tmp/l153-${randomUUID()}.sock`;
  const server = createHTTPServer({ router: app, basePath: '/trpc/',
    middleware(req, _res, next) { const entry = { method: req.method, url: req.url, body: '' }, chunks: Buffer[] = []; wire.push(entry); req.on('data', chunk => chunks.push(Buffer.from(chunk))); req.once('end', () => { entry.body = Buffer.concat(chunks).toString('utf8'); }); next(); },
    createContext({ req, res }) { return { req, res, user: req.headers.cookie === cookie ? actor : null } as unknown as TrpcContext; },
  });
  let owned: Awaited<ReturnType<typeof lstat>> | undefined, listening = false;
  try {
    await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(socket, () => { listening = true; resolve(); }); });
    owned = await lstat(socket); if (!owned.isSocket() || owned.uid !== process.getuid?.()) throw Error('socket não pertence ao processo'); await chmod(socket, 0o600);
    const fetch = unixFetch(socket), make = (hdr: Record<string, string>) => createTRPCProxyClient<App>({ links: [httpLink({ url: `${ORIGIN}/trpc`, headers: hdr, transformer: superjson, fetch })] });
    await run({ client: make(headers()), make, fetch, wire });
  } finally {
    if (listening) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    if (owned) { const rest = await lstat(socket).catch((e: NodeJS.ErrnoException) => { if (e.code !== 'ENOENT') throw e; return undefined; }); if (rest) { if (!rest.isSocket() || rest.dev !== owned.dev || rest.ino !== owned.ino || rest.uid !== owned.uid) throw Error('socket substituído'); await unlink(socket); } }
  }
}
let db: ReturnType<typeof database>;
beforeEach(() => {
  vi.resetAllMocks(); db = database(); h.db.mockResolvedValue(db.client);
  h.sdk.mockResolvedValue({ id: 1, role: 'user', isCron: false });
  h.generation.mockImplementation(async hdr => { if (parseGenerationHeader131(hdr[DATA_GENERATION_HEADER131]) !== 3) throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'generation fake' }); });
  h.send.mockImplementation(async (_u, _p, _t, before: () => Promise<boolean>) => await before() ? { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' } : { ok: false, disposition: 'nao_solicitado' });
});

describe('HTTP153 — mutations POST privadas e zero envio nas leituras', () => {
  it('quatro paths transportam pedido no corpo sem URL/PII e confirmam leitura exata', async () => {
    const before = canonical151({ financeiro: db.state.financeiro, eventos151: db.state.eventos151, versao151: db.state.versao151 });
    await withHttp(async ({ client, wire }) => {
      const p = await client.leads151.prepararEnvioTexto.mutate(intent()); expect(p.preparoId).toBe(PREP); expect(h.send).not.toHaveBeenCalled();
      expect((await client.leads151.resultadoEnvioTexto.mutate(intent())).estado).toBe('ausente'); expect(h.send).not.toHaveBeenCalled();
      expect((await client.leads151.historicoEnvioTexto.mutate({ ...scope, leadId: LEAD, limite: 25, cursor: null })).itens).toEqual([]); expect(h.send).not.toHaveBeenCalled();
      const r = await client.leads151.confirmarEnvioTexto.mutate(confirm()); expect(r.estado).toBe('aceito_evolution'); expect(h.send).toHaveBeenCalledTimes(1);
      expect(h.sdk).toHaveBeenCalledTimes(2); expect(db.profileReads.length).toBe(6);
      expect(wire.map(x => x.url)).toEqual(['leads151.prepararEnvioTexto', 'leads151.resultadoEnvioTexto', 'leads151.historicoEnvioTexto', 'leads151.confirmarEnvioTexto'].map(x => '/trpc/' + x));
      for (const x of wire) { expect(x.method).toBe('POST'); expect(x.url).not.toContain('?'); expect(x.url).not.toContain(REQUEST); expect(x.url).not.toContain('texto'); }
      expect(wire[0]!.body).toBe(JSON.stringify(superjson.serialize(intent()))); expect(wire[3]!.body).toBe(JSON.stringify(superjson.serialize(confirm())));
      for (const key of ['texto', 'destino', 'attemptId', 'leaseAte', 'pedido']) expect(r).not.toHaveProperty(key);
    });
    expect(canonical151({ financeiro: db.state.financeiro, eventos151: db.state.eventos151, versao151: db.state.versao151 })).toBe(before);
    expect(db.calls.every(x => x.name.startsWith('rpc_leads_evolution153_'))).toBe(true);
  });
  it.each(['prepararEnvioTexto', 'confirmarEnvioTexto', 'resultadoEnvioTexto', 'historicoEnvioTexto'])('GET %s é405 sem DB/provider', async path => {
    await withHttp(async ({ fetch }) => { const r = await fetch(`${ORIGIN}/trpc/leads151.${path}`, { method: 'GET', headers: headers() }); expect(r.status).toBe(405); });
    expect(h.db).not.toHaveBeenCalled(); expect(h.send).not.toHaveBeenCalled();
  });
  it.each([{ ownerId: 2 }, { sessionScope: 'b'.repeat(64) }, { generation: 4 }])('scope %j rejeita antes de DB', async patch => {
    await withHttp(async ({ client }) => { await expect(client.leads151.confirmarEnvioTexto.mutate({ ...confirm(), ...patch })).rejects.toBeDefined(); }); expect(h.db).not.toHaveBeenCalled(); expect(h.send).not.toHaveBeenCalled();
  });
  it.each([{ id: 1, role: 'user', isCron: true }, { id: 1, role: 'koletor' }])('cron/role %j rejeita protegido', async actor => {
    await withHttp(async ({ client }) => { await expect(client.leads151.confirmarEnvioTexto.mutate(confirm())).rejects.toMatchObject({ data: { code: 'FORBIDDEN' } }); }, actor); expect(h.send).not.toHaveBeenCalled(); expect(db.calls).toEqual([]);
  });
  it('cookie ausente e header stale recusam antes de DB', async () => {
    await withHttp(async ({ make }) => {
      await expect(make({ [DATA_GENERATION_HEADER131]: '3' }).leads151.confirmarEnvioTexto.mutate(confirm())).rejects.toMatchObject({ data: { code: 'UNAUTHORIZED' } });
      await expect(make({ cookie, [DATA_GENERATION_HEADER131]: '4' }).leads151.confirmarEnvioTexto.mutate(confirm())).rejects.toMatchObject({ data: { code: 'PRECONDITION_FAILED' } });
    }); expect(h.db).not.toHaveBeenCalled(); expect(h.send).not.toHaveBeenCalled();
  });
  it.each([
    { label: 'koletor', rows: [{ id: 1, user_id: 1, perfil: 'koletor', ativo: true }] },
    { label: 'inativo', rows: [{ id: 1, user_id: 1, perfil: 'admin', ativo: false }] },
    { label: 'duplo', rows: [{ id: 1, user_id: 1, perfil: 'admin', ativo: true }, { id: 2, user_id: 1, perfil: 'gerente', ativo: true }] },
  ])('$label barra inclusive usuário admin', async ({ rows }) => {
    db.state.profiles = rows;
    await withHttp(async ({ client }) => { await expect(client.leads151.confirmarEnvioTexto.mutate(confirm())).rejects.toMatchObject({ data: { code: 'FORBIDDEN' } }); }, { id: 1, role: 'admin' }); expect(h.send).not.toHaveBeenCalled(); expect(db.calls).toEqual([]);
  });
});

describe('HTTP153 — callback fresh e finalização incerta', () => {
  it.each(['ownerB', 'cron', 'sessaoRevogada', 'perfil', 'generation', 'leadVersaoDestinoDecisao152'])('troca %s após claim não faz POST fake', async change => {
    let posts = 0;
    h.send.mockImplementation(async (_u, _p, _t, before: () => Promise<boolean>) => {
      if (change === 'ownerB') h.sdk.mockResolvedValue({ id: 2, role: 'user' });
      if (change === 'cron') h.sdk.mockResolvedValue({ id: 1, role: 'user', isCron: true });
      if (change === 'sessaoRevogada') h.sdk.mockRejectedValue(Error('revogada'));
      if (change === 'perfil') db.state.profiles = [{ id: 1, user_id: 1, perfil: 'koletor', ativo: true }];
      if (change === 'generation') h.generation.mockRejectedValue(new TRPCError({ code: 'PRECONDITION_FAILED', message: 'mudou' }));
      if (change === 'leadVersaoDestinoDecisao152') db.state.changed = true;
      if (await before()) { posts++; return { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' }; }
      return { ok: false, disposition: 'nao_solicitado' };
    });
    await withHttp(async ({ client }) => { expect((await client.leads151.confirmarEnvioTexto.mutate(confirm())).estado).toBe('nao_solicitado'); }); expect(posts).toBe(0);
  });
  it('SDK da segunda leitura falha após fronteira: unknown, nunca retry', async () => {
    h.sdk.mockResolvedValueOnce({ id: 1, role: 'user' }).mockRejectedValueOnce(Error('revogação'));
    await withHttp(async ({ client }) => { expect((await client.leads151.confirmarEnvioTexto.mutate(confirm())).estado).toBe('desconhecido'); expect((await client.leads151.confirmarEnvioTexto.mutate(confirm())).estado).toBe('desconhecido'); }); expect(h.send).toHaveBeenCalledTimes(1);
  });
  it('duplo clique/replay HTTP mantém um único claim/provider', async () => {
    await withHttp(async ({ client }) => { const r = await Promise.all([client.leads151.confirmarEnvioTexto.mutate(confirm()), client.leads151.confirmarEnvioTexto.mutate(confirm())]); expect(r.map(x => x.estado)).toContain('aceito_evolution'); await client.leads151.confirmarEnvioTexto.mutate(confirm()); }); expect(h.send).toHaveBeenCalledTimes(1);
  });
  it.each(['semID', 'timeout', 'finalizar', 'readback'])('%s pós-fronteira nunca é aceite externo', async failure => {
    if (failure === 'finalizar') db.state.failed = 'finalizar';
    if (failure === 'readback') db.state.ambiguousRead = true;
    h.send.mockImplementation(async (_u, _p, _t, before: () => Promise<boolean>) => { await before(); if (failure === 'timeout') throw Error('timeout'); return failure === 'semID' ? { ok: true, disposition: 'aceito' } : { ok: true, disposition: 'aceito', providerMessageId: 'fake-id153' }; });
    await withHttp(async ({ client }) => { const r = await client.leads151.confirmarEnvioTexto.mutate(confirm()); expect(r.estado).toBe('desconhecido'); expect(r.messageId).toBeNull(); }); expect(h.send).toHaveBeenCalledTimes(1);
  });
});
