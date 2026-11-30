/** Fixtures literais próprias: nenhum dado ROOT/PII, helper candidato ou fórmula usada como oráculo. */
export const OWNER90 = 41;
export const SCOPE90 = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
export const SCOPE_ALT90 = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
export const TODAY90 = '2026-11-30';
export const WARNING90 = 'Cobertura parcial: somente parcelas comprovadas são exibidas. Totais globais desconhecidos; contratos indisponíveis podem corresponder aos filtros. Não cadastre novamente a dívida.';
export const PLACEHOLDER90 = Object.freeze({ contratoId: 101, reason: 'residual_parcial_ambiguo51',
  message: 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.' });
export const B90 = Object.freeze({
  id: 201, contratoId: 202, clienteId: 203, clienteNome: 'B sintético', clienteWhatsapp: null, clienteChavePix: null,
  numeroParcela: 1, totalParcelas: 3, numeroParcelas: 3, valorOriginal: '500.00', valorPago: null,
  valorJuros: '0.00', valorMulta: '0.00', saldoResidual: null, dataVencimento: '2026-11-30', dataPagamento: null,
  status: 'pendente', statusFinanceiroOriginal: 'pendente', statusObrigacao: 'aberta', obrigacaoAtual: '75.00',
  componenteAdicional: '10.00', arquivada: false, contratoStatus: 'ativo', contratoStatusFinanceiroOriginal: 'ativo',
  contratoArquivado: false, modalidade: 'mensal', taxaJuros: '0.00', tipoTaxa: 'simples', valorPrincipal: '500.00',
});
export const PAID90 = Object.freeze({ ...B90, id: 204, numeroParcela: 2, valorPago: '30.00',
  dataVencimento: '2026-12-01', dataPagamento: '2026-11-29T18:03:04.123456+03:00',
  status: 'paga', statusFinanceiroOriginal: 'paga', statusObrigacao: 'paga', obrigacaoAtual: '0.00', componenteAdicional: '0.00' });
export const CANCELLED90 = Object.freeze({ ...B90, id: 205, numeroParcela: 3, dataVencimento: '2027-01-01',
  status: 'cancelada', statusFinanceiroOriginal: 'cancelada', statusObrigacao: 'cancelada', obrigacaoAtual: '0.00', componenteAdicional: '0.00', arquivada: true });
// Esperados independentes e explícitos: subtotal B 75, adicional10, histórico pago30.
export const MIXED90 = {
  version: 'parcelas_read_coverage90_v1', userId: OWNER90, dataReferencia: TODAY90,
  rows: [B90], unavailableContracts: [PLACEHOLDER90],
  coverage: { scopedContracts: 2, validatedContracts: 1, unavailableContracts: 1,
    scopedParcelas: 4, validatedParcelas: 3, returnedParcelas: 1, complete: false, filterMembership: 'unknown' },
  totals: { scope: 'carteira_autorizada', state: 'unknown', global: null }, warning: WARNING90,
};
export const ALL_A90 = { ...MIXED90, rows: [],
  coverage: { scopedContracts: 1, validatedContracts: 0, unavailableContracts: 1,
    scopedParcelas: 1, validatedParcelas: 0, returnedParcelas: 0, complete: false, filterMembership: 'unknown' } };
export const EMPTY90 = { ...MIXED90, rows: [], unavailableContracts: [],
  coverage: { scopedContracts: 0, validatedContracts: 0, unavailableContracts: 0,
    scopedParcelas: 0, validatedParcelas: 0, returnedParcelas: 0, complete: true, filterMembership: 'known' },
  totals: { scope: 'carteira_autorizada', state: 'not_calculated', global: null }, warning: null };
export const FULL90 = { ...EMPTY90, rows: [B90, PAID90, CANCELLED90],
  coverage: { scopedContracts: 1, validatedContracts: 1, unavailableContracts: 0,
    scopedParcelas: 3, validatedParcelas: 3, returnedParcelas: 3, complete: true, filterMembership: 'known' } };
export function snapshot90(data: unknown, flags: Record<string, unknown> = {}) {
  return { data, error: null, isError: false, isLoading: false, isPending: false, isFetching: false,
    isSuccess: true, status: 'success', fetchStatus: 'idle', ...flags };
}
