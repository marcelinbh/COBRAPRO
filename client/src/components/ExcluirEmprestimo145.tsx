import { useEffect, useRef, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { trpc } from '@/lib/trpc';
import { useEscopoPrivado145 } from '@/lib/useEscopoPrivado145';
import { operationalSessionStorage131 as storage } from '@/lib/dataGeneration131';
import { moedaExcl145, shaExcl145, validarConfirmacao145 } from '@/lib/excluidos145';
import { canonical145, cotacao145, executarInput145, recuperacao145, confirmacao145, type Intencao145 } from '../../../shared/emprestimosExcluidos145';

type Props145 = { ownerId: number; sessionScope: string; contratoId: number; scopeConfirmed: boolean };
export function ExcluirEmprestimo145(props: Props145) {
  const escopo = useEscopoPrivado145(`excluir:${props.contratoId}`);
  return <FormularioExcluir145 key={escopo.ownerKey} {...props} escopo={escopo} />;
}

function FormularioExcluir145({ escopo, ...props }: Props145 & { escopo: ReturnType<typeof useEscopoPrivado145> }) {
  const [, navigate] = useLocation();
  const ready = escopo.ready && props.scopeConfirmed && props.ownerId === escopo.scope.ownerId && props.sessionScope === escopo.scope.sessionScope;
  const [open, setOpen] = useState(false); const [reason, setReason] = useState('');
  const [retirada, setRetirada] = useState(false); const [devolucao, setDevolucao] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [message, setMessage] = useState<{ epoch: number; text: string } | null>(null);
  const [pendingState, setPending] = useState<{ ownerKey: number; value: Intencao145 } | null>(null);
  const [busyTicket, setBusy] = useState<number | null>(null);
  const [journalReady, setJournalReady] = useState<{ key: string; ok: boolean } | null>(null);
  const lock = useRef(false);
  const pending = pendingState?.ownerKey === escopo.ownerKey ? pendingState.value : null;
  const pendingRef = useRef(pending); pendingRef.current = pending;
  const key = `cobrapro:131:g:${escopo.scope.generation}:owner:${escopo.scope.ownerId}:exclusoes145:${escopo.scope.sessionScope}:${props.contratoId}`;
  const latest = useRef({ ready, key }); latest.current = { ready, key };
  const query = trpc.emprestimosExcluidos145.cotar.useQuery({ ...escopo.scope, contratoId: props.contratoId }, {
    enabled: ready && open && !pending && journalReady?.key === key && journalReady.ok,
    retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: false,
    queryKeyHashFn: q => hashKey(['excluir-cotacao145', escopo.epoch, nonce, q]), trpc: { abortOnUnmount: true },
  });
  const execute = trpc.emprestimosExcluidos145.executar.useMutation({ retry: false, gcTime: 0 });
  const check = trpc.emprestimosExcluidos145.conferir.useMutation({ retry: false, gcTime: 0 });
  const parsed = cotacao145.safeParse(query.data);
  const quote = ready && open && !pending && !query.isFetching && !query.isPending && !query.isError && query.fetchStatus !== 'paused' && parsed.success &&
    parsed.data.ownerId === props.ownerId && parsed.data.generation === escopo.scope.generation && parsed.data.contratoId === props.contratoId ? parsed.data : null;
  const busy = busyTicket === escopo.epoch;
  const vigente = (ticket = escopo.ticket) => escopo.vigente(ticket) && latest.current.ready && latest.current.key === key;
  const say = (text: string) => { if (vigente()) setMessage({ epoch: escopo.epoch, text }); };
  useEffect(() => {
    if (!ready) return;
    const ticket = escopo.ticket;
    try {
      const raw = storage.getItem(key);
      if (raw !== null) {
        const envelope = JSON.parse(raw) as { version?: unknown; input?: unknown };
        if (envelope.version !== 1) throw Error('Journal inválido.');
        const saved = executarInput145.parse(envelope.input);
        if (saved.ownerId !== escopo.scope.ownerId || saved.sessionScope !== escopo.scope.sessionScope || saved.generation !== escopo.scope.generation || saved.request.contratoId !== props.contratoId) throw Error('Escopo divergente.');
        if (vigente(ticket)) { pendingRef.current = saved; setPending({ ownerKey: escopo.ownerKey, value: saved }); setOpen(true); }
      }
      if (vigente(ticket)) setJournalReady({ key, ok: true });
    } catch { if (vigente(ticket)) { setJournalReady({ key, ok: false }); say('Não foi possível recuperar a intenção preservada. A exclusão não será repetida automaticamente.'); } }
  }, [ready, key, escopo.ownerKey]);
  function preserve(input: Intencao145) {
    const value = JSON.stringify({ version: 1, input });
    storage.setItem(key, value);
    if (storage.getItem(key) !== value) throw Error('Não foi possível preservar a confirmação.');
    pendingRef.current = input; setPending({ ownerKey: escopo.ownerKey, value: input });
  }
  function release() {
    storage.removeItem(key);
    if (storage.getItem(key) !== null) throw Error('Não foi possível atualizar a intenção preservada.');
    pendingRef.current = null; setPending(null); setNonce(n => n + 1); setRetirada(false); setDevolucao(false);
  }
  async function confirmed(raw: Parameters<typeof validarConfirmacao145>[0], intention: Intencao145, ticket: typeof escopo.ticket) {
    const copia = await validarConfirmacao145(raw, intention);
    if (!vigente(ticket)) return;
    release(); setOpen(false);
    navigate(`/emprestimos/excluidos/${copia.id}`);
  }
  async function excluir() {
    if (!vigente() || lock.current || pendingRef.current || !quote || !retirada || !devolucao || !journalReady?.ok) return;
    const ticket = escopo.ticket; const selectedQuote = quote; const selectedReason = reason;
    lock.current = true; setBusy(ticket.epoch); say('');
    let dispatched = false;
    try {
      const input = executarInput145.parse({ ...escopo.scope, requestId: crypto.randomUUID(), request: { contratoId: props.contratoId,
        estadoHash: selectedQuote.estadoHash, referencia: selectedQuote.referencia, motivo: selectedReason,
        destinoSaldo: 'retirada_operacional', reconheceRetirada: true, reconheceSemDevolucao: true } });
      await escopo.conferir(ticket); if (!vigente(ticket)) return;
      preserve(input); if (!vigente(ticket)) return;
      dispatched = true;
      const raw = await escopo.ler(() => execute.mutateAsync(input), ticket);
      if (!vigente(ticket)) return;
      await confirmed(confirmacao145.parse(raw), input, ticket);
    } catch {
      if (vigente(ticket)) say(dispatched || pendingRef.current ? 'Ainda não há confirmação do resultado. Confira a intenção preservada antes de qualquer nova exclusão.' : 'Não foi possível confirmar a exclusão. Confira o motivo e atualize a prévia.');
    } finally { lock.current = false; if (vigente(ticket)) setBusy(null); }
  }
  async function conferir() {
    const input = pendingRef.current;
    if (!vigente() || lock.current || !input) return;
    const ticket = escopo.ticket; lock.current = true; setBusy(ticket.epoch); say('');
    try {
      await escopo.conferir(ticket); if (!vigente(ticket)) return;
      const raw = recuperacao145.parse(await escopo.ler(() => check.mutateAsync(input), ticket));
      if (!vigente(ticket)) return;
      if (raw.ownerId !== input.ownerId || raw.generation !== input.generation || raw.requestId !== input.requestId ||
          canonical145(raw.request) !== canonical145(input.request) || raw.payloadHash !== await shaExcl145(canonical145(input.request))) throw Error('Conferência divergente.');
      if (!vigente(ticket)) return;
      if (raw.status === 'confirmada') await confirmed(raw, input, ticket);
      else { release(); say('A não execução foi confirmada. O pedido anterior foi encerrado. Confira uma nova prévia antes de decidir.'); }
    } catch { if (vigente(ticket)) say('Não foi possível conferir o resultado. A intenção permanece preservada; nenhum novo pedido foi criado.'); }
    finally { lock.current = false; if (vigente(ticket)) setBusy(null); }
  }
  function show() { if (vigente() && !lock.current) { setOpen(true); setMessage(null); } }
  return <section className="rounded-xl border border-border bg-card p-4 text-card-foreground">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Excluir empréstimo</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Retire o contrato da operação e preserve a cópia do contrato, das parcelas e dos pagamentos.</p></div><Button variant="outline" disabled={!ready || busy} onClick={show}>{pending ? 'Conferir exclusão' : 'Excluir da operação'}</Button></div>
    <Dialog open={open && ready} onOpenChange={value => { if (!lock.current) setOpen(value); }}><DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto [&_button]:min-h-11 [&_button]:min-w-11 [&_[data-slot=dialog-close]]:inline-flex [&_[data-slot=dialog-close]]:items-center [&_[data-slot=dialog-close]]:justify-center"><DialogHeader className="pr-10"><DialogTitle>{pending ? 'Conferir exclusão' : `Excluir contrato #${props.contratoId}`}</DialogTitle><DialogDescription>Esta ação retira o contrato e seus valores dos recortes operacionais. A cópia histórica permanece disponível na central de excluídos.</DialogDescription></DialogHeader>
      {journalReady?.key === key && !journalReady.ok ? <p role="alert">Não foi possível recuperar a intenção desta sessão. Nenhuma nova exclusão será enviada.</p> : pending ? <div className="space-y-3"><p>A confirmação anterior precisa ser conferida no banco. Isso não repete a exclusão.</p><p className="break-all text-xs text-muted-foreground">Pedido {pending.requestId}</p><Button disabled={busy} onClick={() => void conferir()}>{busy ? 'Conferindo…' : 'Conferir resultado'}</Button></div> : query.isError ? <div className="space-y-3"><p role="alert">Não foi possível obter a prévia deste contrato. Nenhuma exclusão foi confirmada.</p><Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>Atualizar prévia</Button></div> : !quote ? <p role="status">Carregando o impacto da exclusão…</p> : <div className="space-y-4">
        <p className="font-medium">{quote.snapshot.cliente.nome} · Contrato #{quote.contratoId}</p>
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/40 p-4 text-sm">{[['Capital original', moedaExcl145(quote.impacto.capitalOriginal)], ['Obrigação retirada', moedaExcl145(quote.impacto.saldoObrigacaoRetirado)], ['Entradas retiradas do Caixa operacional', moedaExcl145(quote.impacto.entradasRetiradas)], ['Saídas retiradas do Caixa operacional', moedaExcl145(quote.impacto.saidasRetiradas)], ['Pagamentos preservados', String(quote.impacto.quantidadePagamentos)], ['Efeito líquido retirado', moedaExcl145(quote.impacto.liquidoRetirado)]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl>
        <label className="block space-y-1 text-sm">Motivo da exclusão<textarea value={reason} minLength={3} maxLength={500} disabled={busy} onChange={e => setReason(e.target.value)} className="min-h-24 w-full rounded-lg border border-border bg-background p-3 text-foreground" placeholder="Informe o motivo para o histórico" /></label>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={retirada} disabled={busy} onChange={e => setRetirada(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" /><span>Confirmo a retirada do contrato, do saldo a cobrar e dos valores vinculados do Caixa e dos relatórios operacionais.</span></label>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={devolucao} disabled={busy} onChange={e => setDevolucao(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" /><span>Entendo que o histórico fica preservado, que a exclusão não faz devolução bancária e que não há restauração nesta ação.</span></label>
        <div className="flex flex-wrap gap-2"><Button variant="destructive" disabled={busy || !retirada || !devolucao || reason.trim().length < 3} onClick={() => void excluir()}>{busy ? 'Confirmando…' : 'Confirmar exclusão'}</Button><Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button></div>
      </div>}
      {message?.epoch === escopo.epoch && message.text && <p role="alert" className="text-sm">{message.text}</p>}
    </DialogContent></Dialog>
  </section>;
}
