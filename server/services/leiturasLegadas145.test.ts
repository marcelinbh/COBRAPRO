import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DATA_GENERATION_HEADER131, DATA_GENERATION_KEY131 } from '../../shared/dataGeneration131';
import type { Tombstone145 } from '../../shared/emprestimosExcluidos145';
import { contract51Test, parcel51Test } from './projection51TestSource';
const mocks = vi.hoisted(() => ({ getDb: vi.fn(), getSupabaseClientAsync: vi.fn(), resetDb: vi.fn(), enviar: vi.fn() }));
vi.mock('../db', () => mocks);
vi.mock('./evolutionClient', () => ({ enviarMensagemEvolution: mocks.enviar }));
import { appRouter } from '../routers';
import { lerLedgerFinancialReporting, lerDividasFinancialReporting } from '../financialReporting';
import { lerRecebimentosLegados145, lerResumoGeralLegado145, lerInadimplentesLegados145, prepararWhatsappManual145 } from './leiturasLegadas145';

const uid = 41, hoje = '2026-11-26', periodo = { inicio: hoje, fim: hoje };
const ctx: any = { user: { id: uid, role: 'user' }, req: { headers: { [DATA_GENERATION_HEADER131]: '8' } }, res: {} };
const tx = (id: number, extra: any = {}) => ({ id, user_id: uid, conta_caixa_id: 7, tipo: 'entrada', categoria: 'pagamento_parcela',
  valor: '10.00', data_transacao: hoje, parcela_id: null, contrato_id: null, createdAt: `${hoje}T12:00:00Z`, descricao: 'Pagamento sintético', ...extra });
const marker = (extra: Partial<Tombstone145> = {}): Tombstone145 => ({ contratoId: 1, parcelaIds: [3], transacaoIds: [90], ...extra });
type Call = { table: string; fields: string; filters: { method: string; key: string; value: any }[]; start: number; end: number; count?: string };

/** Só o transporte é sintético: geração131, reader/partição145, prova51,
 * arredondamento/centavos e os handlers tRPC são os produtivos, sem mocks. */
function source() {
  const data: Record<string, any[]> = {
    templates_whatsapp: [{ id: 1, user_id: uid, ativo: true, tipo: 'cobranca', mensagem: 'Olá {CLIENTE}, valor {VALOR} {TOTAL}' }],
    contas_caixa: [{ id: 7, user_id: uid, nome: 'Caixa sintético', tipo: 'caixa', ativo: true, saldo: '1000.00' }],
    contratos: [
      { ...contract51Test, taxa_juros: '10', valor_parcela: '110.00', data_inicio: '2026-10-01' },
      { ...contract51Test, taxa_juros: '10', valor_parcela: '220.00', id: 2, cliente_id: 5, valor_principal: '200.00', modalidade: 'semanal', data_inicio: '2026-10-01' },
    ],
    parcelas: [{ ...parcel51Test }, { ...parcel51Test, id: 4, contrato_id: 2, cliente_id: 5, valor_original: '220.00' }],
    clientes: [{ id: 2, user_id: uid, nome: 'Retirado sintético', ativo: true, whatsapp: '31999990000', telefone: null, chave_pix: null }, { id: 5, user_id: uid, nome: 'Mantido sintético', ativo: true, whatsapp: '31999990001', telefone: null, chave_pix: null }],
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
        const keys = call.fields === '*' ? [...new Set(rows.flatMap(r => Object.keys(r)))] : call.fields.split(',').map(k => k.trim());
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
const ops = {
  recebimentos: (f: ReturnType<typeof source>) => lerRecebimentosLegados145(f.client, uid, 'todos', hoje),
  resumo: (f: ReturnType<typeof source>) => lerResumoGeralLegado145(f.client, uid, hoje),
  inadimplentes: (f: ReturnType<typeof source>) => lerInadimplentesLegados145(f.client, uid, undefined, hoje),
};
beforeEach(() => {
  vi.clearAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date(`${hoje}T12:00:00Z`)); mocks.getDb.mockResolvedValue(null);
  vi.stubGlobal('fetch', vi.fn(() => { throw Error('REDE REAL PROIBIDA'); }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const vencidas = (f: ReturnType<typeof source>) => { for (const p of f.data.parcelas) p.data_vencimento = '2026-11-20'; };
const pessoais = (f: ReturnType<typeof source>) => f.calls.filter(c => c.fields === '*' || /nome|whatsapp|valor_original|valor_principal/.test(c.fields));

describe('Três leitores restantes145 — funções e handlers reais', () => {
  it.each([true, false])('exclusão=%s; REAL não muda e operacional mantém shape UI', async excl => {
    const f = source(); if (!excl) f.setMarkers([]); vencidas(f); const antes = structuredClone(f.data);
    expect(await lerLedgerFinancialReporting(f.client, uid)).toMatchObject({ recebido: 100, quantidade: 5 });
    expect(await lerDividasFinancialReporting(f.client, uid, hoje)).toMatchObject({ aberto: 330 });
    const r = await ops.recebimentos(f);
    expect(r).toMatchObject({ total: excl ? 1 : 4, totalValor: excl ? 40 : 100, completo: true });
    expect(r.recebimentos[0]).toMatchObject({ descricao: 'Pagamento sintético', contaNome: 'Caixa sintético', categoria: 'pagamento_parcela', dataTransacao: hoje });
    expect(await ops.resumo(f)).toMatchObject({ totalContratos: excl ? 1 : 2, contratosAtivos: excl ? 1 : 2, totalClientes: 2, totalRecebido: excl ? 40 : 100, totalInadimplente: excl ? 220 : 330, qtdInadimplentes: excl ? 1 : 2 });
    const i = await ops.inadimplentes(f); expect(i).toHaveLength(excl ? 1 : 2); expect(i[0].semantica145).toContain('efetiva51');
    expect(f.data).toEqual(antes); expect(mocks.enviar).not.toHaveBeenCalled();
  });
  it('três endpoints publicados e indisponibilidade sem fallback vazio', async () => {
    const f = source(); vencidas(f); mocks.getSupabaseClientAsync.mockResolvedValue(f.client); const c = appRouter.createCaller(ctx);
    expect(await c.whatsapp.recebimentos({ periodo: 'todos' })).toMatchObject({ totalValor: 40 });
    expect(await c.relatorios.resumoGeral()).toMatchObject({ totalInadimplente: 220 });
    expect(await c.relatorios.inadimplentes({ diasMinimos: 6, ordenarPor: 'nome' })).toMatchObject([{ clienteId: 5, totalDevido: 220, maiorDiasAtraso: 6 }]);
    expect(await c.relatorios.inadimplentes({ diasMinimos: 7 })).toEqual([]);
    mocks.getSupabaseClientAsync.mockResolvedValue(null);
    await expect(c.whatsapp.recebimentos({ periodo: 'todos' })).rejects.toThrow();
    await expect(c.relatorios.resumoGeral()).rejects.toThrow(); await expect(c.relatorios.inadimplentes()).rejects.toThrow();
  });
  it('parcial/arquivada/vencendo hoje: saldo51 não é original+multa', async () => {
    const f = source(); vencidas(f); f.data.parcelas[1].status = 'parcial'; f.data.parcelas[1].saldo_residual = '25.00'; f.data.parcelas[1].valor_multa = '20.00';
    f.proofFault((cid, r) => cid === 2 ? { ...r, data: { ...r.data, parcelas: [{ ...r.data.parcelas[0], obrigacaoAtual: '17.25' }] } } : r);
    expect(await ops.inadimplentes(f)).toMatchObject([{ totalDevido: 17.25, parcelas: [{ valorOriginal: 220, valorMulta: 20, totalParcela: 17.25, saldoEfetivo51: 17.25 }] }]);
    expect(await ops.resumo(f)).toMatchObject({ totalInadimplente: 17.25, qtdInadimplentes: 1 });
    f.proofFault((cid, r) => cid === 2 ? { ...r, data: { ...r.data, arquivado: true, parcelas: [{ ...r.data.parcelas[0], arquivada: true }] } } : r);
    expect(await ops.inadimplentes(f)).toEqual([]); f.proofFault(undefined); f.data.parcelas[1].data_vencimento = hoje;
    expect(await ops.inadimplentes(f)).toEqual([]);
  });
  it('retirada contextual por parcela também exclui contrato e obrigação', async () => {
    const f = source(); vencidas(f); f.setMarkers([marker({ contratoId: 99 })]);
    expect(await ops.resumo(f)).toMatchObject({ totalContratos: 1, totalInadimplente: 220 });
  });
  it('categorias legadas preservadas; resumo conta todas entradas e desembolso real', async () => {
    const f = source(); f.setMarkers([]);
    f.data.transacoes_caixa = [tx(1, { categoria: 'pagamento_juros', valor: '0.10' }), tx(2, { categoria: 'pagamento_total', valor: '0.20' }), tx(3, { categoria: 'receita', valor: '5.00' }), tx(4, { tipo: 'saida', categoria: 'emprestimo_liberado', valor: '20.00' })];
    expect(await ops.recebimentos(f)).toMatchObject({ total: 2, totalValor: 0.3 }); expect(await ops.resumo(f)).toMatchObject({ totalRecebido: 5.3, totalLiberado: 20 });
  });
  it('períodos por data civil Brasília, semana inclusiva de hoje-7', async () => {
    const f = source(); f.setMarkers([]); f.data.transacoes_caixa = [tx(1), tx(2, { data_transacao: '2026-11-19' }), tx(3, { data_transacao: '2026-11-18' }), tx(4, { data_transacao: '2026-10-31' })];
    expect(await lerRecebimentosLegados145(f.client, uid, 'hoje', hoje)).toMatchObject({ total: 1 });
    expect(await lerRecebimentosLegados145(f.client, uid, 'semana', hoje)).toMatchObject({ total: 2 });
    expect(await lerRecebimentosLegados145(f.client, uid, 'mes', hoje)).toMatchObject({ total: 3 });
  });
  it('ordens e diasMinimos aplicados por parcela antes de agrupar', async () => {
    const f = source(); f.setMarkers([]); vencidas(f); f.data.parcelas[1].data_vencimento = '2026-11-25';
    expect((await lerInadimplentesLegados145(f.client, uid, { ordenarPor: 'valor' }, hoje)).map(x => x.clienteId)).toEqual([5, 2]);
    expect((await lerInadimplentesLegados145(f.client, uid, { ordenarPor: 'dias' }, hoje)).map(x => x.clienteId)).toEqual([2, 5]);
    expect((await lerInadimplentesLegados145(f.client, uid, { ordenarPor: 'nome' }, hoje)).map(x => x.clienteId)).toEqual([5, 2]);
    expect((await lerInadimplentesLegados145(f.client, uid, { diasMinimos: 2 }, hoje)).map(x => x.clienteId)).toEqual([2]);
  });
  it('esgota >1000 movimentos ANTES da lista e totais; sem cap100', async () => {
    const f = source(); f.setMarkers([]); f.data.transacoes_caixa = Array.from({ length: 1103 }, (_, i) => tx(i + 1, { valor: '0.01' }));
    const r = await ops.recebimentos(f); expect(r.total).toBe(1103); expect(r.totalValor).toBe(11.03); expect(r.recebimentos).toHaveLength(1103); expect(r.recebimentos[0].id).toBe(1103);
    expect(f.calls.some(c => c.table === 'transacoes_caixa' && c.start === 1000)).toBe(true);
  });
  it('página2 de marcadores participa da retirada', async () => {
    const f = source(); f.setMarkers([...Array.from({ length: 501 }, (_, i) => marker({ contratoId: i + 10, parcelaIds: [], transacaoIds: [] })), marker({ contratoId: 999, parcelaIds: [], transacaoIds: [4] })]);
    expect(await ops.recebimentos(f)).toMatchObject({ totalValor: 60 }); expect(f.rpc.mock.calls.filter(c => c[0] === 'rpc_marcadores_emprestimos_excluidos145' && c[1].p_after > 0)).toHaveLength(2);
  });
});

describe('Leitores restantes145 — falha fechada integral antes do filtro', () => {
  it.each(Object.keys(ops) as (keyof typeof ops)[])('%s: inválido retirado/fora do período ainda falha', async kind => {
    const f = source(); f.data.transacoes_caixa[0] = tx(1, { contrato_id: 1, data_transacao: '2020-01-01', categoria: 'outro', valor: 'NaN' }); await expect(ops[kind](f)).rejects.toThrow();
  });
  it.each(Object.keys(ops) as (keyof typeof ops)[])('%s: prova51 de excluído não vira zero', async kind => {
    const f = source(); f.proofFault((cid, r) => cid === 1 ? { ...r, status: 503 } : r); await expect(ops[kind](f)).rejects.toThrow();
  });
  it.each([{ error: undefined }, { status: 503 }, { count: 6 }, { data: null }])('envelope ledger inválido %j', async extra => {
    const f = source(); f.fault((c, r) => c.table === 'transacoes_caixa' && c.fields.includes('valor') ? { ...r, ...extra } : r); await expect(ops.recebimentos(f)).rejects.toThrow();
  });
  it('erro tardio página3 não devolve primeiros100 ou total parcial', async () => {
    const f = source(); f.data.transacoes_caixa = Array.from({ length: 1101 }, (_, i) => tx(i + 1));
    f.fault((c, r) => c.table === 'transacoes_caixa' && c.fields.includes('valor') && c.start === 1000 ? { ...r, error: { code: 'XX000' } } : r); await expect(ops.recebimentos(f)).rejects.toThrow();
  });
  it.each(['conta', 'contrato', 'cliente', 'filho'] as const)('crossowner %s fatal inclusive em retirados', async kind => {
    const f = source();
    if (kind === 'conta') f.data.transacoes_caixa[0].user_id = 99;
    if (kind === 'contrato') f.data.contratos[0].user_id = 99;
    if (kind === 'cliente') f.data.clientes[0].user_id = 99;
    if (kind === 'filho') f.data.parcelas.push({ ...f.data.parcelas[0], id: 77, user_id: 99 }); await expect(ops.resumo(f)).rejects.toThrow();
  });
  it('geração ausente/manutenção não é geração0 nem vazio', async () => {
    for (const valor of [null, JSON.stringify({ generation: 8, maintenance: true })]) { const f = source(); f.data.configuracoes[0].valor = valor; await expect(ops.recebimentos(f)).rejects.toThrow(); }
  });
  it.each(['generation', 'markers', 'maintenance'])('mudança tardia %s invalida mesmo vazio', async kind => {
    const f = source(); f.data.transacoes_caixa = [];
    if (kind === 'markers') f.onMarkers(n => { if (n === 2) f.setMarkers([]); });
    else f.fault((c, r) => { if (c.table === 'transacoes_caixa' && c.fields.includes('descricao')) f.data.configuracoes[0].valor = JSON.stringify({ generation: kind === 'generation' ? 9 : 8, maintenance: kind === 'maintenance' }); return r; });
    await expect(ops.recebimentos(f)).rejects.toThrow();
  });
});

describe('WhatsApp manual145 — antes de nomes/dinheiro; nenhuma fila/envio', () => {
  it.each(['contrato', 'parcela', 'lote'] as const)('%s excluído recusado antes de dados e URL', async kind => {
    const f = source(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client); const c = appRouter.createCaller(ctx);
    const run = kind === 'contrato' ? c.whatsapp.gerarMensagemContrato({ contratoId: 1 }) : kind === 'parcela' ? c.whatsapp.gerarMensagem({ templateId: 1, parcelaId: 3 }) : c.whatsapp.cobrarLote({ contratoIds: [2, 1] });
    await expect(run).rejects.toThrow(/excluído/); expect(pessoais(f)).toEqual([]); expect(mocks.enviar).not.toHaveBeenCalled();
  });
  it('tombstone só por parcela impede contrato direto', async () => {
    const f = source(); f.setMarkers([marker({ contratoId: 99 })]); await expect(prepararWhatsappManual145(f.client, uid, { contratoIds: [1] })).rejects.toThrow(/excluído/); expect(pessoais(f)).toEqual([]);
  });
  it.each(['contrato', 'parcela', 'lote'] as const)('%s mantido gera só mensagem/URL com shape anterior', async kind => {
    const f = source(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client); const c = appRouter.createCaller(ctx);
    const r = kind === 'contrato' ? await c.whatsapp.gerarMensagemContrato({ contratoId: 2 }) : kind === 'parcela' ? await c.whatsapp.gerarMensagem({ templateId: 1, parcelaId: 4 }) : await c.whatsapp.cobrarLote({ contratoIds: [2] });
    if ('resultados' in r) { expect(r).toMatchObject({ total: 1, sucesso: 1 }); expect(r.resultados[0].whatsappUrl).toContain('https://wa.me/'); }
    else { expect(r.mensagem).toContain('Mantido sintético'); expect(r.whatsappUrl).toContain('https://wa.me/'); }
    expect(mocks.enviar).not.toHaveBeenCalled(); expect(mocks.resetDb).not.toHaveBeenCalled();
  });
  it('sem exclusão admite contrato antes retirado', async () => {
    const f = source(); f.setMarkers([]); const gate = await prepararWhatsappManual145(f.client, uid, { contratoIds: [1, 2] }); expect((await gate.lerClientes()).size).toBe(2); await gate.conferir145();
  });
  it.each(['pai', 'cliente', 'filho'] as const)('crossowner %s não lê nome/valor', async kind => {
    const f = source(); if (kind === 'pai') f.data.contratos[1].user_id = 99; if (kind === 'cliente') f.data.clientes[1].user_id = 99; if (kind === 'filho') f.data.parcelas[1].user_id = 99;
    await expect(prepararWhatsappManual145(f.client, uid, { contratoIds: [2] })).rejects.toThrow(); expect(pessoais(f)).toEqual([]);
  });
  it('503 em metadados não permite cobrança', async () => {
    const f = source(); f.fault((c, r) => c.table === 'parcelas' ? { ...r, status: 503 } : r); await expect(prepararWhatsappManual145(f.client, uid, { contratoIds: [2] })).rejects.toThrow(); expect(pessoais(f)).toEqual([]);
  });
  it('página3 de filhos verificada antes de permitir URL', async () => {
    const f = source(); f.data.parcelas = Array.from({ length: 1003 }, (_, i) => ({ ...f.data.parcelas[1], id: i + 100 })); f.data.parcelas[1002].user_id = 99;
    await expect(prepararWhatsappManual145(f.client, uid, { contratoIds: [2] })).rejects.toThrow(); expect(pessoais(f)).toEqual([]);
  });
  it.each(['markers', 'generation', 'metadata', 'late_error'])('alteração tardia %s rejeita publicação', async kind => {
    const f = source(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    f.fault((c, r) => { if (c.table === 'clientes' && c.fields.includes('nome')) {
      if (kind === 'markers') f.setMarkers([marker(), marker({ contratoId: 2, parcelaIds: [4], transacaoIds: [] })]);
      if (kind === 'generation') f.data.configuracoes[0].valor = JSON.stringify({ generation: 9, maintenance: false });
      if (kind === 'metadata') f.data.parcelas[1].cliente_id = 2;
    } if (kind === 'late_error' && c.table === 'contratos' && c.fields === '*') return { ...r, status: 503 }; return r; });
    await expect(appRouter.createCaller(ctx).whatsapp.gerarMensagemContrato({ contratoId: 2 })).rejects.toThrow(); expect(mocks.enviar).not.toHaveBeenCalled();
  });
});

describe('Fronteiras145 — recusas adicionais de publicação parcial', () => {
  it.each(['curta', 'repetida', 'contagem'])('paginação ledger %s nunca publica parcial', async kind => {
    const f = source(); f.setMarkers([]); f.data.transacoes_caixa = Array.from({ length: 1103 }, (_, i) => tx(i + 1));
    f.fault((c, r) => c.table === 'transacoes_caixa' && c.fields.includes('valor') && c.start === 500 ? { ...r, ...(kind === 'curta' ? { data: r.data.slice(0, 2) } : kind === 'repetida' ? { data: r.data.map((x: any, i: number) => i === 0 ? { ...x, id: 1 } : x) } : { count: 1104 }) } : r);
    await expect(ops.recebimentos(f)).rejects.toThrow();
  });
  it('falha na página final de marcadores não autoriza sequer um lote vazio', async () => {
    const f = source(); f.setMarkers(Array.from({ length: 501 }, (_, i) => marker({ contratoId: i + 10, parcelaIds: [], transacaoIds: [] })));
    f.markerFault((a, r) => a.p_after > 0 ? { ...r, error: { code: 'XX000' } } : r);
    await expect(prepararWhatsappManual145(f.client, uid, { contratoIds: [] })).rejects.toThrow(); expect(pessoais(f)).toEqual([]);
  });
  it('lote com mudança de marcadores após ler nomes não devolve URLs previamente montadas', async () => {
    const f = source(); f.setMarkers([]); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    f.fault((c, r) => { if (c.table === 'clientes' && c.fields.includes('nome')) f.setMarkers([marker()]); return r; });
    await expect(appRouter.createCaller(ctx).whatsapp.cobrarLote({ contratoIds: [2, 1] })).rejects.toThrow(); expect(mocks.enviar).not.toHaveBeenCalled();
  });
  it('detalhe de outro contrato próprio não passa pelo ID do alvo', async () => {
    const f = source(); mocks.getSupabaseClientAsync.mockResolvedValue(f.client);
    f.fault((c, r) => c.table === 'contratos' && c.fields === '*' ? { ...r, data: [{ ...r.data[0], id: 99 }] } : r);
    await expect(appRouter.createCaller(ctx).whatsapp.gerarMensagemContrato({ contratoId: 2 })).rejects.toThrow();
  });
});
