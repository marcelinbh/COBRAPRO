import { useState } from 'react';
import { Button } from '@/components/ui/button';

/** Roteiro opcional e local. Não é aprovação financeira nem desbloqueio de contrato. */
export function TutorialVerificacao117({ contratoId, disabled = false }: { contratoId: number | null; disabled?: boolean }) {
  const [respostas, setRespostas] = useState<Array<'sim' | 'nao' | 'conferir'>>(['conferir', 'conferir', 'conferir']);
  const passos = [
    { titulo: '1. Este é o contrato certo?', texto: 'Confira o cliente, o valor e as datas na ficha e no registro original. Se algum dado não bater, marque X e confira antes de continuar.' },
    { titulo: '2. Sei qual foi a conta de origem?', texto: 'Identifique de qual conta saiu o dinheiro do empréstimo. Uma conta sugerida ou a única conta disponível não comprova a origem.' },
    { titulo: '3. Posso confirmar essa conta como responsável?', texto: 'Documento é opcional. Se você conhece a conta original, pode confirmar sem documento. Se tiver extrato, comprovante ou registro original, informe a referência no campo opcional. Não ter documento não significa marcar X.' },
  ];
  const bloqueado = disabled || contratoId === null;
  const completo = respostas.every(r => r === 'sim');
  const recusado = respostas.some(r => r === 'nao');
  return <section aria-label="Tutorial de verificação dos empréstimos antigos" className="space-y-4 rounded-lg border p-4">
    <h2 className="text-lg font-semibold">Tutorial rápido: conferir empréstimo antigo</h2>
    <p className="text-sm">V = está correto. X = não está correto. Conferir = ainda tenho dúvida.</p>
    <p className="text-sm text-muted-foreground">Este roteiro é opcional. Suas respostas ficam só nesta tela: não aprovam, recusam ou excluem o contrato no sistema e não alteram valores, pagamentos ou saldos. Não é um novo aceite geral.</p>
    {contratoId === null ? <p className="text-sm">Na lista de contratos, escolha um contrato em “Conferir vínculo” para começar.</p> : <p className="text-sm font-medium">Conferindo o contrato #{contratoId}.</p>}
    <div className="grid gap-3">
      {passos.map((passo, index) => <div key={passo.titulo} className="space-y-2 rounded-md border p-3">
        <h3 className="font-medium">{passo.titulo}</h3>
        <p className="text-sm text-muted-foreground">{passo.texto}</p>
        <div role="group" aria-label={passo.titulo} className="flex flex-wrap gap-2">
          {([{ valor: 'sim', texto: 'V — Está correto' }, { valor: 'nao', texto: 'X — Não está correto' }, { valor: 'conferir', texto: 'Conferir' }] as const).map(opcao => <Button key={opcao.valor} type="button" variant={respostas[index] === opcao.valor ? 'default' : 'outline'} aria-pressed={respostas[index] === opcao.valor} disabled={bloqueado} onClick={() => {
            if (bloqueado) return;
            setRespostas(atuais => atuais.map((r, i) => i === index ? opcao.valor : r));
          }}>{opcao.texto}</Button>)}
        </div>
      </div>)}
    </div>
    {contratoId !== null && <p role="status" className="rounded-md border p-3 text-sm">{recusado
      ? 'Você marcou X em uma informação. Confira o registro original com o responsável pela empresa. O contrato continua preservado; este X não apaga nem cancela nada.'
      : completo
        ? 'Roteiro concluído. Preencha abaixo a conta original e o motivo. O documento é opcional e pode ficar vazio. Depois use “Conferir possibilidade de correção” e confirme a associação específica, se ela for permitida.'
        : 'Ainda há informação para conferir. Confirme a conta de origem com o responsável antes de escolher. Documento é opcional. Os botões deste roteiro não registram a correção.'}</p>}
    <p className="text-xs text-muted-foreground">Este fluxo corrige somente o vínculo de Caixa ausente. Valores pagos ausentes, divergências e contratos protegidos precisam do tratamento próprio; marcar V não libera essas situações.</p>
    <Button type="button" variant="outline" disabled={bloqueado} onClick={() => { if (!bloqueado) setRespostas(['conferir', 'conferir', 'conferir']); }}>Reiniciar roteiro</Button>
  </section>;
}
