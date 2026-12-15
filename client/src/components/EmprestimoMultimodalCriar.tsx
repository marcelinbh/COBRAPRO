import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { multimodalRpc, percentualMultimodal, useIntencaoMultimodal } from "./EmprestimoMultimodalRpc";
import { valorCadastroEmprestimo116 } from "../../../shared/cadastroEmprestimo116";
import { calcularMultimodal, gerarAgendaMultimodal, tipoTaxaMultimodal, validarEntradaCriacaoMultimodal, type ModalidadeMultimodal, type EntradaMultimodal } from "../../../shared/emprestimosMultimodalCalculo";
import { dataHojeBrasilia } from "../../../shared/finance";
import { ClienteNoEmprestimo125 } from "./ClienteNoEmprestimo125";
import { ClienteEmprestimo133 } from "./ClienteEmprestimo133";
import { GarantiasCampos139, normalizarRascunhoGarantias139, rascunhoGarantias139, type RascunhoGarantia139 } from './GarantiasCampos139';
import { garantiasRpc139 } from '@/lib/garantias139Rpc';
import { entradaCriacaoGarantias139Schema, temGarantias139, type EntradaCadastro139 } from '../../../shared/criacaoGarantias139';
import './emprestimo140.css';

const moeda125 = (valor: string) => { const [inteiro, centavos] = valor.split("."); return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${centavos}`; };
const data125 = (valor: string) => valor.split("-").reverse().join("/");

const nomes: Record<ModalidadeMultimodal, string> = { mensal: "Mensal — juros simples do período", semanal: "Semanal — juros simples do período", quinzenal: "Quinzenal — juros simples do período", diario: "Diário — taxa única sobre o principal", tabela_price: "Tabela Price — taxa mensal sobre saldo" };
export function EmprestimoMultimodalCriar({ onSuccess, modalidadeInicial = "mensal" }: { onSuccess: (id: number) => void; modalidadeInicial?: ModalidadeMultimodal }) {
  const auth = trpc.auth.me.useQuery(undefined, { refetchOnMount: false, refetchOnWindowFocus: false });
  const user = !auth.isError && !auth.isLoading && !auth.isFetching ? auth.data : undefined;
  const clientesQ = trpc.clientes.list.useQuery(undefined, { enabled: !!user });
  const contasQ = trpc.emprestimosMultimodal.contasParaCadastro.useQuery(undefined, { enabled: !!user });
  const capacidadesQ = trpc.emprestimosMultimodal.disponibilidade.useQuery(undefined, { enabled: !!user, refetchOnMount: false });
  const utils = trpc.useUtils();
  const [modalidade, setModalidade] = useState<ModalidadeMultimodal>(modalidadeInicial);
  const [clienteId, setCliente] = useState(""), [contaId, setConta] = useState("");
  const [principal, setPrincipal] = useState(""), [taxa, setTaxa] = useState("0");
  const [inicio, setInicio] = useState(dataHojeBrasilia), [primeira, setPrimeira] = useState("");
  const [numero, setNumero] = useState("1"), [multa, setMulta] = useState("2.0000"), [mora, setMora] = useState("0.0330");
  const [garantias139, setGarantias139] = useState<RascunhoGarantia139[]>([]);
  useEffect(() => { setGarantias139([]); }, [auth.data?.id]);
  const vencimentoEditado = useRef(false);
  const clienteOcupadoRef = useRef(false);
  const [clienteOcupado, setClienteOcupado] = useState(false);
  useEffect(() => { if (!user) { clienteOcupadoRef.current = false; setClienteOcupado(false); } }, [user?.id]);
  const clientes = user && !clientesQ.isError && !clientesQ.isLoading ? (clientesQ.data?.clientes ?? []).filter(c => c.userId === user.id) : [];
  const contas = user && !contasQ.isError && !contasQ.isLoading && contasQ.data?.empresaId === user.id ? contasQ.data?.contas ?? [] : [];
  const loading = clientesQ.isLoading || contasQ.isLoading || capacidadesQ.isLoading || clientesQ.isFetching || contasQ.isFetching || capacidadesQ.isFetching;
  const erroDados = clientesQ.isError || contasQ.isError || capacidadesQ.isError;
  const disponivel = !!user && !capacidadesQ.isError && !capacidadesQ.isLoading && !capacidadesQ.isFetching && capacidadesQ.data?.disponivel === true && Array.isArray(capacidadesQ.data.modalidades) && capacidadesQ.data.modalidades.includes(modalidade);
  const podeCriar = useRef(false); podeCriar.current = disponivel && !loading && !erroDados && !clienteOcupadoRef.current;
  const intent = useIntencaoMultimodal<EntradaCadastro139>(user?.id, "criar", result => {
    const id = (result as { id?: number })?.id;
    if (!Number.isInteger(id) || !id || id <= 0) return;
    void Promise.all([utils.contratos.list.invalidate(), utils.contratos.listComParcelas.invalidate(), utils.parcelas.list.invalidate(), utils.caixa.contas.invalidate(), utils.dashboard.kpis.invalidate(), utils.dashboard.resumoCaixa.invalidate()]).catch(() => {});
    onSuccess(id);
  });
  useEffect(() => {
    vencimentoEditado.current = false;
    setCliente(""); setConta(""); setPrincipal(""); setTaxa("0"); setInicio(dataHojeBrasilia()); setPrimeira(""); setNumero("1"); setMulta("2.0000"); setMora("0.0330"); setModalidade(modalidadeInicial);
  }, [auth.data?.id]);
  useEffect(() => {
    if (vencimentoEditado.current) return;
    try { setPrimeira(inicio ? gerarAgendaMultimodal(inicio, 2, modalidade)[1] : ""); }
    catch { setPrimeira(""); }
  }, [inicio, modalidade, auth.data?.id]);
  async function atualizar() { await Promise.all([clientesQ.refetch(), contasQ.refetch(), capacidadesQ.refetch()]); }
  let previa: ReturnType<typeof calcularMultimodal> | null = null, datas: string[] = [], erroPrevia = "";
  if (principal && inicio && primeira && numero) {
    try {
      gerarAgendaMultimodal(inicio, 1, modalidade);
      if (primeira < inicio) throw new Error("O primeiro vencimento deve ser igual ou posterior ao desembolso.");
      const calculo = calcularMultimodal(valorCadastroEmprestimo116(principal), valorCadastroEmprestimo116(taxa), Number(numero), modalidade);
      const agenda = gerarAgendaMultimodal(primeira, Number(numero), modalidade);
      previa = calculo; datas = agenda;
    }
    catch (e) { erroPrevia = (e as Error).message; }
  }
  async function novoPayload(): Promise<EntradaMultimodal> {
    if (!intent.atual() || !podeCriar.current) throw new Error("Cadastro sem sessão e capacidades atuais; não iniciar outra intenção.");
    if (!clienteId || !clientes.some(c => c.id === Number(clienteId))) throw new Error("Selecione um cliente da sua empresa.");
    if (!contaId || !contas.some(c => c.id === Number(contaId))) throw new Error("Selecione a conta da sua empresa para o desembolso.");
    if (!principal) throw new Error("Informe o valor principal do empréstimo.");
    if (!inicio) throw new Error("Informe a data de início e desembolso.");
    if (!primeira) throw new Error("Informe a data do primeiro vencimento.");
    const payload: EntradaMultimodal = {
      idempotencyKey: crypto.randomUUID(), clienteId: Number(clienteId), contaCaixaId: Number(contaId), modalidade,
      tipoTaxa: tipoTaxaMultimodal[modalidade], valorPrincipal: valorCadastroEmprestimo116(principal), taxaJuros: valorCadastroEmprestimo116(taxa),
      numeroParcelas: Number(numero), dataInicio: inicio, dataDesembolso: inicio, vencimentos: gerarAgendaMultimodal(primeira, Number(numero), modalidade),
      multaAtraso: percentualMultimodal(multa), jurosMoraDiario: percentualMultimodal(mora),
    };
    validarEntradaCriacaoMultimodal(payload);
    const validada = await multimodalRpc.validarCriacao.mutate(payload);
    if (!validada?.validada || !intent.atual() || !podeCriar.current) throw new Error("Validação incompleta ou sessão mudou; não iniciar intenção.");
    return payload;
  }
  function corrigirOuConcluir() {
    const old = intent.concluirOuCorrigir();
    if (old) {
      vencimentoEditado.current = true;
      setModalidade(old.modalidade); setCliente(String(old.clienteId)); setConta(String(old.contaCaixaId)); setPrincipal(String(old.valorPrincipal)); setTaxa(String(old.taxaJuros));
      setInicio(old.dataInicio); setPrimeira(old.vencimentos[0]); setNumero(String(old.numeroParcelas)); setMulta(String(old.multaAtraso)); setMora(String(old.jurosMoraDiario));
    } else if (intent.encerrada()) {
      setPrincipal(""); setCliente(""); setConta(""); setInicio(""); setPrimeira("");
    }
  }
  async function novoPayloadGarantias139(): Promise<EntradaCadastro139> {
    const garantias = normalizarRascunhoGarantias139(garantias139);
    const financeira = await novoPayload();
    return garantias.length ? entradaCriacaoGarantias139Schema.parse({ ...financeira, garantias }) : financeira;
  }
  function corrigirGarantias139() {
    const saved = intent.pendente;
    corrigirOuConcluir();
    if (intent.encerrada()) setGarantias139(saved && !saved.confirmacao && temGarantias139(saved.payload) ? rascunhoGarantias139(saved.payload.garantias) : []);
  }
  if (!intent.pronta) return <p role="status">Aguardando a sessão atual.</p>;
  return <section className="cp-loan140-form" aria-label="Dados do novo empréstimo">
    {loading && <p role="status">Carregando dados próprios do cadastro...</p>}
    {erroDados && <p role="alert">Não foi possível carregar os dados. Nenhum cadastro foi gravado por essa consulta.</p>}
    {!loading && !erroDados && !disponivel && <p role="alert">O ciclo desta modalidade está indisponível. Atualize os dados antes de tentar; a operação não será convertida para outra modalidade.</p>}
    <Button className="cp-loan140-refresh" type="button" variant="outline" size="sm" disabled={intent.busy || clienteOcupado} onClick={atualizar}>Atualizar dados</Button>
    {intent.erro && <p role="alert">{intent.erro}</p>}
    {!loading && !erroDados && !intent.pendente && clientes.length === 0 && <p className="text-sm">Você pode cadastrar seu primeiro cliente aqui, sem perder o preenchimento do empréstimo.</p>}
    {!loading && !erroDados && !intent.pendente && contas.length === 0 && <p>Cadastre uma conta própria de Caixa antes do desembolso.</p>}
    {intent.pendente ? <div className="cp-loan140-pending space-y-2">
      <p>Intenção preservada: <code>{intent.pendente.payload.idempotencyKey}</code></p>
      <p>{nomes[intent.pendente.payload.modalidade]} — {intent.pendente.payload.numeroParcelas} parcelas.</p>
      <p>{intent.pendente.confirmacao ? "Confirmada. Não será enviado outro desembolso ao repetir." : "Aguardando confirmação. Após timeout/reload será usado exatamente o UUID e payload original."}</p>
      {temGarantias139(intent.pendente.payload) && <p className="text-sm">{intent.pendente.payload.garantias.length} garantia(s) preservada(s) na mesma intenção. A confirmação inclui o vínculo dos bens ao empréstimo.</p>}
      {!intent.pendente.confirmacao && <Button type="button" variant="outline" disabled={intent.busy} onClick={intent.reconciliar}>Conferir intenção no servidor</Button>}
      {(!!intent.pendente.confirmacao || intent.recovery?.status === "not_executed") && <Button type="button" variant="outline" disabled={intent.busy} onClick={corrigirGarantias139}>{intent.pendente.confirmacao ? "Iniciar outro cadastro após confirmação" : "Corrigir após não execução comprovada"}</Button>}
    </div> : <>
      <div className="cp-loan140-layout">
      <div className="cp-loan140-card cp-loan140-customer">
      <fieldset disabled={intent.busy || loading || clienteOcupado} className="cp-loan140-fields cp-loan140-client-fields">
        <legend className="cp-loan140-legend">Cliente e modalidade</legend>
        <label className="cp-loan140-modality"><Label>Modalidade</Label><select aria-label="Modalidade e regra de juros" className="w-full border p-2 rounded bg-background" value={modalidade} onChange={e => setModalidade(e.target.value as ModalidadeMultimodal)}>{Object.entries(nomes).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>
        <ClienteEmprestimo133 key={user?.id} empresaId={user?.id ?? 0} clientes={clientes} value={clienteId} onChange={e => setCliente(e.target.value)} disabled={intent.busy || loading || erroDados || clienteOcupado} />
      </fieldset>
      {user && <ClienteNoEmprestimo125 key={user.id} userId={user.id} clienteId={clienteId} disabled={intent.busy || loading || erroDados}
        podeAbrir={() => intent.atual() && !intent.busy && !intent.pendente && !loading && !erroDados && !clienteOcupadoRef.current}
        reconsultar={() => clientesQ.refetch()}
        onSelect={id => { if (intent.atual()) setCliente(String(id)); }}
        onBusyChange={busy => { clienteOcupadoRef.current = busy; podeCriar.current = !busy && disponivel && !loading && !erroDados; setClienteOcupado(busy); }} />}
      </div>
      <div className="cp-loan140-card cp-loan140-terms">
      <fieldset disabled={intent.busy || loading || clienteOcupado} className="cp-loan140-fields cp-loan140-value-fields">
        <legend className="cp-loan140-legend">Valores e pagamentos</legend>
        <label className="cp-loan140-full"><Label>Conta de Caixa (necessária)</Label><select aria-label="Conta própria de desembolso e recebimento" className="w-full border p-2 rounded bg-background" value={contaId} onChange={e => setConta(e.target.value)}><option value="">Selecione</option>{contas.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select><span className="text-xs text-muted-foreground">Conta da sua empresa para liberar o valor e receber as parcelas.</span></label>
        <label><Label>Valor do empréstimo (R$)</Label><Input aria-label="Valor do empréstimo (R$)" inputMode="decimal" value={principal} onChange={e => setPrincipal(e.target.value)} placeholder="1000" /><span className="text-xs text-muted-foreground">Centavos são opcionais. Ex.: 1000 ou 1000,50.</span></label>
        <label><Label>{modalidade === "diario" ? "Taxa única (%)" : modalidade === "tabela_price" ? "Taxa mensal Price (%)" : "Taxa do período (%)"}</Label><Input aria-label="Taxa de juros (%)" inputMode="decimal" value={taxa} onChange={e => setTaxa(e.target.value)} /></label>
        <label><Label>Parcelas (1 a 60)</Label><Input aria-label="Número de parcelas" type="number" min={1} max={60} value={numero} onChange={e => setNumero(e.target.value)} /></label>
        <label><Label>Primeiro pagamento</Label><Input aria-label="Primeiro vencimento" type="date" value={primeira} onChange={e => { vencimentoEditado.current = true; setPrimeira(e.target.value); }} /></label>
        <details className="cp-loan140-details cp-loan140-full">
          <summary>Data do empréstimo e encargos por atraso</summary>
          <div className="cp-loan140-detail-body">
          <label><Label>Data de início e desembolso</Label><Input aria-label="Data de início e desembolso" type="date" value={inicio} onChange={e => setInicio(e.target.value)} /></label>
          <p className="mt-3 text-sm text-muted-foreground">Multa {multa}% e mora {mora}% ao dia.</p>
          <p className="my-3 text-xs text-muted-foreground">Aplicados somente após o atraso virar o dia em Brasília. Não entram no total das parcelas em dia.</p>
          <div className="cp-loan140-delay-fields">
            <label><Label>Multa após atraso (%)</Label><Input aria-label="Multa após atraso (%)" inputMode="decimal" value={multa} onChange={e => setMulta(e.target.value)} /></label>
            <label><Label>Mora simples por dia após atraso (%)</Label><Input aria-label="Mora simples por dia após atraso (%)" inputMode="decimal" value={mora} onChange={e => setMora(e.target.value)} /></label>
          </div>
          </div>
        </details>
      </fieldset>
      </div>
      </div>
      <details className="cp-loan140-details cp-loan140-guarantees">
        <summary>Adicionar garantias (opcional)</summary>
        <div className="cp-loan140-detail-body">
      <GarantiasCampos139 value={garantias139} onChange={setGarantias139} disabled={intent.busy || loading || clienteOcupado || erroDados} />
        </div>
      </details>
      {erroPrevia && <p role="alert">{erroPrevia}</p>}
      {previa && <section aria-label="Prévia do empréstimo" className="cp-loan140-preview">
        <h3 className="cp-loan140-legend">Confira o empréstimo</h3>
        <dl className="cp-loan140-totals">
          <div><dt className="text-muted-foreground">Valor emprestado</dt><dd className="font-semibold">{moeda125(previa.valorPrincipal)}</dd></div>
          <div><dt className="text-muted-foreground">Juros do contrato</dt><dd className="font-semibold">{moeda125(previa.jurosTotal)}</dd></div>
          <div><dt className="text-muted-foreground">Total a receber em dia</dt><dd className="font-semibold">{moeda125(previa.totalContrato)}</dd></div>
        </dl>
        <p className="cp-loan140-installments">{numero} parcela(s). Primeira parcela: {moeda125(previa.parcelas[0].valor)}. Última parcela: {moeda125(previa.parcelas[previa.parcelas.length - 1].valor)}.</p>
        <p className="text-xs text-muted-foreground">{nomes[modalidade]}. Os centavos são distribuídos entre as parcelas.</p>
        <details className="cp-loan140-details">
          <summary>Ver parcelas e vencimentos</summary>
          <div className="mt-3 max-h-64 overflow-auto">
            <table className="w-full text-left text-sm"><caption className="sr-only">Agenda das parcelas antes do cadastro</caption>
              <thead><tr><th scope="col" className="py-2">Parcela</th><th scope="col">Vencimento</th><th scope="col" className="text-right">Valor</th></tr></thead>
              <tbody>{previa.parcelas.map((parcela, index) => <tr key={datas[index]} className="border-t"><td className="py-2">{index + 1}/{numero}</td><td><time dateTime={datas[index]}>{data125(datas[index])}</time></td><td className="text-right">{moeda125(parcela.valor)}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </section>}
    </>}
    {!intent.pendente?.confirmacao && <div className="cp-loan140-submit">
      <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Ao concluir, o contrato, as parcelas e a saída do valor na conta escolhida são registrados juntos.</p>
      <p className="text-xs text-muted-foreground">Se houver garantias, os bens ficam vinculados na mesma confirmação, sem mudar a dívida.</p>
      </div>
      <Button className="cp-loan140-primary" type="button" disabled={intent.busy || clienteOcupado || !disponivel || !!intent.erro || intent.recovery?.status === "not_executed" || (!intent.pendente && (loading || erroDados || clientes.length === 0 || contas.length === 0))} onClick={() => { if (!clienteOcupadoRef.current) return intent.enviar(novoPayloadGarantias139, payload => temGarantias139(payload) ? garantiasRpc139.criar.mutate(payload) : multimodalRpc.criar.mutate(payload)); }}>{intent.busy ? "Conferindo..." : intent.pendente ? "Conferir/repetir a mesma intenção" : "Concluir empréstimo e liberar valor"}</Button>
    </div>}
  </section>;
}
