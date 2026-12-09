import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { createServer, request, type Server } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { timingSafeEqual } from 'node:crypto';
import { persistirHistoricoWhatsApp } from './services/notificacoes.operational.safe';
import { processWebhookEvent, registerWebhookRoutes } from './webhookRoutes';
import { maintenanceHttp131, getDrainMetrics131 } from './services/maintenanceHttp131';
import { DATA_GENERATION_KEY131 } from '../shared/dataGeneration131';
import { MAX_RETIRED_EVOLUTION_HASHES131, RETIRED_EVOLUTION_KEY131, parseRetiredEvolution131, readRetiredEvolution131, retiredEvolutionHash131 } from './services/retiredEvolution131';

const h = vi.hoisted(() => ({ get: vi.fn(), env: { evolutionWebhookToken: 'synthetic-evolution131', evolutionWebhookAllowLegacyQuery: false } }));
vi.mock('./db', () => ({ getSupabaseClientAsync: h.get }));
vi.mock('./_core/env', () => ({ ENV: h.env }));
const OWNER = 7;
const OLD = 'synthetic-retired-131';
const CURRENT = 'synthetic-current-131';
const marker = (hashes: string[] = [retiredEvolutionHash131(OWNER, OLD)]) => ({ version: 1, from_generation: 0, hashes });
const receipt = (id: string, status: unknown = 'READ') => ({ key: { id, fromMe: true }, update: { status }, user_id: 999, remoteJid: 'synthetic-private-jid' });
const payload = (updates: unknown[] = [receipt(OLD)], instance = 'user-7') => ({ event: 'MESSAGES_UPDATE', instance, user_id: 999, data: updates });

type Result = { data?: any; error: any };
function database() {
  const events: any[] = [], selections: [number, string][] = [], writes: any[] = [], reads: any[] = [];
  const configs = new Map<string, unknown>([['preserved-provider-config', { synthetic: 'unchanged' }]]);
  const control = {
    generation: 1, maintenance: false, markerRows: [{ valor: marker() }] as any,
    stateRows: undefined as any, markerError: null as any, stateError: null as any,
    missing: false, badOwner: false, errorAt: '', historical: null as string | null,
    markerWait: undefined as (() => Promise<void>) | undefined,
  };
  const from = vi.fn((table: string) => {
    const filters: [string, any][] = [];
    let operation = 'select', values: any;
    const valueOf = (key: string) => filters.find(([column]) => column === key)?.[1];
    async function result(): Promise<Result> {
      if (table === 'configuracoes' && operation === 'select') {
        const key = valueOf('chave');
        reads.push({ key, filters: [...filters] });
        if (key === DATA_GENERATION_KEY131) return { data: control.stateRows === undefined ? [{ valor: { generation: control.generation, maintenance: control.maintenance } }] : control.stateRows, error: control.stateError };
        expect(key).toBe(RETIRED_EVOLUTION_KEY131);
        if (control.markerWait) await control.markerWait();
        return { data: control.markerRows, error: control.markerError };
      }
      if (table === 'configuracoes' && operation === 'upsert') {
        writes.push({ table, values });
        expect(values).toEqual({ chave: 'evolution_connection_state', valor: 'open', user_id: OWNER });
        configs.set('evolution_connection_state', values.valor);
        return { error: control.errorAt === 'connection' ? { message: 'synthetic-provider-private' } : null };
      }
      if (table === 'whatsapp_eventos' && operation === 'insert') {
        events.push(values); writes.push({ table, values });
        return { error: control.errorAt === 'event' ? { message: 'synthetic-provider-private' } : null };
      }
      if (table === 'whatsapp_outbox' && operation === 'select') {
        const owner = valueOf('user_id'), id = valueOf('provider_message_id');
        selections.push([owner, id]);
        return { data: control.missing ? [] : [{ id: 'synthetic-outbox-' + id, user_id: control.badOwner ? 8 : owner, tipo: 'cobranca' }], error: control.errorAt === 'outbox' ? { message: 'synthetic-provider-private' } : null };
      }
      if (table === 'notificacoes_log' && operation === 'insert') {
        writes.push({ table, values });
        if (control.errorAt === 'history') return { data: null, error: { code: 'synthetic' } };
        if (control.historical) return { data: null, error: { code: '23505' } };
        control.historical = values.status;
        return { data: { id: 'synthetic-history', status: values.status, createdAt: 'synthetic-time' }, error: null };
      }
      if (table === 'notificacoes_log' && operation === 'select') return { data: { id: 'synthetic-history', status: control.historical, createdAt: 'synthetic-time' }, error: null };
      if (operation === 'update' && ['notificacoes_log', 'whatsapp_outbox'].includes(table)) {
        writes.push({ table, values, filters: [...filters] });
        expect(valueOf('user_id')).toBe(OWNER);
        if (table === 'notificacoes_log' && values.status) {
          expect(valueOf('status')).toBe(control.historical); control.historical = values.status;
        }
        return { data: values.status ? { id: 'synthetic-history', status: control.historical } : null, error: null };
      }
      throw Error('Unexpected synthetic operation ' + table + '/' + operation);
    }
    const chain: any = {
      select: vi.fn((columns: string) => {
        if (table === 'configuracoes') expect(columns).toBe('valor');
        return chain;
      }),
      eq: vi.fn((column: string, value: any) => { filters.push([column, value]); return chain; }),
      is: vi.fn((column: string, value: any) => { expect([column, value]).toEqual(['user_id', null]); filters.push([column, value]); return chain; }),
      limit: vi.fn((size: number) => { expect(size).toBe(2); expect(filters).toContainEqual(['user_id', null]); return result(); }),
      insert: vi.fn((v: any) => { operation = 'insert'; values = v; return chain; }),
      update: vi.fn((v: any) => { operation = 'update'; values = v; return chain; }),
      upsert: vi.fn((v: any, options: any) => { operation = 'upsert'; values = v; expect(options).toEqual({ onConflict: 'chave,user_id' }); return chain; }),
      maybeSingle: result,
      then: (resolve: any, reject: any) => result().then(resolve, reject),
    };
    return chain;
  });
  return { client: { from }, from, events, selections, writes, reads, configs, control };
}
let db: ReturnType<typeof database>;
const servers: Server[] = [];
async function http(body: unknown, token: string | undefined = h.env.evolutionWebhookToken, gated = false) {
  const app = express();
  if (gated) app.use(maintenanceHttp131);
  app.use(express.json()); registerWebhookRoutes(app);
  const server = createServer(app); servers.push(server);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  return new Promise<{ status: number; body: any }>((resolve, reject) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token !== undefined) headers['x-cobrapro-webhook-token'] = token;
    const req = request({ host: '127.0.0.1', port: (server.address() as any).port, path: '/api/webhook/evolution', method: 'POST', headers }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => { text += chunk; });
      res.on('end', () => resolve({ status: res.statusCode!, body: JSON.parse(text) }));
    });
    req.once('error', reject); req.end(JSON.stringify(body));
  });
}
function noWriters() { expect(db.events).toEqual([]); expect(db.selections).toEqual([]); expect(db.writes).toEqual([]); }
beforeEach(() => {
  vi.resetAllMocks(); db = database(); h.get.mockResolvedValue(db.client);
  h.env.evolutionWebhookToken = 'synthetic-evolution131'; h.env.evolutionWebhookAllowLegacyQuery = false;
  vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('External fetch forbidden'); }));
});
afterEach(async () => {
  await Promise.all(servers.splice(0).map(s => new Promise<void>(resolve => s.close(() => resolve()))));
  expect(fetch).not.toHaveBeenCalled(); expect(getDrainMetrics131().inFlight).toBe(0);
  vi.unstubAllGlobals(); vi.restoreAllMocks();
});

describe('APP131 exact technical marker', () => {
  it('uses exact JS SHA256 UTF8 decimal owner and JS trim, including Unicode and maximum owner', () => {
    for (const owner of [1, OWNER, Number.MAX_SAFE_INTEGER]) {
      const id = '\u00a0\ufeffsynthetic-é-😀\t';
      expect(retiredEvolutionHash131(owner, id)).toBe(createHash('sha256').update('cobrapro:evolution:131:' + String(owner) + ':' + id.trim(), 'utf8').digest('hex'));
    }
    expect(retiredEvolutionHash131(OWNER, OLD)).not.toBe(retiredEvolutionHash131(8, OLD));
    expect(retiredEvolutionHash131(OWNER, 'X'.repeat(256))).toMatch(/^[0-9a-f]{64}$/);
  });
  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN, Infinity])('rejects unsafe owner %s', owner => {
    expect(() => retiredEvolutionHash131(owner, OLD)).toThrow('MARCADOR_EVOLUTION131_INDISPONIVEL');
  });
  it.each(['', ' \t', 'X'.repeat(257)])('rejects invalid ID length/empty %s', id => {
    expect(() => retiredEvolutionHash131(OWNER, id)).toThrow();
  });
  it('accepts exactly 10000 unique lower-case hex64 hashes and empty marker', () => {
    const hashes = Array.from({ length: 10000 }, (_, i) => createHash('sha256').update(String(i)).digest('hex'));
    expect(MAX_RETIRED_EVOLUTION_HASHES131).toBe(10000);
    expect(parseRetiredEvolution131(JSON.stringify(marker(hashes))).size).toBe(10000);
    expect(parseRetiredEvolution131(marker([])).size).toBe(0);
  });
  it.each([
    null, [], '{broken', {}, { ...marker(), version: 2 }, { ...marker(), from_generation: 1 },
    { ...marker(), extra: true }, { ...marker(), hashes: 'invalid' }, marker(['a'.repeat(64), 'a'.repeat(64)]),
    marker(['A'.repeat(64)]), marker(['a'.repeat(63)]), marker([7 as any]),
    marker(['a'.repeat(64) + '\n']), marker(Array(1)),
    marker(Array.from({ length: 10001 }, (_, i) => createHash('sha256').update(String(i)).digest('hex'))),
  ])('rejects malformed marker case %# with no fallback', value => {
    expect(() => parseRetiredEvolution131(value)).toThrow('MARCADOR_EVOLUTION131_INDISPONIVEL');
  });
  it('queries fresh GLOBAL NULL exact one row LIMIT2 on every call and never writes marker', async () => {
    expect((await readRetiredEvolution131(db.client as any)).has(retiredEvolutionHash131(OWNER, OLD))).toBe(true);
    db.control.markerRows = [{ valor: marker([]) }];
    expect((await readRetiredEvolution131(db.client as any)).size).toBe(0);
    db.control.markerRows = [];
    await expect(readRetiredEvolution131(db.client as any)).rejects.toThrow();
    expect(db.reads.map(r => r.key)).toEqual(Array(3).fill(RETIRED_EVOLUTION_KEY131)); noWriters();
  });
});

describe('APP131 real Evolution receipts before any writer', () => {
  it('generation0 retains legacy event bytes, status writer and current missing retry without reading marker', async () => {
    db.control.generation = 0; db.control.markerRows = null;
    expect(await processWebhookEvent(payload())).toBe(true);
    expect(JSON.parse(db.events[0].payload)).toEqual({ event: 'MESSAGES_UPDATE', instance: 'user-7', userId: OWNER, updates: [{ messageId: OLD, status: 'lido' }] });
    expect(db.selections).toEqual([[OWNER, OLD]]); expect(db.control.historical).toBe('lido');
    expect(db.reads.map(r => r.key)).toEqual([DATA_GENERATION_KEY131]);
    db.control.missing = true;
    expect((await http(payload())).status).toBe(503); expect(db.events).toHaveLength(2);
    expect(db.reads.some(r => r.key === RETIRED_EVOLUTION_KEY131)).toBe(false);
  });
  it.each([1, 2, 17])('generation %i all-retired is HTTP200 processed without log/outbox/status/config writer', async generation => {
    db.control.generation = generation;
    const out = await http(payload([receipt(' ' + OLD + ' ')]), h.env.evolutionWebhookToken, true);
    expect(out).toEqual({ status: 200, body: { received: true } }); noWriters();
    expect(db.reads.map(r => r.key)).toEqual([DATA_GENERATION_KEY131, DATA_GENERATION_KEY131, RETIRED_EVOLUTION_KEY131]);
    expect(db.configs.get('preserved-provider-config')).toEqual({ synthetic: 'unchanged' });
  });
  it('mixed nested/flat updates log only current canonical IDs and dispatch only current', async () => {
    const out = await http(payload([receipt(OLD), { keyId: CURRENT, status: 'DELIVERY_ACK', owner: 999 }]));
    expect(out.status).toBe(200); expect(db.selections).toEqual([[OWNER, CURRENT]]);
    expect(JSON.parse(db.events[0].payload)).toEqual({ event: 'MESSAGES_UPDATE', instance: 'user-7', userId: OWNER, updates: [{ messageId: CURRENT, status: 'entregue' }] });
    expect(JSON.stringify(db.writes)).not.toContain(OLD); expect(JSON.stringify(db.writes)).not.toContain('private-jid');
    expect(db.control.historical).toBe('entregue');
  });
  it('cross-owner hash cannot suppress identical ID; payload owner cannot redirect writer', async () => {
    db.control.markerRows = [{ valor: marker([retiredEvolutionHash131(8, OLD)]) }]; db.control.missing = true;
    expect((await http(payload())).status).toBe(503); expect(db.selections).toEqual([[OWNER, OLD]]); expect(db.events).toHaveLength(1);
  });
  it.each([CURRENT, 'synthetic-unknown'])('current/unknown non-retired %s retains legitimate missing-outbox HTTP503 retry', async id => {
    db.control.missing = true;
    expect((await http(payload([receipt(id)]))).status).toBe(503);
    expect(db.events).toHaveLength(1); expect(db.selections).toEqual([[OWNER, id]]);
    expect(db.writes.filter(w => w.table === 'notificacoes_log')).toEqual([]);
  });
  it('mixed retired + current missing never logs retired ID even when current retries', async () => {
    db.control.missing = true;
    expect((await http(payload([receipt(OLD), receipt(CURRENT)]))).status).toBe(503);
    expect(JSON.stringify(db.writes)).not.toContain(OLD); expect(db.selections).toEqual([[OWNER, CURRENT]]);
  });
  it.each(['event', 'outbox', 'history'])('current writer/provider failure %s remains HTTP503', async errorAt => {
    db.control.errorAt = errorAt;
    expect((await http(payload([receipt(CURRENT)]))).status).toBe(503);
    expect(JSON.stringify(db.writes)).not.toContain(OLD);
  });
  it.each([null, [], [{ valor: marker() }, { valor: marker() }], [{ valor: '{broken' }], [{ valor: { ...marker(), extra: true } }], [{ valor: marker(['a'.repeat(64), 'a'.repeat(64)]) }]])('generation>0 absent/invalid/duplicate marker %# returns HTTP503 before any writer', async rows => {
    db.control.markerRows = rows;
    expect((await http(payload())).status).toBe(503); noWriters();
  });
  it.each(['generation', 'marker', 'provider absent', 'provider throws'])('strict reader %s failure never falls back and never writes', async mode => {
    if (mode === 'generation') db.control.stateError = { message: 'synthetic-provider-private' };
    if (mode === 'marker') db.control.markerError = { message: 'synthetic-provider-private' };
    if (mode === 'provider absent') h.get.mockResolvedValue(null);
    if (mode === 'provider throws') h.get.mockRejectedValue(Error('synthetic-provider-private'));
    const out = await http(payload()); expect(out.status).toBe(503); expect(JSON.stringify(out.body)).not.toMatch(/private|stack/); noWriters();
  });
  it('fresh generation after get prevents writer when ingress was open but writer boundary is now maintenance', async () => {
    let n = 0;
    h.get.mockImplementation(async () => { if (++n === 2) db.control.maintenance = true; return db.client; });
    expect((await http(payload([receipt(CURRENT)]), h.env.evolutionWebhookToken, true)).status).toBe(503);
    expect(h.get).toHaveBeenCalledTimes(2); expect(db.reads.map(r => r.key)).toEqual([DATA_GENERATION_KEY131, DATA_GENERATION_KEY131]); noWriters();
  });
  it('maintenance generation0 fails before event without querying marker', async () => {
    db.control.generation = 0; db.control.maintenance = true;
    expect((await http(payload())).status).toBe(503); noWriters();
    expect(db.reads.map(r => r.key)).toEqual([DATA_GENERATION_KEY131]);
  });
  it('marker await cannot mutate captured current ID or owner into another tenant', async () => {
    let release!: () => void; const wait = new Promise<void>(resolve => { release = resolve; });
    db.control.markerWait = () => wait;
    const entry = receipt(CURRENT), body = payload([entry]);
    const pending = processWebhookEvent(body);
    await vi.waitFor(() => expect(db.reads.some(r => r.key === RETIRED_EVOLUTION_KEY131)).toBe(true));
    entry.key.id = 'synthetic-mutated-old'; body.instance = 'user-8'; body.user_id = 8;
    release(); expect(await pending).toBe(true);
    expect(db.selections).toEqual([[OWNER, CURRENT]]); expect(db.events[0].instancia).toBe('user-7');
  });
  it('DB divergent outbox owner still fails before historical/update writers', async () => {
    db.control.badOwner = true;
    expect((await http(payload([receipt(CURRENT)]))).status).toBe(503);
    expect(db.writes.map(w => w.table)).toEqual(['whatsapp_eventos']);
  });
  it.each([0, 1])('valid connection generation%i creates new log/state while reserved/provider configs stay untouched', async generation => {
    db.control.generation = generation;
    expect((await http({ event: 'CONNECTION_UPDATE', instance: 'user-7', data: { instance: { state: ' open ' }, user_id: 999 } })).status).toBe(200);
    expect(db.events).toHaveLength(1); expect(db.configs.get('evolution_connection_state')).toBe('open');
    expect(db.configs.get('preserved-provider-config')).toEqual({ synthetic: 'unchanged' }); expect(db.selections).toEqual([]);
    expect(db.reads.map(r => r.key)).toEqual(generation === 0 ? [DATA_GENERATION_KEY131] : [DATA_GENERATION_KEY131, RETIRED_EVOLUTION_KEY131]);
  });
  it('connection generation>0 requires valid marker before new event/config writer', async () => {
    db.control.markerRows = [];
    expect((await http({ event: 'CONNECTION_UPDATE', instance: 'user-7', data: { state: 'open' } })).status).toBe(503); noWriters();
  });
  it.each(['SENT', 'DELIVERED', 'READ'])('real historical helper preserves monotonic READ against %s', async status => {
    db.control.historical = 'lido';
    expect((await http(payload([receipt(CURRENT, status)]))).status).toBe(200);
    expect(db.control.historical).toBe('lido'); expect(db.writes.filter(w => w.table === 'notificacoes_log' && w.values.status && w.filters)).toEqual([]);
  });
  it('nontraceable receipts stay on existing no-status path, not falsely retired', async () => {
    expect(await processWebhookEvent(payload([{ keyId: OLD, status: 'UNKNOWN' }, { ...receipt(OLD), fromMe: false }, { keyId: OLD, key: { id: CURRENT }, status: 'READ' }]))).toBe(true);
    expect(db.events).toHaveLength(1); expect(JSON.parse(db.events[0].payload).updates).toEqual([]); expect(db.selections).toEqual([]);
  });
  it('existing 50-receipt bound remains unchanged even for retired receipts', async () => {
    expect(await processWebhookEvent(payload([...Array.from({ length: 50 }, () => receipt(OLD)), receipt(CURRENT)]))).toBe(true); noWriters();
  });
  it('original route authentication and allowlist precede any processing/client read', async () => {
    expect((await http(payload(), 'synthetic-wrong')).status).toBe(401); expect(h.get).not.toHaveBeenCalled();
    h.env.evolutionWebhookToken = '';
    expect((await http(payload(), 'synthetic-any')).status).toBe(503); expect(h.get).not.toHaveBeenCalled();
    h.env.evolutionWebhookToken = 'synthetic-evolution131';
    expect((await http({ ...payload(), instance: 'user-07' })).status).toBe(202);
    expect((await http({ ...payload(), event: 'messages.upsert' })).status).toBe(202); expect(h.get).not.toHaveBeenCalled(); noWriters();
  });
  it('negative preserved baseline inserts retired event then missing-outbox throws, unlike new code', async () => {
    // Reconstruct the exact pre-patch source and pin it; no external private fixture dependency.
    let source = readFileSync(new URL('./webhookRoutes.ts', import.meta.url), 'utf8');
    source = source.replace(/^import \{ readDataGeneration131 \} from .*;\n/m, '')
      .replace(/^import \{ readRetiredEvolution131, retiredEvolutionHash131 \} from .*;\n/m, '');
    const guardStart = source.indexOf('  // Re-read after acquiring this client:');
    const writerStart = source.indexOf('  const agora = new Date().toISOString();', guardStart);
    expect(guardStart).toBeGreaterThan(0); expect(writerStart).toBeGreaterThan(guardStart);
    source = source.slice(0, guardStart) + source.slice(writerStart);
    source = source.replace(/      currentUpdates !== undefined\n        \? \{ event, instance: instancia, userId, updates: currentUpdates \}\n        : resumirEventoWebhook/, '      resumirEventoWebhook');
    const branchStart = source.indexOf('  if (currentUpdates !== undefined) {');
    const legacyStart = source.indexOf('  if (event === "MESSAGES_UPDATE") {', branchStart);
    expect(branchStart).toBeGreaterThan(0); expect(legacyStart).toBeGreaterThan(branchStart);
    source = source.slice(0, branchStart) + source.slice(legacyStart);
    expect(createHash('sha256').update(source).digest('hex')).toBe('56952a54eb0ee9160da920f47b421fac11e821c6e5d385e416843298f6b400b7');
    const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    const exports: any = {};
    new Function('require', 'exports', code)((id: string) => {
      if (id === 'node:crypto') return { timingSafeEqual };
      if (id === './db') return { getSupabaseClientAsync: h.get };
      if (id === './_core/env') return { ENV: h.env };
      if (id === './services/notificacoes.operational.safe') return { persistirHistoricoWhatsApp };
      if (id === 'express') return express;
      throw Error('Unexpected baseline dependency ' + id);
    }, exports);
    db.control.missing = true;
    await expect(exports.processWebhookEvent(payload())).rejects.toThrow('Outbox ainda não vinculada');
    expect(db.events).toHaveLength(1); expect(db.selections).toEqual([[OWNER, OLD]]);
    db.events.length = 0; db.selections.length = 0; db.writes.length = 0;
    expect(await processWebhookEvent(payload())).toBe(true); noWriters();
  });
});
