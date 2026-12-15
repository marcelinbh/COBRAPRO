import { operationalSessionStorage131 as sessionStorage } from '@/lib/dataGeneration131';
import { useEffect, useMemo, useRef, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Receipt, Plus, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import CancelamentoPendente from '@/components/CancelamentoPendente';
import EdicaoDespesa49, { type OriginaisRevision49, type SelecaoEdicao49 } from '@/components/EdicaoDespesa49';
import RecorrenciaDespesas68 from '@/components/RecorrenciaDespesas68';
import EdicaoDespesa69 from '@/components/EdicaoDespesa69';
import ConferenciaDespesasCaixa from '@/components/ConferenciaDespesasCaixa';
import { ObservacaoDisponibilidade109 } from '@/components/ObservacaoDisponibilidade109';
import {
  DespesasIntentStore, criarDespesaPayload, pagarDespesaPayload, estornarDespesaPayload,
  diaCivilBrt, dinheiroDespesa, moedaDespesa,
  type AcaoDespesa, type IntencaoDespesaPersistida, type PayloadDespesa, type StorageDespesas,
} from '../../../shared/despesasIntent';
import { assertRecoveryEvidence, canCloseRejectedIntent, type RecoveryEvidence } from '../../../shared/financialIntentRecovery';

// Mesmo Provider e contrato do appRouter integrado pelo coordenador; sem fallback.
const despesasTrpc = trpc;
const categorias = { aluguel: 'Aluguel', energia: 'Energia', agua: 'Água', internet: 'Internet', telefone: 'Telefone', salario: 'Salário', imposto: 'Imposto', fornecedor: 'Fornecedor', outros: 'Outros' };
const statuses = { pendente: 'Pendente', paga: 'Paga', atrasada: 'Atrasada', cancelada: 'Cancelada/estornada' };
const freshForm = (): PayloadDespesa['criar'] => ({ descricao: '', categoria: 'outros', valor: '', dataVencimento: diaCivilBrt(), observacoes: '' });
const dataLabel = (d: string | null) => d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.split('-').reverse().join('/') : 'Data requer conferência';
const acoes: AcaoDespesa[] = ['criar', 'pagar', 'estornar'];
let proximaSessaoCache = 0;

export default function ContasPagar() {
  // Usar apenas o id do contexto de sessão; não persistir resposta de auth/tokens.
  const auth = trpc.auth.me.useQuery(undefined, { retry: false });
  const userId = !auth.isError && !auth.error && !auth.isLoading && !auth.isFetching &&
    Number.isSafeInteger(auth.data?.id) && (auth.data?.id ?? 0) > 0
    ? auth.data!.id : undefined;
  const usuarioAtual = useRef(userId);
  usuarioAtual.current = userId;
  // Identidade por transição, inclusive A -> B -> A: uma resposta de A antigo não pertence ao novo A.
  const sessao = useMemo(() => ({ userId, cacheId: ++proximaSessaoCache }), [userId]);
  const sessaoAtual = useRef(sessao);
  sessaoAtual.current = sessao;
  const [sessaoUi, setSessaoUi] = useState(sessao);
  const pertenceSessao = () => sessaoAtual.current === sessao && usuarioAtual.current === userId;
  const [avisoStorage, setAvisoStorage] = useState('');
  const [intencoes, setIntencoes] = useState<IntencaoDespesaPersistida[]>([]);
  const [recovery, setRecovery] = useState<Record<string, RecoveryEvidence>>({});
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [novo, setNovo] = useState(false);
  const [pagarId, setPagarId] = useState<number | null>(null);
  const [estornarId, setEstornarId] = useState<number | null>(null);
  const [contaCaixaId, setContaCaixaId] = useState('');
  const [motivo, setMotivo] = useState('');
  const [form, setForm] = useState(freshForm);
  const [originaisRevision, setOriginaisRevision] = useState<OriginaisRevision49 | undefined>();
  const [selecaoEdicao, setSelecaoEdicao] = useState<SelecaoEdicao49 | null>(null);
  const revisionEdicao = useRef(0);
  function originaisEncerrados(owner: number) {
    if (!pertenceSessao() || owner !== userId) return;
    // Evento não libera por si: painel49 relê journal/inventário sem apagar originais.
    setOriginaisRevision({ userId: owner, revision: ++revisionEdicao.current });
  }
  function selecionarEdicao(despesaId: number) {
    if (!userId || !pertenceSessao() || lista.isError || lista.isLoading || lista.isFetching || !lista.data?.some(d => d.id === despesaId && d.podePagar)) return;
    setSelecaoEdicao({ userId, despesaId, revision: ++revisionEdicao.current });
  }
  const store = useMemo(() => {
    if (!userId) return null;
    let storage: StorageDespesas | null = null;
    try { storage = sessionStorage; } catch { /* Store bloqueia recuperação incerta. */ }
    return new DespesasIntentStore(userId, storage, message => {
      if (pertenceSessao()) { setAvisoStorage(message); toast.error(message); }
    });
  }, [sessao]);
  function sync(s = store) { setIntencoes(s ? acoes.map(a => s.get(a)).filter((v): v is IntencaoDespesaPersistida => !!v) : []); }
  useEffect(() => {
    // Limpar apenas a UI; intenções incertas e locks do store antigo não são descartados.
    setAvisoStorage(''); setRecovery({}); setBusy(false); inFlight.current = false;
    setFiltroStatus('todos'); setNovo(false); setPagarId(null); setEstornarId(null);
    setContaCaixaId(''); setMotivo(''); setForm(freshForm());
    setOriginaisRevision(undefined); setSelecaoEdicao(null);
    sync(store); setSessaoUi(sessao);
  }, [store, sessao]);
  const utils = trpc.useUtils();
  const expensesUtils = despesasTrpc.useUtils();
  // Binding aditivo: o painel68 atual também invalida essas consultas internamente.
  const callbacksRecorrencia68 = { onChanged: () => {
    if (!pertenceSessao()) return;
    void Promise.allSettled([expensesUtils.contasPagar.listar.invalidate(), expensesUtils.contasPagar.resumo.invalidate()]);
  } };
  // O input RPC não muda. O hash privado evita adotar cache compartilhado/placeholder de outra sessão.
  const options = useMemo(() => ({
    enabled: !!userId, retry: false, gcTime: 0, initialData: undefined, placeholderData: undefined,
    queryKeyHashFn: (key: readonly unknown[]) => hashKey(['contasPagar-sessao', sessao.cacheId, userId ?? null, key]),
    trpc: { abortOnUnmount: true },
  }), [sessao]);
  const resumo = despesasTrpc.contasPagar.resumo.useQuery(undefined, options);
  const lista = despesasTrpc.contasPagar.listar.useQuery(filtroStatus === 'todos' ? undefined : { status: filtroStatus as 'pendente' | 'paga' | 'atrasada' | 'cancelada' }, options);
  const capacidades = despesasTrpc.contasPagar.capacidades.useQuery(undefined, options);
  const caixa = trpc.caixa.contasParaOperacao37.useQuery(undefined, options);
  const criar = despesasTrpc.contasPagar.criar.useMutation({ retry: false });
  const pagar = despesasTrpc.contasPagar.pagar.useMutation({ retry: false });
  const estornar = despesasTrpc.contasPagar.estornar.useMutation({ retry: false });
  const reconciliacao = despesasTrpc.contasPagar.reconciliar.useMutation({ retry: false });
  const habilitado = !!userId && sessaoUi === sessao && capacidades.data?.prospectivasHabilitadas === true && !capacidades.isError;
  const locked = (action: AcaoDespesa) => busy || intencoes.some(i => i.action === action) || !!store?.blocked(action);
  const ativas = userId && !caixa.isError && !caixa.isLoading && !caixa.isFetching && caixa.data?.empresaId === userId ? caixa.data.contas : undefined;
  const despesaPagar = userId && !lista.isError && !lista.isLoading && !lista.isFetching ? lista.data?.find(d => d.id === pagarId) : undefined;
  const despesaEstornar = userId && !lista.isError && !lista.isLoading && !lista.isFetching ? lista.data?.find(d => d.id === estornarId) : undefined;
  // Predicados só de apresentação; não substituem habilitado, ativas ou os guards financeiros.
  const resumoConfirmado = !!userId && !resumo.isError && !resumo.isLoading && !resumo.isFetching && !!resumo.data;
  const listaConfirmada = !!userId && !lista.isError && !lista.isLoading && !lista.isFetching && !!lista.data;
  const capacidadeConfirmada = !capacidades.isError && !capacidades.isLoading && !capacidades.isFetching && typeof capacidades.data?.prospectivasHabilitadas === 'boolean';
  const capacidadeDesligada = capacidadeConfirmada && capacidades.data?.prospectivasHabilitadas === false;
  const trilhaIndisponivel = listaConfirmada && lista.data!.some(d => d.mensagemConferencia === 'Trilha 0020 indisponível; requer conferência. Somente consulta.');
  const consultaParcial = resumoConfirmado !== listaConfirmada || trilhaIndisponivel;

  async function enviar(intent: IntencaoDespesaPersistida, s: DespesasIntentStore) {
    if (!habilitado || recovery[intent.idempotencyKey]?.status === 'not_executed') return;
    if (!pertenceSessao() || usuarioAtual.current !== intent.userId || inFlight.current || !s.acquire(intent.action)) return;
    inFlight.current = true; setBusy(true);
    try {
      const result = intent.action === 'criar' ? await criar.mutateAsync({ ...intent.payload, idempotencyKey: intent.idempotencyKey })
        : intent.action === 'pagar' ? await pagar.mutateAsync({ ...intent.payload, idempotencyKey: intent.idempotencyKey })
          : await estornar.mutateAsync({ ...intent.payload, idempotencyKey: intent.idempotencyKey });
      // Adapter valida confirmação integral no servidor; UI também não aceita falso sucesso/chave trocada.
      if (result.success !== true || result.acao !== intent.action || result.userId !== intent.userId || result.chaveIdempotencia.toLowerCase() !== intent.idempotencyKey.toLowerCase() || !result.operationId) throw new Error('Confirmação incompatível; requer conferência com a MESMA chave.');
      s.confirmed(intent.action, intent.idempotencyKey);
      if (pertenceSessao() && usuarioAtual.current === intent.userId) {
        originaisEncerrados(intent.userId);
        setNovo(false); setPagarId(null); setEstornarId(null); setContaCaixaId(''); setMotivo(''); setForm(freshForm());
        toast.success(`${intent.action === 'criar' ? 'Despesa criada' : intent.action === 'pagar' ? 'Pagamento registrado' : 'Estorno registrado sem excluir a baixa'}. Operação ${result.operationId}`);
        // Falha de consulta não altera a confirmação nem dispara intenção nova. Não invalidar a nova sessão.
        void Promise.allSettled([expensesUtils.contasPagar.listar.invalidate(), expensesUtils.contasPagar.resumo.invalidate(), utils.caixa.contasParaOperacao37.invalidate(), utils.caixa.contas.invalidate(), utils.caixa.transacoes.invalidate(), utils.caixa.conferencia.invalidate(), expensesUtils.contasPagar.conferirCaixa.invalidate(), utils.dashboard.kpis.invalidate()]);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Resultado desconhecido';
      if (pertenceSessao() && usuarioAtual.current === intent.userId) toast.error(`${message} Confira/reconcilie a intenção original pelo UUID, preservando a MESMA chave e o payload original. Este erro não confirma execução nem não execução; não crie outra chave. Este aviso não autoriza reenvio.`);
    } finally {
      s.release(intent.action);
      if (pertenceSessao() && usuarioAtual.current === intent.userId) { inFlight.current = false; setBusy(false); sync(s); }
    }
  }
  async function reconciliar(intent: IntencaoDespesaPersistida, s: DespesasIntentStore) {
    if (!pertenceSessao() || usuarioAtual.current !== intent.userId || inFlight.current || !s.acquire(intent.action)) return;
    inFlight.current = true; setBusy(true);
    try {
      const request = { family: `despesa_${intent.action}` as const, idempotencyKey: intent.idempotencyKey, payload: intent.payload };
      const r = assertRecoveryEvidence(await reconciliacao.mutateAsync(request), intent.userId, request);
      if (!pertenceSessao() || usuarioAtual.current !== intent.userId) return;
      setRecovery(prev => ({ ...prev, [intent.idempotencyKey]: r }));
      if (r.status === 'confirmed') {
        s.confirmed(intent.action, intent.idempotencyKey);
        originaisEncerrados(intent.userId);
        toast.success('Operação original confirmada na reconciliação; nenhuma nova operação enviada.');
        void Promise.allSettled([expensesUtils.contasPagar.listar.invalidate(), expensesUtils.contasPagar.resumo.invalidate(), utils.caixa.contasParaOperacao37.invalidate(), utils.caixa.contas.invalidate(), utils.caixa.transacoes.invalidate(), utils.caixa.conferencia.invalidate(), expensesUtils.contasPagar.conferirCaixa.invalidate()]);
      }
    } catch (e) { if (pertenceSessao() && usuarioAtual.current === intent.userId) toast.error(`${(e as Error).message} Não execução NÃO comprovada; nenhum descarte permitido.`); }
    finally { s.release(intent.action); if (pertenceSessao() && usuarioAtual.current === intent.userId) { inFlight.current = false; setBusy(false); sync(s); } }
  }
  function encerrarRejeitada(intent: IntencaoDespesaPersistida) {
    if (!store || !pertenceSessao() || inFlight.current || usuarioAtual.current !== intent.userId) return;
    try {
      store.closeRejected(intent.action, recovery[intent.idempotencyKey]);
      originaisEncerrados(intent.userId);
      setNovo(false); setPagarId(null); setEstornarId(null); setContaCaixaId(''); setMotivo(''); sync(store);
      toast.success('Intenção comprovadamente não executada encerrada. Selecione explicitamente os dados da próxima operação.');
    } catch (e) { toast.error((e as Error).message); }
  }
  function iniciar<A extends AcaoDespesa>(action: A, payload: PayloadDespesa[A]) {
    if (!store || !pertenceSessao() || !habilitado || inFlight.current || locked(action)) return;
    try {
      const intent = store.begin(action, payload);
      sync(store);
      void enviar(intent, store);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Intenção inválida.'); }
  }
  function novaDespesa() {
    const valor = dinheiroDespesa(form.valor.replace(',', '.'));
    const parsed = criarDespesaPayload.safeParse({ ...form, valor: valor ?? form.valor });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    iniciar('criar', parsed.data);
  }
  function baixa() {
    if (!despesaPagar?.podePagar || !lista.data || lista.isError || caixa.isError || !ativas?.some(c => String(c.id) === contaCaixaId)) { toast.error('Despesa/conta não elegível; requer conferência.'); return; }
    // Dia civil BRT calculado UMA vez ao formar a primeira intenção; retries usam o payload salvo.
    const parsed = pagarDespesaPayload.safeParse({ id: despesaPagar.id, contaCaixaId: Number(contaCaixaId), dataPagamento: diaCivilBrt() });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    iniciar('pagar', parsed.data);
  }
  function devolucao() {
    if (!despesaEstornar?.podeEstornar || !despesaEstornar.pagamentoOperationId || lista.isError) { toast.error('Pagamento original indisponível; requer conferência.'); return; }
    const parsed = estornarDespesaPayload.safeParse({ id: despesaEstornar.id, pagamentoOperationId: despesaEstornar.pagamentoOperationId, dataEstorno: diaCivilBrt(), motivo });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    iniciar('estornar', parsed.data);
  }

  // O efeito ainda não rodou neste render: não pintar nem permitir interação com a UI do owner anterior.
  if (sessaoUi !== sessao) return <p role="status">Atualizando sessão de despesas...</p>;

  return <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
    <div className="flex items-center justify-between gap-3">
      <div><h1 className="cp-page143-title text-2xl font-bold flex gap-2"><Receipt />Contas a Pagar</h1><p className="text-sm text-muted-foreground">Despesas novas no trilho atômico; histórico somente consulta.</p></div>
      <Button disabled={!habilitado || locked('criar')} onClick={() => setNovo(true)}><Plus className="h-4 w-4 mr-2" />Nova despesa</Button>
    </div>
    {userId && <ConferenciaDespesasCaixa key={`${userId}:${sessao.cacheId}`} userId={userId} atual={pertenceSessao} />}
    <p className="text-sm border rounded-lg p-3">O saldo do livro é automático; não existe sincronização financeira ao abrir a tela. Legado requer conferência. Edição pendente por sucessão20 (metadados49 ou inclusive valor69) e cancelamento lógico têm disponibilidade independente abaixo. Editar por linha seleciona apenas o painel49, com valor preservado e sem confirmar; para alterar inclusive valor, selecione explicitamente a despesa no painel69. A edição69 altera somente esta ocorrência, não a série futura; exclusão física não está disponível. Séries recorrentes são configuradas no painel68 separado, sem pagamento automático. Estorno acrescenta entrada do mesmo valor na conta original, sem apagar a saída; a obrigação fica encerrada.</p>
    {auth.isError ? <p role="alert">Erro ao identificar a sessão. Nenhuma operação disponível.</p> : auth.isLoading ? <p role="status">Carregando sessão...</p> : !userId ? <p role="alert">Autentique-se para consultar despesas.</p> : null}
    {userId && (busy ? <div><p role="status" className="text-sm">Ainda aguardando confirmação do fluxo original. Aguarde e preserve a chave e o pedido; este aviso não confirma execução nem não execução. Não reenvie, recarregue ou inicie outra operação por este aviso.</p><ObservacaoDisponibilidade109 tipo="operacao" /></div> : consultaParcial ? <ObservacaoDisponibilidade109 tipo="parcial" /> : avisoStorage || capacidadeDesligada || (!capacidadeConfirmada && !capacidades.isError && !capacidades.isLoading && !capacidades.isFetching) ? <ObservacaoDisponibilidade109 tipo="consulta" /> : null)}
    {userId && (capacidades.isError ? <div role="alert">Não foi possível verificar a disponibilidade do trilho. A consulta não foi confirmada; isso não confirma que a capacidade esteja desligada. Escritas bloqueadas. <Button variant="outline" disabled={capacidades.isFetching} onClick={() => { if (userId && pertenceSessao() && !capacidades.isFetching) void capacidades.refetch(); }}>Tentar disponibilidade</Button></div> : capacidades.isLoading || capacidades.isFetching ? <p role="status">Verificando disponibilidade...</p> : capacidadeDesligada ? <p role="alert">Despesas prospectivas desabilitadas nesta consulta; nenhum lançamento será feito no legado. Confira a disponibilidade pelo fluxo competente, sem recriar despesas.</p> : !capacidadeConfirmada ? <p role="alert">Disponibilidade não confirmada. Não é possível concluir que a capacidade esteja desligada; confira a disponibilidade pelo fluxo competente.</p> : null)}
    {avisoStorage && <div role="alert" className="text-amber-500 border p-3 rounded-lg break-words"><p>{avisoStorage}</p><p className="text-sm mt-2">Não é possível concluir ausência de pedido pela falha de armazenamento. Preserve qualquer UUID e payload original conhecidos; confira a intenção no fluxo próprio, sem apagar dados nem gerar outra chave. Este aviso não autoriza reenvio.</p></div>}
    {intencoes.length > 0 && <section aria-label="Intenções a conferir" className="space-y-3 border border-amber-500 rounded-lg p-4">
      <h2 className="font-semibold">Intenções originais aguardando conferência</h2>
      <p className="text-sm">Confira/reconcilie a intenção original pelo UUID. Uma falha não confirma execução nem não execução. Abaixo está o payload original; a data e o UUID não mudam após reload. Não existe descarte automático ou substituição por nova chave. Reenvio, quando disponível, é uma ação explícita do fluxo original, com a mesma chave e payload; este aviso não o autoriza.</p>
      {intencoes.filter(i => i.userId === userId).map(i => <div key={i.idempotencyKey} className="space-y-2">
        <p className="text-sm break-all">{i.action} — UUID: {i.idempotencyKey}</p><pre className="text-xs whitespace-pre-wrap break-all bg-muted p-2">{JSON.stringify(i.payload, null, 2)}</pre>
        <Button variant="outline" disabled={busy || !habilitado || !store || recovery[i.idempotencyKey]?.status === 'not_executed'} onClick={() => store && void enviar(i, store)}>Reenviar intenção original (mesma chave)</Button>
        <Button variant="outline" disabled={busy || !store} onClick={() => store && void reconciliar(i, store)}>Reconciliar UUID no servidor (pode encerrar sem execução)</Button>
        {canCloseRejectedIntent(recovery[i.idempotencyKey], i.userId, { family: `despesa_${i.action}`, idempotencyKey: i.idempotencyKey, payload: i.payload }) && <><p role="status">Não execução comprovada; UUID bloqueado no servidor contra POST atrasado.</p><Button disabled={busy} onClick={() => encerrarRejeitada(i)}>Encerrar após não execução comprovada e escolher outra operação</Button></>}
      </div>)}
    </section>}
    <section aria-label="Resumo de despesas">
      {!userId ? <p role="status">Resumo indisponível: sessão não confirmada.</p> : resumo.isError ? <div role="alert">Resumo indisponível: {resumo.error.message} Esta consulta não foi confirmada; a lista pode estar disponível, mas não substitui o resumo. Reconsulte a leitura; uma operação já confirmada não é desfeita por esta falha. <Button variant="outline" disabled={resumo.isFetching} onClick={() => { if (userId && pertenceSessao() && !resumo.isFetching) void resumo.refetch(); }}>Tentar consulta</Button></div>
        : resumo.isLoading || resumo.isFetching || !resumo.data ? <p role="status">{userId ? 'Carregando resumo...' : 'Resumo indisponível sem sessão.'}</p>
          : <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{[
            ['A pagar', resumo.data.totalPendente, resumo.data.qtdPendente], ['Em atraso', resumo.data.totalAtrasado, resumo.data.qtdAtrasado], ['Pagas (mês BRT)', resumo.data.totalPago, resumo.data.qtdPago],
          ].map(([label, total, qtd]) => <Card key={String(label)}><CardContent className="p-4"><p className="text-sm">{label}</p><p className="text-xl font-bold">{moedaDespesa(String(total))}</p><p className="text-xs">{qtd} contas</p></CardContent></Card>)}</div>}
    </section>
    <div className="flex flex-wrap gap-2">{['todos', ...Object.keys(statuses)].map(s => <Button key={s} size="sm" variant={filtroStatus === s ? 'default' : 'outline'} onClick={() => setFiltroStatus(s)}>{s === 'todos' ? 'Todas' : statuses[s as keyof typeof statuses]}</Button>)}</div>
    {userId && !listaConfirmada && <p role="status" className="text-sm">As opções de despesas não estão disponíveis enquanto a lista não for confirmada; seletor vazio não comprova ausência de pendentes. Aguarde a leitura ou use a reconsulta já disponível.</p>}
    {userId && <CancelamentoPendente key={`cancelamento38c:${userId}:${sessao.cacheId}`} userId={userId} itens={!lista.isError && !lista.isLoading && !lista.isFetching && lista.data ? lista.data : []} onOriginalEncerrado={originaisEncerrados} />}
    {userId && <EdicaoDespesa49 key={`edicao49:${userId}:${sessao.cacheId}`} userId={userId} itens={!lista.isError && !lista.isLoading && !lista.isFetching && lista.data ? lista.data : []} originaisRevision={originaisRevision} selecao={selecaoEdicao} />}
    {userId && <EdicaoDespesa69 key={`valor69:${userId}:${sessao.cacheId}`} userId={userId} itens={!lista.isError && !lista.isLoading && !lista.isFetching && lista.data ? lista.data : []} />}
    {userId && <RecorrenciaDespesas68 key={`recorrencia68:${userId}:${sessao.cacheId}`} userId={userId} refreshToken={lista.dataUpdatedAt} {...callbacksRecorrencia68} />}
    <section aria-label="Lista de despesas" className="space-y-3">
      {!userId ? <p role="status">Consulta indisponível: sessão não confirmada.</p> : lista.isError ? <div role="alert">Não foi possível consultar despesas: {lista.error.message} Esta consulta não foi confirmada; o resumo pode estar disponível, mas não substitui a lista nem valida a elegibilidade. Reconsulte a leitura; uma operação já confirmada não é desfeita por esta falha. <Button variant="outline" disabled={lista.isFetching} onClick={() => { if (userId && pertenceSessao() && !lista.isFetching) void lista.refetch(); }}>Tentar consulta</Button></div>
        : lista.isLoading || lista.isFetching || !lista.data ? <p role="status">{userId ? 'Carregando despesas...' : 'Consulta indisponível sem sessão.'}</p>
          : lista.data.length === 0 ? <p>Nenhuma conta encontrada para este filtro.</p>
            : lista.data.map(d => <Card key={d.id}><CardContent className="p-4 space-y-2">
              <div className="flex justify-between gap-3"><div><p className="font-semibold">{d.descricao}</p><p className="text-xs text-muted-foreground">#{d.id} · {categorias[d.categoria as keyof typeof categorias] ?? d.categoria} · Vence: {dataLabel(d.dataVencimento)}</p></div><div className="text-right"><p className="font-bold">{moedaDespesa(d.valor)}</p><Badge variant="outline">{d.status === 'cancelada' ? (d.dataPagamento === null ? 'Cancelada sem baixa' : 'Estornada (baixa preservada)') : (statuses[d.status as keyof typeof statuses] ?? d.status)}</Badge></div></div>
              {d.observacoes && <p className="text-sm">{d.observacoes}</p>}
              {d.recorrente && <p className="text-xs">Recorrência histórica ({d.periodicidade ?? 'não informada'}); não é uma série68 ativa. Cadastre uma nova série explicitamente.</p>}
              {d.mensagemConferencia && <p className="text-sm text-amber-500">{d.mensagemConferencia === 'Trilha 0020 indisponível; requer conferência. Somente consulta.' ? <>Despesa #{d.id} consultada; não foi possível validar a trilha de origem para autorizar pagamento/estorno. Somente consulta. Reconsulte; se houver intenção original, confira-a pelo UUID no fluxo próprio. Registro encontrado não deve ser recriado por este aviso.</> : d.mensagemConferencia === 'Requer conferência. Legado/estado encerrado ou proveniência incompatível; somente consulta.' ? <>Esta despesa não está elegível para pagamento/estorno nesta consulta. Legado, estado encerrado ou proveniência incompatível são possibilidades, não uma causa confirmada. Confira o histórico/documentação; não recrie a despesa por este aviso.</> : d.mensagemConferencia}</p>}
              {d.podePagar && <Button variant="outline" size="sm" disabled={lista.isFetching} onClick={() => selecionarEdicao(d.id)} aria-controls="edicao-despesa49">Editar</Button>}
              {d.podePagar && <Button size="sm" disabled={!habilitado || locked('pagar')} onClick={() => { setPagarId(d.id); setContaCaixaId(ativas?.length === 1 ? String(ativas[0].id) : ''); }}>Registrar pagamento atômico</Button>}
              {d.podeEstornar && <Button variant="outline" size="sm" disabled={!habilitado || locked('estornar')} onClick={() => { setEstornarId(d.id); setMotivo(''); }}><Undo2 className="h-4 w-4 mr-2" />Estornar pagamento original</Button>}
            </CardContent></Card>)}
    </section>
    <Dialog open={novo} onOpenChange={v => { if (!busy) setNovo(v); }}><DialogContent><DialogHeader><DialogTitle>Nova despesa avulsa atômica</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <Label htmlFor="despesa-descricao">Descrição</Label><Input id="despesa-descricao" disabled={locked('criar')} value={form.descricao} maxLength={255} onChange={e => setForm({ ...form, descricao: e.target.value })} />
        <Label>Categoria</Label><Select disabled={locked('criar')} value={form.categoria} onValueChange={v => setForm({ ...form, categoria: v as PayloadDespesa['criar']['categoria'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(categorias).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}</SelectContent></Select>
        <Label htmlFor="despesa-valor">Valor exato (R$)</Label><Input id="despesa-valor" inputMode="decimal" placeholder="100,01" disabled={locked('criar')} value={form.valor} onChange={e => setForm({ ...form, valor: e.target.value })} />
        <Label htmlFor="despesa-vencimento">Data civil de vencimento</Label><Input id="despesa-vencimento" type="date" disabled={locked('criar')} value={form.dataVencimento} onChange={e => setForm({ ...form, dataVencimento: e.target.value })} />
        <Label htmlFor="despesa-observacoes">Observações</Label><Textarea id="despesa-observacoes" disabled={locked('criar')} value={form.observacoes} maxLength={10000} onChange={e => setForm({ ...form, observacoes: e.target.value })} />
        <p className="text-sm">Este formulário cria somente avulsa. Para recorrência, configure uma série no painel68; pagamento permanece manual.</p>
        <Button disabled={!habilitado || locked('criar')} onClick={novaDespesa}>{busy ? 'Aguardando confirmação...' : 'Criar despesa atômica'}</Button>
      </div>
    </DialogContent></Dialog>
    <Dialog open={pagarId !== null} onOpenChange={v => { if (!v && !busy) setPagarId(null); }}><DialogContent><DialogHeader><DialogTitle>Registrar pagamento</DialogTitle></DialogHeader>
      <p>{despesaPagar?.descricao} — {despesaPagar ? moedaDespesa(despesaPagar.valor) : 'Requer conferência'}</p><p className="text-sm">A baixa utiliza o valor original, sem editar saldo-base. Data civil BRT fixada ao confirmar a primeira intenção.</p>
      {caixa.isError ? <div role="alert">Erro ao consultar contas de Caixa. Não é lista vazia; a consulta não foi confirmada. Reconsulte as contas, sem repetir a baixa por este aviso. <Button variant="outline" disabled={caixa.isFetching} onClick={() => { if (userId && pertenceSessao() && !caixa.isFetching) void caixa.refetch(); }}>Tentar contas de Caixa</Button></div> : caixa.isLoading || caixa.isFetching || !caixa.data ? <p role="status">Carregando contas de Caixa...</p> : !ativas ? <p role="alert">Não foi possível validar as contas para esta sessão; isso não confirma ausência de contas ativas. Reconsulte as contas pelo fluxo competente; pagamento permanece bloqueado.</p> : ativas.length === 0 ? <p>Nenhuma conta ativa disponível nesta consulta confirmada.</p> : <><Label>Conta de Caixa</Label><Select disabled={locked('pagar')} value={contaCaixaId} onValueChange={setContaCaixaId}><SelectTrigger><SelectValue placeholder="Selecionar conta" /></SelectTrigger><SelectContent>{ativas.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.nome}</SelectItem>)}</SelectContent></Select></>}
      <Button onClick={baixa} disabled={!habilitado || locked('pagar') || !despesaPagar?.podePagar || lista.isError || caixa.isError || caixa.isLoading || caixa.isFetching || !contaCaixaId}>Confirmar baixa integral</Button>
    </DialogContent></Dialog>
    <Dialog open={estornarId !== null} onOpenChange={v => { if (!v && !busy) setEstornarId(null); }}><DialogContent><DialogHeader><DialogTitle>Estornar baixa original (não excluir)</DialogTitle></DialogHeader>
      <p className="text-sm">Entrada de {despesaEstornar ? moedaDespesa(despesaEstornar.valor) : 'valor requer conferência'} na mesma conta #{despesaEstornar?.contaCaixaId}. A saída original será preservada e não haverá novo pagamento desta obrigação.</p>
      <p className="text-xs break-all">UUID original da baixa: {despesaEstornar?.pagamentoOperationId ?? 'Requer conferência'}</p><p className="text-xs">Saída original: {despesaEstornar?.transacaoSaidaId ?? 'Requer conferência'}</p>
      <Label htmlFor="despesa-motivo">Motivo obrigatório</Label><Textarea id="despesa-motivo" disabled={locked('estornar')} value={motivo} maxLength={2000} onChange={e => setMotivo(e.target.value)} />
      <Button onClick={devolucao} disabled={!habilitado || locked('estornar') || !despesaEstornar?.podeEstornar || lista.isError || !motivo.trim()}>Confirmar estorno do mesmo valor</Button>
    </DialogContent></Dialog>
  </div>;
}
