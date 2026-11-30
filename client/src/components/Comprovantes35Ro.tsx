import { Button } from '@/components/ui/button';
import type { ControllerComprovantes35 } from '@/lib/useComprovantes35Ro';

/** Apresentação pura; controller/observers permanecem montados no pai. */
export function Comprovantes35Ro({ controller: c }: { controller: ControllerComprovantes35 }) {
  const pagina = c.pagina;
  return <section aria-label="Comprovantes de recebimentos35" className="space-y-4 rounded-lg border p-4">
    <h2 className="font-semibold">Recebimentos35 por operação</h2>
    <p className="text-sm text-muted-foreground">Leitura exclusiva da família multimodal_receber de origem nativa35, sujeita à confirmação do backend certificado. Não recebe novamente nem usa o seletor22/0034 como fallback. A consulta não afirma a situação global do contrato.</p>
    <label className="block text-sm">Filtro de parcela por ID
      <select aria-label="Filtro de parcela35 por ID" className="w-full border rounded p-2 bg-background"
        value={c.parcelaId === null ? '' : String(c.parcelaId)} disabled={!c.habilitada}
        onChange={e => c.filtrar(e.target.value)}>
        <option value="">Todas as parcelas desta ficha (parcelaId null)</option>
        {c.parcelas.map(id => <option key={id} value={String(id)}>Parcela (ID) {id}</option>)}
      </select>
    </label>
    <p className="text-xs text-muted-foreground">Página preparada {c.ordinal}/10 · até 20 referências por busca, até 200 por encadeamento. Páginas são snapshots distintos; não há promessa de completude global.</p>
    <Button variant="outline" disabled={!c.habilitada} onClick={c.buscar}>{c.busy ? 'Conferindo leitura35...' : 'Buscar recebimentos35'}</Button>
    {!pagina && <p role="status" className="text-sm">Use a busca explícita para consultar a página preparada. A troca do filtro ou o preparo da próxima página não executa consulta.</p>}
    {c.erro && <p role="alert" className="text-sm">{c.erro}</p>}
    {pagina && <>
      <p role="status" className="text-sm">{pagina.items.length === 0
        ? 'Nenhuma referência de recebimento admitida foi localizada nesta página e no escopo consultado. Isso não significa pagamento inexistente.'
        : `${pagina.items.length} referência(s) admitida(s) nesta página; selecione manualmente, mesmo havendo apenas uma.`}</p>
      <label className="block text-sm">Operação35 para releitura
        <select aria-label="Operação35 para releitura" className="w-full border rounded p-2 bg-background"
          value={c.selecionada?.journalOperationId ?? ''} disabled={!c.habilitada}
          onChange={e => c.selecionar(e.target.value)}>
          <option value="">Selecione manualmente a operação</option>
          {pagina.items.map(i => <option key={i.journalOperationId} value={i.journalOperationId}>
            {i.journalOperationId} · parcela ID {i.parcelaId} · {i.modo} · R$ {i.valorRecebido.replace('.', ',')} · {i.dataPagamento.split('-').reverse().join('/')}
          </option>)}
        </select>
      </label>
      {pagina.continuation === 'fim' && <p role="status" className="text-sm">Fim informado pelo snapshot desta busca e deste filtro; não é certificação global de todos os recebimentos.</p>}
      {pagina.continuation === 'proxima' && <>
        <p className="text-sm">O backend informou uma próxima página. Prepare-a e depois use “Buscar recebimentos35”; não há carregamento automático.</p>
        <Button variant="outline" disabled={!c.habilitada} onClick={c.prepararProxima}>Preparar próxima página35</Button>
      </>}
      {pagina.continuation === 'limite' && <p role="status" className="text-sm">Limite de até 200 referências por encadeamento atingido, com continuação informada pelo backend. Não é lista completa global; restrinja o filtro de parcela para uma nova busca.</p>}
    </>}
    <Button className="gap-2 w-full" disabled={!c.habilitada || !c.selecionada} onClick={c.gerar}>Gerar PDF35 da operação selecionada</Button>
    <p className="text-xs text-muted-foreground">A lista é apenas referência transitória. O PDF depende de auth e sessão frescas e de nova prova por journalOperationId. Sem gravação ou recuperação de intenção financeira.</p>
  </section>;
}
