import { describe, expect, it, vi } from 'vitest';
import { mapearCarteiraDashboard108, lerCarteiraDashboard108 } from './dashboardCarteira108';
import { lerSnapshot67, listarEmprestimosSnapshot67, mapearSnapshot67, RPC67 } from './snapshot67-reader';
import type { Snapshot60 } from './snapshot60-reader';

const OWNER = 41, TODAY = '2026-11-27';
// Mesmo formato sintético das fixtures60-reader/cards63 e envelope67 atual.
function fixture() {
  const lista60: Snapshot60 = { versao: 'lista_emprestimos60_v1', userId: OWNER, dataCalculo: TODAY, configuracoes: [], items: [{
    kind: 'validated', id: 1,
    contrato: { id: 1, user_id: OWNER, cliente_id: 2, koletor_id: null, modalidade: 'mensal', status: 'ativo', valor_principal: '100.00' },
    cliente: { id: 2, user_id: OWNER, nome: 'Cliente sintético108' },
    parcelas: [{ id: 3, user_id: OWNER, contrato_id: 1, cliente_id: 2, numero_parcela: 1,
      valor_original: '110.00', valor_juros: '10.00', valor_pago: '0.00', valor_multa: '0.00', multa_manual: '0.00', saldo_residual: '0.00',
      data_vencimento: TODAY, data_pagamento: null, status: 'pendente' }],
    estado51: { versao: 'obrigacoes51_v1', userId: OWNER, contratoId: 1, statusObrigacao: 'ativo', arquivado: false, obrigacaoAdicional: '0.00',
      parcelas: [{ parcelaId: 3, statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00', componenteAdicional: '0.00', arquivada: false }] },
    cotacoes36: null,
  }] };
  return { versao: 'lista_emprestimos67_v1', userId: OWNER, lista60, organizacao67: { state: 'unavailable', scope: 'ALLscope' } };
}
function good(f: ReturnType<typeof fixture>) {
  const item = f.lista60.items[0];
  if (item.kind !== 'validated') throw Error('fixture');
  return item;
}
function append(f: ReturnType<typeof fixture>, id: number, date: string, status = 'pendente', amount = '110.00') {
  const item = good(f), row = structuredClone(item.parcelas[0]), proof = structuredClone(item.estado51.parcelas[0]);
  row.id = proof.parcelaId = id; row.numero_parcela = id; row.data_vencimento = date;
  row.status = proof.statusFinanceiroOriginal = status; proof.obrigacaoAtual = amount;
  item.parcelas.push(row); item.estado51.parcelas.push(proof);
}
const unknown245 = () => ({ kind: 'unavailable' as const, id: 245, reason: '51 obrigação registrada ambígua' as const });
const zero = { totalReceber: 0, totalInadimplente: 0, qtdInadimplentes: 0, jurosPendentes: 0, qtdVenceHoje: 0, valorVenceHoje: 0 };
const envelope = (data: unknown) => ({ data, error: null, status: 200 });
const backend = (response: unknown = envelope(fixture())) => ({ rpc: vi.fn(async () => response), from: vi.fn(() => { throw Error('REST proibido'); }) });

// Contratos separados: obrigação51 local segura e cotação36 pequena permitem
// provar que o guard agregado108 é necessário mesmo após o mapper60/67.
function carteiraMonetaria(amounts: string[], date = '2026-12-05', status = 'pendente', juros = '0.00') {
  const f = fixture(), template = good(f);
  f.lista60.items = amounts.map((amount, i) => {
    const item = structuredClone(template), cid = i + 1, pid = i + 100, cli = i + 1000;
    item.id = item.contrato.id = item.estado51.contratoId = cid;
    item.cliente.id = item.contrato.cliente_id = cli;
    const p = item.parcelas[0], proof = item.estado51.parcelas[0];
    p.id = proof.parcelaId = pid; p.contrato_id = cid; p.cliente_id = cli;
    p.data_vencimento = date; p.status = proof.statusFinanceiroOriginal = status;
    p.valor_original = '9999999999999.99'; p.valor_juros = juros;
    proof.obrigacaoAtual = amount;
    item.cotacoes36 = [{ elegivel: true, contratoId: cid, parcelaId: pid, contaCaixaId: 7,
      totalExigido: '0.01', multa: '0.00', mora: '0.00', jurosEmbutidos: '0.00', valorPagoAcumulado: '0.00',
      dataPagamento: TODAY, vencimento: date, status: 'pendente', estadoHash: 'a'.repeat(64), regra: 'recebimento_multa36_brt_v1' }];
    return item;
  });
  return f;
}

describe('Dashboard108: centavos51 completos e conversão segura no fim', () => {
  it.each(['10000000000.00', '9999999999999.99'])('aceita obrigação51 %s além do teto de 10 dígitos legado', amount => {
    const f = carteiraMonetaria([amount], TODAY);
    expect(mapearSnapshot67(f, OWNER).totals.values?.totalReceber).toBe(0.01);
    const r = mapearCarteiraDashboard108(f, OWNER), expected = Number(BigInt(amount.replace('.', ''))) / 100;
    expect(r.kpis).toEqual({ ...zero, totalReceber: expected, qtdVenceHoje: 1, valorVenceHoje: expected });
    expect(r.parcelasHoje[0].valorAtualizado).toBe(expected);
    expect(r.atencao?.venceSemana).toEqual({ qtd: 1, valor: expected });
  });
  it('aceita a soma exatamente MAX_SAFE_INTEGER em centavos, com residual fracionário', () => {
    const max = BigInt(Number.MAX_SAFE_INTEGER), individual = 999999999999999n;
    const residual = max - 9n * individual;
    const amount = `${residual / 100n}.${String(residual % 100n).padStart(2, '0')}`;
    const f = carteiraMonetaria([...Array(9).fill('9999999999999.99'), amount]);
    expect(mapearSnapshot67(f, OWNER).totals.values?.totalReceber).toBe(0.1);
    expect(mapearCarteiraDashboard108(f, OWNER).kpis?.totalReceber).toBe(Number(max) / 100);
    // Um centavo além do mesmo limite deve falhar, não arredondar para um sucesso.
    const last = f.lista60.items[9];
    if (last.kind !== 'validated') throw Error('fixture');
    last.estado51.parcelas[0].obrigacaoAtual = `${(residual + 1n) / 100n}.${String((residual + 1n) % 100n).padStart(2, '0')}`;
    expect(() => mapearSnapshot67(f, OWNER)).not.toThrow();
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow(expect.objectContaining({ code: 'PRECONDITION_FAILED' }));
  });
  it('recusa overflow fora das janelas de atenção com somente dez contratos e quote36 menor', () => {
    const f = carteiraMonetaria(Array(10).fill('9999999999999.99'));
    expect(f.lista60.items).toHaveLength(10);
    expect(mapearSnapshot67(f, OWNER).totals.values?.totalReceber).toBe(0.1);
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow(expect.objectContaining({ code: 'PRECONDITION_FAILED' }));
  });
  it('recusa overflow independente de juros mesmo com obrigação51 agregada pequena', () => {
    const f = carteiraMonetaria(Array(10).fill('0.01'), '2026-11-26', 'atrasada', '9999999999999.99');
    expect(mapearSnapshot67(f, OWNER).totals.values?.totalReceber).toBe(0.1);
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow(expect.objectContaining({ code: 'PRECONDITION_FAILED' }));
  });
  it('soma residual parcial decimal sem reconstruir principal, juros ou adicional', () => {
    const f = fixture(), item = good(f), p = item.parcelas[0], proof = item.estado51.parcelas[0];
    p.status = proof.statusFinanceiroOriginal = 'parcial'; p.data_vencimento = '2026-11-26';
    p.saldo_residual = '90.17'; p.valor_pago = '19.83'; proof.obrigacaoAtual = '95.29';
    proof.componenteAdicional = item.estado51.obrigacaoAdicional = '5.12';
    append(f, 4, TODAY, 'pendente', '0.02');
    // A irmã não repete o adicional do template.
    item.estado51.parcelas[1].componenteAdicional = '0.00';
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.kpis).toEqual({ ...zero, totalReceber: 95.31, totalInadimplente: 95.29,
      qtdInadimplentes: 1, qtdVenceHoje: 1, valorVenceHoje: 0.02 });
  });
  it('juros contam somente atrasada/parcial sem adicional; parcial hoje não conta como vencendo', () => {
    const f = fixture(), item = good(f);
    append(f, 4, TODAY, 'parcial', '1.01');
    append(f, 5, '2026-11-26', 'pendente', '2.02');
    append(f, 6, '2026-12-05', 'pendente', '3.03');
    item.parcelas[1].valor_juros = '0.11'; item.parcelas[2].valor_juros = '0.22';
    item.parcelas[3].valor_juros = '0.44';
    expect(mapearCarteiraDashboard108(f, OWNER).kpis).toEqual({ totalReceber: 116.06,
      totalInadimplente: 2.02, qtdInadimplentes: 1, jurosPendentes: 0.33, qtdVenceHoje: 1, valorVenceHoje: 110 });
    item.parcelas[2].valor_juros = null;
    expect(mapearCarteiraDashboard108(f, OWNER).kpis?.jurosPendentes).toBe(0.11);
  });
});

describe('Dashboard108: somente subset validado com cobertura explícita', () => {
  it('245 quitado sem conta/prova é unknown local; outro válido mantém valores parciais', () => {
    const f = fixture(); f.lista60.items.push(unknown245());
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.coverage).toEqual({ scopedContracts: 2, validatedContracts: 1, unavailableContracts: 1, complete: false, label: 'validados somente' });
    expect(r.kpis?.totalReceber).toBe(110); expect(r.parcelasHoje).toHaveLength(1);
    expect(r.atencao?.venceSemana).toEqual({ qtd: 1, valor: 110 });
  });
  it('all unknown não significa ausência global: null e arrays sem validados', () => {
    const f = fixture(); f.lista60.items = [unknown245()];
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.kpis).toBeNull(); expect(r.atencao).toBeNull(); expect(r.parcelasHoje).toEqual([]); expect(r.parcelasAtrasadas).toEqual([]);
    expect(r.coverage.complete).toBe(false);
  });
  it('vazio genuinamente confirmado tem zeros e cobertura completa', () => {
    const f = fixture(); f.lista60.items = [];
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.kpis).toEqual(zero); expect(r.coverage.complete).toBe(true);
    expect(r.atencao).toEqual({ venceSemana: { qtd: 0, valor: 0 }, atrasados30: { qtd: 0, valor: 0 } });
  });
  it('completo preserva referência do statement, contrato DTO e input sem mutação', () => {
    const f = fixture(), before = JSON.stringify(f), r = mapearCarteiraDashboard108(f, OWNER);
    expect(JSON.stringify(f)).toBe(before); expect(r.version).toBe('dashboard_carteira108_v1'); expect(r.dataReferencia).toBe(TODAY);
    expect(r.kpis).toEqual({ ...zero, totalReceber: 110, qtdVenceHoje: 1, valorVenceHoje: 110 });
    expect(Object.keys(r).sort()).toEqual(['version', 'userId', 'dataReferencia', 'coverage', 'kpis', 'parcelasHoje', 'parcelasAtrasadas', 'atencao'].sort());
    expect(Object.keys(r.parcelasHoje[0]).sort()).toEqual(['id', 'contratoId', 'clienteNome', 'numeroParcela', 'totalParcelas', 'valorOriginal', 'valorAtualizado', 'dataVencimento'].sort());
    expect(JSON.stringify(r)).not.toMatch(/whatsapp|chave_pix|estado51|estadoHash|cotacoes36|statusFinanceiroOriginal/);
  });
  it('arquivo só exclui parcela arquivada; não reclassifica dívida nem contrato', () => {
    const f = fixture(); append(f, 4, TODAY); good(f).estado51.parcelas[0].arquivada = true;
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.kpis?.totalReceber).toBe(110); expect(r.parcelasHoje.map(p => p.id)).toEqual([4]);
    expect(r.parcelasHoje[0].totalParcelas).toBe(2);
    good(f).estado51.arquivado = true; good(f).estado51.parcelas.forEach(p => p.arquivada = true);
    expect(mapearCarteiraDashboard108(f, OWNER).kpis).toEqual(zero);
  });
  it('parcial usa obrigação residual51 e não duplica adicional/principal nem cotação36', () => {
    const f = fixture(), item = good(f), p = item.parcelas[0], s = item.estado51.parcelas[0];
    p.status = s.statusFinanceiroOriginal = 'parcial'; p.saldo_residual = '90.00'; p.valor_pago = '20.00'; p.data_pagamento = TODAY;
    s.obrigacaoAtual = '95.00'; s.componenteAdicional = item.estado51.obrigacaoAdicional = '5.00'; p.data_vencimento = '2026-11-26';
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.kpis?.totalReceber).toBe(95); expect(r.kpis?.jurosPendentes).toBe(0); expect(r.parcelasAtrasadas[0].valorAtualizado).toBe(95);
  });
  it('quote36 divergente não vira fonte de KPIs', () => {
    const f = fixture(), item = good(f);
    item.cotacoes36 = [{ elegivel: true, contratoId: 1, parcelaId: 3, contaCaixaId: 7, totalExigido: '120.00', multa: '10.00', mora: '0.00', jurosEmbutidos: '10.00', valorPagoAcumulado: '0.00', dataPagamento: TODAY, vencimento: TODAY, status: 'pendente', estadoHash: 'a'.repeat(64), regra: 'recebimento_multa36_brt_v1' }];
    expect(mapearSnapshot67(f, OWNER).totals.values?.totalReceber).toBe(120);
    expect(mapearCarteiraDashboard108(f, OWNER).kpis?.totalReceber).toBe(110);
  });
  it('normaliza alias atrasado, dias civis e limites inclusivos hoje/7/30; conta clientes por set', () => {
    const f = fixture(); append(f, 4, '2026-10-28', 'atrasado'); append(f, 5, '2026-10-27', 'atrasada');
    append(f, 6, '2026-10-29'); append(f, 7, '2026-12-04'); append(f, 8, '2026-12-05');
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.atencao).toEqual({ venceSemana: { qtd: 2, valor: 220 }, atrasados30: { qtd: 1, valor: 220 } });
    expect(r.kpis?.qtdInadimplentes).toBe(1); expect(r.kpis?.totalInadimplente).toBe(330);
    expect(r.parcelasAtrasadas.find(p => p.id === 4)?.diasAtraso).toBe(30); expect(r.parcelasHoje).toHaveLength(1);
  });
  it('períodos civis atravessam ano sem consultar relógio/UTC do servidor', () => {
    const f = fixture(); f.lista60.dataCalculo = '2026-12-31'; good(f).parcelas[0].data_vencimento = '2026-12-31';
    append(f, 4, '2027-01-07'); append(f, 5, '2027-01-08'); append(f, 6, '2026-12-01');
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.dataReferencia).toBe('2026-12-31'); expect(r.parcelasHoje).toHaveLength(1);
    expect(r.atencao).toEqual({ venceSemana: { qtd: 2, valor: 220 }, atrasados30: { qtd: 1, valor: 110 } });
    expect(r.parcelasAtrasadas[0].diasAtraso).toBe(30);
  });
  it('centavos exatos e soma/contagem fullscope antes de slice20', () => {
    const f = fixture(); good(f).estado51.parcelas[0].obrigacaoAtual = '0.10';
    for (let i = 4; i <= 25; i++) append(f, i, TODAY, 'pendente', '0.20');
    const r = mapearCarteiraDashboard108(f, OWNER);
    expect(r.parcelasHoje).toHaveLength(20); expect(r.atencao?.venceSemana).toEqual({ qtd: 23, valor: 4.5 }); expect(r.kpis?.totalReceber).toBe(4.5);
    good(f).estado51.parcelas[22].statusFinanceiroOriginal = 'paga';
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
  });
  it('parcela arquivada continua exigindo prova válida antes do filtro operacional', () => {
    const f = fixture(), item = good(f); item.estado51.parcelas[0].arquivada = true;
    item.estado51.parcelas[0].parcelaId = 999;
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
  });
  it.each(['root', 'lista', 'contrato', 'cliente', 'parcela', 'estado'])('owner externo %s é fatal', field => {
    const f = fixture(), item = good(f);
    if (field === 'root') f.userId = 99; if (field === 'lista') f.lista60.userId = 99;
    if (field === 'contrato') item.contrato.user_id = 99; if (field === 'cliente') item.cliente.user_id = 99;
    if (field === 'parcela') item.parcelas[0].user_id = 99; if (field === 'estado') item.estado51.userId = 99;
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
  });
  it.each(['dupe-contract', 'dupe-parcela', 'invalid-state', 'invalid-org', 'bad-proof'])('corrupção %s não degrada para subset', kind => {
    const f = fixture(), item = good(f);
    if (kind === 'dupe-contract') f.lista60.items.push(item);
    if (kind === 'dupe-parcela') item.parcelas.push(item.parcelas[0]);
    if (kind === 'invalid-state') item.estado51.statusObrigacao = 'quitado';
    if (kind === 'invalid-org') (f.organizacao67 as any).scope = 'OTHER';
    if (kind === 'bad-proof') item.estado51.parcelas = [];
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
  });
  it('não executa getter antes de copiar/validar', () => {
    const f = fixture(), getter = vi.fn(() => OWNER);
    Object.defineProperty(f.lista60, 'userId', { enumerable: true, get: getter });
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow(); expect(getter).not.toHaveBeenCalled();
  });
  it('unavailable não admite linhas/PII nem motivo fatal', () => {
    const f = fixture(); f.lista60.items = [{ ...unknown245(), parcelas: good(f).parcelas } as any];
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
    f.lista60.items = [{ ...unknown245(), reason: '55000' } as any];
    expect(() => mapearCarteiraDashboard108(f, OWNER)).toThrow();
  });
});

describe('Dashboard108: transporte67 único, isolado e fail-closed', () => {
  it('uma RPC67 no owner da sessão, zero from e wrapper67 igual', async () => {
    const client = backend();
    expect(await lerCarteiraDashboard108(client, OWNER)).toEqual(mapearCarteiraDashboard108(fixture(), OWNER));
    expect(client.rpc.mock.calls).toEqual([[RPC67, { p_user_id: OWNER }]]); expect(client.from).not.toHaveBeenCalled();
    expect(await listarEmprestimosSnapshot67(backend(), OWNER)).toEqual(mapearSnapshot67(fixture(), OWNER));
  });
  it.each(['55000', '42501'])('erro fatal/refused %s nunca confirma sucesso/subset', async code => {
    const client = backend({ data: fixture(), error: { code }, status: 200 });
    await expect(lerCarteiraDashboard108(client, OWNER)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    expect(client.rpc).toHaveBeenCalledTimes(1); expect(client.from).not.toHaveBeenCalled();
  });
  it.each([false, 'true'])('success=%s não é sucesso67', async success => {
    await expect(lerCarteiraDashboard108(backend({ ...envelope(fixture()), success }), OWNER)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
  });
  it.each(['60-only', 'wrong-version', 'missing-error', 'status500', 'null-data'])('envelope %s não confirma dashboard67', async kind => {
    const f = fixture(), response: any = { ...envelope(f), success: true };
    if (kind === '60-only') response.data = f.lista60;
    if (kind === 'wrong-version') response.data.versao = 'lista_emprestimos60_v1';
    if (kind === 'missing-error') delete response.error;
    if (kind === 'status500') response.status = 500;
    if (kind === 'null-data') response.data = null;
    const client = backend(response); await expect(lerCarteiraDashboard108(client, OWNER)).rejects.toThrow();
    expect(client.rpc).toHaveBeenCalledTimes(1); expect(client.from).not.toHaveBeenCalled();
  });
  it('falha de rede e getter no envelope não executam recuperação REST', async () => {
    const client = backend(); client.rpc.mockRejectedValueOnce(Error('offline'));
    await expect(lerCarteiraDashboard108(client, OWNER)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
    const response = envelope(fixture()), getter = vi.fn(() => fixture());
    Object.defineProperty(response, 'data', { enumerable: true, get: getter });
    await expect(lerCarteiraDashboard108(backend(response), OWNER)).rejects.toThrow();
    expect(getter).not.toHaveBeenCalled(); expect(client.from).not.toHaveBeenCalled();
  });
  it('owner inválido/ausência de fonte recusam antes do transporte', async () => {
    const client = backend(); await expect(lerCarteiraDashboard108(client, 0)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(client.rpc).not.toHaveBeenCalled(); await expect(lerCarteiraDashboard108(null, OWNER)).rejects.toThrow();
  });
  it.each(['root', 'lista'])('export raw mantém identityguard %s', async field => {
    const f = fixture(); if (field === 'root') f.userId = 99; else f.lista60.userId = 99;
    await expect(lerSnapshot67(backend(envelope(f)), OWNER)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('retry57014 exato somente uma vez, mesmo owner e nenhuma leitura paralela', async () => {
    const timeout = { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout', details: null, hint: null }, status: 500 };
    const client = backend(timeout); client.rpc.mockResolvedValueOnce(timeout).mockResolvedValueOnce(envelope(fixture()));
    expect((await lerCarteiraDashboard108(client, OWNER)).coverage.complete).toBe(true);
    expect(client.rpc.mock.calls).toEqual([[RPC67, { p_user_id: OWNER }], [RPC67, { p_user_id: OWNER }]]); expect(client.from).not.toHaveBeenCalled();
    const near = backend({ ...timeout, error: { ...timeout.error, message: 'statement timeout' } });
    await expect(lerCarteiraDashboard108(near, OWNER)).rejects.toThrow(); expect(near.rpc).toHaveBeenCalledTimes(1);
  });
});
