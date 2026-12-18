import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Escolha151 } from './LeadFields151';
import { exato151, propostaCliente152, identificacaoFonteUI152, bridgeResultado152, nomeReservado152, formatarInstante151 } from '@/lib/leads151';
import type { LeadsController151 } from './useLeads151';
import type { Candidatos151, Registro151 } from '@shared/leads151';

type Candidate151 = Candidatos151['items'][number];
const normal151 = (s: string | null) => s?.replace(/\D/g, '') || '';
export function Conversion151({ lead, controller: c, onDone }: { lead: Registro151; controller: LeadsController151; onDone: (clienteId: number | null) => void }) {
  const id = useId();
  const [mode, setMode] = useState<'criar' | 'vincular'>('criar');
  const [search, setSearch] = useState('');
  const [queried, setQueried] = useState('');
  const [selected, setSelected] = useState<Candidate151 | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [documentSeen, setDocumentSeen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const source = c.view.sources?.[lead.id];
  const imported = lead.origem === 'autocadastro';
  const f = source?.data?.fonte;
  const publicData = identificacaoFonteUI152(f, now);
  const sourceReady = !imported || !!f && !source?.reading && !source?.error && !f.sincronizacaoPendente;
  const validPublic = !!publicData;
  const privateContinuation = !!f && ['rejeitado', 'expirado', 'revogado'].includes(f.estadoOrigem) && f.decisaoContinuidade === 'continuar_privado';
  const established = f?.clienteCanonico122Id ?? f?.clienteContinuidadeId ?? null;
  const canConvertSource = sourceReady && (!imported || validPublic || privateContinuation || !!established);
  const proposal = propostaCliente152(lead, f, now);
  const sourceKey = exato151([lead, f?.versaoFonte, f?.estadoOrigem, f?.sincronizacaoPendente, f?.decisaoContinuidade, established, publicData, proposal]);
  const [reviewKey, setReviewKey] = useState('');
  const currentReview = reviewed && reviewKey === sourceKey;
  const candidates = c.view.candidates;
  const ready = !!candidates && candidates.offset >= 0 && c.view.candidateKey === exato151([lead.id, queried]) && search === queried;
  useEffect(() => { void c.candidates(lead.id, '', 0); }, [lead.id]);
  useEffect(() => { setReviewed(false); }, [candidates]);
  useEffect(() => { setReviewed(false); setReviewKey(''); }, [sourceKey, source?.reading, source?.error]);
  const sameDocument = candidates?.items.some(x => !!normal151(lead.documento) && normal151(x.documento) === normal151(lead.documento));
  useEffect(() => { if (ready && sameDocument) setDocumentSeen(true); }, [candidates, ready, sameDocument]);
  const selectedCurrent = !!selected && !!candidates?.items.some(x => x.id === selected.id && exato151(x) === exato151(selected));
  const creationBlocked = mode === 'criar' && (!!sameDocument || documentSeen || imported && (!proposal.nome || privateContinuation && lead.nome === nomeReservado152 || !!established));
  const blocked = c.locked || !ready || !currentReview || !canConvertSource || mode === 'vincular' && !selectedCurrent || creationBlocked;
  async function convert() {
    if (blocked || imported && validPublic && Date.now() >= Date.parse(f!.expiraEmFonte)) { setReviewed(false); return; }
    const r = await c.execute({ acao: 'converter', id: lead.id, versaoEsperada: lead.versao, modo: mode, clienteId: mode === 'vincular' ? selected!.id : null, candidatosRevisados: true });
    if (r && !bridgeResultado152(r)) onDone(r.registro.clienteId);
    else if (r && bridgeResultado152(r) && ['aplicado', 'convergente'].includes(r.desfecho)) onDone(r.clienteId);
    // Confirmed refusal is not conversion success; the controller rereads current record/source.
  }
  function lookup(offset = 0, query = search) {
    if (c.readLocked) return;
    setReviewed(false); setSelected(null); setQueried(query); void c.candidates(lead.id, query, offset);
  }
  return <div className="min-w-0 space-y-4">
    <p className="text-sm text-muted-foreground">Será criado ou vinculado somente um cliente, sem empréstimo, concessão de limite ou movimentação financeira. Vincular não sobrescreve os dados do cliente existente.</p>
    {imported && <section className="rounded-lg border p-3 space-y-2" aria-label="Fonte para conversão"><h3 className="font-medium">Fonte separada de autocadastro</h3>{source?.error ? <p role="alert" className="text-sm">{source.error}</p> : !f || source?.reading ? <p role="status" className="text-sm">Fonte não confirmada. Não é possível revisar uma fonte vazia ou em erro.</p> : <><p className="text-sm">Estado efetivo: {f.estadoOrigem} · prazo original {formatarInstante151(f.expiraEmFonte)} · versão {f.versaoFonte}</p>{f.sincronizacaoPendente && <p role="alert" className="text-sm">Sincronize a origem antes de confirmar. Esta leitura não certifica um evento.</p>}{!validPublic && f.estadoOrigem === 'pendente' && <p role="alert" className="text-sm">Identificação ocultada pelo prazo. Releia e sincronize a origem antes de uma decisão comercial.</p>}{!canConvertSource && <p role="alert" className="text-sm">A fonte exige decisão comercial explícita. Volte à ficha, sincronize e registre continuar com dados privados ou revisado sem continuar. Isso não aprova nem encerra o lead.</p>}{established && <p className="text-sm">Há cliente estabelecido #{established}. Selecione explicitamente o mesmo cliente nos candidatos. Outro destino será conflito, sem troca ou sobrescrita.</p>}</>}<Button type="button" variant="outline" disabled={c.readLocked || !!c.pending} onClick={() => { setReviewed(false); void c.source(lead.id); }}>Reler fonte para reconfirmar</Button></section>}
    <Escolha151 label="Como converter" value={mode} disabled={c.locked} onChange={v => { setMode(v as 'criar' | 'vincular'); setReviewed(false); }} options={[{ value: 'criar', label: 'Criar cliente com os dados deste lead' }, { value: 'vincular', label: 'Vincular cliente existente' }]} />
    <section className="rounded-lg border p-3 space-y-3" aria-label="Candidatos da própria empresa"><h3 className="font-medium">Confira clientes já cadastrados</h3>
      <form onSubmit={e => { e.preventDefault(); lookup(); }} className="flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1 space-y-1"><Label htmlFor={`${id}-busca`}>Buscar cliente por nome, documento ou contato</Label><Input id={`${id}-busca`} value={search} maxLength={255} disabled={c.readLocked} onChange={e => { setSearch(e.target.value); setReviewed(false); }} /></div><Button type="submit" variant="outline" disabled={c.readLocked}>Consultar candidatos</Button></form>
      {!ready || !candidates ? <p role="status" className="text-sm">Consulte para confirmar os candidatos da busca atual.</p> : <>
        {sameDocument && <p role="alert" className="text-sm font-medium">Há documento igual nesta página. Selecione um cliente existente para vincular; não crie outro.</p>}
        {!candidates.items.length ? <p className="text-sm">Nenhum cliente nesta página da consulta. Nome ou contato semelhante não identifica uma pessoa por si só.</p> : <ul className="space-y-2">{candidates.items.map(x => <li key={x.id} className="rounded border p-3 text-sm space-y-1">
          <p className="font-medium break-words">{x.nome} {normal151(lead.documento) && normal151(x.documento) === normal151(lead.documento) && <Badge variant="secondary">Documento igual</Badge>}</p>
          <p className="break-words">Documento: {x.documento || 'Não informado'}</p><p className="break-words">Contato: {x.telefone || 'Não informado'} · {x.email || 'Não informado'}</p>
          <Button size="sm" type="button" variant={selected?.id === x.id ? 'default' : 'outline'} disabled={c.locked} onClick={() => { setSelected(x); setMode('vincular'); setReviewed(false); }}>{selected?.id === x.id ? 'Cliente selecionado' : 'Comparar e selecionar'}</Button>
        </li>)}</ul>}
        <div className="flex flex-wrap items-center gap-2"><Button type="button" variant="outline" disabled={c.readLocked || candidates.offset === 0} onClick={() => lookup(Math.max(0, candidates.offset - 25), queried)}>Candidatos anteriores</Button><span className="text-xs">Página {candidates.offset / 25 + 1} · até 25 clientes</span><Button type="button" variant="outline" disabled={c.readLocked || !candidates.hasMore} onClick={() => lookup(candidates.offset + 25, queried)}>Próximos candidatos</Button></div>
        {candidates.hasMore && <p className="text-xs text-muted-foreground">Existem outros candidatos. Use a busca e as próximas páginas para conferir possíveis cadastros antes de confirmar.</p>}
      </>}
    </section>
    <section className="rounded-lg border p-3 space-y-2" aria-label="Comparação somente leitura"><h3 className="font-medium">{mode === 'vincular' ? 'Comparação antes do vínculo' : 'Dados do novo cliente'}</h3>
      <div className="overflow-x-auto"><table className="w-full text-sm text-left"><caption className="text-left text-xs pb-2">{imported ? 'Valores propostos exatos: fonte elegível + dados privados. Vincular não escreve estes valores no cliente selecionado.' : 'Dados privados do lead, sem alteração do cliente existente.'}</caption><thead><tr><th scope="col" className="p-2">Campo</th><th scope="col" className="p-2">Proposto</th>{mode === 'vincular' && <th scope="col" className="p-2">Cliente selecionado</th>}</tr></thead><tbody>{[
        ['Nome', proposal.nome, selected?.nome], ['Documento privado', proposal.cpf_cnpj, selected?.documento], ...(imported ? [['Telefone original122', proposal.telefone, selected?.telefone]] : []), ['WhatsApp privado', proposal.whatsapp, null], ['E-mail (privado prevalece)', proposal.email, selected?.email], ['Observações privadas', proposal.observacoes, null],
      ].map(([label, source, target]) => <tr key={label} className="border-t"><th className="p-2 align-top font-medium">{label}</th><td className="p-2 break-words align-top">{source || 'Não informado'}</td>{mode === 'vincular' && <td className="p-2 break-words align-top">{target || 'Não informado'}</td>}</tr>)}</tbody></table></div>
      {imported && <p className="text-xs">Telefone122 não vira WhatsApp. Documento, WhatsApp e observações são somente privados. Criar usa estes campos permitidos e defaults reais: limite de crédito e limite disponível zero. Não amplia prazo ou coleta dados públicos extras.</p>}
      {mode === 'vincular' && !selected && <p className="text-sm">Selecione um candidato acima. Não é necessário digitar um ID.</p>}
      {imported && mode === 'criar' && !proposal.nome && <p role="alert" className="text-sm">“Autocadastro pendente” não é nome para criar cliente privado. Edite o nome comercial conscientemente; nunca copie automaticamente a fonte expirada.</p>}
    </section>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4" checked={currentReview} disabled={c.locked || !ready || !canConvertSource || mode === 'vincular' && !selectedCurrent || creationBlocked} onChange={e => { setReviewed(e.target.checked); setReviewKey(sourceKey); }} /><span>Revisei os candidatos e os campos acima. Confirmo {mode === 'criar' ? 'criar somente este cliente' : 'vincular ao cliente selecionado sem sobrescrever seu cadastro'}, sem movimentação financeira. Mudança ou expiração da fonte exige nova revisão.</span></label>
    <Button type="button" disabled={blocked} onClick={() => void convert()}>Confirmar conversão</Button>
  </div>;
}
