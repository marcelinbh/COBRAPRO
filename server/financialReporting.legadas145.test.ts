import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131 } from '../shared/dataGeneration131';
import type { Tombstone145 } from '../shared/emprestimosExcluidos145';
import { contract51Test, parcel51Test } from './services/projection51TestSource';
const mocks = vi.hoisted(() => ({ getDb: vi.fn(), getSupabaseClientAsync: vi.fn(), resetDb: vi.fn(), enviar: vi.fn() }));
vi.mock('./db', () => mocks);
vi.mock('./services/evolutionClient', () => ({ enviarMensagemEvolution: mocks.enviar }));
import { appRouter } from './routers';
import { gerarMensagemRelatorio } from './routers/relatorioDiario';
import {
  gerarPreviewRelatorioDiario, gerarPreviewRelatorioDiarioReal, lerDividasFinancialReporting,
  lerLedgerFinancialReporting, lerRelatorioFinancialReporting, lerRelatorioFinancialReportingOperacional145,
  lerScoreFinancialReporting, lerScoreFinancialReportingOperacional145,
} from './financialReporting';
import { lerCaixa145 } from './services/relatorios145Fontes';

const uid = 41, hoje = '2026-11-26', periodo = { inicio: hoje, fim: hoje };
const ctx: any = { user: { id: uid, role: 'user' }, req: { headers: { [DATA_GENERATION_HEADER131]: '8' } }, res: {} };
const tx = (id: number, extra: any = {}) => ({ id, user_id: uid, conta_caixa_id: 7, tipo: 'entrada', categoria: 'pagamento_parcela',
  valor: '10.00', data_transacao: hoje, parcela_id: null, contrato_id: null, createdAt: `${hoje}T12:00:00Z`, ...extra });
const marker = (extra: Partial<Tombstone145> = {}): Tombstone145 => ({ contratoId: 1, parcelaIds: [3], transacaoIds: [90], ...extra });
type Call = { table: string; fields: string; filters: { method: string; key: string; value: any }[]; start: number; end: number; count?: string };

/** Só o transporte é sintético: geração131, reader/partição145, prova51,
 * arredondamento/centavos e os handlers tRPC são os produtivos, sem mocks. */
function source() {
  const data: Record<string, any[]> = {
    contas_caixa: [{ id: 7, user_id: uid, nome: 'Caixa sintético', tipo: 'caixa', ativo: true, saldo: '1000.00' }],
    contratos: [
      { ...contract51Test, data_inicio: '2026-10-01' },
      { ...contract51Test, id: 2, cliente_id: 5, valor_principal: '200.00', modalidade: 'semanal', data_inicio: '2026-10-01' },
    ],
    parcelas: [{ ...parcel51Test }, { ...parcel51Test, id: 4, contrato_id: 2, cliente_id: 5, valor_original: '220.00' }],
    clientes: [{ id: 2, user_id: uid, nome: 'Retirado sintético', ativo: true }, { id: 5, user_id: uid, nome: 'Mantido sintético', ativo: true }],
    transacoes_caixa: [tx(1, { contrato_id: 1 }), tx(2, { parcela_id: 3, valor: '20.00' }), tx(90, { valor: '30.00' }),
      tx(4, { contrato_id: 2, parcela_id: 4, valor: '40.00' }), tx(5, { tipo: 'saida', categoria: 'despesa', valor: '5.00' })],
    configuracoes: [{ id: 1, user_id: null, chave: DATA_GENERATION_KEY131, valor: JSON.stringify({ generation: 8, maintenance: false }) },
      { id: 2, user_id: uid, chave: 'nomeEmpresa', valor: 'Empresa sintética' }],
  };
  const calls: Call[] = [], events: string[] = [];
  let markers = [marker()], markerReads = 0;
  let markerHook: ((n: number) => void) | undefined;
  let fault: ((call: Call, response: any) => any) | undefined;
  let markerFault: ((args: any, response: any) => any) | undefined;
  let proofFault: ((cid: number, response: any) => any) | undefined;
  const from = (table: string) => {
    const call: Call = { table, fields: '', filters: [], start: 0, end: Number.MAX_SAFE_INTEGER };
    const q: any = {
      select: (fields: string, opts?: any) => { call.fields = fields; call.count = opts?.count; return q; },
      order: () => q, range: (a: number, b: number) => { call.start = a; call.end = b; return q; },
      limit: (n: number) => { call.end = n - 1; return q; }, abortSignal: () => q,
      then: (resolve: any, reject: any) => Promise.resolve().then(() => {
        calls.push(call); events.push(`REST:${table}:${call.fields}`);
        if (table === 'transacoes_caixa' && call.fields.includes('cliente_id')) throw Error('Coluna física inexistente');
        const rows = (data[table] ?? []).filter(row => call.filters.every(f => f.method === 'in' ? f.value.includes(row[f.key])
          : f.method === 'gte' ? row[f.key] >= f.value : f.method === 'lte' ? row[f.key] <= f.value : row[f.key] === f.value)).sort((a, b) => a.id - b.id);
        const keys = call.fields.split(',').map(k => k.trim());
        const response = { data: rows.slice(call.start, call.end + 1).map(r => Object.fromEntries(keys.filter(k => k in r).map(k => [k, r[k]]))), count: rows.length, error: null, status: 200 };
        return fault?.(call, response) ?? response;
      }).then(resolve, reject),
    };
    for (const method of ['eq', 'in', 'gte', 'lte', 'is']) q[method] = (key: string, value: any) => { call.filters.push({ method, key, value }); return q; };
    for (const method of ['insert', 'update', 'upsert', 'delete']) q[method] = () => { throw Error('WRITE PROIBIDO'); };
    return q;
  };
  const rpc = vi.fn(async (name: string, args: any) => {
    events.push(`RPC:${name}`);
    if (name === 'rpc_marcadores_emprestimos_excluidos145') {
      markerHook?.(++markerReads);
      expect(args.p_user_id).toBe(uid); expect(args.p_generation).toBe(8); expect(args.p_contrato_ids).toBeNull();
      const page = markers.filter(m => m.contratoId > args.p_after).slice(0, 500);
      const response = { data: { ownerId: uid, generation: 8, corte: `${hoje}T12:00:00Z`, total: markers.length, itens: structuredClone(page),
        nextAfter: page.length === 500 && markers.at(-1)!.contratoId !== page.at(-1)!.contratoId ? page.at(-1)!.contratoId : null }, error: null, status: 200 };
      return markerFault?.(args, response) ?? response;
    }
    if (name === 'rpc_estado_obrigacoes51') {
      expect(args.p_user_id).toBe(uid);
      const c = data.contratos.find(c => c.id === args.p_contrato_id);
      if (!c) throw Error('Contrato51 fora do fixture');
      const parcelas = data.parcelas.filter(p => p.contrato_id === c.id).map(p => ({ parcelaId: p.id, statusFinanceiroOriginal: p.status,
        statusObrigacao: 'aberta', obrigacaoAtual: p.valor_original, componenteAdicional: '0.00', arquivada: false }));
      const response = { data: { versao: 'obrigacoes51_v1', userId: uid, contratoId: c.id, statusObrigacao: 'ativo', arquivado: false, obrigacaoAdicional: '0.00', parcelas }, error: null, status: 200 };
      return proofFault?.(c.id, response) ?? response;
    }
    throw Error(`RPC inesperada: ${name}`);
  });
  return { client: { from, rpc }, rpc, data, calls, events, setMarkers: (v: Tombstone145[]) => { markers = v; },
    onMarkers: (v: typeof markerHook) => { markerHook = v; }, fault: (v: typeof fault) => { fault = v; },
    markerFault: (v: typeof markerFault) => { markerFault = v; }, proofFault: (v: typeof proofFault) => { proofFault = v; } };
}
const op = {
  relatorio: (f: ReturnType<typeof source>) => lerRelatorioFinancialReportingOperacional145(f.client, uid, periodo, hoje),
  score: (f: ReturnType<typeof source>) => lerScoreFinancialReportingOperacional145(f.client, uid, hoje),
  diario: (f: ReturnType<typeof source>) => gerarPreviewRelatorioDiario(f.client, uid, hoje),
};
beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date(`${hoje}T12:00:00Z`)); mocks.getDb.mockResolvedValue(null);
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('REDE REAL PROIBIDA'); }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Legados145 — fontes reais continuam REAL; publicação operacional explícita', () => {
  it('retira movimentos por contrato OU parcela OU tx sem mutar livro e conserva REAL da conciliação145', async () => {
    const f = source(), before = structuredClone(f.data);
    const real = await lerLedgerFinancialReporting(f.client, uid);
    expect(real).toMatchObject({ recebido: 100, saldo: 95 }); expect(real.movimentos).toHaveLength(5);
    expect(await lerDividasFinancialReporting(f.client, uid, hoje)).toMatchObject({ aberto: 330 });
    expect((await lerCaixa145(f.client, uid)).movimentos).toHaveLength(5);
    expect(f.rpc.mock.calls.every(c => c[0] === 'rpc_estado_obrigacoes51')).toBe(true);
    const r = await op.relatorio(f);
    expect(r).toMatchObject({ completo: true, ledger: { dados: { recebido: 40, entradas: 40, saidas: 5, saldo: 35 } }, dividas: { dados: { aberto: 220 } } });
    expect(r.ledger.status === 'validado' && r.ledger.dados.movimentos.map(m => m.id)).toEqual([4, 5]);
    expect(r.vinculos.status === 'validado' && r.vinculos.dados.contratos.map(c => c.id)).toEqual([2]);
    expect(r.semantica145).toContain('livro REAL');
    expect(await lerScoreFinancialReporting(f.client, uid, hoje)).toMatchObject({ totalRecebido: 100, totalAberto: 330 });
    expect(await op.score(f)).toMatchObject({ totalRecebido: 40, totalAberto: 220, denominador: 260 });
    expect(await gerarPreviewRelatorioDiarioReal(f.client, uid, hoje)).toMatchObject({ totalRecebidoHoje: 100, valorVencendoHoje: 330 });
    const diario = await op.diario(f);
    expect(diario).toMatchObject({ totalRecebidoHoje: 40, totalVencendoHoje: 1, valorVencendoHoje: 220 });
    expect(diario.mensagem).toContain('Empréstimos ativos: 1'); expect(diario.mensagem).toContain('R$ 200,00');
    expect(f.data).toEqual(before); expect(mocks.enviar).not.toHaveBeenCalled();
  });
  it('mantém relatório REAL sem exigir marcadores e sem alterar modalidade/extrato na projeção', async () => {
    const f = source(); f.markerFault(() => { throw Error('Não pode ler marcador no REAL'); });
    const real = await lerRelatorioFinancialReporting(f.client, uid, periodo, hoje);
    expect(real.ledger).toMatchObject({ status: 'validado', dados: { recebido: 100 } });
    expect(f.rpc.mock.calls.some(c => c[0].includes('marcadores'))).toBe(false);
    f.markerFault(undefined);
    const r = await lerRelatorioFinancialReportingOperacional145(f.client, uid, { ...periodo, modalidade: 'semanal', clienteId: 5 }, hoje);
    expect(r).toMatchObject({ completo: true, dividas: { dados: { aberto: 220 } }, extrato: { dados: { recebidoPeriodo: 40 } } });
    const vazio = await lerRelatorioFinancialReportingOperacional145(f.client, uid, { ...periodo, modalidade: 'mensal', clienteId: 2 }, hoje);
    expect(vazio).toMatchObject({ completo: true, dividas: { dados: { aberto: 0, parcelas: [] } }, extrato: { dados: { recebidoPeriodo: 0 } } });
  });
  it('prova51 continua autoritativa em dívida/score, não reconstitui evento ledger', async () => {
    const f = source(); f.proofFault((cid, r) => cid === 2 ? { ...r, data: { ...r.data, obrigacaoAdicional: '40.00', parcelas: [{ ...r.data.parcelas[0], obrigacaoAtual: '40.00', componenteAdicional: '40.00' }] } } : r);
    expect(await op.score(f)).toMatchObject({ totalRecebido: 40, totalAberto: 40, denominador: 80 });
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_estado_obrigacoes51' && c[1].p_contrato_id === 2)).toHaveLength(2);
  });
  it('vínculo contextual por parcela também retira contrato/capital, sem depender de contratoId do marcador', async () => {
    const f = source(); f.setMarkers([marker({ contratoId: 99 })]);
    const r = await op.relatorio(f);
    expect(r.dividas).toMatchObject({ dados: { aberto: 220 } });
    expect(r.vinculos.status === 'validado' && r.vinculos.dados.contratos.map(c => c.id)).toEqual([2]);
    expect((await op.diario(f)).mensagem).toContain('Empréstimos ativos: 1');
  });
  it('endpoints públicos dashboard financeiro/score e ambos diários usam funções reais sem envio', async () => {
    const f = source(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    const caller = appRouter.createCaller(ctx);
    expect(await caller.dashboard.relatorioFinanceiro(periodo)).toMatchObject({ completo: true, ledger: { dados: { recebido: 40 } } });
    expect(await caller.dashboard.scoreNegocio()).toMatchObject({ totalRecebido: 40, totalAberto: 220 });
    const whatsapp = await caller.whatsapp.relatorioDiario({}), diario = await caller.relatorioDiario.preview();
    expect(whatsapp).toMatchObject({ totalRecebidoHoje: 40, valorVencendoHoje: 220 });
    expect(whatsapp.mensagem).toBe(diario.mensagem); expect(await gerarMensagemRelatorio(uid)).toBe(diario.mensagem);
    expect(whatsapp.whatsappUrl).toContain(encodeURIComponent('Projeção operacional145'));
    expect(mocks.enviar).not.toHaveBeenCalled(); expect(mocks.resetDb).not.toHaveBeenCalled();
  });
});

describe('Legados145 — livro inteiro e falha fechada antes de filtrar', () => {
  it.each(['relatorio', 'score', 'diario'] as const)('%s valida linha monetária retirada fora do período/categoria', async kind => {
    const f = source(); f.data.transacoes_caixa[0] = tx(1, { contrato_id: 1, data_transacao: '2026-01-01', categoria: 'outra', valor: 'NaN' });
    await expect(op[kind](f)).rejects.toThrow(/financeiro inválido/);
  });
  it.each([{ user_id: 99 }, { conta_caixa_id: 999 }, { contrato_id: undefined }, { parcela_id: 0 }, { tipo: 'desconhecido' }, { data_transacao: '2026-02-30' }])('linha retirada inválida %j não desaparece', async extra => {
    const f = source(); f.data.transacoes_caixa[0] = tx(1, { contrato_id: 1, ...extra });
    await expect(op.relatorio(f)).rejects.toBeInstanceOf(Error);
  });
  it('metadados de TODOS lançamentos da conta sem filtro de owner, inclusive conta inativa e período remoto', async () => {
    const f = source(); f.data.contas_caixa[0].ativo = false; f.data.transacoes_caixa[0] = tx(1, { user_id: 99, data_transacao: '2025-01-01' });
    await expect(op.score(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    const metadata = f.calls.filter(c => c.table === 'transacoes_caixa' && c.fields === 'id, user_id, conta_caixa_id');
    expect(metadata).toHaveLength(1); expect(metadata[0].filters).toEqual([{ method: 'in', key: 'conta_caixa_id', value: [7] }]);
  });
  it.each(['503SemErro', 'paginaCurta', 'countMutante', 'duplicado', 'falhaTardia'])('paginação integral recusa %s sem total parcial', async mode => {
    const f = source(); f.data.transacoes_caixa = Array.from({ length: 1001 }, (_, n) => tx(n + 1, { contrato_id: 1 }));
    f.fault((c, r) => {
      if (c.table !== 'transacoes_caixa' || !c.fields.includes('valor')) return r;
      if (mode === '503SemErro') return { ...r, status: 503 };
      if (mode === 'paginaCurta') return { ...r, data: r.data.slice(0, 10) };
      if (mode === 'countMutante' && c.start === 500) return { ...r, count: 1002 };
      if (mode === 'duplicado' && c.start === 500) return { ...r, data: [r.data[0], ...r.data.slice(0, -1)] };
      if (mode === 'falhaTardia' && c.start === 1000) return { ...r, data: null, error: { code: 'offline' } };
      return r;
    });
    await expect(op.relatorio(f)).rejects.toBeInstanceOf(Error);
  });
  it.each(['relatorio', 'score', 'diario'] as const)('%s não esconde erro de prova51 de contrato excluído', async kind => {
    const f = source(); f.proofFault((cid, r) => cid === 1 ? { ...r, data: null, error: { code: 'PGRST202' } } : r);
    await expect(op[kind](f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('erro em vínculos nunca vira [] de relatório validado', async () => {
    const f = source(); f.data.contratos[0].valor_principal = 'inválido';
    const r = await op.relatorio(f);
    expect(r).toMatchObject({ completo: false, vinculos: { status: 'indisponivel', completo: false }, dividas: { status: 'indisponivel' } });
    expect(r.vinculos).not.toHaveProperty('dados'); await expect(op.diario(f)).rejects.toBeInstanceOf(Error);
  });
});

describe('Legados145 — marcadores fresh antes/depois e paginação integral', () => {
  it.each(['relatorio', 'score', 'diario'] as const)('%s invalida publicação quando marcadores mudam na segunda leitura', async kind => {
    const f = source(); f.onMarkers(n => { if (n === 2) f.setMarkers([marker(), marker({ contratoId: 2, parcelaIds: [4], transacaoIds: [4] })]); });
    await expect(op[kind](f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it.each(['relatorio', 'score', 'diario'] as const)('%s não transforma marcador indisponível em []/zero', async kind => {
    const f = source(); f.markerFault((_a, r) => ({ ...r, status: 503 }));
    await expect(op[kind](f)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(f.calls.some(c => c.table === 'transacoes_caixa' && c.fields.includes('valor'))).toBe(false);
  });
  it.each(['ausente', 'maintenance', 'mudancaPosterior'])('geração real131 %s recusa em vez de assumir zero', async mode => {
    const f = source();
    if (mode === 'ausente') f.data.configuracoes = [];
    if (mode === 'maintenance') f.data.configuracoes[0].valor = JSON.stringify({ generation: 8, maintenance: true });
    if (mode === 'mudancaPosterior') f.onMarkers(n => { if (n === 1) f.data.configuracoes[0].valor = JSON.stringify({ generation: 9, maintenance: false }); });
    await expect(op.score(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('vazio confirmado exige segunda leitura e retorna score null, não 100%', async () => {
    const f = source(); f.data.transacoes_caixa = []; f.data.parcelas = []; f.data.contratos = []; f.setMarkers([]);
    expect(await op.score(f)).toMatchObject({ completo: true, score: null, denominador: 0 });
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_marcadores_emprestimos_excluidos145')).toHaveLength(2);
    f.onMarkers(n => { if (n === 2) f.setMarkers([marker()]); });
    await expect(op.score(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('>500 marcadores e >1000 movimentos percorrem páginas, sem filtro antecipado por período ou categoria', async () => {
    const f = source(); f.setMarkers(Array.from({ length: 501 }, (_, n) => marker({ contratoId: n + 1, parcelaIds: [], transacaoIds: [] })));
    f.data.transacoes_caixa = Array.from({ length: 1001 }, (_, n) => tx(n + 1, { valor: '0.10', contrato_id: n === 1000 ? 502 : 1 }));
    const r = await op.relatorio(f);
    expect(r.ledger).toMatchObject({ status: 'validado', dados: { recebido: 0.1, quantidade: 1 } });
    expect(f.rpc.mock.calls.filter(c => c[0].includes('marcadores')).map(c => c[1].p_after)).toEqual([0, 500, 0, 500]);
    const monetary = f.calls.filter(c => c.table === 'transacoes_caixa' && c.fields.includes('valor'));
    expect(monetary.map(c => c.start)).toEqual([0, 500, 1000]);
    expect(monetary.every(c => c.filters.length === 1 && c.filters[0].key === 'user_id')).toBe(true);
  });
  it('>1000 parcelas preservam prova51 integral e apenas a dívida operacional é somada', async () => {
    const f = source(); f.data.parcelas = [...Array.from({ length: 1001 }, (_, n) => ({ ...parcel51Test, id: n + 10, valor_original: '0.10' })), f.data.parcelas[1]];
    expect(await op.score(f)).toMatchObject({ totalRecebido: 40, totalAberto: 220 });
    expect(f.calls.filter(c => c.table === 'parcelas' && c.fields.includes('valor_original')).map(c => c.start)).toEqual([0, 500, 1000]);
    expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_estado_obrigacoes51')).toHaveLength(4);
  });
  it('falha da última releitura bloqueia URL e ambos previews sem enviar', async () => {
    const f = source(); let n = 0; f.markerFault((_a, r) => ++n % 2 === 0 ? { data: null, error: { code: 'PGRST202' }, status: 503 } : r);
    mocks.getSupabaseClientAsync.mockResolvedValue(f.client); const caller = appRouter.createCaller(ctx);
    await expect(caller.whatsapp.relatorioDiario({})).rejects.toThrow();
    await expect(caller.relatorioDiario.preview()).rejects.toThrow(); expect(mocks.enviar).not.toHaveBeenCalled();
  });
});
