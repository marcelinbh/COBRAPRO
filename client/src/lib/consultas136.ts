export const TIPOS_CONSULTA136 = ['cpf', 'cnpj'] as const;
export type TipoConsulta136 = typeof TIPOS_CONSULTA136[number];

// Ponto de integração futuro: a ativação deverá ser exclusivamente no backend,
// com autorização do owner, credenciais privadas e resposta validada por fornecedor.
// Hoje não existe chamada externa, armazenamento ou resultado de consulta.
export const INTEGRACAO_CONSULTAS136 = Object.freeze({
  estado: 'nao_configurada' as const,
  fornecedor: null,
  permiteConsultar: false,
});

export function textosConsultas136(idioma = 'pt-BR') {
  const es = idioma.toLowerCase().startsWith('es');
  return es ? {
    menu: 'Consultas', titulo: 'Consultas externas', subtitulo: 'Espacio preparado para futuras consultas de CPF y CNPJ.',
    tabs: ['CPF', 'CNPJ', 'Historial', 'Integración'] as const,
    aviso: 'Integración todavía no activada', descricao: 'Esta área no realiza consultas ni envía documentos. La contratación y conexión de una API quedarán para una próxima etapa.',
    cpf: 'Consulta de persona física', cnpj: 'Consulta de persona jurídica', preparado: 'Estructura preparada. No se necesita informar documentos ahora.',
    historico: 'Todavía no hay historial de consultas', semHistorico: 'No se realizó ninguna consulta en esta área. Cuando se active, el historial mostrará solamente las consultas de tu empresa.',
    integracao: 'Punto de integración futura', backend: 'El proveedor se conectará en el backend, sin exponer credenciales en el navegador.',
    regras: 'Los resultados deberán incluir proveedor, fecha y alcance de la consulta. La consulta no cambiará préstamos, pagos ni la blacklist.',
    botao: 'Consulta no disponible', estado: 'No configurada', ajuda: 'Mientras tanto, usa los clientes, el análisis de riesgo y la blacklist existentes por sus áreas habituales.',
  } : {
    menu: 'Consultas', titulo: 'Consultas externas', subtitulo: 'Área preparada para futuras consultas de CPF e CNPJ.',
    tabs: ['CPF', 'CNPJ', 'Histórico', 'Integração'] as const,
    aviso: 'Integração ainda não ativada', descricao: 'Esta área não realiza consultas nem envia documentos. A contratação e conexão de uma API ficam para uma próxima etapa.',
    cpf: 'Consulta de pessoa física', cnpj: 'Consulta de pessoa jurídica', preparado: 'Estrutura preparada. Não é necessário informar documentos agora.',
    historico: 'Ainda não há histórico de consultas', semHistorico: 'Nenhuma consulta foi realizada nesta área. Quando ativado, o histórico mostrará somente as consultas da sua empresa.',
    integracao: 'Ponto de integração futura', backend: 'O fornecedor será conectado no backend, sem expor credenciais no navegador.',
    regras: 'Os resultados deverão incluir fornecedor, data e abrangência da consulta. A consulta não alterará empréstimos, recebimentos nem a blacklist.',
    botao: 'Consulta indisponível', estado: 'Não configurada', ajuda: 'Enquanto isso, use clientes, análise de risco e blacklist existentes nas suas áreas habituais.',
  };
}
