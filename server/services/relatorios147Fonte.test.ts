import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { lerHistorico147, type ContextoHistorico147 } from './relatorios147Fonte';
import { lerProvas145, type Caixa145, type Fonte145 } from './relatorios145Fontes';
import { consultarRelatorios145, type Dependencias145 } from './relatorios145';
import { avaliarPontualidade147 } from './relatorios147Avaliacao';
import {
  coberturaComprovadaSintetica147, coberturaDesconhecidaSintetica147, envelopeSintetico147,
  fonteRpcSintetica147, operacaoSintetica147, selarOperacaoSintetica147, uuidSintetico147,
  type EnvelopeSintetico147,
} from './helperfixture147.testdata';
import { delegacaoSintetica149 } from './helperfixture149Gateway.testdata';

/** Validador real, contrato RPC SINTÉTICO explícito em RAM. Nenhum SQL,
 * journal acessível, cliente externo, credencial ou writer é usado. */
const S = { ownerId: 41, generation: 3, sessionScope: 'a'.repeat(64) };
const contrato = (id = 1) => ({ id, user_id: S.ownerId, cliente_id: 1, modalidade: 'mensal',
  status: 'ativo', valor_principal: '100.00', total_contrato: '120.00', data_inicio: '2026-12-01', contrato_origem_id: null });
const parcela = (id = 1) => ({ id, contratoId: id, clienteId: 1, clienteNome: 'Pessoa sintética', numeroParcela: 1,
  status: 'paga', arquivada: false, aberto: '0.00', valor: '10.00', valorOriginal: '10.00', dataVencimento: '2026-12-15' });
const movimento = (id = 1): Caixa145['movimentos'][number] => ({ id, user_id: S.ownerId, contrato_id: id, parcela_id: id,
  conta_caixa_id: 1, tipo: 'entrada', categoria: 'pagamento_parcela', valor: '10.00',
  data_transacao: '2026-12-15', dataTransacao: '2026-12-15', registradoEm: '2026-12-15T12:00:00Z' });
const contexto = (): ContextoHistorico147 => ({ generation: S.generation, contratos: [contrato()], parcelas: [parcela()] });
function positivo() {
  return envelopeSintetico147([coberturaComprovadaSintetica147(1, [1], [1], [uuidSintetico147(1)])], [operacaoSintetica147()]);
}
function assertSomenteRpc(rpc: ReturnType<typeof fonteRpcSintetica147>['rpc'], from: ReturnType<typeof fonteRpcSintetica147>['from'], ids = [1]) {
  expect(from).not.toHaveBeenCalled();expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith('rpc_relatorios_historico147', {
    p_user_id: S.ownerId, p_generation: S.generation, p_contrato_ids: ids,
  }, { get: true });
}

describe('relatorios147Fonte: RPC get:true e provas normalizadas', () => {
  it('controle positivo exige cobertura owner/geração/CID/protocolo/proveniência/cadeia/IDs e hash coerente', async () => {
    const raw = positivo(),antes = structuredClone(raw),{ fonte, rpc, from } = fonteRpcSintetica147(raw);
    const r = await lerHistorico147(fonte, 41, [movimento()], contexto());
    assertSomenteRpc(rpc, from);
    expect(raw.operacoes[0].hash_payload).toBe(createHash('sha256').update(raw.operacoes[0].payload_canonico147, 'utf8').digest('hex'));
    expect(raw.operacoes[0].auditoria.hashPayload).toBe(raw.operacoes[0].hash_payload);
    expect(r).toMatchObject({ ownerId: 41, generation: 3, cobertura: raw.contratos, pendencias: [] });
    expect(r.provas).toEqual([{ transacaoId: 1, contratoId: 1, parcelaId: 1,
      capital: '8.00', juros: '2.00', multa: '0.00', mora: '0.00', tipo: 'Parcela',
      quitacao: { data: '2026-12-15', vencimento: '2026-12-15' }, fonte: 'ciclo_operacoes',
      operacaoId147: uuidSintetico147(1), familia147: 'prospectivo22' }]);
    expect(avaliarPontualidade147([parcela()], [parcela()], r, [movimento()], '2026-12-15'))
      .toMatchObject({ completo: true, categoria: 'otimo', pontuais: 1, multas: '0.00' });
    expect(r).not.toHaveProperty('operacoes');expect(raw).toEqual(antes);
  });
  it('protocolo multimodal registrado com family de recebimento é controle positivo separado', async () => {
    const raw = positivo();raw.contratos[0].familia = 'multimodal35';
    raw.operacoes[0].fonte = 'multimodal_operacoes';raw.operacoes[0].family = 'multimodal_receber';
    const { fonte, rpc, from } = fonteRpcSintetica147(raw);
    const r = await lerHistorico147(fonte, 41, [movimento()], contexto());
    expect(r.provas[0]).toMatchObject({ fonte: 'multimodal_operacoes', familia147: 'multimodal35', capital: '8.00', juros: '2.00' });
    assertSomenteRpc(rpc, from);
  });
  it('sem contexto lerProvas145 não inventa escopo nem consulta journals/RPC', async () => {
    const { fonte, rpc, from } = fonteRpcSintetica147(positivo());
    const r = await lerProvas145(fonte, 41, [movimento()]);
    expect(r.provas).toEqual([]);expect(r.pendencias.length).toBeGreaterThan(0);
    expect(r.cobertura).toBeUndefined();expect(rpc).not.toHaveBeenCalled();expect(from).not.toHaveBeenCalled();
  });
  it.each(['owner', 'generation', 'duplicado', 'unsafe-ID'] as const)('contexto %s inválido falha antes de qualquer RPC/journal', async modo => {
    const c = contexto(),{ fonte, rpc, from } = fonteRpcSintetica147(positivo());
    if(modo === 'owner')c.contratos[0].user_id = 42;
    if(modo === 'generation')c.generation = -1;
    if(modo === 'duplicado')c.contratos.push({ ...c.contratos[0] });
    if(modo === 'unsafe-ID')c.contratos[0].id = Number.MAX_SAFE_INTEGER + 1;
    await expect(lerHistorico147(fonte, 41, [movimento()], c)).rejects.toThrow(/Escopo histórico inválido/);
    expect(rpc).not.toHaveBeenCalled();expect(from).not.toHaveBeenCalled();
  });
  it('seleção contratual vazia confirmada não chama RPC e não fabrica amostra paga', async () => {
    const { fonte, rpc, from } = fonteRpcSintetica147(positivo());
    const r = await lerHistorico147(fonte, 41, [], { generation: 3, contratos: [], parcelas: [] });
    expect(r).toEqual({ ownerId: 41, generation: 3, cobertura: [], provas: [], pendencias: [] });
    expect(rpc).not.toHaveBeenCalled();expect(from).not.toHaveBeenCalled();
    expect(avaliarPontualidade147([], [], r, [], '2026-12-15').completo).toBe(false);
  });
  it('unknown válido pode omitir arrays, mas não vira história completa nem multas zero', async () => {
    const { fonte, rpc, from } = fonteRpcSintetica147(envelopeSintetico147([coberturaDesconhecidaSintetica147(1)], []));
    const r = await lerHistorico147(fonte, 41, [movimento()], contexto());
    expect(r.provas).toEqual([]);expect(r.cobertura![0].estado).toBe('desconhecida');
    expect(avaliarPontualidade147([parcela()], [parcela()], r, [movimento()], '2026-12-15'))
      .toMatchObject({ completo: false, categoria: 'sem-historico', pontuais: null, multas: null });
    assertSomenteRpc(rpc, from);
  });
  it.each(['valor_pago', 'saldo_residual'])('histórico parcial antes da liquidação mantém capital/juros unknown: %s', async campo => {
    const raw = positivo();raw.operacoes[0].auditoria.antes.parcelas[0][campo] = '1.00';
    const { fonte } = fonteRpcSintetica147(raw),r = await lerHistorico147(fonte, 41, [movimento()], contexto());
    expect(r.provas[0]).toMatchObject({ capital: null, juros: null, multa: null, mora: null });
    expect(r.provas[0].quitacao).toEqual({ data: '2026-12-15', vencimento: '2026-12-15' });
  });
});

describe('relatorios147Fonte: envelope e cobertura inválidos falham sem fallback', () => {
  const invalidos: [string, (raw: any) => void][] = [
    ['owner envelope', r => { r.ownerId = 42; }], ['generation envelope', r => { r.generation = 4; }],
    ['owner cobertura', r => { r.contratos[0].ownerId = 42; }], ['generation cobertura', r => { r.contratos[0].generation = 4; }],
    ['CID cobertura', r => { r.contratos[0].contratoId = 2; }],
    ['cobertura ausente', r => { delete r.contratos; }], ['contrato omitido', r => { r.contratos = []; }],
    ['família não registrada', r => { r.contratos[0].familia = 'legacy-unregistered'; }],
    ['leituraIntegral false', r => { r.contratos[0].leituraIntegral = false; }],
    ['origemComprovada false', r => { r.contratos[0].origemComprovada = false; }],
    ['cadeiaAteAtualComprovada false', r => { r.contratos[0].cadeiaAteAtualComprovada = false; }],
    ['estado parcial', r => { r.contratos[0].estado = 'parcial'; }],
    ['motivo impeditivo', r => { r.contratos[0].motivos = ['Cadeia incompleta.']; }],
    ['parcela omitida', r => { r.contratos[0].parcelaIds = []; }],
    ['movimento omitido', r => { r.contratos[0].transacaoIds = []; }],
    ['operação omitida da cadeia', r => { r.contratos[0].operacaoIds = []; }],
    ['operação da cadeia ausente na resposta', r => { r.operacoes = []; }],
    ['parcela ID duplicado', r => { r.contratos[0].parcelaIds.push(1); }],
    ['movimento ID duplicado', r => { r.contratos[0].transacaoIds.push(1); }],
    ['UUID operação duplicado', r => { r.contratos[0].operacaoIds.push(r.operacoes[0].id); }],
    ['cobertura CID duplicado', r => { r.contratos.push(structuredClone(r.contratos[0])); }],
    ['UUID inválido', r => { r.contratos[0].operacaoIds = ['unsafe-ID']; }],
    ['parcela unsafe ID', r => { r.contratos[0].parcelaIds = [Number.MAX_SAFE_INTEGER + 1]; }],
    ['protocolo fonte/cobertura divergente', r => { r.contratos[0].familia = 'multimodal35'; }],
    ['multimodal sem family receber', r => { r.contratos[0].familia = 'multimodal35';r.operacoes[0].fonte = 'multimodal_operacoes';r.operacoes[0].family = 'multimodal_renovar'; }],
  ];
  it.each(invalidos)('%s não retorna prova parcial nem consulta writer/journal', async (_nome, mudar) => {
    const raw = positivo();mudar(raw);
    const { fonte, rpc, from } = fonteRpcSintetica147(raw);
    await expect(lerHistorico147(fonte, 41, [movimento()], contexto())).rejects.toThrow();
    assertSomenteRpc(rpc, from);
  });
  it.each(['erro', 'nulo', 'rejeicao'])('falha %s de RPC não tenta SELECT, adoção ou writer', async modo => {
    const from = vi.fn(() => { throw Error('SELECT proibido'); });
    const rpc = vi.fn(async (_name: string, _args: Record<string, unknown>, _options?: { get?: boolean }) => {
      if(modo === 'rejeicao') throw Error('RPC indisponível');
      return modo === 'nulo' ? null : { data: positivo(), error: { message: 'ACL revogada' } };
    });
    await expect(lerHistorico147({ from, rpc } as Fonte145, 41, [movimento()], contexto())).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0]).toEqual(['rpc_relatorios_historico147', { p_user_id: 41, p_generation: 3, p_contrato_ids: [1] }, { get: true }]);
  });
});

describe('relatorios147Fonte: integridade da operação e vínculo financeiro', () => {
  const invalidos: [string, (raw: any, ms: Caixa145['movimentos']) => void][] = [
    ['auditoria sem hashPayload', r => { delete r.operacoes[0].auditoria.hashPayload; }],
    ['op sem hash_payload', r => { delete r.operacoes[0].hash_payload; }],
    ['hashPayload divergente', r => { r.operacoes[0].auditoria.hashPayload = 'f'.repeat(64); }],
    // Igualdade entre dois hashes não prova conteúdo: ambos podem ser falsos.
    ['SHA iguais mas incoerentes com payload', r => { r.operacoes[0].hash_payload = 'f'.repeat(64);r.operacoes[0].auditoria.hashPayload = 'f'.repeat(64); }],
    ['payload divergente', r => { r.operacoes[0].payload.contratoId = 2; }],
    ['texto de payload ausente', r => { delete r.operacoes[0].payload_canonico147; }],
    ['texto de payload malformado', r => { r.operacoes[0].payload_canonico147 = '{'; }],
    ['texto de outro payload com hash coerente', r => { const op=r.operacoes[0];op.payload_canonico147='{"outro":true}';op.hash_payload=createHash('sha256').update(op.payload_canonico147).digest('hex');op.auditoria.hashPayload=op.hash_payload; }],
    ['resultado divergente', r => { r.operacoes[0].auditoria.resultado.status = 'parcial'; }],
    ['owner operação errado', r => { r.operacoes[0].user_id = 42; }],
    ['operação UUID repetida', r => { r.operacoes.push(structuredClone(r.operacoes[0])); }],
    ['operação UUID inválida', r => { r.operacoes[0].id = 'unsafe-ID'; }],
    ['timestamp inválido', r => { r.operacoes[0].concluida_em = 'not-a-date'; }],
    ['timestamp sem offset', r => { r.operacoes[0].concluida_em = '2026-12-15T12:00:00'; }],
    ['timestamp com dia civil inexistente', r => { r.operacoes[0].concluida_em = '2026-02-30T12:00:00Z'; }],
    ['timestamp hora24', r => { r.operacoes[0].concluida_em = '2026-12-15T24:00:00Z'; }],
    ['timestamp minuto60', r => { r.operacoes[0].concluida_em = '2026-12-15T12:60:00Z'; }],
    ['timestamp segundo60', r => { r.operacoes[0].concluida_em = '2026-12-15T12:00:60Z'; }],
    ['timestamp offset inválido', r => { r.operacoes[0].concluida_em = '2026-12-15T12:00:00+16:00'; }],
    ['data pagamento civil inválida', (r, ms) => { r.operacoes[0].resultado.dataPagamento = '2026-02-30';r.operacoes[0].auditoria.cotacao.dataPagamento = '2026-02-30';ms[0].data_transacao = '2026-02-30';selarOperacaoSintetica147(r.operacoes[0]); }],
    ['vencimento civil inválido', r => { r.operacoes[0].auditoria.cotacao.vencimento = '2026-02-30'; }],
    ['transação unsafe ID', r => { r.operacoes[0].resultado.transacaoCaixaId = Number.MAX_SAFE_INTEGER + 1;selarOperacaoSintetica147(r.operacoes[0]); }],
    ['parcela unsafe ID', r => { r.operacoes[0].resultado.parcelaId = '9007199254740993';selarOperacaoSintetica147(r.operacoes[0]); }],
    ['conta fora da faixa', r => { r.operacoes[0].resultado.contaCaixaId = 2147483648;selarOperacaoSintetica147(r.operacoes[0]); }],
    ['CID resultado divergente', r => { r.operacoes[0].resultado.contratoId = 2;selarOperacaoSintetica147(r.operacoes[0]); }],
    ['valor operação divergente', r => { r.operacoes[0].resultado.valorRecebido = '99.00';selarOperacaoSintetica147(r.operacoes[0]); }],
    ['parcela snapshot divergente', r => { r.operacoes[0].auditoria.depois.parcelas[0].contrato_id = 2; }],
    ['proveniência owner snapshot divergente', r => { r.operacoes[0].auditoria.antes.contrato.user_id = 42; }],
    ['ledger owner divergente', (_r, ms) => { ms[0].user_id = 42; }],
    ['ledger parcela divergente', (_r, ms) => { ms[0].parcela_id = 2; }],
    ['ledger CID divergente', (_r, ms) => { ms[0].contrato_id = 2; }],
    ['ledger conta divergente', (_r, ms) => { ms[0].conta_caixa_id = 2; }],
    ['ledger valor divergente', (_r, ms) => { ms[0].valor = '9.00'; }],
    ['ledger data divergente', (_r, ms) => { ms[0].data_transacao = '2026-12-14'; }],
    ['ledger duplicado', (r, ms) => { ms.push({ ...ms[0] });r.contratos[0].estado = 'desconhecida'; }],
  ];
  it.each(invalidos)('%s elimina a leitura inteira', async (_nome, mudar) => {
    const raw = positivo(),ms = [movimento()];mudar(raw, ms);
    const { fonte, rpc, from } = fonteRpcSintetica147(raw);
    await expect(lerHistorico147(fonte, 41, ms, contexto())).rejects.toThrow();
    assertSomenteRpc(rpc, from);
  });
  it('duas operações UUID únicas não atribuem a mesma transação duas vezes', async () => {
    const raw = positivo(),segunda = operacaoSintetica147({ id: uuidSintetico147(2) });
    raw.contratos[0].operacaoIds.push(segunda.id);raw.operacoes.push(segunda);
    const { fonte, rpc, from } = fonteRpcSintetica147(raw);
    await expect(lerHistorico147(fonte, 41, [movimento()], contexto())).rejects.toThrow(/divergentes/);
    assertSomenteRpc(rpc, from);
  });
  it('ordena provas pela cadeia explícita, não pela ordem física, e preserva evento null posterior à terminal', async () => {
    const raw = positivo(),posterior = operacaoSintetica147({ id: uuidSintetico147(2) });
    posterior.concluida_em = '2026-12-15T12:01:00Z';
    posterior.resultado = { ...posterior.resultado, transacaoCaixaId: '2', status: 'parcial' };
    posterior.auditoria.depois.parcelas[0].status = 'parcial';posterior.auditoria.depois.parcelas[0].saldo_residual = '1.00';
    selarOperacaoSintetica147(posterior);
    raw.contratos[0].transacaoIds = [1,2];raw.contratos[0].operacaoIds = [uuidSintetico147(1),uuidSintetico147(2)];
    raw.operacoes.unshift(posterior);
    const ms = [movimento(),{ ...movimento(), id: 2 }],{ fonte, rpc, from } = fonteRpcSintetica147(raw);
    const r = await lerHistorico147(fonte, 41, ms, contexto());
    expect(r.provas.map(p => p.operacaoId147)).toEqual(raw.contratos[0].operacaoIds);
    expect(r.provas.filter(p => p.quitacao !== null)).toHaveLength(1);expect(r.provas[1].quitacao).toBeNull();
    const a = avaliarPontualidade147([parcela()], [parcela()], r, ms, '2026-12-15');
    expect(a).toMatchObject({ completo: false, categoria: 'sem-historico', pontuais: null, multas: null });
    expect(a.motivos.some(m => /posterior à quitação terminal/.test(m))).toBe(true);
    assertSomenteRpc(rpc, from);
  });
});

function universo101() {
  const contratos = Array.from({ length: 101 }, (_, i) => contrato(i+1));
  const parcelas = contratos.map(c => parcela(c.id)),movimentos = contratos.map(c => movimento(c.id));
  const coberturas = contratos.map(c => coberturaComprovadaSintetica147(c.id, [c.id], [c.id], [uuidSintetico147(c.id)]));
  const operacoes = contratos.map(c => {
    const op = operacaoSintetica147({ id: uuidSintetico147(c.id) });
    op.payload = { ...op.payload, contratoId: c.id, parcelaId: c.id };
    op.resultado = { ...op.resultado, contratoId: c.id, parcelaId: c.id, transacaoCaixaId: String(c.id) };
    op.auditoria.antes.contrato.id = c.id;
    for(const p of [...op.auditoria.antes.parcelas,...op.auditoria.depois.parcelas]) { p.id = c.id;p.contrato_id = c.id; }
    op.auditoria.cotacao.contratoId = c.id;op.auditoria.cotacao.parcelaId = c.id;
    return selarOperacaoSintetica147(op);
  });
  const pagina = (ids: number[]): EnvelopeSintetico147 => envelopeSintetico147(
    coberturas.filter(c => ids.includes(c.contratoId)),operacoes.filter(op => ids.includes(op.resultado.contratoId)),
  );
  return { contratos, parcelas, movimentos, pagina };
}

describe('relatorios147Fonte: transporte 50 IDs e reconferência integral do serviço', () => {
  it('101 contratos usam exatamente três RPCs get:true, IDs ordenados, sem perder a última página', async () => {
    const u = universo101(),from = vi.fn(() => { throw Error('SELECT proibido'); });
    const rpc = vi.fn(async (_name: string, args: Record<string, unknown>, _options?: { get?: boolean }) => ({ data: u.pagina(args.p_contrato_ids as number[]), error: null }));
    const r = await lerHistorico147({ from, rpc } as Fonte145, 41, u.movimentos, { generation: 3, contratos: [...u.contratos].reverse(), parcelas: u.parcelas });
    expect(r.provas).toHaveLength(101);expect(r.cobertura).toHaveLength(101);
    expect(r.provas.at(-1)).toMatchObject({ contratoId: 101, transacaoId: 101, operacaoId147: uuidSintetico147(101) });
    expect(rpc.mock.calls).toEqual([
      ['rpc_relatorios_historico147', { p_user_id: 41, p_generation: 3, p_contrato_ids: u.contratos.slice(0,50).map(c => c.id) }, { get: true }],
      ['rpc_relatorios_historico147', { p_user_id: 41, p_generation: 3, p_contrato_ids: u.contratos.slice(50,100).map(c => c.id) }, { get: true }],
      ['rpc_relatorios_historico147', { p_user_id: 41, p_generation: 3, p_contrato_ids: [101] }, { get: true }],
    ]);expect(from).not.toHaveBeenCalled();
  });
  it.each(['owner', 'generation', 'coverage-omitted', 'CID'] as const)('última página %s errada elimina as provas da primeira página', async modo => {
    const u = universo101(),from = vi.fn(() => { throw Error('SELECT proibido'); });
    const rpc = vi.fn(async (_name: string, args: Record<string, unknown>, _options?: { get?: boolean }) => {
      const ids = args.p_contrato_ids as number[],data = u.pagina(ids);
      if(ids[0] === 101) {
        if(modo === 'owner')data.ownerId = 42;
        if(modo === 'generation')data.generation = 4;
        if(modo === 'coverage-omitted')data.contratos = [];
        if(modo === 'CID')data.contratos[0].contratoId = 102;
      }
      return { data, error: null };
    });
    await expect(lerHistorico147({ from, rpc } as Fonte145, 41, u.movimentos, { generation: 3, contratos: u.contratos, parcelas: u.parcelas })).rejects.toThrow();
    expect(rpc).toHaveBeenCalledTimes(3);expect(from).not.toHaveBeenCalled();
  });
  it('serviço reconfirma todas as páginas e mudança só na última bloqueia classificação histórica, não o total operacional', async () => {
    const u = universo101(),from = vi.fn(() => { throw Error('SELECT proibido'); });
    let chamadas = 0;
    const rpc = vi.fn(async (name: string, args: Record<string, unknown>, _options?: { get?: boolean }) => {
      if(name === 'rpc_relatorios_receipts149')return { data: delegacaoSintetica149(args), error: null };
      if(name !== 'rpc_relatorios_historico148')throw Error('RPC inesperada');
      const data = u.pagina(args.p_contrato_ids as number[]);
      // Alteração somente na sexta RPC148; gateway149 não muda a fixture147.
      if(++chamadas === 6) { data.operacoes[0].auditoria.antes.parcelas[0].valor_pago = '1.00'; }
      return { data: { ...data, versao: 'historico148_v1' }, error: null };
    });
    const d: Dependencias145 = { agora: () => new Date('2026-12-15T18:00:00Z'),
      base: async () => ({ contratos: u.contratos, parcelas: u.parcelas, clientes: [{ id: 1, user_id: 41, nome: 'Pessoa sintética' }] }),
      caixa: async () => ({ contas: [], movimentos: u.movimentos }),marcadores: async () => [],vendas: async () => [],provas: lerProvas145 };
    const r = await consultarRelatorios145({ from, rpc } as Fonte145, 41, { ...S, visao: 'ranking-atraso', inicio: '2026-12-01', fim: '2026-12-15' }, false, d);
    expect(rpc).toHaveBeenCalledTimes(12);expect(from).not.toHaveBeenCalled();
    for(const transport of ['rpc_relatorios_receipts149','rpc_relatorios_historico148'])expect(rpc.mock.calls.filter(c=>c[0]===transport).map(c => c[1].p_contrato_ids)).toEqual([u.contratos.slice(0,50).map(c => c.id),u.contratos.slice(50,100).map(c => c.id),[101],u.contratos.slice(0,50).map(c => c.id),u.contratos.slice(50,100).map(c => c.id),[101]]);
    for(const [name,,options] of rpc.mock.calls) { expect(['rpc_relatorios_receipts149','rpc_relatorios_historico148']).toContain(name);expect(options).toEqual({ get: true }); }
    expect(r.linhas[0].valores).toMatchObject({ amostra: 101, classificacao: 'Sem histórico completo', pontuais: null, multasPagas: null });
    expect(r.totais.find(t => t.chave === 'parcelas')?.valor).toBe(101);expect(r.completo).toBe(false);
    expect(r.pendencias.some(p => /Histórico de alocações não confirmado/.test(p))).toBe(true);
  });
});
