export const TODAY = '2026-12-09';
export type LoanStatus = 'em-dia' | 'atrasado' | 'quitado';
export type DemoLoan = { id: string; client: string; initials: string; color: string; principal: number; total: number; installment: number; count: number; paid: number; due: string; kind: string; status: LoanStatus };
export const loans: DemoLoan[] = [
  { id: 'CP-2048', client: 'Joana Martins', initials: 'JM', color: 'sage', principal: 300000, total: 330000, installment: 55000, count: 6, paid: 2, due: TODAY, kind: 'Mensal', status: 'em-dia' },
  { id: 'CP-2047', client: 'Bruno Costa', initials: 'BC', color: 'sand', principal: 200000, total: 220000, installment: 36667, count: 6, paid: 2, due: '2026-12-08', kind: 'Diário', status: 'atrasado' },
  { id: 'CP-2046', client: 'Camila Souza', initials: 'CS', color: 'lilac', principal: 150000, total: 180000, installment: 30000, count: 6, paid: 1, due: TODAY, kind: 'Semanal', status: 'em-dia' },
  { id: 'CP-2045', client: 'Rafael Lima', initials: 'RL', color: 'sky', principal: 500000, total: 600000, installment: 100000, count: 6, paid: 3, due: '2026-12-10', kind: 'Mensal', status: 'em-dia' },
  { id: 'CP-2044', client: 'Ana Ribeiro', initials: 'AR', color: 'rose', principal: 80000, total: 88000, installment: 22000, count: 4, paid: 1, due: '2026-12-11', kind: 'Semanal', status: 'em-dia' },
  { id: 'CP-2043', client: 'Marcos Silva', initials: 'MS', color: 'sage', principal: 120000, total: 132000, installment: 44000, count: 3, paid: 1, due: '2026-12-12', kind: 'Diário', status: 'em-dia' },
  { id: 'CP-2042', client: 'Elisa Rocha', initials: 'ER', color: 'sand', principal: 100000, total: 110000, installment: 55000, count: 2, paid: 2, due: '2026-12-04', kind: 'Quinzenal', status: 'quitado' },
];
export type DemoClient = { id: string; name: string; initials: string; color: string; documents: string[] };
export const clients: DemoClient[] = loans.map((l, i) => ({ id: `demo-client-${i}`, name: l.client, initials: l.initials, color: l.color, documents: [] }));
export const statusNames: Record<LoanStatus, string> = { 'em-dia': 'Em dia', atrasado: 'Em atraso', quitado: 'Quitado' };
export const resources = [
  { group: 'Clientes', name: 'Clientes e documentos', description: 'Cadastro, ficha, anexos opcionais, importação e exportação.', page: 'clientes' },
  { group: 'Clientes', name: 'Autocadastro com aprovação', description: 'Link de cadastro e solicitações aprovadas pela própria empresa.', page: '' },
  { group: 'Clientes', name: 'Score de clientes', description: 'Consulta à classificação interna já existente.', page: '' },
  { group: 'Clientes', name: 'Análise de risco', description: 'Ferramentas atuais de avaliação de clientes.', page: '' },
  { group: 'Clientes', name: 'Blacklist', description: 'Área compartilhada, conforme as regras de acesso existentes.', page: '' },
  { group: 'Empréstimos', name: 'Empréstimos e modalidades', description: 'Mensal, semanal, quinzenal, diário e Tabela Price.', page: 'emprestimos' },
  { group: 'Empréstimos', name: 'Contratos e documentos', description: 'Dados do credor, PDFs e documentos do contrato.', page: '' },
  { group: 'Empréstimos', name: 'Parcelas e recebimentos', description: 'Recebimentos integrais ou parciais pelos fluxos atuais.', page: 'agenda' },
  { group: 'Empréstimos', name: 'Renovação e reparcelamento', description: 'Manter operações e histórico nos seus fluxos próprios.', page: '' },
  { group: 'Empréstimos', name: 'Simulador', description: 'Simulação com o motor de cálculo existente.', page: 'simulador' },
  { group: 'Empréstimos', name: 'Vínculos antigos e verificação', description: 'Tutorial V/X/Conferir e correções indicadas pelo responsável.', page: '' },
  { group: 'Financeiro', name: 'Caixa e contas', description: 'Desembolsos, recebimentos e movimentações da empresa.', page: 'financeiro' },
  { group: 'Financeiro', name: 'Contas a pagar', description: 'Despesas e compromissos financeiros.', page: '' },
  { group: 'Financeiro', name: 'Relatórios e inadimplência', description: 'Relatórios, indicadores e exportações atuais.', page: '' },
  { group: 'Cobranças', name: 'Cobranças do dia e em lote', description: 'Organizar ações sem disparar mensagens nesta prévia.', page: 'cobrancas' },
  { group: 'Cobranças', name: 'WhatsApp QR e mensagens', description: 'Preservar a conexão Evolution/QR e os modelos existentes.', page: '' },
  { group: 'Cobranças', name: 'Relatório diário e notificações', description: 'Configurações de comunicação já existentes.', page: '' },
  { group: 'Gestão', name: 'Cobradores e equipe', description: 'Perfis, comissões e permissões dentro da empresa.', page: '' },
  { group: 'Gestão', name: 'Perfil e configurações', description: 'Dados da empresa, PIX, logo e preferências.', page: '' },
  { group: 'Gestão', name: 'Backup', description: 'Manter o acesso ao recurso atual, sem executar cópias aqui.', page: '' },
  { group: 'Gestão', name: 'Assinaturas', description: 'Área existente preservada; sem alteração de ofertas ou Kiwify.', page: '' },
  { group: 'Gestão', name: 'Ajuda e instalação', description: 'Guias próprios e acesso à instalação já existente.', page: 'ajuda' },
  { group: 'Outras operações', name: 'Vendas', description: 'Área atual mantida no mapa de navegação.', page: '' },
  { group: 'Outras operações', name: 'Cheques, veículos e telefone', description: 'Continuam encontráveis. Fora das mudanças funcionais desta etapa.', page: '' },
];
export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
export const decimalMoney = (v: string) => { const [a, b = '00'] = v.split('.'); return `R$ ${a.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${b.padEnd(2, '0')}`; };
export const dateLabel = (iso: string) => iso.split('-').reverse().join('/');
export function filterLoans(items: DemoLoan[], query: string, tab: string, kind = 'Todos') {
  const normalized = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return items.filter(l => `${l.client} ${l.id}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(normalized))
    .filter(l => tab === 'Todos' || (tab === 'Hoje' ? l.due === TODAY && l.status !== 'quitado' : tab === 'Em atraso' ? l.status === 'atrasado' : tab === 'Quitados' ? l.status === 'quitado' : l.status !== 'quitado'))
    .filter(l => kind === 'Todos' || l.kind === kind);
}
