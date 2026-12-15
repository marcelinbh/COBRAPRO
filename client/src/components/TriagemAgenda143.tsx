// Ownership143: agenda — resumo local, sem query, mutation ou envio.
import React from 'react';
import { Button } from './ui/button';
import { rotulosTriagemAgenda143, type EstadoTriagemAgenda143, type ResumoTriagemAgenda143 } from '../lib/triagemAgenda143';

export function TriagemAgenda143({ resumo, recorte, idioma, busy, onConferirDia }: {
  resumo: ResumoTriagemAgenda143; recorte: string; idioma?: string; busy: boolean;
  onConferirDia: (dia: string) => void;
}) {
  const textos = rotulosTriagemAgenda143(idioma);
  return <section aria-label={textos.titulo} className="min-w-0 rounded-lg border border-border bg-card p-3 text-card-foreground">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold">{textos.titulo}</h2>
        <p className="break-words text-xs text-muted-foreground">{textos.recorte}: {recorte}</p>
      </div>
      {resumo.estado === 'pronto' && !busy && (['hoje', 'atrasadas', 'proximas'] as const).map((estado: EstadoTriagemAgenda143) => {
        const dia = resumo.dias[estado];
        return <Button key={estado} type="button" size="sm" variant="outline"
          className="h-auto min-h-9 gap-2 text-xs text-foreground"
          disabled={dia === null} title={textos.conferir}
          aria-label={`${textos[estado]}: ${resumo.contagens[estado]} B. ${textos.conferir}`}
          onClick={() => { if (!busy && dia !== null) onConferirDia(dia); }}>
          {estado !== 'proximas' && <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${estado === 'hoje' ? 'bg-warning' : 'bg-destructive'}`} />}
          {textos[estado]} <span className="font-semibold tabular-nums">{resumo.contagens[estado]}</span>
        </Button>;
      })}
    </div>
    {resumo.estado === 'pronto' && !busy ? <>
      <p className="mt-2 text-xs text-muted-foreground">{resumo.contagens.total} B · {textos.somenteB}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {(['pagas', 'parciais', 'canceladas', 'transferidas', 'outras', 'arquivadas'] as const).map(estado => `${resumo.contagens[estado]} ${textos[estado]}`).join(' · ')}
      </p>
      {resumo.parcial && <p role="note" className="mt-1 text-xs text-warning">{textos.parcial}</p>}
      {resumo.contagens.total === 0 && <p role="status" className="mt-1 text-xs text-muted-foreground">{textos.semB}</p>}
      <p className="mt-1 text-xs text-muted-foreground">{textos.intencao}</p>
    </> : <p role={resumo.estado === 'erro' || resumo.estado === 'bloqueado' ? 'alert' : 'status'} className="mt-2 text-xs text-muted-foreground">
      {resumo.estado === 'erro' ? textos.erro : resumo.estado === 'bloqueado' ? textos.bloqueado : textos.aguardando}
    </p>}
  </section>;
}
