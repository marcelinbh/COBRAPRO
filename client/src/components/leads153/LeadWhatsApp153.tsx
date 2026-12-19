import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type { Registro151 } from '@shared/leads151';
import { formatarInstante151 } from '@/lib/leads151';
import { nomeEstado153 } from './contracts153';
import type { LeadsEvolutionController153 } from './useLeadsEvolution153';

/** Only the validated detail action slot renders this view. The retained hook is
 * not mounted here (or by card/version). Destination is NEVER a browser input. */
export function LeadWhatsApp153({ lead, controller: c }: { lead: Registro151; controller: LeadsEvolutionController153 }) {
  const id = useId(), trigger = useRef<HTMLButtonElement>(null);
  const v = c.view;
  const previouslyExpanded = useRef(v.expanded);
  useEffect(() => {
    if (previouslyExpanded.current && !v.expanded && c.fresh) trigger.current?.focus();
    previouslyExpanded.current = v.expanded;
  }, [v.expanded, c.fresh]);
  if (!c.fresh) return null;
  const same = !v.input || v.input.pedido.leadId === lead.id;
  const preview = same ? v.preparo : null;
  const result = same ? v.resultado : null;
  const uncertain = v.fase === 'desconhecido' || v.fase === 'confirmando' || ['desconhecido', 'enviando'].includes(result?.estado ?? '');
  const frozen = c.busy || v.attempted || uncertain;
  const expanded = v.expanded && same;
  function dismiss() { if (c.dismiss()) trigger.current?.focus(); }
  return <section aria-label="WhatsApp do lead" className="min-w-0 space-y-3 [&_button]:min-h-11 [&_button]:whitespace-normal [&_button]:h-auto [&_button]:break-words [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-ring" onKeyDown={event => {
    if (event.key === 'Escape' && expanded) { event.preventDefault(); event.stopPropagation(); if (!c.navigationBlocked()) dismiss(); }
  }}>
    <Button ref={trigger} type="button" variant="outline" aria-expanded={expanded} aria-controls={`${id}-composer`} disabled={c.busy || !same || c.blocked() && !expanded} onClick={() => expanded ? dismiss() : c.expand(lead)}>Enviar WhatsApp</Button>
    {expanded && <div id={`${id}-composer`} className="min-w-0 space-y-4 rounded-xl border bg-card p-3 sm:p-4">
      <div className="space-y-1"><h3 className="font-semibold">Mensagem para este lead</h3><p id={`${id}-destination`} className="text-sm text-muted-foreground">Somente o WhatsApp privado atual desta ficha, conferido pelo servidor. O telefone da solicitação pública não é destino de envio.</p>
        {!c.eligible && <p role="status" className="text-sm">{!lead.whatsapp ? 'Cadastre um WhatsApp privado para enviar. O cadastro e as demais ações do lead continuam independentes.' : 'Envio indisponível nesta ficha. Confira o estado do lead e resolva a decisão e sincronização da origem, quando aplicável.'}</p>}
      </div>
      <div className="min-w-0 space-y-2"><Label htmlFor={`${id}-text`}>Texto da mensagem</Label><Textarea id={`${id}-text`} aria-describedby={`${id}-destination ${id}-count`} className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]" value={v.draft} rows={5} maxLength={4000} disabled={frozen || !c.eligible} onChange={event => c.edit(event.target.value)} />
        <p id={`${id}-count`} className="text-xs text-muted-foreground">{v.draft.length}/4000 caracteres · Escreva a mensagem. Enter apenas quebra a linha.</p>
      </div>
      {!v.input && <Button type="button" variant="outline" disabled={c.busy || !c.eligible || !v.draft.trim() || v.draft.length > 4000} onClick={() => void c.prepare()}>Conferir mensagem</Button>}
      {preview && <section aria-label="Conferência da mensagem" className="min-w-0 space-y-3 rounded-lg border p-3">
        <h4 className="font-medium">Destino conferido: <span className="[overflow-wrap:anywhere]">{preview.destinoMascarado}</span></h4>
        <p className="text-xs text-muted-foreground">Versão {preview.versaoEsperada} · Prazo {formatarInstante151(preview.expiraEm)}</p>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm" aria-label="Texto exato conferido">{v.input?.pedido.texto}</p>
        {v.invalid && <p role="status" className="text-sm">Esta conferência não autoriza envio: prazo, ficha ou autoridade mudou. Não confirme este preview.</p>}
        {preview.estado === 'recusado' && <p role="status" className="text-sm">Preparação recusada. {preview.motivo}</p>}
        {preview.estado === 'preparado' && !uncertain && !['aceito_evolution', 'entregue', 'lido', 'cancelado', 'recusado'].includes(result?.estado ?? '') && <>
          <label htmlFor={`${id}-check`} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md p-2 focus-within:ring-2 focus-within:ring-ring"><input id={`${id}-check`} type="checkbox" className="mt-1 size-5 shrink-0 accent-current" checked={v.checked} disabled={c.busy || v.invalid || !c.eligible || v.attempted && !v.retryChecked} onChange={event => c.checkbox(event.target.checked)} /><span className="text-sm">Conferi este destino e este texto e autorizo o envio desta mensagem.</span></label>
          <Button type="button" disabled={!c.canConfirm} onClick={() => void c.confirm()}>{result?.estado === 'nao_solicitado' ? 'Continuar mesmo envio não solicitado' : 'Confirmar envio desta mensagem'}</Button>
        </>}
      </section>}
      <div role="status" aria-live="polite" aria-atomic="true" className="min-w-0 space-y-2 text-sm">
        {v.fase === 'preparando' && <p>Conferindo mensagem e destino. Nenhum envio solicitado.</p>}
        {v.fase === 'confirmando' && <p>Envio em andamento. Aguarde a confirmação; não reenvie.</p>}
        {result && <p>{nomeEstado153[result.estado]}</p>}
        {uncertain && v.fase !== 'confirmando' && <p>Resultado desconhecido. Não use outra UUID para repetir esta mensagem. Confira apenas o status ou histórico.</p>}
        {v.input && <p>UUID <code className="[overflow-wrap:anywhere]">{v.input.requestId}</code></p>}
        {v.notice && <p className="[overflow-wrap:anywhere]">{v.notice}</p>}
        {result?.motivo && <p className="[overflow-wrap:anywhere]">{result.motivo}</p>}
      </div>
      {v.error && <p role="alert" className="[overflow-wrap:anywhere] text-sm text-destructive">{v.error}</p>}
      <div className="flex min-w-0 flex-wrap gap-2">
        {v.input && <Button type="button" variant="outline" disabled={c.busy} onClick={() => void c.check()}>Conferir status</Button>}
        <Button type="button" variant="outline" disabled={c.busy} onClick={() => void c.history()}>Consultar histórico de envios</Button>
        {v.input && !uncertain && result && ['aceito_evolution', 'entregue', 'lido', 'cancelado', 'recusado'].includes(result.estado) && <Button type="button" variant="outline" disabled={c.busy} onClick={c.newDraft}>Escrever outra mensagem</Button>}
        {uncertain && c.canLeave && !v.released && <Button type="button" variant="outline" disabled={c.busy} onClick={c.allowLeave}>Permitir saída com referência recuperável</Button>}
        <Button type="button" variant="ghost" disabled={c.navigationBlocked()} onClick={dismiss}>Recolher mensagem</Button>
      </div>
      {v.released && <p className="text-sm">Saída liberada por sua decisão. A referência foi encontrada no histórico; a mensagem continua sem reenvio.</p>}
      {v.historico && <section aria-label="Histórico técnico de WhatsApp" className="min-w-0 space-y-3"><h4 className="font-medium">Envios desta ficha</h4><p className="text-xs text-muted-foreground">25 por página. Apenas referências e estados; o histórico não guarda nem recupera o texto para envio.</p>
        {!v.historico.itens.length && <p className="text-sm">Nenhuma referência nesta página consultada.</p>}
        <ol className="min-w-0 space-y-2">{v.historico.itens.map(item => <li key={item.requestId} className="min-w-0 rounded-lg border p-3 text-sm"><p>{nomeEstado153[item.estado]}</p><p>UUID <code className="[overflow-wrap:anywhere]">{item.requestId}</code></p>{item.instante && <p className="text-xs text-muted-foreground">{formatarInstante151(item.instante)}</p>}{item.motivo && <p className="[overflow-wrap:anywhere]">{item.motivo}</p>}</li>)}</ol>
        {v.historico.proximoCursor && <Button type="button" variant="outline" disabled={c.busy} onClick={() => void c.history(true)}>Mais referências</Button>}
      </section>}
    </div>}
  </section>;
}
