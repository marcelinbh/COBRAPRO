import React, { useState, type ElementType } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Grid2X2, Plus, Search } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet';
import { filtrarRecursos129, grupoDoCaminho129, itemAtivo129, textosNavegacao129, tituloGrupo129, type ItemNavegacao129 } from '@/lib/navegacao129';
import { ThemeToggle130 } from './Theme130';

export type ItemMenu129 = ItemNavegacao129 & { icon: ElementType };
export const LOGO_OFICIAL129 = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp';

export function MarcaCobraPro129({ compact = false }: { compact?: boolean }) {
  return <span className={`cp-brand129 ${compact ? 'cp-brand129-compact' : ''}`}>
    <span className="cp-logo129"><img src={LOGO_OFICIAL129} alt="CobraPro" width={2048} height={1143} /></span>
    {!compact && <span className="cp-version129">2.0</span>}
  </span>;
}

export function ListaRecursos129({ menuItems, busca = '', onNavigate }: { menuItems: readonly ItemMenu129[]; busca?: string; onNavigate?: () => void }) {
  const { i18n } = useTranslation();
  const [location] = useLocation();
  const textos = textosNavegacao129(i18n.language);
  const items = filtrarRecursos129(menuItems, busca);
  const active = itemAtivo129(menuItems, location);
  if (items.length === 0) return <p className="cp-empty129" role="status">{textos.semResultado}</p>;
  return <nav aria-label={textos.recursos} className="cp-resource-list129">
    {items.map((item, index) => {
      const grupo = grupoDoCaminho129(item.path);
      const primeiro = index === 0 || grupoDoCaminho129(items[index - 1].path).id !== grupo.id;
      const Icon = item.icon;
      return <div key={item.path}>
        {primeiro && <h3 className="cp-resource-group129">{tituloGrupo129(grupo, i18n.language)}</h3>}
        <Link href={item.path} onClick={onNavigate} aria-current={active?.path === item.path ? 'page' : undefined} className="cp-resource-link129">
          <Icon className="h-5 w-5" aria-hidden="true" /><span>{item.label}</span><ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>;
    })}
  </nav>;
}

export function Recursos129({ menuItems }: { menuItems: readonly ItemMenu129[] }) {
  const { i18n } = useTranslation();
  const textos = textosNavegacao129(i18n.language);
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const alterarAbertura = (next: boolean) => { setOpen(next); if (!next) setBusca(''); };
  return <Sheet open={open} onOpenChange={alterarAbertura}>
    <SheetTrigger asChild><button type="button" className="cp-catalog-button129"><Grid2X2 className="h-4 w-4" aria-hidden="true" /><span>{textos.recursos}</span></button></SheetTrigger>
    <SheetContent className="cp-resources129" side="right">
      <SheetHeader><SheetTitle>{textos.recursos}</SheetTitle><SheetDescription>{textos.descricao}</SheetDescription></SheetHeader>
      <label className="cp-resource-search129"><Search className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{textos.buscar}</span><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder={textos.placeholder} /></label>
      <div className="cp-resource-scroll129"><ListaRecursos129 menuItems={menuItems} busca={busca} onNavigate={() => alterarAbertura(false)} /></div>
    </SheetContent>
  </Sheet>;
}

export function WorkspaceHeader129({ menuItems }: { menuItems: readonly ItemMenu129[] }) {
  const { i18n } = useTranslation();
  const [location] = useLocation();
  const active = itemAtivo129(menuItems, location);
  const grupo = active ? grupoDoCaminho129(active.path) : null;
  const es = i18n.language.toLowerCase().startsWith('es');
  return <header className="cp-topbar129">
    <div className="cp-breadcrumb129"><span>CobraPro <b>2.0</b></span><span aria-hidden="true">/</span>{grupo && <span>{tituloGrupo129(grupo, i18n.language)}</span>}<strong>{active?.label ?? 'CobraPro'}</strong></div>
    <div className="cp-header-actions129"><ThemeToggle130 /><Recursos129 menuItems={menuItems} />
      {menuItems.some(item => item.path === '/emprestimos') && <Link href="/emprestimos/novo" className="cp-new129"><Plus className="h-4 w-4" aria-hidden="true" /><span>{es ? 'Nuevo préstamo' : 'Novo empréstimo'}</span></Link>}
    </div>
  </header>;
}
