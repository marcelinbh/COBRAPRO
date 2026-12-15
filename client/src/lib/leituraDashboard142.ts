/** Apresentação da leitura atual, não saúde da empresa nem validação de totais. */
declare const referenciaISO142: unique symbol;
export type ReferenciaLeitura142 = string & { readonly [referenciaISO142]: true };
export type EstadoCarteira142 =
  | Readonly<{ estado: 'em_conferencia' | 'indisponivel'; dataReferencia?: never }>
  | Readonly<{ estado: 'completa' | 'parcial'; dataReferencia: ReferenciaLeitura142 }>;
export type LeituraDashboard142Dados = Readonly<{
  carteira: EstadoCarteira142;
  caixa: 'em_conferencia' | 'confirmado' | 'indisponivel';
}>;

/** Recebe só a projeção do envelope já filtrado pelos guards108 e seus estados atuais.
 * Não recebe valores financeiros, perfil, nomes, listas nem a resposta em cache bruta. */
export type FontesLeituraDashboard142 = Readonly<{
  owner: number;
  carteiraEmConferencia: boolean;
  carteiraFalhou: boolean;
  carteira?: Readonly<{
    version: 'dashboard_carteira108_v1';
    userId: number;
    dataReferencia: string;
    coverage: Readonly<{ complete: boolean }>;
  }> | null;
  caixaEmConferencia: boolean;
  caixaFalhou: boolean;
  caixaConfirmado: boolean;
}>;

/** Contrato108: data civil ISO registrada em Brasília. Não interpreta timestamps,
 * normaliza datas impossíveis, converte fuso nem cria uma referência pelo relógio. */
export function referenciaValida142(valor: unknown): valor is ReferenciaLeitura142 {
  if (typeof valor !== 'string' || valor.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  if (ano < 1 || mes < 1 || mes > 12 || dia < 1) return false;
  const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return dia <= dias[mes - 1];
}

export function formatarReferencia142(data: ReferenciaLeitura142): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
}

export function resumirLeituraDashboard142(fontes: FontesLeituraDashboard142): LeituraDashboard142Dados {
  const { carteira } = fontes;
  let estadoCarteira: EstadoCarteira142 = { estado: 'indisponivel' };
  // Um refetch é uma leitura em andamento, mesmo se ainda houver resposta antiga.
  if (fontes.carteiraEmConferencia) estadoCarteira = { estado: 'em_conferencia' };
  else if (!fontes.carteiraFalhou && Number.isInteger(fontes.owner) && fontes.owner > 0 &&
    fontes.owner <= 2147483647 && carteira?.userId === fontes.owner &&
    carteira.version === 'dashboard_carteira108_v1' && typeof carteira.coverage?.complete === 'boolean' &&
    referenciaValida142(carteira.dataReferencia)) {
    estadoCarteira = {
      estado: carteira.coverage.complete ? 'completa' : 'parcial',
      dataReferencia: carteira.dataReferencia,
    };
  }
  return {
    carteira: estadoCarteira,
    caixa: fontes.caixaEmConferencia ? 'em_conferencia'
      : !fontes.caixaFalhou && fontes.caixaConfirmado ? 'confirmado' : 'indisponivel',
  };
}
