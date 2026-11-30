// @vitest-environment node
/** PREPARADO91, NÃO EXECUTADO. Harness/fixture integrais90, nenhuma fórmula de
 * state/helper/candidato gera expected financeiro. Respostas RPC fechadas literais. */
import { describe, expect, it } from 'vitest';
import { fixture, newList, DAY, residual, noSensitiveA } from './parcelas91.calendar-collectors.harness';
const B_STATE91 = {
  data: { versao: 'obrigacoes51_v1', userId: 41, contratoId: 25, statusObrigacao: 'ativo',
    arquivado: false, obrigacaoAdicional: '0.00', parcelas: [{ parcelaId: 149,
      statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '110.00',
      componenteAdicional: '0.00', arquivada: false }] }, error: null, status: 200,
};
const B_ZERO_STATE91 = {
  data: { versao: 'obrigacoes51_v1', userId: 41, contratoId: 26, statusObrigacao: 'quitado',
    arquivado: false, obrigacaoAdicional: '0.00', parcelas: [] }, error: null, status: 200,
};
const B_ZERO_CONTRACT91 = { id: 26, user_id: 41, cliente_id: 17, koletor_id: null,
  modalidade: 'mensal', status: 'ativo', numero_parcelas: 0, taxa_juros: '0.00',
  tipo_taxa: null, valor_principal: '0.00' };
function literalFixture91(includeA = true) {
  const f = fixture(includeA);
  const b = f.tables.contratos.find(c => c.id === 25)!; b.koletor_id = 301;
  // Callback não consulta fixture/state/projetor. Nenhuma geração de linhas expected.
  f.responses.set(25, () => structuredClone(B_STATE91));
  if (includeA) f.tables.contratos.find(c => c.id === 1)!.koletor_id = 999;
  return f;
}
describe('Calendar collectors91 — envelope backend aditivo; B apenas, scope pré-filtro', () => {
  it('parcial: expõe IDs de B próprios rechecked, nunca A, row51 sem koletorId', async () => {
    const f = literalFixture91(), r = await newList(f); noSensitiveA(f);
    expect(r.validatedContractCollectors).toEqual([{ contratoId: 25, koletorId: 301 }]);
    expect(r.rows.map((p: any) => p.id)).toEqual([149]);
    expect(r.rows[0]).toMatchObject({ contratoId: 25, obrigacaoAtual: '110.00', componenteAdicional: '0.00' });
    expect(r.rows.every((p: any) => !Object.hasOwn(p, 'koletorId'))).toBe(true);
    expect(r.unavailableContracts).toEqual([{ contratoId: 1, reason: 'residual_parcial_ambiguo51',
      message: 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.' }]);
    expect(r.coverage).toEqual({ scopedContracts: 2, validatedContracts: 1, unavailableContracts: 1,
      scopedParcelas: 2, validatedParcelas: 1, returnedParcelas: 1, complete: false, filterMembership: 'unknown' });
    expect(r.totals).toEqual({ scope: 'carteira_autorizada', state: 'unknown', global: null });
    expect(JSON.stringify(r.validatedContractCollectors)).not.toMatch(/999|nome|cliente|valor|data|user/);
  });
  it.each([{ status: 'cancelada' }, { contratoId: 1 }, { clienteId: 2 }, { modalidade: 'inexistente' },
    { dataInicio: '2027-01-01' }, { dataFim: '2026-01-01' }, { arquivo: 'historico' }])('zero rows por filtro %j preserva todos IDs B e counts', async filter => {
    const f = literalFixture91(), r = await newList(f, filter); noSensitiveA(f);
    expect(r.rows).toEqual([]);
    expect(r.validatedContractCollectors).toEqual([{ contratoId: 25, koletorId: 301 }]);
    expect(r.coverage).toMatchObject({ scopedContracts: 2, validatedContracts: 1, unavailableContracts: 1,
      scopedParcelas: 2, validatedParcelas: 1, returnedParcelas: 0, complete: false, filterMembership: 'unknown' });
    expect(f.queries.find(q => q.table === 'contratos')!.filters).toEqual([['eq', 'user_id', 41]]);
  });
  it('full + B sem nenhuma parcela: metadados null preservados sem fabricar vínculo', async () => {
    const f = literalFixture91(false);
    f.tables.contratos.push(structuredClone(B_ZERO_CONTRACT91));
    f.tables.clientes.push({ id: 17, user_id: 41, nome: 'B ZERO sintético', whatsapp: null, chave_pix: null });
    f.responses.set(26, () => structuredClone(B_ZERO_STATE91));
    const r = await newList(f);
    expect(r.validatedContractCollectors).toEqual([{ contratoId: 25, koletorId: 301 }, { contratoId: 26, koletorId: null }]);
    expect(r.rows.map((p: any) => p.contratoId)).toEqual([25]);
    expect(r.coverage).toEqual({ scopedContracts: 2, validatedContracts: 2, unavailableContracts: 0,
      scopedParcelas: 1, validatedParcelas: 1, returnedParcelas: 1, complete: true, filterMembership: 'known' });
    expect(r.warning).toBeNull(); expect(r.totals.global).toBeNull();
  });
  it('B zero físico sozinho: emite contrato/null e cobertura sem rows', async () => {
    const f = literalFixture91(false); f.tables.contratos = [structuredClone(B_ZERO_CONTRACT91)];
    f.tables.parcelas = []; f.tables.clientes = [{ id: 17, user_id: 41, nome: 'B ZERO sintético', whatsapp: null, chave_pix: null }];
    f.responses.set(26, () => structuredClone(B_ZERO_STATE91));
    const r = await newList(f); expect(r.rows).toEqual([]);
    expect(r.validatedContractCollectors).toEqual([{ contratoId: 26, koletorId: null }]);
    expect(r.coverage).toMatchObject({ scopedContracts: 1, validatedContracts: 1, scopedParcelas: 0, complete: true });
  });
  it('all A emite [] e não atribui seu collector; empty full também emite []', async () => {
    const f = literalFixture91(); f.tables.contratos = f.tables.contratos.filter(c => c.id === 1);
    f.tables.parcelas = f.tables.parcelas.filter(p => p.contrato_id === 1);
    const a = await newList(f); noSensitiveA(f); expect(a.validatedContractCollectors).toEqual([]);
    expect(a.rows).toEqual([]); expect(a.coverage.complete).toBe(false); expect(a.coverage.filterMembership).toBe('unknown');
    const e = literalFixture91(false); e.tables.contratos = []; e.tables.parcelas = [];
    const empty = await newList(e); expect(empty.validatedContractCollectors).toEqual([]);
    expect(empty.coverage.scopedContracts).toBe(0); expect(empty.coverage.complete).toBe(true);
  });
  it('all A com metadata[] ainda recusa e emite []', async () => {
    const f = literalFixture91(); f.tables.contratos = f.tables.contratos.filter(c => c.id === 1); f.tables.parcelas = [];
    f.responses.set(1, () => residual());
    const r = await newList(f); expect(r.validatedContractCollectors).toEqual([]); expect(r.rows).toEqual([]);
    expect(r.coverage).toMatchObject({ scopedContracts: 1, validatedContracts: 0, unavailableContracts: 1,
      scopedParcelas: 0, validatedParcelas: 0, returnedParcelas: 0, complete: false, filterMembership: 'unknown' });
  });
  it.each(['B', 'A'])('mudança observada de collector %s após RPC não publica associação velha', async kind => {
    const f = literalFixture91();
    f.responses.set(25, () => {
      f.tables.contratos.find(c => c.id === (kind === 'B' ? 25 : 1))!.koletor_id = 302;
      return structuredClone(B_STATE91);
    });
    await expect(newList(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('mutação tardia após dados sensíveis e antes do último reviewGlobal é global fatal', async () => {
    const f = literalFixture91();
    f.responses.set(25, n => {
      if (n === 6) f.tables.contratos.find(c => c.id === 25)!.koletor_id = 302;
      return structuredClone(B_STATE91);
    });
    await expect(newList(f)).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
  });
  it('owner coletor mantém scope real, não abre contratos de outro collector', async () => {
    const f = literalFixture91(); f.tables.koletores = [{ id: 301, user_id: 41, perfil: 'koletor', ativo: true }];
    const r = await newList(f); expect(r.validatedContractCollectors).toEqual([{ contratoId: 25, koletorId: 301 }]);
    expect(r.coverage.scopedContracts).toBe(1); expect(r.unavailableContracts).toEqual([]);
    expect(f.queries.filter(q => q.table === 'contratos').every(q => q.filters.some(([m, k, v]) => m === 'eq' && k === 'koletor_id' && v === 301))).toBe(true);
  });
  it('sem expansão allowlist: koletorId de caller permanece inválido', async () => {
    await expect(newList(literalFixture91(), { koletorId: 301 })).rejects.toMatchObject({ code: 'PRECONDITION_FAILED' });
    expect(DAY).toBe('2026-11-26');
  });
});
