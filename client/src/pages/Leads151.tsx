import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useRoute } from 'wouter';
import { ArrowRight, CalendarClock, GripVertical, MoreHorizontal, Plus, RefreshCw, Search, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { filtros151, comando151, dados151, type Registro151, type Comando151 } from '@shared/leads151';
import type { ResultadoBridge152 } from '@shared/leadsBridge152';
import { useLeads151, type LeadsController151, type SourceView152 } from '@/components/leads151/useLeads151';
import { LeadFields151, Escolha151, EscolhaEtapa151 } from '@/components/leads151/LeadFields151';
import { Conversion151 } from '@/components/leads151/Conversion151';
import { useDetailSession151 } from '@/components/leads151/useDetailSession151';
import { contatoMascarado151, dadosDraft151, draft151, etapas151, filtrosIniciais151, formatarInstante151, nomeEstado151, nomeEtapa151,
  identificacaoFonteUI152, bridgeResultado152,
  type Draft151, type Etapa151, type FiltrosUI151,
} from '@/lib/leads151';

type Mode151 = 'detalhe' | 'editar' | 'mover' | 'nota' | 'perder' | 'reabrir' | 'duplicar' | 'converter';
type Modal151 = { id: string | null; mode: Mode151 | 'criar' };
type ActionDraft151 = { stage: Etapa151; text: string; reason: string; type: 'lead' | 'cliente'; target: string; search: string };
const motivos151 = [{ value: 'desistencia', label: 'Desistência' }, { value: 'sem_retorno', label: 'Sem retorno' }, { value: 'sem_interesse', label: 'Sem interesse' }, { value: 'nao_elegivel', label: 'Não elegível' }, { value: 'outro', label: 'Outro' }];

/** DashboardLayout e barreira131 são fornecidos pelo wrapper de rotas do pai. */
export default function Leads151({ controller, detailActions153, detailEscape153, detailRead153 }: { controller?: LeadsController151; detailActions153?: (lead: Registro151) => ReactNode; detailEscape153?: () => boolean; detailRead153?: (id: string) => boolean } = {}) {
  // Compatível com wrappers/SSR antigos; na rota real a posse fica acima do layout.
  return controller ? <LeadsWorkspace151 key={controller.token.nonce} controller={controller} detailActions153={detailActions153} detailEscape153={detailEscape153} detailRead153={detailRead153} /> : <StandaloneLeads151 />;
}
function StandaloneLeads151() {
  const controller = useLeads151();
  return <LeadsWorkspace151 key={controller.token.nonce} controller={controller} />;
}
export function LeadsMask151({ onRetry, disabled = false }: { onRetry: () => void; disabled?: boolean }) {
  return <section className="rounded-xl border bg-card p-5 space-y-3" aria-label="Conferência da sessão"><h1 className="text-2xl font-semibold">Leads</h1><p role="status">Confirmando empresa, sessão e geração da base. Dados e ações ficam ocultos até a autorização ser confirmada.</p><Button type="button" variant="outline" disabled={disabled} onClick={onRetry}>Conferir sessão</Button></section>;
}
function LeadsWorkspace151({ controller: c, detailActions153, detailEscape153, detailRead153 }: { controller: LeadsController151; detailActions153?: (lead: Registro151) => ReactNode; detailEscape153?: () => boolean; detailRead153?: (id: string) => boolean }) {
  const [location, navigate] = useLocation();
  const [, params] = useRoute('/leads/:id');
  const [modal, setModal] = useState<Modal151 | null>(null);
  const [tab, setTab] = useState<Etapa151>('novo');
  const [drag, setDrag] = useState<Registro151 | null>(null);
  const [over, setOver] = useState<Etapa151 | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [focusId, setFocusId] = useState<string | null>(null);
  // RAM belongs to this keyed owner/session/generation workspace, never storage.
  const draftMemory = useRef(new Map<string, Draft151>());
  const actionMemory = useRef(new Map<string, ActionDraft151>());
  const live = useRef(c); live.current = c;
  const identity = useRef(c.token); identity.current = c.token;
  const routeId = params?.id && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(params.id) ? params.id : null;
  useDetailSession151(c, routeId, modal?.id ?? null, id => setModal(current => current?.id === id ? current : { id, mode: 'detalhe' }));
  useEffect(() => {
    if (!routeId && location === '/leads' && modal?.id) { c.closeDetail(); setModal(null); }
  }, [routeId, location]);
  useEffect(() => {
    if (!focusId || !c.fresh || c.view.reading) return;
    const node = document.getElementById(`lead151-${focusId}`);
    if (node) { node.focus({ preventScroll: true }); setFocusId(null); }
  }, [focusId, c.fresh, c.view.board, c.view.closed, c.view.reading]);
  useEffect(() => {
    if (!c.fresh) { setDrag(null); setOver(null); setAnnouncement(''); draftMemory.current.clear(); actionMemory.current.clear(); setModal(null); }
  }, [c.fresh]);
  const all = c.view.board ? etapas151.flatMap(e => c.view.board![e.id].items) : c.view.closed?.items ?? [];
  function open(id: string, mode: Mode151 = 'detalhe') {
    if (c.locked) return;
    const row = all.find(x => x.id === id);
    if (row?.estado === 'aberto') setTab(row.etapa);
    setModal({ id, mode }); setDrag(null); void c.openDetail(id);
    if (mode === 'detalhe') navigate(`/leads/${id}`);
  }
  function close() {
    if (live.current.hasPending()) return;
    if (modal?.id) setFocusId(modal.id);
    c.closeDetail(); setModal(null);
    if (location !== '/leads') navigate('/leads');
  }
  async function move(r: Registro151, target: Etapa151) {
    if (live.current.locked || r.etapa === target || r.estado !== 'aberto') return;
    const captured = identity.current, epoch = c.epoch;
    setDrag(null); setOver(null);
    setAnnouncement(`Movendo ${r.nome} de ${nomeEtapa151(r.etapa)} para ${nomeEtapa151(target)}. Aguarde confirmação.`);
    const result = await c.execute({ acao: 'mover', id: r.id, versaoEsperada: r.versao, etapa: target });
    if (identity.current !== captured || live.current.epoch !== epoch || !live.current.fresh) return;
    setAnnouncement(result ? `${r.nome}: etapa ${nomeEtapa151(target)} confirmada.` : 'Movimento não confirmado. O cartão não foi movido localmente. Confira o resultado do pedido.');
    if (result) { setTab(target); setFocusId(r.id); }
  }
  function cancelDrag() { setDrag(null); setOver(null); setAnnouncement('Movimentação cancelada. Nenhuma alteração enviada.'); }
  if (!c.fresh) return <LeadsMask151 onRetry={() => void c.confirmSession()} disabled={c.busy} />;
  const counts = c.view.board?.novo.counts ?? c.view.closed?.counts;
  return <main className="min-w-0 space-y-5 [&_button]:min-h-11 [&_input]:min-h-11" aria-labelledby="leads151-title" onKeyDown={e => { if (e.key === 'Escape' && drag) { e.preventDefault(); cancelDrag(); } }}>
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 id="leads151-title" className="cp-page143-title font-display text-3xl">Leads</h1><p className="mt-1 text-sm text-muted-foreground">Da primeira conversa à ficha do cliente, sem abrir dívida.</p></div><div className="flex flex-wrap gap-2">{c.busy || c.pending ? <Button type="button" variant="outline" disabled>Autocadastro</Button> : <Button type="button" variant="outline" asChild><Link href="/leads/autocadastro">Autocadastro</Link></Button>}<Button type="button" variant="outline" disabled={c.locked} onClick={() => c.changeClosed(!c.closed)}>{c.closed ? 'Voltar ao quadro' : `Encerrados${counts ? ` (${counts.encerrados})` : ''}`}</Button><Button type="button" disabled={c.locked || !c.view.board && !c.view.closed} onClick={() => setModal({ id: null, mode: 'criar' })}><Plus className="size-4" />Novo lead</Button></div></header>
    <Filter151 controller={c} />
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Contagens de todo o filtro · 25 por página · datas de Brasília</p><Button type="button" variant="ghost" disabled={c.busy || c.view.reading || !!c.pending} onClick={() => void c.refresh()}><RefreshCw className="size-4" />Atualizar quadro</Button></div>
    <div role="status" aria-live="polite" aria-atomic="true" className={announcement ? 'rounded-lg border p-3 text-sm' : 'sr-only'}>{announcement}</div>
    {c.view.error && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm">{c.view.error}</p>}
    {c.view.notice && <p role="status" className="rounded-lg border p-3 text-sm">{c.view.notice}</p>}
    {c.pending && <Pending151 controller={c} onConfirmed={r => { setModal(null); if (r.clienteId) navigate(`/clientes/${r.clienteId}`); }} />}
    {c.view.reading && <p role="status" className="text-sm text-muted-foreground">Consultando registros persistidos…</p>}
    {c.closed && c.view.closed && <section aria-label="Leads encerrados" className="space-y-3"><h2 className="text-xl font-semibold">Encerrados <Badge variant="secondary">{c.view.closed.counts.encerrados}</Badge></h2><p className="text-sm text-muted-foreground">Perdidos podem ser reabertos. Convertidos e duplicados preservam seus vínculos e histórico.</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{c.view.closed.items.map(r => <LeadCard151 key={r.id} row={r} source={c.view.sources?.[r.id]} rereadSource={() => void c.source(r.id)} disabled={c.locked} open={open} move={move} startDrag={() => {}} cancelDrag={cancelDrag} />)}</div>{!c.view.closed.items.length && <p className="rounded-lg border p-6 text-sm text-muted-foreground">Nenhum lead encerrado neste filtro confirmado.</p>}{c.view.closed.nextCursor && <Button type="button" variant="outline" disabled={c.locked} onClick={() => void c.more(null)}>Carregar mais encerrados</Button>}</section>}
    {!c.closed && c.view.board && <Tabs value={tab} onValueChange={v => { if (!c.busy) setTab(v as Etapa151); }} className="min-w-0">
      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 lg:hidden">{etapas151.map(e => <TabsTrigger key={e.id} value={e.id} className="min-h-11 whitespace-normal" disabled={c.busy}>{e.nome} · {counts?.[e.id]}</TabsTrigger>)}</TabsList>
      <p className="text-xs text-muted-foreground">Arraste para uma coluna ou use o menu do cartão → Mover para… (Tab/Enter). Escape cancela. Mover etapa não confirma contato ou aprovação.</p>
      <div className="grid min-w-0 gap-4 lg:grid-cols-4">{etapas151.map(e => <TabsContent forceMount key={e.id} value={e.id} className="min-w-0 data-[state=inactive]:hidden lg:data-[state=inactive]:block">
        <section aria-label={`Etapa ${e.nome}`} className={`min-h-48 min-w-0 space-y-3 rounded-xl border bg-muted/30 p-3 ${over === e.id ? 'ring-2 ring-primary' : ''}`}
          onDragOver={event => { if (!drag || c.locked || drag.etapa === e.id) return; event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setOver(e.id); }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null); }}
          onDrop={event => { event.preventDefault(); if (drag && !c.locked) void move(drag, e.id); }}>
          <h2 className="flex items-center justify-between gap-2 font-semibold">{e.nome}<Badge variant="secondary">{c.view.board![e.id].counts[e.id]}</Badge></h2>
          <div className="space-y-3">{c.view.board![e.id].items.map(r => <LeadCard151 key={r.id} row={r} source={c.view.sources?.[r.id]} rereadSource={() => void c.source(r.id)} disabled={c.locked} open={open} move={move}
            startDrag={event => { if (c.locked) { event.preventDefault(); return; } setDrag(r); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', r.id); setAnnouncement(`${r.nome}, origem ${e.nome}. Solte na etapa de destino. Escape cancela. O menu Mover para oferece a mesma ação.`); }} cancelDrag={() => { setDrag(null); setOver(null); }} />)}</div>
          {!c.view.board![e.id].items.length && <p className="rounded-lg border border-dashed p-5 text-center text-sm text-muted-foreground">Nenhum lead nesta etapa e filtro.</p>}
          {c.view.board![e.id].nextCursor && <Button type="button" variant="outline" className="w-full" disabled={c.locked} onClick={() => void c.more(e.id)}>Carregar mais · {e.nome}</Button>}
        </section>
      </TabsContent>)}</div>
    </Tabs>}
    {modal && <Dialog open onOpenChange={value => { if (!value) close(); }}><DialogContent showCloseButton={!c.busy && !c.pending} className="min-w-0 grid-cols-[minmax(0,1fr)] max-h-[90dvh] overflow-y-auto sm:max-w-3xl [&>form]:min-w-0 [&_button]:h-auto [&_button]:whitespace-normal [&_button]:break-words" onEscapeKeyDown={e => { if (c.busy || c.pending || detailEscape153?.()) e.preventDefault(); }} onInteractOutside={e => { if (c.busy || c.pending) e.preventDefault(); }}><DialogHeader><DialogTitle>{modal.mode === 'criar' ? 'Novo lead' : modal.mode === 'converter' ? 'Converter lead em cliente' : modal.mode === 'detalhe' ? 'Ficha do lead' : ({ editar: 'Editar lead e próxima ação', mover: 'Mover para outra etapa', nota: 'Adicionar nota', perder: 'Marcar como perdido', reabrir: 'Reabrir lead', duplicar: 'Marcar como duplicado' } as Record<string, string>)[modal.mode]}</DialogTitle><DialogDescription>{modal.mode === 'criar' ? 'Comece apenas com o nome. O lead entra na etapa Novo.' : 'Dados e histórico da sua empresa. Nenhuma ação aqui movimenta dinheiro.'}</DialogDescription></DialogHeader>
      {c.pending && <Pending151 controller={c} onConfirmed={r => { setModal(null); if (r.clienteId) navigate(`/clientes/${r.clienteId}`); }} />}
      {c.view.notice && <p role="status" className="text-sm">{c.view.notice}</p>}{c.view.error && <p role="alert" className="text-sm">{c.view.error}</p>}
      {modal.mode === 'criar' ? <Edit151 key="new" controller={c} base={null} memory={draftMemory.current} onDone={() => { setModal(null); }} /> : !c.view.detail || c.view.detail.registro.id !== modal.id ? <div className="min-w-0 space-y-3"><p role="status">Aguardando ficha validada…</p><Button variant="outline" disabled={c.readLocked || !!modal.id && detailRead153?.(modal.id) === false} onClick={() => modal.id && void c.openDetail(modal.id)}>Reler ficha</Button></div> : <LeadDialogBody151 key={`${modal.id}-${modal.mode}-${c.view.detail.registro.versao}`} controller={c} mode={modal.mode as Mode151} all={all} draftMemory={draftMemory.current} actionMemory={actionMemory.current} detailActions153={detailActions153} onMode={mode => { if (!live.current.locked) setModal({ ...modal, mode }); }} onDone={clienteId => { if (clienteId) { setModal(null); navigate(`/clientes/${clienteId}`); } else { setModal({ id: modal.id, mode: 'detalhe' }); } }} />}
      <Button type="button" variant="outline" disabled={c.busy || !!c.pending} onClick={close}>Fechar ficha</Button>
    </DialogContent></Dialog>}
  </main>;
}

function Filter151({ controller: c }: { controller: LeadsController151 }) {
  const [value, setValue] = useState<FiltrosUI151>(c.filters);
  const [error, setError] = useState('');
  const id = useId();
  function apply() {
    const result = filtros151.safeParse(value);
    if (!result.success) { setError('Confira o período: a data inicial não pode ser posterior à final.'); return; }
    setError(''); c.changeFilters(result.data);
  }
  return <Card className="py-4"><CardContent className="px-4"><form className="space-y-3" onSubmit={e => { e.preventDefault(); apply(); }}><fieldset disabled={c.locked} className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-6"><legend className="sr-only">Filtros dos leads</legend>
    <div className="space-y-1.5 xl:col-span-2"><Label htmlFor={`${id}-busca`}>Nome, documento ou contato</Label><div className="relative"><Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><Input id={`${id}-busca`} className="pl-9" value={value.busca} maxLength={255} onChange={e => setValue({ ...value, busca: e.target.value })} /></div></div>
    <Escolha151 label="Origem" value={value.origem} disabled={c.locked} onChange={v => setValue({ ...value, origem: v as FiltrosUI151['origem'] })} options={[{ value: 'todas', label: 'Todas' }, { value: 'manual', label: 'Manual' }, { value: 'autocadastro', label: 'Autocadastro' }, { value: 'outra', label: 'Outra' }]} />
    <div className="space-y-1.5"><Label htmlFor={`${id}-inicio`}>Criado de</Label><Input id={`${id}-inicio`} type="date" value={value.inicio ?? ''} onChange={e => setValue({ ...value, inicio: e.target.value || null })} /></div>
    <div className="space-y-1.5"><Label htmlFor={`${id}-fim`}>Criado até</Label><Input id={`${id}-fim`} type="date" value={value.fim ?? ''} onChange={e => setValue({ ...value, fim: e.target.value || null })} /></div>
    <Escolha151 label="Próxima ação" value={value.proxima} disabled={c.locked} onChange={v => setValue({ ...value, proxima: v as FiltrosUI151['proxima'] })} options={[{ value: 'todas', label: 'Todas' }, { value: 'hoje', label: 'Hoje' }, { value: 'vencidas', label: 'Vencidas' }, { value: 'sem_agendamento', label: 'Sem agendamento' }]} />
  </fieldset><div className="flex flex-wrap gap-2"><Button type="submit" variant="outline" disabled={c.locked}>Aplicar filtros</Button><Button type="button" variant="ghost" disabled={c.locked} onClick={() => { setValue(filtrosIniciais151); setError(''); c.changeFilters(filtrosIniciais151); }}>Limpar filtros</Button></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</form></CardContent></Card>;
}

export function LeadCard151({ row: r, source, rereadSource, disabled, open, move, startDrag, cancelDrag }: { row: Registro151; source?: SourceView152; rereadSource?: () => void; disabled: boolean; open: (id: string, mode?: Mode151) => void; move: (r: Registro151, to: Etapa151) => void; startDrag: (e: React.DragEvent<HTMLDivElement>) => void; cancelDrag: () => void }) {
  const now = useSourceClock152();
  const publicName = !source?.error && !source?.reading ? identificacaoFonteUI152(source?.data?.fonte, now)?.nome : null;
  const name = publicName ?? r.nome;
  return <Card id={`lead151-${r.id}`} tabIndex={-1} draggable={!disabled && r.estado === 'aberto'} onDragStart={startDrag} onDragEnd={cancelDrag} className="min-w-0 gap-3 py-3 focus-visible:ring-2 focus-visible:ring-primary">
    <CardContent className="min-w-0 space-y-3 px-3"><div className="flex min-w-0 items-start gap-2"><UserRound className="mt-1 size-4 shrink-0 text-muted-foreground" /><button type="button" className="min-w-0 flex-1 break-words text-left font-medium hover:text-primary focus-visible:underline" disabled={disabled} onClick={() => open(r.id)}>{name}</button>
      <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={`Ações de ${name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onSelect={() => open(r.id)}>Abrir ficha e histórico</DropdownMenuItem>
        {r.estado === 'aberto' && <><DropdownMenuItem onSelect={() => open(r.id, 'editar')}>Editar / agendar próxima ação</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuLabel>Mover para…</DropdownMenuLabel>{etapas151.map(e => <DropdownMenuItem key={e.id} disabled={e.id === r.etapa} onSelect={() => move(r, e.id)}>{e.nome}{e.id === r.etapa ? ' (atual)' : ''}</DropdownMenuItem>)}<DropdownMenuSeparator /><DropdownMenuItem onSelect={() => open(r.id, 'nota')}>Adicionar nota</DropdownMenuItem><DropdownMenuItem onSelect={() => open(r.id, 'converter')}>Converter em cliente</DropdownMenuItem><DropdownMenuItem onSelect={() => open(r.id, 'perder')}>Marcar perdido</DropdownMenuItem><DropdownMenuItem onSelect={() => open(r.id, 'duplicar')}>Marcar duplicado</DropdownMenuItem></>}
        {r.estado === 'perdido' && <DropdownMenuItem onSelect={() => open(r.id, 'reabrir')}>Reabrir com justificativa</DropdownMenuItem>}
        {r.estado === 'convertido' && r.clienteId && <DropdownMenuItem asChild><Link href={`/clientes/${r.clienteId}`}>Abrir cliente</Link></DropdownMenuItem>}
      </DropdownMenuContent></DropdownMenu>
    </div><p className="break-words text-sm text-muted-foreground">{contatoMascarado151(r)}</p><div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{r.origem === 'autocadastro' ? 'Autocadastro' : r.origem === 'manual' ? 'Manual' : r.origemDescricao || 'Outra origem'}</Badge>{r.estado !== 'aberto' && <Badge variant="outline">{nomeEstado151(r.estado)}</Badge>}</div>
      {r.origem === 'autocadastro' && <SourceSummary152 source={source} now={now} disabled={disabled} onRetry={rereadSource} />}
      <p className="text-xs text-muted-foreground">Na etapa desde {formatarInstante151(r.entradaEtapa)}</p><div className="rounded-lg bg-muted/60 p-2 text-xs"><p className="flex items-center gap-1.5"><CalendarClock className="size-3.5" />{formatarInstante151(r.proximaEm)}</p>{r.proximaDescricao && <p className="mt-1 break-words">{r.proximaDescricao}</p>}</div>
      {r.estado === 'aberto' && <p className="flex items-center gap-1 text-xs text-muted-foreground"><GripVertical className="size-3" aria-hidden="true" />Arrastar ou menu → Mover para…</p>}
    </CardContent>
  </Card>;
}
export function Pending151({ controller: c, onConfirmed }: { controller: LeadsController151; onConfirmed: (r: { clienteId: number | null }) => void }) {
  if (!c.pending) return null;
  function done(r: ResultadoBridge152 | null) {
    if (!r) return;
    if (!bridgeResultado152(r)) onConfirmed(r.registro);
    else if (r.request.acao === 'converter' && ['aplicado', 'convergente'].includes(r.desfecho)) onConfirmed({ clienteId: r.clienteId });
  }
  return <section aria-label="Pedido aguardando confirmação" className="min-w-0 rounded-lg border-2 p-3 space-y-2"><h2 className="font-semibold">Pedido preservado</h2><p className="text-sm break-words">{c.pending.request.acao} · UUID <code className="break-all">{c.pending.requestId}</code></p><p className="text-xs text-muted-foreground">Intenção e campos ficam apenas na memória desta página. Não feche enquanto houver dúvida; consulte antes de reenviar.</p>{c.refusalMessage && <p role="alert" className="text-sm">{c.refusalMessage}</p>}<div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={c.busy} onClick={async () => done(await c.check())}>Conferir resultado</Button><Button type="button" variant="outline" disabled={c.busy || !c.checked || !!c.refusal} onClick={async () => done(await c.execute(undefined, true))}>Reenviar mesmo pedido</Button>{c.refusal && <Button type="button" variant="outline" disabled={c.busy || !c.checked} onClick={() => void c.releaseRefusal()}>Reler após recusa e reconfirmar</Button>}</div></section>;
}
function Edit151({ controller: c, base, memory, onDone }: { controller: LeadsController151; base: Registro151 | null; memory: Map<string, Draft151>; onDone: () => void }) {
  const key = base ? `${base.id}:${base.versao}` : 'new';
  const [draft, setDraft] = useState<Draft151>(() => memory.get(key) ?? draft151(base));
  const [error, setError] = useState('');
  async function save() {
    try {
      const dados = dadosDraft151(draft);
      const command: Comando151 = base ? { acao: 'editar', id: base.id, versaoEsperada: base.versao, dados } : { acao: 'criar', id: globalThis.crypto.randomUUID(), dados: dados151.parse(dados) };
      const r = await c.execute(command); if (r) { memory.delete(key); onDone(); }
    } catch { setError('Confira nome, CPF/CNPJ, telefone e e-mail quando informados. Para agendar, preencha descrição e data juntas.'); }
  }
  return <form className="min-w-0 w-full max-w-full space-y-4" onSubmit={e => { e.preventDefault(); if (!c.locked) void save(); }}><LeadFields151 value={draft} disabled={c.locked} onChange={value => { memory.set(key, value); setDraft(value); }} />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" disabled={c.locked}>{base ? 'Salvar alterações' : 'Criar lead'}</Button></form>;
}
function LeadDialogBody151({ controller: c, mode, all, draftMemory, actionMemory, detailActions153, onMode, onDone }: { controller: LeadsController151; mode: Mode151; all: Registro151[]; draftMemory: Map<string, Draft151>; actionMemory: Map<string, ActionDraft151>; detailActions153?: (lead: Registro151) => ReactNode; onMode: (mode: Mode151) => void; onDone: (clienteId: number | null) => void }) {
  const r = c.view.detail!.registro;
  if (mode === 'editar' && r.estado === 'aberto') return <Edit151 controller={c} base={r} memory={draftMemory} onDone={() => onDone(null)} />;
  if (mode === 'converter' && r.estado === 'aberto') return <Conversion151 lead={r} controller={c} onDone={onDone} />;
  if (mode !== 'detalhe') return <Action151 controller={c} row={r} mode={mode} all={all} memory={actionMemory} onDone={() => onDone(null)} />;
  return <div className="min-w-0 space-y-5"><div className="space-y-2"><h2 className="break-words text-xl font-semibold">{r.nome}</h2><div className="flex flex-wrap gap-2"><Badge>{nomeEtapa151(r.etapa)}</Badge><Badge variant="outline">{nomeEstado151(r.estado)}</Badge><span className="text-xs text-muted-foreground">Versão {r.versao}</span></div></div>
    <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">{[['Documento', r.documento], ['WhatsApp de contato', r.whatsapp], ['E-mail', r.email], ['Origem', r.origem === 'autocadastro' ? 'Autocadastro' : r.origem === 'manual' ? 'Manual' : r.origemDescricao || 'Outra'], ['Criado em', formatarInstante151(r.createdAt)], ['Atualizado em', formatarInstante151(r.updatedAt)]].map(([key, value]) => <div className="min-w-0" key={key}><dt className="text-muted-foreground">{key}</dt><dd className="break-words">{value || 'Não informado'}</dd></div>)}</dl>
    {r.origem === 'autocadastro' && <SourceDetails152 controller={c} lead={r} />}
    <section className="space-y-1 rounded-lg border p-3"><h3 className="font-medium">Próxima ação</h3><p className="text-sm">{formatarInstante151(r.proximaEm)}</p><p className="whitespace-pre-wrap break-words text-sm">{r.proximaDescricao || 'Nenhuma ação agendada.'}</p></section>
    {r.observacao && <section className="space-y-1"><h3 className="font-medium">Observação</h3><p className="whitespace-pre-wrap break-words text-sm">{r.observacao}</p></section>}
    {r.justificativa && <p className="break-words text-sm">Justificativa: {r.justificativa}</p>}{r.motivo && <p className="text-sm">Motivo: {motivos151.find(m => m.value === r.motivo)?.label}</p>}
    {r.tipoAlvo && r.alvoId && <p className="break-all text-sm">Duplicado de {r.tipoAlvo === 'lead' ? <Link href={`/leads/${r.alvoId}`} className="text-primary underline">outro lead</Link> : <Link href={`/clientes/${r.alvoId}`} className="text-primary underline">cliente vinculado</Link>}</p>}
    <div className="flex flex-wrap gap-2">{r.estado === 'aberto' && <>{([['editar', 'Editar / próxima ação'], ['mover', 'Mover etapa'], ['nota', 'Adicionar nota'], ['converter', 'Converter em cliente'], ['perder', 'Marcar perdido'], ['duplicar', 'Marcar duplicado']] as const).map(([m, text]) => <Button type="button" variant={m === 'converter' ? 'default' : 'outline'} key={m} disabled={c.locked} onClick={() => onMode(m)}>{text}</Button>)}</>}{r.estado === 'perdido' && <Button type="button" disabled={c.locked} onClick={() => onMode('reabrir')}>Reabrir lead</Button>}{r.estado === 'convertido' && r.clienteId && <Button asChild><Link href={`/clientes/${r.clienteId}`}>Abrir cliente <ArrowRight className="size-4" /></Link></Button>}</div>
    {detailActions153?.(r)}
    <section className="space-y-3" aria-label="Histórico do lead"><h3 className="font-semibold">Histórico</h3><p className="text-xs text-muted-foreground">Eventos persistidos, mais recentes primeiro · 25 por página.</p>{!c.view.detail!.eventos.length ? <p className="text-sm">Nenhum evento nesta página confirmada.</p> : <ol className="space-y-2">{c.view.detail!.eventos.map(e => <li key={e.id} className="rounded-lg border p-3 text-sm"><p className="text-xs text-muted-foreground">{formatarInstante151(e.instante)} · versão {e.versao}</p><p className="whitespace-pre-wrap break-words">{e.descricao}</p></li>)}</ol>}{c.view.detail!.nextCursor && <Button type="button" variant="outline" disabled={c.readLocked} onClick={() => void c.openDetail(r.id, true)}>Carregar mais histórico</Button>}</section>
  </div>;
}
function Action151({ controller: c, row: r, mode, all, memory, onDone }: { controller: LeadsController151; row: Registro151; mode: Mode151; all: Registro151[]; memory: Map<string, ActionDraft151>; onDone: () => void }) {
  const key = `${r.id}:${r.versao}:${mode}`;
  const [draft, setDraft] = useState<ActionDraft151>(() => memory.get(key) ?? { stage: r.etapa, text: '', reason: 'sem_retorno', type: 'lead', target: '', search: '' });
  const { stage, text, reason, type, target, search } = draft;
  function update(patch: Partial<ActionDraft151>) { setDraft(previous => { const next = { ...previous, ...patch }; memory.set(key, next); return next; }); }
  const setStage = (stage: Etapa151) => update({ stage }), setText = (text: string) => update({ text }), setReason = (reason: string) => update({ reason });
  const setType = (type: 'lead' | 'cliente') => update({ type }), setTarget = (target: string) => update({ target }), setSearch = (search: string) => update({ search });
  const [error, setError] = useState('');
  const id = useId();
  async function save() {
    if (c.locked) return;
    let command: unknown;
    const base = { id: r.id, versaoEsperada: r.versao };
    if (mode === 'mover') command = { ...base, acao: 'mover', etapa: stage };
    if (mode === 'nota') command = { ...base, acao: 'nota', texto: text };
    if (mode === 'perder') command = { ...base, acao: 'perder', motivo: reason, justificativa: text };
    if (mode === 'reabrir') command = { ...base, acao: 'reabrir', etapa: stage, justificativa: text };
    if (mode === 'duplicar') command = { ...base, acao: 'duplicar', tipoAlvo: type, alvoId: target, justificativa: text };
    const parsed = comando151.safeParse(command);
    if (!parsed.success) { setError('Revise os campos. Nota não pode ser vazia. Reabertura, duplicidade e motivo Outro exigem justificativa de pelo menos 3 caracteres; selecione um alvo válido.'); return; }
    if (mode === 'duplicar' && type === 'cliente' && !c.view.candidates?.items.some(x => String(x.id) === target)) { setError('Consulte os clientes novamente e selecione um destino validado na busca atual.'); return; }
    const result = await c.execute(parsed.data); if (result) { memory.delete(key); onDone(); }
  }
  const allowed = mode === 'reabrir' ? r.estado === 'perdido' : r.estado === 'aberto';
  if (!allowed) return <p role="status">Esta ação não se aplica ao estado atual. Reabra a ficha para conferir as opções.</p>;
  return <form className="space-y-4" onSubmit={e => { e.preventDefault(); void save(); }}><p className="break-words font-medium">{r.nome} · {nomeEtapa151(r.etapa)} · versão {r.versao}</p>
    {(mode === 'mover' || mode === 'reabrir') && <EscolhaEtapa151 value={stage} disabled={c.locked} onChange={setStage} />}
    {mode === 'perder' && <Escolha151 label="Motivo da perda comercial" value={reason} disabled={c.locked} onChange={setReason} options={motivos151} />}
    {mode === 'duplicar' && <section className="min-w-0 space-y-3"><p className="text-sm text-muted-foreground">Não mescla cadastros ou históricos. A referência ficará preservada; esta marcação é final.</p><Escolha151 label="Duplicado de" value={type} disabled={c.readLocked || !!c.pending} onChange={v => { setType(v as 'lead' | 'cliente'); setTarget(''); if (v === 'cliente') void c.candidates(r.id, '', 0); }} options={[{ value: 'lead', label: 'Outro lead desta empresa' }, { value: 'cliente', label: 'Cliente desta empresa' }]} />
      {type === 'lead' ? <><p className="text-xs text-muted-foreground">Selecione outro lead carregado neste quadro. Para localizar outro, feche a ficha e aplique a busca do quadro.</p><Escolha151 label="Lead de referência" value={target || 'nenhum'} disabled={c.locked} onChange={v => setTarget(v === 'nenhum' ? '' : v)} options={[{ value: 'nenhum', label: 'Selecione o lead' }, ...all.filter(x => x.id !== r.id && x.estado !== 'duplicado').map(x => ({ value: x.id, label: `${x.nome} · ${nomeEtapa151(x.etapa)} · ${contatoMascarado151(x)}` }))]} /></> : <><div className="space-y-1.5"><Label htmlFor={`${id}-candidate`}>Buscar cliente</Label><Input id={`${id}-candidate`} value={search} disabled={c.readLocked} maxLength={255} onChange={e => setSearch(e.target.value)} /><Button type="button" variant="outline" disabled={c.readLocked} onClick={() => { setTarget(''); void c.candidates(r.id, search, 0); }}>Consultar clientes</Button></div>{!c.view.candidates ? <p role="status">Aguardando clientes validados…</p> : <><Escolha151 label="Cliente de referência" value={target || 'nenhum'} disabled={c.locked} onChange={v => setTarget(v === 'nenhum' ? '' : v)} options={[{ value: 'nenhum', label: 'Selecione o cliente' }, ...c.view.candidates.items.map(x => ({ value: String(x.id), label: `${x.nome} · ${x.documento || 'Sem documento'} · ${x.telefone || 'Sem contato'}` }))]} /><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={c.readLocked || c.view.candidates.offset === 0} onClick={() => { setTarget(''); void c.candidates(r.id, search, Math.max(0, c.view.candidates!.offset - 25)); }}>Anteriores</Button><Button type="button" variant="outline" disabled={c.readLocked || !c.view.candidates.hasMore} onClick={() => { setTarget(''); void c.candidates(r.id, search, c.view.candidates!.offset + 25); }}>Próximos clientes</Button></div></>}</>}
    </section>}
    {mode !== 'mover' && <div className="space-y-1.5"><Label htmlFor={`${id}-texto`}>{mode === 'nota' ? 'Nota para o histórico' : 'Justificativa'}</Label><Textarea id={`${id}-texto`} value={text} disabled={c.locked} maxLength={mode === 'nota' ? 4000 : 1000} rows={4} onChange={e => setText(e.target.value)} /></div>}
    {mode === 'mover' && <p className="text-sm">Confirmar move somente a etapa. Não altera o estado financeiro ou envia mensagem.</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" disabled={c.locked || mode === 'mover' && stage === r.etapa}>Confirmar {mode === 'nota' ? 'nota' : mode === 'reabrir' ? 'reabertura' : mode === 'duplicar' ? 'duplicidade' : mode === 'perder' ? 'perda comercial' : 'mudança de etapa'}</Button>
  </form>;
}

function useSourceClock152() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return now;
}
export function SourceSummary152({ source, now = Date.now(), disabled, onRetry }: { source?: SourceView152; now?: number; disabled: boolean; onRetry?: () => void }) {
  const f = source?.data?.fonte;
  if (source?.error) return <div className="space-y-2"><p role="alert" className="text-xs">{source.error}</p><Button type="button" variant="outline" disabled={disabled} onClick={onRetry}>Reler origem</Button></div>;
  if (source?.reading || !source?.data) return <p role="status" className="text-xs">Conferindo identificação e origem separadamente…</p>;
  if (!f) return <div className="space-y-2"><p role="alert" className="text-xs">Origem importada não confirmada. Isto não é uma fonte vazia.</p><Button type="button" variant="outline" disabled={disabled} onClick={onRetry}>Reler origem</Button></div>;
  const displayExpired = f.estadoOrigem === 'pendente' && now >= Date.parse(f.expiraEmFonte);
  return <div className="space-y-1 text-xs"><p>Prazo original: {formatarInstante151(f.expiraEmFonte)}</p><p>Estado efetivo consultado: {({ pendente: 'Pendente', aprovado: 'Aprovado', rejeitado: 'Rejeitado', expirado: 'Expirado', revogado: 'Revogado' })[f.estadoOrigem]}</p>
    {f.sincronizacaoPendente && <p className="font-medium">Sincronização da origem pendente. Estado efetivo não é evento confirmado.</p>}
    {displayExpired && <p>Prazo alcançado pelo relógio de exibição: identificação ocultada. Releia e sincronize para confirmar a origem; o relógio não cria evento.</p>}
    {f.decisaoNecessaria && <p className="font-medium">Decisão comercial necessária; o lead permanece no seu estado.</p>}
    <p>Identificação pública temporária, sem cópia para o registro privado.</p></div>;
}
export function SourceDetails152({ controller: c, lead }: { controller: LeadsController151; lead: Registro151 }) {
  const now = useSourceClock152();
  const source = c.view.sources?.[lead.id];
  const data = source?.data, f = data?.fonte;
  const publicData = !source?.error && !source?.reading ? identificacaoFonteUI152(f, now) : null;
  const [decision, setDecision] = useState<'continuar_privado' | 'revisado_sem_continuar'>('revisado_sem_continuar');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const id = useId();
  const eligible = !!f && !f.sincronizacaoPendente && ['rejeitado', 'expirado', 'revogado'].includes(f.estadoOrigem);
  async function decide() {
    if (c.locked || !eligible || !f || source?.reading || source?.error) return;
    if (reason.trim().length < 3) { setError('Informe uma justificativa de 3 a 1000 caracteres para esta decisão comercial.'); return; }
    const r = await c.execute({ acao: 'decidir_continuidade_autocadastro', id: lead.id, versaoFonteEsperada: f.versaoFonte, decisao: decision, justificativa: reason.trim() });
    if (r && bridgeResultado152(r) && ['aplicado', 'sem_alteracao'].includes(r.desfecho)) { setReason(''); setError(''); }
  }
  return <section className="min-w-0 space-y-3 rounded-lg border p-3" aria-label="Origem de autocadastro"><h3 className="font-semibold">Origem de autocadastro · leitura separada</h3>
    <SourceSummary152 source={source} now={now} disabled={c.readLocked} onRetry={() => void c.source(lead.id)} />
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={c.readLocked || !!c.pending || source?.reading} onClick={() => void c.source(lead.id)}>Reler origem e identificação</Button><Button type="button" variant="outline" disabled={c.locked || source?.reading || !!source?.error || !f} onClick={() => void c.execute({ acao: 'sincronizar_autocadastro', id: lead.id })}>Sincronizar origem</Button></div>
    {publicData && <dl className="grid gap-2 text-sm sm:grid-cols-2" aria-label="Identificação pública temporária">{[['Nome da solicitação', publicData.nome], ['Telefone original (não WhatsApp)', publicData.telefone], ['E-mail original', publicData.email]].map(([key, value]) => <div key={key} className="min-w-0"><dt className="text-muted-foreground">{key}</dt><dd className="break-words">{value ?? 'Não informado'}</dd></div>)}</dl>}
    {data?.cliente && <section className="space-y-2" aria-label="Identificação do cliente confirmado"><h4 className="font-medium">Cliente confirmado · consulta própria</h4><p className="break-words text-sm">{data.cliente.nome} · {data.cliente.documento || 'Sem documento'} · {data.cliente.telefone || 'Sem telefone'} · {data.cliente.email || 'Sem e-mail'}</p><Button variant="outline" disabled={c.busy || !!c.pending} asChild><Link href={`/clientes/${data.cliente.id}`}>Abrir cliente confirmado</Link></Button></section>}
    {f && <p className="text-xs">Fonte versão {f.versaoFonte} · criada em {formatarInstante151(f.criadoEmFonte)} · {f.decisaoContinuidade === 'continuar_privado' ? 'Continuidade privada registrada' : f.decisaoContinuidade === 'revisado_sem_continuar' ? 'Revisado sem continuar' : 'Sem decisão de continuidade'}</p>}
    {f && ['rejeitado', 'expirado', 'revogado'].includes(f.estadoOrigem) && <form className="space-y-3 rounded-lg border p-3" onSubmit={e => { e.preventDefault(); void decide(); }}><h4 className="font-medium">Decisão comercial explícita</h4><p className="text-sm">Sincronize a origem antes de decidir. Continuar usa apenas dados privados e não aprova a solicitação, reabre o link ou amplia seu prazo. Revisar sem continuar não fecha o lead; perda e reabertura são ações separadas.</p><Escolha151 label="Decisão de continuidade" value={decision} disabled={c.locked || !eligible} onChange={v => setDecision(v as typeof decision)} options={[{ value: 'revisado_sem_continuar', label: 'Revisado sem continuar' }, { value: 'continuar_privado', label: 'Continuar comercialmente com dados privados' }]} /><Label htmlFor={`${id}-reason`}>Justificativa privada</Label><Textarea id={`${id}-reason`} value={reason} maxLength={1000} rows={3} disabled={c.locked || !eligible} onChange={e => setReason(e.target.value)} />{error && <p role="alert" className="text-sm">{error}</p>}<Button type="submit" disabled={c.locked || !eligible || reason.trim().length < 3}>Confirmar decisão na versão {f.versaoFonte}</Button></form>}
    <section className="space-y-2" aria-label="Histórico de origem"><h4 className="font-medium">Histórico de origem · 25 por página</h4><p className="text-xs text-muted-foreground">Cursor próprio, separado do histórico comercial. Observação e instante efetivo são distintos.</p>{source?.error ? <p role="alert" className="text-sm">Histórico indisponível; releia a origem.</p> : !data ? <p role="status">Aguardando histórico confirmado…</p> : !data.eventos.length ? <p className="text-sm">Nenhuma ocorrência nesta página confirmada.</p> : <ol className="space-y-2">{data.eventos.map(e => <li key={e.id} className="rounded border p-2 text-sm"><p>{({ importado: 'Importado', aprovado: 'Aprovado', rejeitado: 'Rejeitado', expirado: 'Expirado', revogado: 'Revogado', continuidade_decidida: 'Continuidade decidida' })[e.tipo]} · versão da fonte {e.versaoFonte}</p><p className="text-xs">Observado: {formatarInstante151(e.instante)} · Efetivo: {formatarInstante151(e.efetivoEm)}</p>{e.decisaoNecessaria && <p className="text-xs">Exigia decisão comercial neste registro.</p>}</li>)}</ol>}{data?.nextCursor && <Button type="button" variant="outline" disabled={c.readLocked || !!c.pending || source?.reading} onClick={() => void c.source(lead.id, true)}>Carregar mais histórico de origem</Button>}</section>
  </section>;
}
