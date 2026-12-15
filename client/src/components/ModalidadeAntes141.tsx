import type { ModalidadeMultimodal } from '../../../shared/emprestimosMultimodalCalculo';
import './modalidade141.css';

const opcoes141: readonly { modalidade: ModalidadeMultimodal; nome: string; descricao: string }[] = [
  { modalidade: 'diario', nome: 'Diário', descricao: 'Pagamentos diários. Taxa única sobre o valor emprestado.' },
  { modalidade: 'semanal', nome: 'Semanal', descricao: 'Pagamentos semanais. Juros simples por período.' },
  { modalidade: 'quinzenal', nome: 'Quinzenal', descricao: 'Pagamentos quinzenais. Juros simples por período.' },
  { modalidade: 'mensal', nome: 'Mensal', descricao: 'Pagamentos mensais. Juros simples por período.' },
  { modalidade: 'tabela_price', nome: 'Tabela Price', descricao: 'Pagamentos mensais. Taxa sobre o saldo devedor.' },
];
type Consulta141<T> = {
  data?: T; isError: boolean; isLoading: boolean; isFetching: boolean; isStale: boolean;
};
type Capacidade141 = { disponivel: boolean; modalidades: readonly ModalidadeMultimodal[] };

/** Só confirma o contrato completo do router; nunca presume modalidades pelo cache. */
export function modalidadesDisponiveis141(
  auth: Consulta141<{ id: number } | null>, capacidade: Consulta141<Capacidade141>, ownerId: number,
): readonly ModalidadeMultimodal[] {
  if (auth.isError || auth.isLoading || auth.isFetching || auth.data?.id !== ownerId
    || capacidade.isError || capacidade.isLoading || capacidade.isFetching) return [];
  const dados = capacidade.data;
  if (!dados || !Array.isArray(dados.modalidades)) return [];
  if (dados.disponivel === false) return dados.modalidades.length === 0 ? ['mensal'] : [];
  if (dados.disponivel !== true || dados.modalidades.length !== 5 || new Set(dados.modalidades).size !== 5
    || !opcoes141.every(opcao => dados.modalidades.includes(opcao.modalidade))) return [];
  return opcoes141.map(opcao => opcao.modalidade);
}

export function ModalidadeAntes141({ permitidas, ocupado, onEscolher, onVoltar, onReconsultar }: {
  permitidas: readonly ModalidadeMultimodal[];
  ocupado: boolean;
  onEscolher: (modalidade: ModalidadeMultimodal) => void;
  onVoltar: () => void;
  onReconsultar: () => void;
}) {
  return <section className="cp-mode141" aria-labelledby="cp-mode141-title">
    <button className="cp-mode141-back" type="button" onClick={onVoltar}>Voltar aos contratos</button>
    <header className="cp-mode141-header">
      <p className="cp-mode141-step">Novo empréstimo · escolha inicial</p>
      <h1 id="cp-mode141-title" className="cp-mode141-title">Como serão os pagamentos?</h1>
      <p className="cp-mode141-intro">Escolha a modalidade antes de abrir o cadastro. Depois, você poderá ajustar a modalidade no formulário sem perder os campos.</p>
    </header>
    <div className="cp-mode141-grid">
      {opcoes141.map(opcao => <button key={opcao.modalidade} type="button" className="cp-mode141-card"
        disabled={ocupado || !permitidas.includes(opcao.modalidade)}
        aria-labelledby={`cp-mode141-name-${opcao.modalidade}`} aria-describedby={`cp-mode141-desc-${opcao.modalidade}`}
        onClick={() => { if (!ocupado && permitidas.includes(opcao.modalidade)) onEscolher(opcao.modalidade); }}>
        <span id={`cp-mode141-name-${opcao.modalidade}`} className="cp-mode141-name">{opcao.nome}</span>
        <span id={`cp-mode141-desc-${opcao.modalidade}`} className="cp-mode141-description">{opcao.descricao}</span>
        <span className="cp-mode141-action" aria-hidden="true">{permitidas.includes(opcao.modalidade) && !ocupado ? 'Escolher modalidade' : 'Aguardando disponibilidade'}</span>
      </button>)}
    </div>
    {permitidas.length === 0 ? <div className="cp-mode141-status">
      <p role={ocupado ? 'status' : 'alert'}>{ocupado ? 'Conferindo a sessão e as modalidades disponíveis...' : 'A disponibilidade atual ainda não foi confirmada. Nenhum cadastro foi aberto.'}</p>
      <button className="cp-mode141-retry" type="button" disabled={ocupado} onClick={onReconsultar}>Conferir disponibilidade</button>
    </div> : permitidas.length === 1 && <p className="cp-mode141-note" role="status">Somente o cadastro mensal anterior está disponível. Escolha Mensal para continuar nesse fluxo, sem conversão.</p>}
    <p className="cp-mode141-note">Cliente, conta, valores e datas serão preenchidos no próximo passo. Esta escolha não cria cobrança nem movimenta o Caixa.</p>
  </section>;
}
