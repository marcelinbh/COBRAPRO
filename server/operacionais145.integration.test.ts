import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTableName } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
const mocks = vi.hoisted(() => ({ getDb: vi.fn(), getSupabaseClientAsync: vi.fn(), resetDb: vi.fn(), generation: vi.fn(), send: vi.fn() }));
vi.mock('./db', () => mocks);
vi.mock('./services/dataGeneration131', () => ({ readDataGeneration131: mocks.generation, assertDataGeneration131: vi.fn() }));
vi.mock('./services/evolutionClient', () => ({ enviarMensagemEvolution: mocks.send, normalizarTelefoneWhatsApp: (v: string) => v }));
import { appRouter } from './routers';
import { lerResumoCaixaDashboard, lerLivroCaixaOperacional145 } from './dashboardLedger';
import { listarEmprestimosSeguros, listarEmprestimosOperacionais145 } from './services/emprestimosListaSegura';
import { listarParcelasEfetivas51 } from './services/parcelas51Leitura';
import { enfileirarMensagemWhatsApp, motivoItemObsoleto } from './services/notificacoesAutomaticas';
import { lerMarcadoresExclusoes145, particionarLedgerExcluidos145 } from './services/emprestimosExcluidos145';
import { contract51Test, parcel51Test, projection51Test } from './services/projection51TestSource';
import type { Tombstone145 } from '../shared/emprestimosExcluidos145';
import { COOKIE_NAME } from '../shared/const';
const uid = 41, today = '2026-11-26';
const ctx: any = { user: { id: uid }, req: { headers: {} }, res: {} };
const account = { id: 7, user_id: uid, nome: 'Caixa sintético', tipo: 'caixa', saldo: '1000.00', ativo: true };
const tx = (id: number, extra: any = {}) => ({ id, user_id: uid, conta_caixa_id: 7, tipo: 'entrada', categoria: 'pagamento_parcela', descricao: null,
  valor: '10.00', data_transacao: today, contrato_id: null, parcela_id: null, createdAt: '2026-11-26T12:00:00Z', ...extra });
const marker = (extra: Partial<Tombstone145> = {}): Tombstone145 => ({ contratoId: 1, parcelaIds: [3], transacaoIds: [90], ...extra });
const tables = () => ({ contas_caixa: [{ ...account }], transacoes_caixa: [] as any[], contratos: [{ ...contract51Test }], parcelas: [{ ...parcel51Test }],
  clientes: [{ id: 2, user_id: uid, nome: 'Cliente sintético', whatsapp: '5500000000000', telefone: null, chave_pix: null }], koletores: [] as any[], configuracoes: [] as any[],
  notificacoes_automaticas: [] as any[] });
type Call = { table: string; fields: string; filters: [string, any][]; range?: number[]; limit?: number };
function source() {
  const data: Record<string, any[]> = tables(); const calls: Call[] = [], events: string[] = [];
  let markers: Tombstone145[] = [], markerRead = 0;
  let markerHook: ((n: number) => void) | undefined;
  let markerFailure = false; let snapshot: unknown;
  let fault: ((c: Call, response: any) => any) | undefined;
  const from = (table: string) => {
    const call: Call = { table, fields: '', filters: [] }; const orders: string[] = [];
    const run = (start = 0, end = Number.MAX_SAFE_INTEGER) => {
      calls.push(call); events.push(`read:${table}:${call.fields}`);
      let rows = (data[table] ?? []).filter(r => call.filters.every(([k, v]) => Array.isArray(v) ? v.includes(r[k]) : r[k] === v));
      rows.sort((a, b) => { for (const k of orders) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1; return 0; });
      const keys = call.fields.replaceAll('"', '').split(',').map(k => k.trim());
      const projected = rows.slice(start, end + 1).map(r => Object.fromEntries(keys.filter(k => k in r).map(k => [k, r[k]])));
      const result = { data: projected, count: rows.length, error: null, status: 200 };
      return fault?.(call, result) ?? result;
    };
    const q: any = {
      select: (f: string) => {
        call.fields = f;
        if (table === 'transacoes_caixa') {
          const allowed = new Set(Object.keys(tx(1)));
          for (const key of f.split(',').map(k => k.trim())) if (!allowed.has(key)) throw Error(`Coluna física inexistente: ${key}`);
        }
        return q;
      },
      eq: (k: string, v: any) => { call.filters.push([k, v]); return q; },
      in: (k: string, v: any[]) => { call.filters.push([k, v]); return q; },
      order: (k: string) => { orders.push(k); return q; },
      limit: (n: number) => { call.limit = n; return q; },
      range: (a: number, b: number) => { call.range = [a, b]; return q; },
      maybeSingle: async () => { const r = run(); return { ...r, data: r.data.length === 1 ? r.data[0] : null }; },
      then: (resolve: any, reject: any) => Promise.resolve().then(() => run(call.range?.[0] ?? 0, call.range?.[1] ?? (call.limit ?? Number.MAX_SAFE_INTEGER) - 1)).then(resolve, reject),
      upsert: () => { throw Error('WRITE PROIBIDO'); }, update: () => { throw Error('WRITE PROIBIDO'); }, insert: () => { throw Error('WRITE PROIBIDO'); }, delete: () => { throw Error('WRITE PROIBIDO'); },
    }; return q;
  };
  const rpc = vi.fn(async (name: string, args: Record<string, any>) => {
    events.push(`rpc:${name}`);
    if (name === 'rpc_marcadores_emprestimos_excluidos145') {
      markerHook?.(++markerRead);
      if (markerFailure) return { data: null, error: { code: 'PGRST202' }, status: 503 };
      const all = markers.filter(m => args.p_contrato_ids === null || args.p_contrato_ids.includes(m.contratoId));
      const page = all.filter(m => m.contratoId > args.p_after).slice(0, 500);
      return { data: { ownerId: uid, generation: 8, corte: '2026-11-26T12:00:00Z', total: all.length, itens: structuredClone(page), nextAfter: page.length === 500 && all.at(-1)!.contratoId !== page.at(-1)!.contratoId ? page.at(-1)!.contratoId : null }, error: null };
    }
    if (name === 'rpc_estado_obrigacoes51') return { data: projection51Test(), error: null };
    if (name === 'rpc_lista_emprestimos67') return { data: snapshot, error: null };
    throw Error(`RPC inesperada ${name}`);
  });
  return { client: { from, rpc }, data, calls, events, rpc, setMarkers: (v: Tombstone145[]) => { markers = v; },
    onMarkers: (v: typeof markerHook) => { markerHook = v; }, failMarkers: () => { markerFailure = true; }, setSnapshot: (v: unknown) => { snapshot = v; }, setFault: (v: typeof fault) => { fault = v; } };
}
function drizzle(f: ReturnType<typeof source>) {
  const selections: { table: string; keys: string[]; sql: string }[] = []; const dialect = new PgDialect();
  const db = { select: (columns: Record<string, any>) => {
    let table = '', condition: any, offset = 0, limit = Number.MAX_SAFE_INTEGER;
    const run = () => {
      const compiled = dialect.sqlToQuery(condition); selections.push({ table, keys: Object.keys(columns), sql: compiled.sql });
      const rows = f.data[table].filter(row => {
        for (const match of compiled.sql.matchAll(/"(user_id|status)" = \$(\d+)/g)) if (row[match[1]] !== compiled.params[Number(match[2]) - 1]) return false;
        return true;
      });
      if ('qtd' in columns) return [{ qtd: String(rows.length) }];
      return rows.slice(offset, offset + limit).map(row => Object.fromEntries(Object.keys(columns).map(k => [k, row[k]])));
    };
    const q: any = { from: (t: any) => { table = getTableName(t); return q; }, where: (c: any) => { condition = c; return q; },
      orderBy: () => q, limit: (n: number) => { limit = n; return q; }, offset: (n: number) => { offset = n; return q; },
      then: (resolve: any, reject: any) => Promise.resolve().then(run).then(resolve, reject) }; return q;
  } };
  return { db, selections };
}
beforeEach(() => { vi.clearAllMocks(); mocks.getDb.mockResolvedValue(null); mocks.generation.mockResolvedValue({ generation: 8, maintenance: false }); });
describe('Integração real145: retirada é projeção, não deleção do livro', () => {
  it('helper real pagina >500 marcadores e mantém geração/corte sem zeros presumidos', async () => {
    const f = source(); f.setMarkers(Array.from({ length: 501 }, (_, n) => marker({ contratoId: n + 1, parcelaIds: [], transacaoIds: [] })));
    expect(await lerMarcadoresExclusoes145(f.client, uid)).toHaveLength(501);
    expect(f.rpc.mock.calls.map(c => c[1].p_after)).toEqual([0, 500]);
    f.failMarkers(); await expect(lerMarcadoresExclusoes145(f.client, uid)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('particiona por qualquer um dos três vínculos, sem modificar ledger real', () => {
    const rows = [tx(1, { contrato_id: 1 }), tx(2, { parcela_id: 3 }), tx(90), tx(4)];
    const copy = structuredClone(rows), p = particionarLedgerExcluidos145(rows, [marker()]);
    expect(p.operacionais.map(t => t.id)).toEqual([4]); expect(p.excluidos.map(t => t.id)).toEqual([1, 2, 90]); expect(rows).toEqual(copy);
  });
  it.each(['REST', 'Drizzle'])('Caixa/dashboard %s filtram por contrato, parcela e id contextual antes da soma', async mode => {
    const f = source(); f.setMarkers([marker()]);
    f.data.transacoes_caixa = [tx(1, { contrato_id: 1 }), tx(2, { parcela_id: 3 }), tx(90), tx(4, { valor: '0.20' }), tx(5, { tipo: 'saida', categoria: 'despesa', valor: '0.10' })];
    const before = structuredClone(f.data), d = drizzle(f);
    const db = mode === 'Drizzle' ? d.db : null;
    expect(await lerResumoCaixaDashboard(db, f.client, uid, today)).toEqual({ saldoTotal: 1000.10, capitalCirculacao: 0, recebidoHoje: 0.20, contratosAtivos: 0 });
    mocks.getDb.mockResolvedValue(db); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    expect((await appRouter.createCaller(ctx).caixa.contas())[0].saldoAtual).toBe(1000.10);
    expect((await appRouter.createCaller(ctx).caixa.transacoes()).map(t => t.id)).toEqual([5, 4]);
    expect(f.data).toEqual(before); expect(mocks.resetDb).not.toHaveBeenCalled();
    expect(d.selections.every(s => !s.keys.includes('cliente_id'))).toBe(true);
    expect(f.calls.filter(c => c.table === 'transacoes_caixa').every(c => !c.fields.includes('cliente'))).toBe(true);
  });
  it.each(['REST', 'Drizzle'])('integridade %s do livro INTEIRO precede filtro mesmo para transação excluída', async mode => {
    const f = source(); f.setMarkers([marker()]); f.data.transacoes_caixa = [tx(90, { user_id: 99 })];
    const d = drizzle(f); await expect(lerLivroCaixaOperacional145(mode === 'Drizzle' ? d.db : null, f.client, uid)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(f.rpc).not.toHaveBeenCalled();
  });
  it.each([{ valor: 'NaN' }, { data_transacao: '2026-02-30' }, { conta_caixa_id: 999 }, { tipo: 'invalido' }, { parcela_id: undefined }])('valor/vínculo inválido não desaparece sob retirada %j', async extra => {
    const f = source(); f.setMarkers([marker()]); f.data.transacoes_caixa = [tx(90, extra)];
    await expect(lerLivroCaixaOperacional145(null, f.client, uid)).rejects.toBeInstanceOf(Error);
  });
  it('Caixa.transacoes filtra ANTES de limit50 e atravessa páginas reais', async () => {
    const f = source(); f.data.transacoes_caixa = Array.from({ length: 551 }, (_, i) => tx(i + 1));
    f.setMarkers([marker({ transacaoIds: Array.from({ length: 501 }, (_, i) => i + 51) })]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    const result = await appRouter.createCaller(ctx).caixa.transacoes();
    expect(result.map(t => t.id)).toEqual(Array.from({ length: 50 }, (_, i) => 50 - i));
    expect(f.calls.filter(c => c.table === 'transacoes_caixa' && c.fields.includes('valor')).map(c => c.range)).toEqual([[0, 499], [500, 999]]);
    expect(f.calls.filter(c => c.table === 'transacoes_caixa').every(c => c.limit === undefined)).toBe(true);
  });
  it('falha tardia, geração indisponível e mudança de marcadores invalidam resposta inteira', async () => {
    const f = source(); f.data.transacoes_caixa = [tx(4)];
    f.onMarkers(n => { if (n === 2) f.setMarkers([marker()]); });
    await expect(lerResumoCaixaDashboard(null, f.client, uid, today)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    mocks.generation.mockRejectedValueOnce(new Error('indisponível'));
    await expect(lerResumoCaixaDashboard(null, source().client, uid, today)).rejects.toBeInstanceOf(Error);
    const g = source(); g.failMarkers(); await expect(lerResumoCaixaDashboard(null, g.client, uid, today)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    const h = source(); h.data.transacoes_caixa = Array.from({ length: 501 }, (_, i) => tx(i + 1));
    h.setFault((c, r) => c.table === 'transacoes_caixa' && c.range?.[0] === 500 ? { ...r, error: { code: 'offline' } } : r);
    await expect(lerResumoCaixaDashboard(null, h.client, uid, today)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it('Drizzle sem fonte RPC não faz fallback sem filtro', async () => {
    const f = source(); await expect(lerLivroCaixaOperacional145(drizzle(f).db, null, uid)).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
  });
  it.each(['REST', 'Drizzle'])('capital %s respeita vínculo contextual parcela, não somente contratoId', async mode => {
    const f = source(); f.setMarkers([marker({ contratoId: 99 })]);
    const result = await lerResumoCaixaDashboard(mode === 'Drizzle' ? drizzle(f).db : null, f.client, uid, today);
    expect(result.capitalCirculacao).toBe(0); expect(result.contratosAtivos).toBe(0);
  });
  it.each(['503SemErro', 'paginaCurta', 'countMutante', 'duplicado'])('paginação integral145 recusa %s sem saldo parcial', async mode => {
    const f = source(); f.data.transacoes_caixa = Array.from({ length: 501 }, (_, n) => tx(n + 1));
    f.setFault((c, r) => {
      if (c.table !== 'transacoes_caixa' || !c.fields.includes('valor')) return r;
      if (mode === '503SemErro') return { ...r, status: 503 };
      if (mode === 'paginaCurta') return { ...r, data: r.data.slice(0, 10) };
      if (mode === 'countMutante' && c.range?.[0] === 500) return { ...r, count: 502 };
      if (mode === 'duplicado' && c.range?.[0] === 500) return { ...r, data: [tx(1)] };
      return r;
    });
    await expect(lerLivroCaixaOperacional145(null, f.client, uid)).rejects.toBeInstanceOf(Error);
  });
});

describe('Lista/parcelas145: antes de nomes e valores, provas51 preservadas', () => {
  it.each(['contrato', 'parcela'])('lista REST e parcelas retiram por %s antes de nome/dinheiro', async link => {
    const f = source(); f.setMarkers([marker({ contratoId: link === 'contrato' ? 1 : 99 })]);
    expect((await listarEmprestimosSeguros(f.client, uid, today)).items).toEqual([]);
    expect(await listarParcelasEfetivas51(f.client, uid, {}, today)).toEqual([]);
    expect(f.calls.some(c => /nome|valor_principal|valor_original/.test(c.fields))).toBe(false);
    expect(f.rpc.mock.calls.every(c => c[0] === 'rpc_marcadores_emprestimos_excluidos145')).toBe(true);
  });
  it('parcela ativa continua com a prova51 real e revalidação de marcadores', async () => {
    const f = source(); const result = await listarParcelasEfetivas51(f.client, uid, {}, today);
    expect(result).toMatchObject([{ id: 3, contratoId: 1, obrigacaoAtual: '110.00', statusFinanceiroOriginal: 'pendente' }]);
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_estado_obrigacoes51')).toHaveLength(2);
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_marcadores_emprestimos_excluidos145')).toHaveLength(2);
  });
  it.each(['lista', 'parcelas'])('exclusão concorrente em %s não devolve resposta antiga', async kind => {
    const f = source(); f.onMarkers(n => { if (n === 2) f.setMarkers([marker()]); });
    await expect(kind === 'lista' ? listarEmprestimosSeguros(f.client, uid, today) : listarParcelasEfetivas51(f.client, uid, {}, today)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('lista segura mantém recusa de escopo com vários collectors', async () => {
    const f = source(); f.data.koletores = [{ id: 7, user_id: uid, perfil: 'koletor', ativo: true }, { id: 8, user_id: uid, perfil: 'admin', ativo: true }];
    await expect(listarEmprestimosSeguros(f.client, uid, today)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('lista segura preserva escopo koletor e dupla prova51 para contratos restantes', async () => {
    const f = source(); f.data.koletores = [{ id: 7, user_id: uid, perfil: 'koletor', ativo: true }]; f.data.contratos[0].koletor_id = 7;
    f.data.contratos.push({ ...contract51Test, id: 88, koletor_id: 8 });
    const result = await listarEmprestimosSeguros(f.client, uid, today);
    expect(result.items.map(i => i.id)).toEqual([1]);
    expect(f.calls.filter(c => c.table === 'contratos').every(c => c.filters.some(([k, v]) => k === 'koletor_id' && v === 7))).toBe(true);
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_estado_obrigacoes51')).toHaveLength(4);
  });
  it('listas legadas, listComParcelas e contratos por cliente não leem dinheiro de retirados', async () => {
    const f = source(); f.setMarkers([marker()]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    expect(await appRouter.createCaller(ctx).contratos.list()).toEqual([]);
    expect(await appRouter.createCaller(ctx).contratos.listComParcelas()).toEqual([]);
    expect(await appRouter.createCaller(ctx).clientes.contratosByCliente({ clienteId: 2 })).toEqual([]);
    expect(f.calls.some(c => /nome|valor_principal|valor_original/.test(c.fields))).toBe(false);
  });
  it.each(['obterDetalhes', 'byId'])('URL direta %s não expõe ficha de excluído', async method => {
    const f = source(); f.setMarkers([marker()]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    expect(await (appRouter.createCaller(ctx).contratos[method as 'byId'] as any)({ id: 1 })).toBeNull();
    expect(f.calls.some(c => /nome|valor_principal|valor_original/.test(c.fields))).toBe(false);
  });
  it('cobertura90 pública mantém fonte90 sem expor retirados nem contar como indisponíveis', async () => {
    const f = source(); f.setMarkers([marker()]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    // Cookie/sessionScope é exigência90 preexistente; calculado pelo helper real.
    const { sessionScope51 } = await import('./services/obrigacoes51Rpc');
    const context = { ...ctx, req: { headers: { cookie: `${COOKIE_NAME}=sintetica145` } } };
    const result = await appRouter.createCaller(context).parcelas.listCobertura90({ sessionScope: sessionScope51(uid, context.req.headers.cookie), arquivo: 'todos' });
    expect(result.rows).toEqual([]); expect(result.coverage).toMatchObject({ scopedContracts: 0, scopedParcelas: 0, complete: true });
    expect(f.calls.some(c => /nome|valor_principal|valor_original/.test(c.fields))).toBe(false);
  });
});
function snapshotFixture() {
  const whole = JSON.parse(readFileSync(new URL('./services/fixtures/snapshot60-whole03.json', import.meta.url), 'utf8'));
  whole.userId = uid;
  const first = whole.items.find((i: any) => i.kind === 'validated');
  first.id = 1; first.contrato.id = 1; first.contrato.user_id = uid; first.cliente.user_id = uid;
  first.estado51.userId = uid; first.estado51.contratoId = 1;
  for (const p of first.parcelas) { p.user_id = uid; p.contrato_id = 1; }
  whole.items = [first]; whole.configuracoes = [];
  return { versao: 'lista_emprestimos67_v1', userId: uid, lista60: whole, organizacao67: { state: 'unavailable', scope: 'ALLscope' } };
}
describe('Fontes públicas67/dashboard108 preservadas', () => {
  it('snapshot67 permanece RPC corrente, com retirada antes da agregação pública e totais recalculados', async () => {
    const f = source(), raw = snapshotFixture(); f.setSnapshot(raw); f.setMarkers([marker()]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    const before = structuredClone(raw);
    const result = await appRouter.createCaller(ctx).contratos.listLeituraSegura();
    expect(result.items).toEqual([]); expect(result.coverage).toMatchObject({ scopedContracts: 0, complete: true });
    expect(result.totals.values).toEqual({ capital: 0, totalReceber: 0, totalPago: 0 });
    const dash = await appRouter.createCaller(ctx).dashboard.carteiraSegura108();
    expect(dash.parcelasHoje).toEqual([]); expect(dash.kpis?.totalReceber).toBe(0);
    expect(f.rpc.mock.calls.some(c => c[0] === 'rpc_lista_emprestimos67')).toBe(true); expect(f.calls).toEqual([]); expect(raw).toEqual(before);
  });
  it('snapshot inválido excluído continua fatal, não é escondido pela retirada', async () => {
    const f = source(), raw = snapshotFixture(); (raw.lista60.items[0] as any).contrato.user_id = 99;
    f.setSnapshot(raw); f.setMarkers([marker()]);
    await expect(listarEmprestimosOperacionais145(f.client, uid)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('snapshot por parcela contextual também retira contrato e marcadores concorrentes recusam retorno', async () => {
    const f = source(), raw = snapshotFixture(), pid = raw.lista60.items[0].parcelas[0].id;
    f.setSnapshot(raw); f.setMarkers([marker({ contratoId: 99, parcelaIds: [pid] })]);
    expect((await listarEmprestimosOperacionais145(f.client, uid)).items).toEqual([]);
    const g = source(); g.setSnapshot(raw); g.onMarkers(n => { if (n === 2) g.setMarkers([marker()]); });
    await expect(listarEmprestimosOperacionais145(g.client, uid)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
});
describe('Notificações145: sem processar fila ou enviar', () => {
  it.each(['contrato', 'parcela'])('recusa fila nova por %s sem escrever nem fabricar quitação', async link => {
    const f = source(); f.setMarkers([marker({ contratoId: link === 'contrato' ? 1 : 99 })]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    expect(await enfileirarMensagemWhatsApp({ userId: uid, tipo: 'no_vencimento', telefone: '5500000000000', mensagem: 'Sintética', parcelaId: 3, clienteId: 2, dataReferencia: today, chaveDeduplicacao: 'sintetica145' })).toEqual({ criada: false, chave: 'sintetica145' });
    expect(f.calls.some(c => c.table === 'whatsapp_outbox')).toBe(false); expect(mocks.send).not.toHaveBeenCalled();
    expect(f.data.parcelas[0].status).toBe('pendente');
  });
  it('pré-envio descarta lembrete e confirmação novos de excluído, não mexe em histórico enviado', async () => {
    const f = source(); f.setMarkers([marker()]);
    f.data.configuracoes = [{ user_id: uid, chave: 'notificacoes_auto_ativo', valor: 'true' }];
    f.data.notificacoes_automaticas = [{ user_id: uid, tipo: 'no_vencimento', dias_antes: 0, ativo: true }, { user_id: uid, tipo: 'confirmacao_pagamento', dias_antes: 0, ativo: true }];
    const now = new Date('2026-11-26T15:00:00Z');
    for (const tipo of ['no_vencimento', 'confirmacao_pagamento']) expect(await motivoItemObsoleto(f.client as any, { user_id: uid, tipo, parcela_id: 3, cliente_id: 2, data_referencia: today }, now)).toBe('EMPRESTIMO_RETIRADO_OPERACIONAL145');
    expect(f.calls.some(c => /outbox|log|historico/.test(c.table))).toBe(false); expect(mocks.send).not.toHaveBeenCalled();
  });
  it('fonte de marcadores falha: sem fila nova e sem pré-envio autorizado', async () => {
    const f = source(); f.failMarkers(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    await expect(enfileirarMensagemWhatsApp({ userId: uid, tipo: 'no_vencimento', telefone: '5500000000000', mensagem: 'Sintética', parcelaId: 3, clienteId: 2, dataReferencia: today, chaveDeduplicacao: 'sintetica145' })).rejects.toBeInstanceOf(Error);
    expect(mocks.send).not.toHaveBeenCalled();
  });
  it('pré-envio ativo prova51 continua funcionando e mudança145 na segunda revisão recusa', async () => {
    const f = source();
    f.data.configuracoes = [{ user_id: uid, chave: 'notificacoes_auto_ativo', valor: 'true' }];
    f.data.notificacoes_automaticas = [{ user_id: uid, tipo: 'no_vencimento', dias_antes: 0, ativo: true }];
    f.onMarkers(n => { if (n === 2) f.setMarkers([marker()]); });
    expect(await motivoItemObsoleto(f.client as any, { user_id: uid, tipo: 'no_vencimento', parcela_id: 3, cliente_id: 2,
      telefone: '5500000000000', data_referencia: today }, new Date('2026-11-26T15:00:00Z'))).toBe('EMPRESTIMO_RETIRADO_OPERACIONAL145');
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_estado_obrigacoes51')).toHaveLength(2);
    expect(mocks.send).not.toHaveBeenCalled();
  });
});
