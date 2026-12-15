import { operationalSessionStorage131 as sessionStorage } from '@/lib/dataGeneration131';
import { useEffect, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { intent115Schema, type Intent115 } from '../../../shared/reconciliacao115';
import { loadJournal115, saveJournal115, clearJournal115 } from '@/lib/reconciliacao115Journal';
import { TutorialVerificacao117 } from '@/components/TutorialVerificacao117';
import { evidenciaOpcional117 } from '../../../shared/evidenciaOpcional117';

/** Nunca monta leitura financeira enquanto a sessão está indefinida ou em revalidação. */
export default function ReconciliacaoVinculos115() {
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 0, refetchOnWindowFocus: false });
  const owner = auth.data?.id;
  if (auth.isFetching || auth.isPending || auth.isError || !Number.isInteger(owner) || !owner || owner <= 0) {
    return <section className="space-y-3"><h1 className="cp-page143-title text-2xl font-bold">Corrigir vínculos antigos</h1>
      <p role={auth.isError ? 'alert' : 'status'}>{auth.isError ? 'Não foi possível confirmar a sessão. Nenhum dado de empresa é exibido.' : 'Confirmando a sessão da sua empresa...'}</p>
      <Button disabled={auth.isFetching} onClick={() => void auth.refetch()}>Reconsultar sessão</Button></section>;
  }
  if (auth.data?.role !== 'user') return <section className="space-y-3"><h1 className="cp-page143-title text-2xl font-bold">Corrigir vínculos antigos</h1>
    <p>As contas ADM estão fora desta correção de históricos.</p><a href="/emprestimos">Voltar aos empréstimos</a></section>;
  return <CachePrivado115 key={owner} owner={owner} />;
}

function CachePrivado115({ owner }: { owner: number }) {
  const { client } = trpc.useUtils();
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } } }));
  useEffect(() => () => { void queryClient.cancelQueries(); queryClient.clear(); }, [queryClient]);
  return <trpc.Provider client={client} queryClient={queryClient} abortOnUnmount><QueryClientProvider client={queryClient}>
    <Sessao115 owner={owner} />
  </QueryClientProvider></trpc.Provider>;
}

function Sessao115({ owner }: { owner: number }) {
  const session = trpc.reconciliacao115.sessao.useQuery(undefined, { retry: false, staleTime: 0, refetchOnWindowFocus: false });
  if (session.isFetching || session.isPending || session.isError || session.data?.ownerId !== owner || !session.data?.sessionScope)
    return <section className="space-y-3"><h1 className="cp-page143-title text-2xl font-bold">Corrigir vínculos antigos</h1>
      <p role={session.isError ? 'alert' : 'status'}>{session.isError ? 'Não foi possível confirmar a autorização para esta empresa.' : 'Confirmando a sessão de reconciliação...'}</p>
      <Button disabled={session.isFetching} onClick={() => void session.refetch()}>Conferir autorização</Button></section>;
  return <Formulario115 key={session.data.sessionScope} owner={owner} scope={session.data.sessionScope} onSessionInvalid={() => { void session.refetch(); }} />;
}

export function Formulario115({ owner, scope, onSessionInvalid }: { owner: number; scope: string; onSessionInvalid?: () => void }) {
  const [offset, setOffset] = useState(0);
  const [contratoId, setContratoId] = useState<number | null>(null);
  const [conta, setConta] = useState('');
  const [motivo, setMotivo] = useState('');
  const [evidencia, setEvidencia] = useState('');
  const [confirmedChoice, setConfirmedChoice] = useState(false);
  const [quoteRequest, setQuoteRequest] = useState<{ sessionScope: string; contratoId: number; contaId: number } | null>(null);
  const [journal, setJournal] = useState(() => {
    try { return { intent: loadJournal115(sessionStorage, owner, scope), error: '' }; }
    catch { return { intent: null, error: 'Não foi possível ler o pedido salvo desta sessão. Preserve o armazenamento; não inicie outra correção.' }; }
  });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(true);
  const inFlight = useRef(false);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const utils = trpc.useUtils();
  const list = trpc.reconciliacao115.listar.useQuery({ sessionScope: scope, offset, limit: 25 }, { retry: false, refetchOnWindowFocus: false });
  const quote = trpc.reconciliacao115.cotar.useQuery(quoteRequest ?? { sessionScope: scope, contratoId: 1, contaId: 1 }, {
    enabled: quoteRequest !== null, retry: false, staleTime: 0, refetchOnWindowFocus: false,
  });
  const apply = trpc.reconciliacao115.aplicar.useMutation();
  const close = trpc.reconciliacao115.encerrar.useMutation();
  const frozen = !!journal.intent || !!journal.error || busy;
  const freshList = !list.isFetching && !list.isPending && !list.isError && list.data?.ownerId === owner ? list.data : undefined;
  const contaId = Number(conta);
  const freshQuote = quoteRequest && !quote.isFetching && !quote.isPending && !quote.isError && quote.data?.ownerId === owner &&
    quote.data.contratoId === contratoId && quote.data.contaId === contaId ? quote.data : undefined;
  const resetQuote = () => { setQuoteRequest(null); setConfirmedChoice(false); };
  const chosen = freshList?.contratos.find(c => c.contratoId === contratoId);
  const applyEnabled = !frozen && !!freshList && chosen?.estado === 'pendente' && !!freshQuote?.elegivel && confirmedChoice && motivo.trim().length >= 20 && evidencia.trim().length <= 1000;

  const finish = async (intent: Intent115, message: string) => {
    if (!active.current) return;
    let currentSession;
    try {
      currentSession = await utils.client.reconciliacao115.sessao.query();
    } catch {
      if (active.current) onSessionInvalid?.();
      return;
    }
    if (!active.current) return;
    if (currentSession.ownerId !== owner || currentSession.sessionScope !== scope) {
      onSessionInvalid?.();
      return;
    }
    try {
      clearJournal115(sessionStorage, owner, scope, intent);
      setJournal({ intent: null, error: '' });
      setContratoId(null); setConta(''); setMotivo(''); setEvidencia(''); resetQuote();
      setNotice(message);
      void list.refetch();
    } catch {
      setNotice('O banco respondeu, mas não foi possível atualizar o pedido local. Preserve a mesma identificação e confira novamente.');
    }
  };
  const send = async (existing?: Intent115) => {
    if (inFlight.current || journal.error) return;
    let intent: Intent115;
    try {
      if (existing) intent = intent115Schema.parse(existing);
      else {
        if (!applyEnabled || !freshQuote || contratoId === null) return;
        intent = intent115Schema.parse({ idempotencyKey: crypto.randomUUID(), contratoId, contaId,
          estadoHash: freshQuote.estadoHash, motivo: motivo.trim(), evidencia: evidenciaOpcional117(evidencia) });
        saveJournal115(sessionStorage, owner, scope, intent);
        setJournal({ intent, error: '' });
      }
    } catch { setNotice('Não foi possível salvar e validar o pedido. Nenhuma nova correção foi enviada.'); return; }
    inFlight.current = true; setBusy(true); setNotice('Aguardando confirmação do banco. Não inicie outro pedido.');
    try {
      const result = await apply.mutateAsync({ sessionScope: scope, intent });
      if (result.ownerId !== owner || result.contratoId !== intent.contratoId || result.contaId !== intent.contaId || result.status !== 'confirmed') throw new Error('Resposta divergente');
      await finish(intent, `Vínculo do contrato #${intent.contratoId} registrado. Valores e pagamentos não foram alterados; outros campos ainda podem precisar de correção.`);
    } catch { if (active.current) setNotice('Ainda não há confirmação desta correção. O pedido foi preservado. Confira o resultado ou encerre a mesma identificação antes de criar outro.'); }
    finally { if (active.current) { inFlight.current = false; setBusy(false); } }
  };
  const recover = async (fence: boolean) => {
    const intent = journal.intent;
    if (!intent || inFlight.current || journal.error) return;
    inFlight.current = true; setBusy(true);
    try {
      const result = fence ? await close.mutateAsync({ sessionScope: scope, intent }) :
        await utils.client.reconciliacao115.consultar.query({ sessionScope: scope, idempotencyKey: intent.idempotencyKey });
      if (result.ownerId !== owner) throw new Error('Empresa divergente');
      if (result.status === 'confirmed') {
        if (result.result.contratoId !== intent.contratoId || result.result.contaId !== intent.contaId) throw new Error('Pedido divergente');
        await finish(intent, `O banco confirmou a correção do contrato #${intent.contratoId}. Nenhum novo pagamento foi criado.`);
      } else if (result.status === 'not_executed') await finish(intent, 'O banco encerrou esta identificação sem executar a correção. Agora você pode conferir os dados e preparar outro pedido.');
      else if (active.current) setNotice('O resultado ainda não foi encontrado. Isso não comprova que o pedido deixou de executar. Preserve-o e confira ou encerre a mesma identificação.');
    } catch { if (active.current) setNotice('Não foi possível confirmar o resultado. O pedido continua salvo; não crie outro para a mesma correção.'); }
    finally { if (active.current) { inFlight.current = false; setBusy(false); } }
  };

  return <section className="space-y-5">
    <div><h1 className="cp-page143-title text-2xl font-bold">Corrigir vínculos antigos</h1>
      <p className="text-sm text-muted-foreground">Associação à conta de Caixa original confirmada pelo responsável da sua empresa. Documento é opcional. Esta operação não altera valores, pagamentos ou saldos.</p>
      <a className="text-sm underline" href="/emprestimos">Voltar aos empréstimos</a></div>
    {notice && <p role="status" className="rounded-lg border p-3">{notice}</p>}
    {journal.error && <p role="alert" className="rounded-lg border border-destructive p-3">{journal.error}</p>}
    {journal.intent && <Card><CardHeader><CardTitle>Pedido aguardando confirmação</CardTitle></CardHeader><CardContent className="space-y-3">
      <p>Contrato #{journal.intent.contratoId}, conta #{journal.intent.contaId}. Identificação: <code className="break-all">{journal.intent.idempotencyKey}</code>.</p>
      <p className="text-sm">Uma falha de resposta não comprova cancelamento. Os controles abaixo usam a mesma identificação, sem duplicar a correção.</p>
      <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={() => void recover(false)}>Conferir resultado</Button>
        <Button variant="outline" disabled={busy} onClick={() => void send(journal.intent!)}>Reenviar o mesmo pedido</Button>
        <Button variant="outline" disabled={busy} onClick={() => void recover(true)}>Encerrar pedido sem execução</Button></div>
    </CardContent></Card>}
    <Card><CardHeader><CardTitle>Contratos com conta de Caixa ausente</CardTitle></CardHeader><CardContent className="space-y-3">
      {list.isError ? <p role="alert">Não foi possível consultar os vínculos desta empresa. A falha não confirma uma lista vazia.</p> : !freshList ? <p role="status">Consultando os vínculos...</p> : <>
        <p className="text-sm">{freshList.total} contrato(s) encontrados. Página com {freshList.contratos.length} registro(s).</p>
        {!freshList.total && <p>Nenhum contrato com conta ausente foi encontrado nesta consulta. Isso não certifica os demais campos financeiros.</p>}
        <div className="space-y-2">{freshList.contratos.map(c => <div key={c.contratoId} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">Contrato #{c.contratoId}</p><p className="text-sm text-muted-foreground">{c.motivo === 'selecao_e_documentacao_humana_obrigatorias' ? 'Conta original a confirmar pelo responsável. Documento é opcional.' : c.motivo}</p>
            {!!c.candidatas.length && <p className="text-sm">Referências encontradas: {c.candidatas.map(a => `${a.nome} (#${a.id})`).join(', ')}. Não comprovam sozinhas a conta original.</p>}</div>
          <Button variant="outline" disabled={frozen || c.estado !== 'pendente'} onClick={() => { setContratoId(c.contratoId); setConta(''); setMotivo(''); setEvidencia(''); resetQuote(); setNotice(''); }}>Conferir vínculo</Button>
        </div>)}</div>
        <div className="flex gap-2"><Button variant="outline" disabled={frozen || offset === 0} onClick={() => setOffset(Math.max(0, offset - 25))}>Anterior</Button>
          <Button variant="outline" disabled={frozen || offset + 25 >= freshList.total} onClick={() => setOffset(offset + 25)}>Próxima</Button></div>
      </>}
      <Button variant="outline" disabled={busy || list.isFetching} onClick={() => void list.refetch()}>Atualizar vínculos</Button>
    </CardContent></Card>
    {!journal.intent && !journal.error && <TutorialVerificacao117 key={`${owner}:${scope}:${contratoId ?? 'nenhum'}`} contratoId={contratoId} disabled={frozen || !freshList || !chosen} />}
    {contratoId !== null && <Card><CardHeader><CardTitle>Confirmar a conta do contrato #{contratoId}</CardTitle></CardHeader><CardContent className="space-y-4">
      <label className="block space-y-1"><span>Conta de Caixa original</span>
        <select className="w-full rounded-md border bg-background p-2" value={conta} disabled={frozen || !freshList || !chosen} onChange={e => { setConta(e.target.value); resetQuote(); }}>
          <option value="">Selecione a conta da própria empresa</option>{freshList?.contas.map(a => <option key={a.id} value={a.id}>{a.nome} (#{a.id})</option>)}
        </select></label>
      <label className="block space-y-1"><span>Motivo da correção</span><Textarea value={motivo} disabled={frozen} minLength={20} maxLength={500} onChange={e => { setMotivo(e.target.value); setConfirmedChoice(false); }} placeholder="Explique a informação original que está sendo corrigida (mínimo 20 caracteres)." /></label>
      <label className="block space-y-1"><span>Documento ou registro original (opcional)</span><Textarea value={evidencia} disabled={frozen} maxLength={1000} onChange={e => { setEvidencia(e.target.value); setConfirmedChoice(false); }} placeholder="Se tiver, informe uma referência do documento ou registro. Pode deixar vazio. Não inclua senhas ou dados de cartão." /></label>
      <p className="text-sm text-muted-foreground">Sem documento, você pode confirmar a conta original como responsável. Será registrado: “Sem documento informado. Conta original confirmada pelo responsável nesta operação.” Não selecione uma conta só porque é a única disponível; se não souber a origem, confira com o responsável antes de continuar.</p>
      <Button variant="outline" disabled={frozen || !freshList || !chosen || !Number.isInteger(contaId) || contaId <= 0 || quote.isFetching} onClick={() => {
        if (quoteRequest?.contratoId === contratoId && quoteRequest.contaId === contaId) void quote.refetch();
        else setQuoteRequest({ sessionScope: scope, contratoId, contaId });
      }}>Conferir possibilidade de correção</Button>
      {quoteRequest && (quote.isFetching ? <p role="status">Conferindo os vínculos atuais, sem alterá-los...</p> : quote.isError ? <p role="alert">Não foi possível confirmar a correção. Nenhuma alteração foi autorizada por esta consulta.</p> : freshQuote ? <div className="space-y-3">
        <p role="status">{freshQuote.motivo === 'selecao_e_documentacao_humana_obrigatorias' ? 'Vínculo elegível para confirmação do responsável. Documento é opcional.' : freshQuote.motivo} {freshQuote.elegivel && `Parcelas com conta ausente a vincular: ${freshQuote.parcelasVincular}.`}</p>
        {freshQuote.elegivel && <label className="flex items-start gap-2"><input type="checkbox" checked={confirmedChoice} disabled={frozen} onChange={e => setConfirmedChoice(e.target.checked)} />
          <span>Confirmo, como responsável, que a conta selecionada é a conta original deste contrato. O documento é opcional; se não for informado, o registro indicará essa ausência. Esta é uma correção específica de vínculo, não um novo pagamento.</span></label>}
      </div> : null)}
      <Button disabled={!applyEnabled} onClick={() => void send()}>Registrar correção de vínculo</Button>
    </CardContent></Card>}
  </section>;
}
