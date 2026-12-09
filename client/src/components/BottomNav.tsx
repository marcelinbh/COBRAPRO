import { useLocation } from 'wouter';
import { MoreHorizontal, LogOut, Search } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/_core/hooks/useAuth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { trpc } from '@/lib/trpc';
import { filtrarMenuKoletor129, itemAtivo129, textosNavegacao129 } from '@/lib/navegacao129';
import { ListaRecursos129, MarcaCobraPro129, type ItemMenu129 } from './Workspace129';

const PRIMARY_PATHS129 = ['/dashboard', '/emprestimos', '/parcelas', '/clientes'];

export function BottomNav({ menuItems }: { menuItems: ItemMenu129[] }) {
  const [location, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState('');
  const { user, logout } = useAuth();
  const { i18n } = useTranslation();
  const textos = textosNavegacao129(i18n.language);
  // Somente a leitura de perfil já existente. Nunca usa um perfil de outro owner.
  const perfilQuery = trpc.cobradores.me.useQuery(undefined, { enabled: Boolean(user), retry: false, refetchOnWindowFocus: false });
  const perfil = perfilQuery.data;
  const perfilProprio = perfil && String(perfil.user_id ?? perfil.userId) === String(user?.id) ? perfil.perfil : null;
  const visibleItems = filtrarMenuKoletor129(menuItems, perfilProprio);
  const primaryItems = PRIMARY_PATHS129.flatMap(path => visibleItems.filter(item => item.path === path));
  const active = itemAtivo129(visibleItems, location);
  const alterarAbertura = (next: boolean) => { setOpen(next); if (!next) setBusca(''); };

  return <>
    <nav aria-label={textos.menu} className="cp-mobile-bottom129 fixed bottom-0 left-0 right-0 z-50 backdrop-blur border-t" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {primaryItems.map(item => {
          const isActive = active?.path === item.path;
          return <button type="button" key={item.path} onClick={() => setLocation(item.path)} aria-current={isActive ? 'page' : undefined}
            className="relative flex flex-col items-center justify-center gap-1 flex-1 h-full rounded-lg transition-colors touch-manipulation text-[#bed4c6] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#b7d6ba]">
            <item.icon className="h-5 w-5" aria-hidden="true" />
            <span className="text-[10px] font-semibold leading-tight">{item.label}</span>
          </button>;
        })}
        <button type="button" onClick={() => alterarAbertura(true)} aria-haspopup="dialog" aria-expanded={open} className="flex flex-col items-center justify-center gap-1 flex-1 h-full rounded-lg transition-colors touch-manipulation text-[#bed4c6] focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#b7d6ba]">
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" /><span className="text-[10px] font-semibold leading-tight">{textos.mais}</span>
        </button>
      </div>
    </nav>
    <Sheet open={open} onOpenChange={alterarAbertura}>
      <SheetContent side="bottom" className="cp-resources129 cp-mobile-resources129">
        <SheetHeader>
          <div className="flex items-center justify-between gap-3 pr-6">
            <MarcaCobraPro129 />
            <DropdownMenu><DropdownMenuTrigger asChild>
              <button type="button" className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/10">
                <Avatar className="h-8 w-8 border"><AvatarFallback className="text-xs font-medium">{user?.name?.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                <span className="sr-only">{user?.name || '-'} — {user?.email || '-'}</span>
              </button>
            </DropdownMenuTrigger><DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => { logout(); alterarAbertura(false); }} className="cursor-pointer text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" /><span>{textos.sair}</span></DropdownMenuItem>
            </DropdownMenuContent></DropdownMenu>
          </div>
          <SheetTitle>{textos.recursos}</SheetTitle><SheetDescription>{textos.descricao}</SheetDescription>
        </SheetHeader>
        <label className="cp-resource-search129"><Search className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{textos.buscar}</span><input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder={textos.placeholder} /></label>
        <div className="cp-resource-scroll129"><ListaRecursos129 menuItems={visibleItems} busca={busca} onNavigate={() => alterarAbertura(false)} />
          <button type="button" onClick={() => { logout(); alterarAbertura(false); }} className="w-full flex items-center justify-center gap-2 py-3 mt-6 rounded-xl bg-destructive/10 text-destructive border border-destructive/30 hover:bg-destructive/20 touch-manipulation font-semibold text-sm"><LogOut className="h-4 w-4" aria-hidden="true" />{textos.sair}</button>
        </div>
      </SheetContent>
    </Sheet>
  </>;
}
