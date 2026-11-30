// Candidato privado90, somente leitura; não é autorização financeira.
import type { listarParcelasEfetivas51 } from '../server/services/parcelas51Leitura';

/** Alias EXATO do DTO real51, sem cópia paralela da forma de uma parcela.
 * Importação exclusivamente de tipo: nenhum módulo server é carregado no cliente. */
export type ParcelaComprovada90 = Awaited<ReturnType<typeof listarParcelasEfetivas51>>[number];
export const MENSAGEM_INDISPONIVEL90 = 'Contrato indisponível para leitura financeira; requer revisão. Não cadastre novamente a dívida.';
export const AVISO_COBERTURA90 = 'Cobertura parcial: somente parcelas comprovadas são exibidas. Totais globais desconhecidos; contratos indisponíveis podem corresponder aos filtros. Não cadastre novamente a dívida.';
export type ContratoIndisponivel90 = {
  contratoId: number;
  reason: 'residual_parcial_ambiguo51';
  message: typeof MENSAGEM_INDISPONIVEL90;
};
export type ParcelasCobertura90 = {
  version: 'parcelas_read_coverage90_v1';
  userId: number;
  dataReferencia: string;
  rows: ParcelaComprovada90[];
  unavailableContracts: ContratoIndisponivel90[];
  /** Extensão91 opcional para consumidores90; todos os contratos B pré-filtro, inclusive zero rows. */
  validatedContractCollectors?: { contratoId: number; koletorId: number | null }[];
  coverage: {
    scopedContracts: number;
    validatedContracts: number;
    unavailableContracts: number;
    scopedParcelas: number;
    validatedParcelas: number;
    returnedParcelas: number;
    complete: boolean;
    filterMembership: 'known' | 'unknown';
  };
  totals: { scope: 'carteira_autorizada'; state: 'unknown' | 'not_calculated'; global: null };
  warning: string | null;
};
