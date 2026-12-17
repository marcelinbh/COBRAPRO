export const GRUPOS129 = [
  { id: 'visao', pt: 'Visão geral', es: 'Visión general', paths: ['/dashboard', '/perfil'] },
  { id: 'clientes', pt: 'Clientes', es: 'Clientes', paths: ['/clientes', '/leads', '/scores', '/analise-risco', '/blacklist', '/consultas'] },
  { id: 'emprestimos', pt: 'Empréstimos', es: 'Préstamos', paths: ['/emprestimos', '/emprestimos/excluidos', '/contratos', '/simulador', '/reparcelamento'] },
  { id: 'cobrancas', pt: 'Cobranças', es: 'Cobros', paths: ['/parcelas', '/calendario', '/whatsapp', '/notificacoes-automaticas', '/inadimplencia'] },
  { id: 'financeiro', pt: 'Financeiro', es: 'Finanzas', paths: ['/caixa', '/caixa/fechamento', '/contas-pagar', '/vendas', '/cheques', '/veiculos', '/vendas-telefone'] },
  { id: 'relatorios', pt: 'Relatórios', es: 'Informes', paths: ['/relatorios', '/relatorio-diario'] },
  { id: 'administracao', pt: 'Administração', es: 'Administración', paths: ['/cobradores', '/configuracoes', '/assinaturas', '/backup', '/admin/login-logs'] },
  { id: 'ajuda', pt: 'Ajuda e aplicativo', es: 'Ayuda y aplicación', paths: ['/ajuda', '/install'] },
] as const;

export type ItemNavegacao129 = { path: string; label: string };
export type Grupo129 = typeof GRUPOS129[number];
export const CAMINHOS_KOLETOR129 = ['/dashboard', '/clientes', '/emprestimos', '/parcelas', '/calendario', '/whatsapp', '/configuracoes', '/ajuda'] as const;

export function textosNavegacao129(idioma = 'pt-BR') {
  const es = idioma.toLowerCase().startsWith('es');
  return {
    es, recursos: es ? 'Todos los recursos' : 'Todos os recursos',
    buscar: es ? 'Buscar recurso' : 'Buscar recurso',
    placeholder: es ? 'Préstamos, clientes, caja…' : 'Empréstimos, clientes, caixa…',
    semResultado: es ? 'Ningún recurso encontrado.' : 'Nenhum recurso encontrado.',
    descricao: es ? 'Accede a las funciones de tu cuenta, organizadas por área.' : 'Acesse as funções da sua conta, organizadas por área.',
    menu: es ? 'Navegación principal' : 'Navegação principal',
    mais: es ? 'Más' : 'Mais',
    sair: es ? 'Salir de la cuenta' : 'Sair da conta',
  };
}

export function tituloGrupo129(grupo: Grupo129, idioma = 'pt-BR') {
  return idioma.toLowerCase().startsWith('es') ? grupo.es : grupo.pt;
}

export function grupoDoCaminho129(path: string): Grupo129 {
  return GRUPOS129.find(grupo => (grupo.paths as readonly string[]).includes(path)) ?? GRUPOS129[6];
}

export function organizarMenu129<T extends ItemNavegacao129>(items: readonly T[]): T[] {
  // Mantém cada item e sua referência; não cria rotas nem altera permissões.
  return GRUPOS129.flatMap(grupo => items.filter(item => grupoDoCaminho129(item.path).id === grupo.id));
}

export function filtrarRecursos129<T extends ItemNavegacao129>(items: readonly T[], busca: string): T[] {
  const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const palavras = normalizar(busca).trim().split(/\s+/).filter(Boolean);
  return organizarMenu129(items).filter(item => {
    const grupo = grupoDoCaminho129(item.path);
    const texto = normalizar(`${item.label} ${grupo.pt} ${grupo.es} ${item.path}`);
    return palavras.every(palavra => texto.includes(palavra));
  });
}

export function caminhoAtivo129(location: string, path: string): boolean {
  const caminho = location.split(/[?#]/, 1)[0];
  return caminho === path || (path !== '/' && caminho.startsWith(`${path}/`));
}

export function itemAtivo129<T extends ItemNavegacao129>(items: readonly T[], location: string): T | undefined {
  return items.filter(item => caminhoAtivo129(location, item.path)).sort((a, b) => b.path.length - a.path.length)[0];
}

export function filtrarMenuKoletor129<T extends ItemNavegacao129>(items: readonly T[], perfil: unknown): T[] {
  return items.filter(item => perfil !== 'koletor' || (CAMINHOS_KOLETOR129 as readonly string[]).includes(item.path));
}
