import type { QueryClient } from "@tanstack/react-query";

export const PRAZO_OBSERVACAO109_MS = 30_000;

/** Somente estados das consultas observadas e habilitadas. Não lê DTOs ou mensagens. */
export function resumoConsultas109(client: QueryClient): string {
  let falhas = 0;
  let pendentes = 0;
  for (const query of client.getQueryCache().getAll()) {
    if (query.getObserversCount() === 0 || !query.isActive()) continue;
    const path = query.queryKey[0];
    if (Array.isArray(path) && path[0] === "auth") continue;
    const state = query.state;
    if (state.fetchStatus !== "idle") {
      if (state.status !== "success") pendentes += 1;
    } else if (state.status === "error") {
      falhas += 1;
    }
  }
  return `${falhas}:${pendentes}`;
}

export type TipoObservacao109 =
  | "consulta"
  | "parcial"
  | "registro"
  | "operacao"
  | "espera"
  | "sessao"
  | "arquivo";

export const textosObservacao109: Record<TipoObservacao109, {
  titulo: string;
  significado: string;
  proximoPasso: string;
}> = {
  consulta: {
    titulo: "Observação: informação indisponível",
    significado: "Não foi possível confirmar uma ou mais informações desta tela. Uma falha de consulta não significa que os registros foram apagados nem que o saldo seja zero.",
    proximoPasso: "Use a atualização de consulta já disponível na tela. Se o problema continuar, informe ao suporte a tela e o horário. Não recrie um cadastro ou uma dívida já existente.",
  },
  parcial: {
    titulo: "Observação: consulta incompleta",
    significado: "Parte dos dados não pôde ser confirmada. Valores e listas identificados como validados são parciais e não representam todos os registros.",
    proximoPasso: "Confira os registros sinalizados e preserve o histórico. Não trate uma informação indisponível como saldo zero, quitação ou ausência de dívida; não recadastre para tentar corrigir.",
  },
  registro: {
    titulo: "Observação: registro encontrado, conferência pendente",
    significado: "Este registro foi encontrado, mas seus vínculos ou seu estado financeiro não puderam ser confirmados. Indisponível não significa que ele foi apagado.",
    proximoPasso: "Preserve o registro e solicite a conferência dos vínculos da sua empresa. Não recrie a dívida nem altere pagamentos somente para remover o aviso.",
  },
  operacao: {
    titulo: "Observação: resultado da operação não confirmado",
    significado: "Uma falha de resposta não comprova que nenhuma alteração ocorreu. O resultado precisa ser conferido antes de uma nova tentativa.",
    proximoPasso: "Não repita pagamentos, cadastros ou mensagens. Confira o histórico ou use a recuperação da operação existente na própria tela, preservando seu pedido e identificador.",
  },
  espera: {
    titulo: "Observação: verificação ainda em andamento",
    significado: "A consulta está demorando mais que o esperado. Isso não confirma exclusão de registros, saldo zero ou encerramento da sessão.",
    proximoPasso: "Aguarde a conclusão. Este aviso não cancela nem repete a consulta; você pode continuar usando as funções disponíveis da plataforma.",
  },
  sessao: {
    titulo: "Observação: acesso ainda não confirmado",
    significado: "Uma falha de verificação da sessão não significa, por si só, senha incorreta ou perda dos dados da conta.",
    proximoPasso: "Use a reconsulta de sessão quando ela estiver disponível. Não informe sua senha ao suporte e não recrie a conta para tentar recuperar o acesso.",
  },
  arquivo: {
    titulo: "Observação: acesso ao arquivo indisponível",
    significado: "Não foi possível confirmar o acesso ao arquivo. A falha de acesso não comprova que o arquivo foi excluído, mas seu conteúdo também não está confirmado nesta consulta.",
    proximoPasso: "Preserve a referência existente e solicite a conferência do acesso. Não apague ou substitua o anexo somente para remover este aviso.",
  },
};
