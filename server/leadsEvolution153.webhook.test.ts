// Autoria153: handler registerWebhookRoutes/processWebhookEvent REAL, fronteira DB fake.
import type { Request, Response, Router } from 'express';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ db: vi.fn(), history: vi.fn(), generation: vi.fn(), retired: vi.fn(), env: { evolutionWebhookToken: 'fixture-webhook153-not-secret', evolutionWebhookAllowLegacyQuery: false } }));
vi.mock('./db', () => ({ getSupabaseClientAsync: h.db }));
vi.mock('./_core/env', () => ({ ENV: h.env }));
vi.mock('./services/dataGeneration131', () => ({ readDataGeneration131: h.generation }));
vi.mock('./services/retiredEvolution131', async importOriginal => ({ ...await importOriginal<typeof import('./services/retiredEvolution131')>(), readRetiredEvolution131: h.retired }));
vi.mock('./services/notificacoes.operational.safe', () => ({ persistirHistoricoWhatsApp: h.history }));
// Não há provider executável nesta suíte: qualquer chamada por engano falha.
vi.mock('./services/evolutionClient', () => ({ enviarMensagemEvolution: () => { throw Error('Provider proibido em webhook153'); } }));
import { registerWebhookRoutes, processWebhookEvent } from './webhookRoutes';
import { retiredEvolutionHash131 } from './services/retiredEvolution131';
const ID = 'fake-id153', OWNER = 7;
const receipt = (id = ID, status: unknown = 'READ') => ({ keyId: id, status });
const payload = (updates: unknown = [receipt()], instance = 'user-7') => ({ event: 'messages.update', instance, ownerId: 999, generation: 888, data: updates });
function database() {
  const events: Array<Record<string, unknown>> = [], calls: Array<Record<string, unknown>> = [], order: string[] = [], updates: unknown[] = [];
  const linked = new Map<string, number>(), orphan = new Map<string, number>();
  const controls = { legacy: false, collision: false, fail: false, malformed: false, noMigration: false, foreignRow: false };
  const rank = { aceito_evolution: 1, entregue: 2, lido: 3 } as Record<string, number>;
  const client = {
    async rpc(name: string, args: Record<string, unknown>) {
      expect(name).toBe('rpc_leads_evolution153_recibo'); order.push('rpc153'); calls.push({ ...args });
      expect(Object.keys(args).sort()).toEqual(['p_generation', 'p_message_id', 'p_owner', 'p_status']);
      expect(args.p_owner).toBe(OWNER); expect(args.p_generation).toBe(3);
      if (controls.fail) throw Error('persistência fake');
      if (controls.noMigration) return { data: null, error: { code: 'PGRST202' } };
      // Revalidação atômica do SQL: família legada + família153 nunca atribuem ID colidido.
      if (controls.collision || (controls.legacy && linked.has(args.p_message_id as string))) return { data: null, error: { code: '23505' } };
      if (controls.malformed) return { data: { tratado: true, associado: true, telefone: 'forjado' }, error: null };
      const id = args.p_message_id as string, value = rank[args.p_status as string]!;
      if (linked.has(id)) { linked.set(id, Math.max(linked.get(id)!, value)); return { data: { tratado: true, associado: true }, error: null }; }
      if (controls.legacy) return { data: { tratado: false, associado: false }, error: null };
      orphan.set(id, Math.max(orphan.get(id) ?? 0, value));
      return { data: { tratado: true, associado: false }, error: null };
    },
    from(table: string) {
      if (table === 'whatsapp_eventos') return { insert: async (event: Record<string, unknown>) => { events.push(event); return { error: null }; } };
      if (table === 'whatsapp_outbox') return {
        select: (cols: string) => { expect(cols).toBe('id, user_id, tipo, parcela_id, cliente_id'); return { eq: (column: string, owner: unknown) => { expect([column, owner]).toEqual(['user_id', OWNER]); return { eq: async (columnId: string, id: string) => { expect(columnId).toBe('provider_message_id'); order.push('lookup-legado'); return { data: controls.legacy ? [{ id: 'fake-outbox153', user_id: controls.foreignRow ? 8 : OWNER, tipo: 'cobranca', cliente_id: 20, parcela_id: 10 }] : [], error: null }; } }; } }; },
        update: (values: unknown) => ({ eq: (_column: string, id: string) => ({ eq: async (_ownerCol: string, owner: number) => { updates.push({ values, id, owner }); return { error: null }; } }) }),
      };
      if (table === 'configuracoes') return { upsert: async (data: unknown) => { updates.push(data); return { error: null }; } };
      throw Error('Tabela inesperada: ' + table);
    },
  };
  // Simula somente a associação atômica requerida em FINALIZAR; não chama envio novamente.
  const associate = (id: string) => { linked.set(id, Math.max(linked.get(id) ?? 1, orphan.get(id) ?? 0)); orphan.delete(id); };
  return { client, events, calls, order, linked, orphan, updates, controls, associate };
}
async function route(options: { token?: string; query?: string; body?: unknown } = {}) {
  let actual: ((req: Request, res: Response) => Promise<unknown>) | undefined;
  const app = { post(path: string, handler: typeof actual) { expect(path).toBe('/api/webhook/evolution'); actual = handler; }, get: vi.fn() };
  registerWebhookRoutes(app as unknown as Router);
  const req = { header: (name: string) => { expect(name).toBe('x-cobrapro-webhook-token'); return options.token; }, query: { token: options.query }, body: options.body ?? payload() };
  const res = { status: vi.fn(), json: vi.fn() }; res.status.mockReturnValue(res); res.json.mockReturnValue(res);
  await actual!(req as unknown as Request, res as unknown as Response); return res;
}
let db: ReturnType<typeof database>;
beforeEach(() => {
  vi.resetAllMocks(); db = database(); h.db.mockResolvedValue(db.client); h.generation.mockResolvedValue({ generation: 3, maintenance: false }); h.retired.mockResolvedValue(new Set());
  h.history.mockResolvedValue(undefined); h.env.evolutionWebhookToken = 'fixture-webhook153-not-secret'; h.env.evolutionWebhookAllowLegacyQuery = false;
  vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('Rede proibida em webhook153'); }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const auth = () => h.env.evolutionWebhookToken;

describe('Webhook153 autenticado, correlação privada e ramos legados preservados', () => {
  it('associado:true processa153 sem caminho legado, owner só da instância', async () => {
    db.linked.set(ID, 1); const r = await route({ token: auth() }); expect(r.status).toHaveBeenCalledWith(200); expect(db.linked.get(ID)).toBe(3);
    expect(db.calls).toEqual([{ p_owner: OWNER, p_generation: 3, p_message_id: ID, p_status: 'lido' }]); expect(db.order).toEqual(['lookup-legado', 'rpc153']); expect(h.history).not.toHaveBeenCalled(); expect(db.updates).toEqual([]);
    expect(JSON.stringify(db.events)).not.toContain('999'); expect(JSON.stringify(db.events)).not.toContain('888');
  });
  it('órfão153 associado:false persiste mas NÃO consome receipt precoce legado:503', async () => {
    const r = await route({ token: auth() }); expect(r.status).toHaveBeenCalledWith(503); expect(db.orphan.get(ID)).toBe(3); expect(h.history).not.toHaveBeenCalled();
    db.associate(ID); expect(db.linked.get(ID)).toBe(3); expect(db.orphan.size).toBe(0);
    const replay = await route({ token: auth(), body: payload([receipt(ID, 'DELIVERY_ACK')]) }); expect(replay.status).toHaveBeenCalledWith(200); expect(db.linked.get(ID)).toBe(3);
  });
  it('órfão quando legado aparece segue caminho original e aceita retry sem153', async () => {
    expect((await route({ token: auth() })).status).toHaveBeenCalledWith(503);
    db.controls.legacy = true;
    expect((await route({ token: auth() })).status).toHaveBeenCalledWith(200); expect(h.history).toHaveBeenCalledTimes(1); expect(db.updates).toHaveLength(1);
  });
  it('replay/out-of-order não regride receipt153', async () => {
    db.linked.set(ID, 1);
    for (const status of ['READ', 'DELIVERY_ACK', 'SENT', 'READ']) expect((await route({ token: auth(), body: payload([receipt(ID, status)]) })).status).toHaveBeenCalledWith(200);
    expect(db.linked.get(ID)).toBe(3); expect(h.history).not.toHaveBeenCalled();
  });
  it('colisão entre duas famílias retorna503 sem atualizar153 nem legado', async () => {
    db.controls.legacy = true; db.linked.set(ID, 1);
    const r = await route({ token: auth() }); expect(r.status).toHaveBeenCalledWith(503); expect(db.linked.get(ID)).toBe(1); expect(h.history).not.toHaveBeenCalled(); expect(db.updates).toEqual([]);
  });
  it('retired131 encerra antes de evento/RPC/legacy', async () => {
    h.retired.mockResolvedValue(new Set([retiredEvolutionHash131(OWNER, ID)]));
    expect((await route({ token: auth() })).status).toHaveBeenCalledWith(200); expect(db.calls).toEqual([]); expect(db.events).toEqual([]); expect(h.history).not.toHaveBeenCalled();
  });
  it('base pré87 permite vínculo legado conhecido; missing outbox permanece503', async () => {
    db.controls.noMigration = true; db.controls.legacy = true;
    expect((await route({ token: auth() })).status).toHaveBeenCalledWith(200); expect(h.history).toHaveBeenCalledTimes(1);
    db.controls.legacy = false; expect((await route({ token: auth() })).status).toHaveBeenCalledWith(503);
  });
  it.each(['ausente', 'invalido', 'queryOnly'])('token %s recusa antes de DB', async token => {
    const r = await route(token === 'queryOnly' ? { query: auth() } : { token: token === 'invalido' ? 'wrong' : undefined }); expect(r.status).toHaveBeenCalledWith(401); expect(h.db).not.toHaveBeenCalled();
  });
  it('token não configurado503, manutenção503 sem RPC', async () => {
    h.env.evolutionWebhookToken = ''; expect((await route()).status).toHaveBeenCalledWith(503); expect(h.db).not.toHaveBeenCalled();
    h.env.evolutionWebhookToken = 'fixture-webhook153-not-secret'; h.generation.mockResolvedValue({ generation: 3, maintenance: true }); expect((await route({ token: auth() })).status).toHaveBeenCalledWith(503); expect(db.calls).toEqual([]);
  });
  it.each(['fail', 'malformed', 'foreignRow'])('falha %s nunca confirma status', async flag => {
    if (flag === 'fail') db.controls.fail = true; if (flag === 'malformed') db.controls.malformed = true; if (flag === 'foreignRow') { db.controls.legacy = true; db.controls.foreignRow = true; }
    expect((await route({ token: auth() })).status).toHaveBeenCalledWith(503); expect(h.history).not.toHaveBeenCalled();
  });
  it('IDs/status não confiáveis e mensagens recebidas não chamam RPC', async () => {
    const candidates = [{ key: { id: ID, fromMe: false }, update: { status: 'READ' } }, { keyId: '', status: 'READ' }, { keyId: ID, status: 'UNKNOWN' }, { keyId: 'x'.repeat(257), status: 'READ' }, { keyId: ID, key: { id: 'outro' }, status: 'READ' }];
    await processWebhookEvent(payload(candidates)); expect(db.calls).toEqual([]); expect(h.history).not.toHaveBeenCalled();
  });
  it('instância malformada/evento fora de allowlist é202 sem DB', async () => {
    const r = await route({ token: auth(), body: payload([receipt()], 'user-07') }); expect(r.status).toHaveBeenCalledWith(202); expect(h.db).not.toHaveBeenCalled();
  });
  it('conexão mantém ramo original e não toca recibos153', async () => {
    const r = await route({ token: auth(), body: { event: 'connection.update', instance: 'user-7', data: { state: 'open' } } }); expect(r.status).toHaveBeenCalledWith(200); expect(db.calls).toEqual([]); expect(db.updates).toEqual([{ chave: 'evolution_connection_state', valor: 'open', user_id: OWNER }]);
  });
});
