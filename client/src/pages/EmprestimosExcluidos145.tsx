import { useEffect, useRef, useState } from 'react';
import { hashKey } from '@tanstack/react-query';
import { Link, useParams } from 'wouter';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { useEscopoPrivado145 } from '@/lib/useEscopoPrivado145';
import { dataExcl145, moedaExcl145, validarCopia145 } from '@/lib/excluidos145';
import { ExclusaoDetalhe145 } from '@/components/ExclusaoDetalhe145';
import { lista145, listarInput145, detalhe145, uuid145, type Exclusao145 } from '../../../shared/emprestimosExcluidos145';
import type { z } from 'zod';

type Cursor145 = z.infer<typeof listarInput145>['cursor'];
type Filtros145 = { busca: string; inicio: string | null; fim: string | null; autorId: number | null; motivo: string };
const vazios145: Filtros145 = { busca: '', inicio: null, fim: null, autorId: null, motivo: '' };
const field145 = 'min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground';
const pronta145 = (q: { isSuccess: boolean; isFetching: boolean; isPending: boolean; isError: boolean; fetchStatus: string }) => q.isSuccess && !q.isFetching && !q.isPending && !q.isError && q.fetchStatus !== 'paused';

export default function EmprestimosExcluidos145() {
  const params = useParams<{ exclusaoId: string }>();
  const selected = params.exclusaoId ?? '';
  const escopo = useEscopoPrivado145(`central:${selected}`);
  return <CentralExcluidos145 key={escopo.ownerKey} escopo={escopo} selected={selected} />;
}

function CentralExcluidos145({ escopo, selected }: { escopo: ReturnType<typeof useEscopoPrivado145>; selected: string }) {
  const selectedValid = uuid145.safeParse(selected).success;
  const [form, setForm] = useState<Filtros145>(vazios145);
  const [applied, setApplied] = useState<Filtros145>(vazios145);
  const [message, setMessage] = useState('');
  const [pagination, setPagination] = useState<{ key: string; cursor: Cursor145; corte: string | null; previous: Cursor145[] }>({ key: '', cursor: null, corte: null, previous: [] });
  const key = hashKey([escopo.ownerKey, applied]);
  const page = pagination.key === key ? pagination : { key, cursor: null, corte: null, previous: [] };
  const input = { ...escopo.scope, ...applied, limite: 25, cursor: page.cursor, corte: page.corte };
  const list = trpc.emprestimosExcluidos145.listar.useQuery(input, {
    enabled: escopo.ready && !selected, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false, trpc: { abortOnUnmount: true },
    queryKeyHashFn: q => hashKey(['central-exclusoes145', escopo.epoch, key, q]),
  });
  const detail = trpc.emprestimosExcluidos145.detalhe.useQuery({ ...escopo.scope, exclusaoId: selected }, {
    enabled: escopo.ready && selectedValid, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false, trpc: { abortOnUnmount: true },
    queryKeyHashFn: q => hashKey(['copia-exclusoes145', escopo.epoch, selected, q]),
  });
  const parsedList = lista145.safeParse(list.data);
  const listReady = escopo.ready && !selected && pronta145(list) && parsedList.success &&
    parsedList.data.ownerId === escopo.scope.ownerId && parsedList.data.generation === escopo.scope.generation;
  const result = listReady && parsedList.success ? parsedList.data : null;
  const [copyState, setCopy] = useState<{ epoch: number; id: string; value: Exclusao145 | null; error: boolean } | null>(null);
  const live = useRef({ epoch: escopo.epoch, selected, detailFresh: false });
  const detailFresh = escopo.ready && selectedValid && pronta145(detail);
  live.current = { epoch: escopo.epoch, selected, detailFresh };
  useEffect(() => {
    if (!detailFresh) return;
    const ticket = escopo.ticket; let alive = true;
    void (async () => {
      try {
        const envelope = detalhe145.parse(detail.data);
        if (envelope.ownerId !== escopo.scope.ownerId || envelope.generation !== escopo.scope.generation) throw Error('Escopo divergente.');
        const value = await validarCopia145(envelope.exclusao, escopo.scope.ownerId, escopo.scope.generation, selected);
        if (alive && escopo.vigente(ticket) && live.current.detailFresh && live.current.selected === selected) setCopy({ epoch: ticket.epoch, id: selected, value, error: false });
      } catch { if (alive && escopo.vigente(ticket)) setCopy({ epoch: ticket.epoch, id: selected, value: null, error: true }); }
    })();
    return () => { alive = false; };
  }, [detailFresh, detail.data, selected, escopo.epoch]);
  const copy = detailFresh && copyState?.epoch === escopo.epoch && copyState.id === selected ? copyState.value : null;
  const errorCopy = detailFresh && copyState?.epoch === escopo.epoch && copyState.id === selected && copyState.error;
  const [busyPrint, setBusyPrint] = useState(false);
  const printLock = useRef(false);
  async function imprimirCopia() {
    if (!copy || !escopo.vigente() || printLock.current) return;
    const ticket = escopo.ticket; const id = copy.id;
    printLock.current = true; setBusyPrint(true); setMessage('');
    try {
      await escopo.conferir(ticket);
      const raw = await escopo.ler(signal => escopo.utils.client.emprestimosExcluidos145.detalhe.query({ ...escopo.scope, exclusaoId: id }, { signal }), ticket);
      const envelope = detalhe145.parse(raw);
      const confirmed = await validarCopia145(envelope.exclusao, escopo.scope.ownerId, escopo.scope.generation, id);
      if (!escopo.vigente(ticket)) return;
      const { imprimirExclusao145 } = await import('@/components/ExclusaoDetalhe145');
      if (!escopo.vigente(ticket)) return;
      await imprimirExclusao145(confirmed, () => escopo.vigente(ticket) && live.current.selected === id && live.current.detailFresh);
    } catch { if (escopo.vigente(ticket)) setMessage('Não foi possível confirmar a cópia para impressão. Atualize a consulta.'); }
    finally { printLock.current = false; if (escopo.vigente(ticket)) setBusyPrint(false); }
  }
  function aplicar() {
    if (!escopo.vigente()) return;
    const parsed = listarInput145.safeParse({ ...escopo.scope, ...form, limite: 25, cursor: null, corte: null });
    if (!parsed.success) { setMessage('Confira o período e os filtros informados. A data inicial não pode ser posterior à final.'); return; }
    setMessage(''); setApplied({ ...form }); setPagination({ key: '', cursor: null, corte: null, previous: [] });
  }
  function reset() { setForm(vazios145); setApplied(vazios145); setPagination({ key: '', cursor: null, corte: null, previous: [] }); setMessage(''); }
  function next() { if (result?.nextCursor && escopo.vigente()) setPagination({ key, cursor: result.nextCursor, corte: result.corte, previous: [...page.previous, page.cursor] }); }
  function previous() { if (page.previous.length && escopo.vigente()) setPagination({ key, cursor: page.previous[page.previous.length - 1], corte: page.corte, previous: page.previous.slice(0, -1) }); }
  const retry = () => { if (escopo.vigente()) void (selected ? detail.refetch() : list.refetch()); };
  return <main className="mx-auto w-full max-w-7xl space-y-6 pb-8">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-muted-foreground">Empréstimos</p><h1 className="text-2xl font-bold tracking-tight">Empréstimos excluídos</h1><p className="mt-1 max-w-2xl text-sm text-muted-foreground">Consulte a cópia dos contratos e dos pagamentos retirados da operação.</p></div><Link href={selected ? '/emprestimos/excluidos' : '/emprestimos'} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground">{selected ? 'Voltar à central' : 'Voltar aos empréstimos'}</Link></header>
    {!escopo.ready ? <section role={escopo.erro ? 'alert' : 'status'} className="rounded-xl border border-border bg-card p-5">{escopo.erro ? 'Não foi possível confirmar sua sessão. Atualize a página para continuar.' : 'Carregando sua conta…'}</section> : selected ? <>
      {!selectedValid ? <p role="alert">Identificação de cópia inválida.</p> : detail.isError || errorCopy ? <section role="alert" className="rounded-xl border border-border p-5"><p>Não foi possível confirmar esta cópia para sua conta.</p><Button variant="outline" className="mt-3" onClick={retry}>Tentar novamente</Button></section> : !copy ? <p role="status">Carregando a cópia preservada…</p> : <>
        <div className="flex justify-end"><Button disabled={busyPrint} onClick={() => void imprimirCopia()}>{busyPrint ? 'Preparando impressão…' : 'Baixar PDF'}</Button></div>
        <ExclusaoDetalhe145 exclusao={copy} vigente={() => escopo.vigente() && live.current.selected === copy.id && live.current.detailFresh} />
      </>}
    </> : <>
      <form className="grid items-end gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground sm:grid-cols-2 lg:grid-cols-3" onSubmit={e => { e.preventDefault(); aplicar(); }}>
        <label className="space-y-1 text-sm">Cliente, CPF ou contrato<input type="search" maxLength={200} className={field145} value={form.busca} onChange={e => setForm({ ...form, busca: e.target.value })} placeholder="Nome, documento ou número" /></label>
        <label className="space-y-1 text-sm">Exclusão de<input type="date" min="0001-01-01" max="9999-12-31" className={field145} value={form.inicio ?? ''} onChange={e => setForm({ ...form, inicio: e.target.value || null })} /></label>
        <label className="space-y-1 text-sm">Exclusão até<input type="date" min="0001-01-01" max="9999-12-31" className={field145} value={form.fim ?? ''} onChange={e => setForm({ ...form, fim: e.target.value || null })} /></label>
        <label className="space-y-1 text-sm">Autor<select className={field145} value={form.autorId ?? 'todos'} onChange={e => setForm({ ...form, autorId: e.target.value === 'todos' ? null : escopo.scope.ownerId })}><option value="todos">Todos da empresa</option><option value={escopo.scope.ownerId}>Titular desta conta</option></select></label>
        <label className="space-y-1 text-sm">Motivo<input type="search" className={field145} maxLength={500} value={form.motivo} onChange={e => setForm({ ...form, motivo: e.target.value })} placeholder="Buscar no motivo" /></label>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={list.isFetching}>Aplicar filtros</Button><Button type="button" variant="outline" onClick={reset}>Limpar</Button><Button type="button" variant="outline" disabled={list.isFetching} onClick={retry}>Atualizar</Button></div>
      </form>
      {list.isError || (pronta145(list) && !parsedList.success) ? <section role="alert" className="rounded-xl border border-border p-5"><p>Não foi possível carregar os empréstimos excluídos. Nenhum total foi calculado.</p><Button variant="outline" className="mt-3" onClick={retry}>Tentar novamente</Button></section> : !result ? <p role="status">Carregando os registros…</p> : <>
        <section aria-label="Totais da seleção" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Contratos excluídos', String(result.totais.contratos)], ['Capital original', moedaExcl145(result.totais.capitalOriginal)], ['Entradas retiradas da operação', moedaExcl145(result.totais.recebimentosPreservados)], ['Pagamentos preservados', String(result.totais.pagamentosPreservados)]].map(([label, value]) => <div key={label} className="rounded-xl border border-border bg-card p-4 text-card-foreground"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p></div>)}</section>
        <p className="text-xs text-muted-foreground">Totais de toda a seleção · Referência {dataExcl145(result.corte)}</p>
        {result.itens.length === 0 ? <section className="rounded-xl border border-dashed border-border p-8 text-center"><h2 className="font-semibold">Nenhum empréstimo excluído</h2><p className="mt-2 text-sm text-muted-foreground">Não há exclusões que correspondam aos filtros desta consulta.</p></section> : <section aria-label="Contratos excluídos" className="grid gap-3 lg:grid-cols-2">{result.itens.map(item => <article key={item.id} className="min-w-0 rounded-xl border border-border bg-card p-4 text-card-foreground"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">#{item.contratoId} · {item.clienteNome}</h2><span className="text-xs text-muted-foreground">{dataExcl145(item.registradoEm)}</span></div><p className="mt-1 text-xs text-muted-foreground">{item.documentoMascarado ?? 'Documento não informado'} · Situação anterior: {item.statusAnterior ?? 'Não registrada'}</p><dl className="my-3 grid grid-cols-2 gap-2 text-sm"><div><dt className="text-muted-foreground">Capital</dt><dd className="font-medium tabular-nums">{moedaExcl145(item.impacto.capitalOriginal)}</dd></div><div><dt className="text-muted-foreground">Recebimentos retirados</dt><dd className="font-medium tabular-nums">{moedaExcl145(item.impacto.entradasRetiradas)}</dd></div><div><dt className="text-muted-foreground">Início</dt><dd>{dataExcl145(item.dataInicio)}</dd></div><div><dt className="text-muted-foreground">Parcelas</dt><dd>{item.quantidadeParcelas}</dd></div></dl><p className="text-sm"><strong>Autor:</strong> {item.autorNome ?? `Titular #${item.autorId}`}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm"><strong>Motivo:</strong> {item.motivo}</p><Link href={`/emprestimos/excluidos/${item.id}`} className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground">Ver detalhes e imprimir</Link></article>)}</section>}
        <nav aria-label="Paginação dos excluídos" className="flex flex-wrap items-center justify-between gap-2"><Button variant="outline" disabled={!page.previous.length} onClick={previous}>Página anterior</Button><span className="text-sm text-muted-foreground">Página {page.previous.length + 1} · {result.totais.contratos} contratos na seleção</span><Button variant="outline" disabled={!result.nextCursor} onClick={next}>Próxima página</Button></nav>
      </>}
    </>}
    {message && <p role="alert" className="rounded-lg border border-border p-3 text-sm">{message}</p>}
  </main>;
}
