import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Escolha151 } from './LeadFields151';
import { exato151 } from '@/lib/leads151';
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
  const candidates = c.view.candidates;
  const ready = !!candidates && candidates.offset >= 0 && c.view.candidateKey === exato151([lead.id, queried]) && search === queried;
  useEffect(() => { void c.candidates(lead.id, '', 0); }, [lead.id]);
  useEffect(() => { setReviewed(false); }, [candidates]);
  const sameDocument = candidates?.items.some(x => !!normal151(lead.documento) && normal151(x.documento) === normal151(lead.documento));
  useEffect(() => { if (ready && sameDocument) setDocumentSeen(true); }, [candidates, ready, sameDocument]);
  async function convert() {
    if (c.locked || !ready || !reviewed || mode === 'vincular' && !selected || mode === 'criar' && (sameDocument || documentSeen)) return;
    const r = await c.execute({ acao: 'converter', id: lead.id, versaoEsperada: lead.versao, modo: mode, clienteId: mode === 'vincular' ? selected!.id : null, candidatosRevisados: true });
    if (r) onDone(r.registro.clienteId);
  }
  function lookup(offset = 0, query = search) {
    if (c.readLocked) return;
    setReviewed(false); setQueried(query); void c.candidates(lead.id, query, offset);
  }
  return <div className="min-w-0 space-y-4">
    <p className="text-sm text-muted-foreground">Será criado ou vinculado somente um cliente, sem empréstimo, concessão de limite ou movimentação financeira. Vincular não sobrescreve os dados do cliente existente.</p>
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
      <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr><th className="p-2">Campo</th><th className="p-2">Lead</th>{mode === 'vincular' && <th className="p-2">Cliente selecionado</th>}</tr></thead><tbody>{[
        ['Nome', lead.nome, selected?.nome], ['Documento', lead.documento, selected?.documento], ['Contato', lead.whatsapp, selected?.telefone], ['E-mail', lead.email, selected?.email],
      ].map(([label, source, target]) => <tr key={label} className="border-t"><th className="p-2 align-top font-medium">{label}</th><td className="p-2 break-words align-top">{source || 'Não informado'}</td>{mode === 'vincular' && <td className="p-2 break-words align-top">{target || 'Não informado'}</td>}</tr>)}</tbody></table></div>
      {mode === 'vincular' && !selected && <p className="text-sm">Selecione um candidato acima. Não é necessário digitar um ID.</p>}
    </section>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 size-4" checked={reviewed} disabled={c.locked || !ready || mode === 'vincular' && !selected} onChange={e => setReviewed(e.target.checked)} /><span>Revisei os candidatos e os campos acima. Confirmo {mode === 'criar' ? 'criar somente este cliente' : 'vincular ao cliente selecionado sem sobrescrever seu cadastro'}, sem movimentação financeira.</span></label>
    <Button type="button" disabled={c.locked || !ready || !reviewed || mode === 'vincular' && !selected || mode === 'criar' && (!!sameDocument || documentSeen)} onClick={() => void convert()}>Confirmar conversão</Button>
  </div>;
}
