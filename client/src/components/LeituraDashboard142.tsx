import React from 'react';
import { formatarReferencia142, type LeituraDashboard142Dados } from '@/lib/leituraDashboard142';

const textos142 = {
  pt: {
    rotulo: 'Estado da leitura do Dashboard', leitura: 'Leitura', carteira: 'Carteira', caixa: 'Caixa',
    referencia: 'Referência da carteira', brasilia: 'Brasília',
    estados: { em_conferencia: 'em conferência', completa: 'completa', parcial: 'parcial', indisponivel: 'indisponível', confirmado: 'confirmado' },
  },
  es: {
    rotulo: 'Estado de la lectura del Dashboard', leitura: 'Lectura', carteira: 'Cartera', caixa: 'Caja',
    referencia: 'Referencia de la cartera', brasilia: 'Brasilia',
    estados: { em_conferencia: 'en revisión', completa: 'completa', parcial: 'parcial', indisponivel: 'no disponible', confirmado: 'confirmada' },
  },
} as const;

/** Só montado para gestor já validado. Cobertura e Caixa são estados de leitura
 * independentes; este componente não libera KPI, score, gráficos nem ações. */
export function LeituraDashboard142({ leitura, idioma }: {
  leitura: LeituraDashboard142Dados;
  idioma: 'pt' | 'es';
}) {
  const texto = textos142[idioma];
  return (
    <div role="status" aria-label={texto.rotulo} className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground break-words">
      <span className="font-medium text-foreground">{texto.leitura}</span>
      <span>{texto.carteira}: {texto.estados[leitura.carteira.estado]}</span>
      {leitura.carteira.dataReferencia !== undefined && <span>
        {texto.referencia}: <time dateTime={leitura.carteira.dataReferencia}>{formatarReferencia142(leitura.carteira.dataReferencia)}</time> ({texto.brasilia})
      </span>}
      <span>{texto.caixa}: {texto.estados[leitura.caixa]}</span>
    </div>
  );
}
