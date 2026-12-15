import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { categoriasAjuda121, conteudoAjuda121, filtrarGuiasAjuda121, type CategoriaAjuda121 } from '@/lib/conteudoAjuda121';

// Ownership: apoio / finalização143. Conteúdo local; operações mantêm suas guardas.
export default function Ajuda121() {
  const { i18n } = useTranslation();
  const { textos, guias } = conteudoAjuda121(i18n.language);
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState<CategoriaAjuda121 | 'todas'>('todas');
  const encontrados = filtrarGuiasAjuda121(guias, busca, categoria);
  const apoio143 = i18n.language?.toLowerCase().startsWith('es') ? {
    titulo: 'Aplicación y registro de clientes', instalar: 'Instalar CobraPro',
    instalacao: 'En /install encontrará instrucciones para Android con Chrome y para iPhone con Safari: Compartir > Añadir a la pantalla de inicio. Instalar no activa notificaciones de cobro ni automatizaciones; las operaciones financieras necesitan conexión.',
    cadastro: 'El registro de clientes se envía mediante el enlace secreto emitido en Clientes, sin login. Una persona responsable de su empresa debe revisar y aprobar cada solicitud. No crea acceso de empleados, deuda ni pago.',
    clientes: 'Revisar solicitudes en Clientes',
  } : {
    titulo: 'Aplicativo e autocadastro de clientes', instalar: 'Instalar CobraPro',
    instalacao: 'Em /install você encontra instruções para Android com Chrome e para iPhone com Safari: Compartilhar > Adicionar à Tela de Início. Instalar não habilita notificações de cobrança nem automações; as operações financeiras precisam de conexão.',
    cadastro: 'O autocadastro de clientes é enviado pelo link secreto emitido em Clientes, sem login. Uma pessoa responsável da sua empresa precisa conferir e aprovar cada solicitação. Não cria acesso de funcionários, dívida nem pagamento.',
    clientes: 'Conferir solicitações em Clientes',
  };

  return <section className="cp-public143 cp-public143-ajuda mx-auto min-w-0 max-w-5xl space-y-5" aria-labelledby="ajuda121-titulo">
    <header className="space-y-2">
      <h1 id="ajuda121-titulo" className="text-2xl font-bold text-foreground">{textos.titulo}</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{textos.introducao}</p>
      <a href="/emprestimos" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{textos.voltar}</a>
    </header>
    <aside aria-labelledby="ajuda143-app" className="cp-public143-card space-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
      <h2 id="ajuda143-app" className="text-base font-semibold text-foreground">{apoio143.titulo}</h2>
      <p className="text-sm leading-relaxed">{apoio143.instalacao}</p>
      <p className="text-sm leading-relaxed">{apoio143.cadastro}</p>
      <div className="flex flex-wrap gap-3">
        <a href="/install" className="inline-flex min-h-11 items-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{apoio143.instalar}</a>
        <a href="/clientes" className="inline-flex min-h-11 items-center rounded-lg px-2 py-2 text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{apoio143.clientes}</a>
      </div>
    </aside>
    <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="ajuda121-busca">{textos.busca}
      <input id="ajuda121-busca" type="search" value={busca} onChange={event => setBusca(event.target.value)} placeholder={textos.placeholder}
        className="min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
    </label>
    <div role="group" aria-label={textos.categorias} className="flex flex-wrap gap-2">
      {(['todas', ...categoriasAjuda121] as const).map(valor => <button key={valor} type="button" aria-pressed={categoria === valor} onClick={() => setCategoria(valor)}
        className={`min-h-11 rounded-lg border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${categoria === valor ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:bg-muted/50'}`}>
        {valor === 'todas' ? textos.todas : textos.categoriasNomes[valor]}
      </button>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{encontrados.length} {textos.resultados}</p>
      <button type="button" onClick={() => { setBusca(''); setCategoria('todas'); }} className="min-h-11 rounded-lg border border-border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{textos.limpar}</button>
    </div>
    {encontrados.length === 0 && <p className="rounded-xl border border-border bg-card p-4 text-sm text-card-foreground">{textos.vazio}</p>}
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      {encontrados.map(guia => <article key={guia.id} id={`guia-${guia.id}`} aria-labelledby={`titulo-${guia.id}`} className="cp-public143-card min-w-0 space-y-3 break-words rounded-xl border border-border bg-card p-4 text-card-foreground sm:p-5">
        <p className="text-xs font-medium text-muted-foreground">{textos.categoriasNomes[guia.categoria]}</p>
        <h2 id={`titulo-${guia.id}`} className="text-base font-semibold">{guia.titulo}</h2>
        {guia.corpo.map((paragrafo, index) => <p key={index} className="text-sm leading-relaxed">{paragrafo}</p>)}
        <div className="flex flex-wrap gap-2 border-t border-border pt-2">
          {guia.links.map(link => <a key={link.href} href={link.href} className="inline-flex min-h-11 items-center rounded-lg px-2 py-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{link.texto}</a>)}
        </div>
      </article>)}
    </div>
  </section>;
}
