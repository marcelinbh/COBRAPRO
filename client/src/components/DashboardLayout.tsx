import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/useMobile";
import { LanguageSwitcher } from "./LanguageSwitcher";
import {
  LayoutDashboard,
  LogOut,
  PanelLeft,
  Users,
  FileText,
  CreditCard,
  Wallet,
  CalendarDays,
  BarChart3,
  Settings,
  TrendingUp,
  TrendingDown,
  UserCog,
  RefreshCw,
  Calculator,
  Receipt,
  ShoppingBag,
  FileCheck,
  DollarSign,
  Star,
  Car,
  Database,
  AlertTriangle,
  Smartphone,
  Tv2,
  MessageCircle,
  User,
  ClipboardList,
  Bell,
  Shield,
  ShieldAlert,
  CircleHelp,
  Search,
  History,
} from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { trpc } from "@/lib/trpc";
import { BottomNav } from "./BottomNav";
import { ContextoObservacoes109, ObservacaoConsultas109, ObservacaoDisponibilidade109 } from "./ObservacaoDisponibilidade109";
import { useTranslation } from 'react-i18next';
import { conteudoAjuda121 } from '@/lib/conteudoAjuda121';
import { filtrarRecursos129, grupoDoCaminho129, itemAtivo129, textosNavegacao129, tituloGrupo129 } from '@/lib/navegacao129';
import { MarcaCobraPro129, WorkspaceHeader129 } from './Workspace129';
import { ThemeToggle130, WorkspaceThemeScope130 } from './Theme130';
import './workspace129.css';
import { DataGenerationBarrier131 } from './DataGenerationBarrier131';
import { textosConsultas136 } from '@/lib/consultas136';

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const { user, loading, error, refresh } = useAuth();
  const isAdmin = user?.role === 'admin';
  const menuItems = [
    { icon: LayoutDashboard, label: t("menu.dashboard"), path: "/dashboard" },
    { icon: User, label: t("menu.my_profile"), path: "/perfil" },
    { icon: Users, label: t("menu.clients"), path: "/clientes" },
    { icon: ClipboardList, label: "Leads", path: "/leads" },
    { icon: Search, label: textosConsultas136(i18n.language).menu, path: "/consultas" },
    { icon: DollarSign, label: t("menu.loans"), path: "/emprestimos" },
    { icon: History, label: i18n.language.startsWith('es') ? 'Préstamos eliminados' : 'Empréstimos excluídos', path: "/emprestimos/excluidos" },
    { icon: Star, label: t("menu.client_score"), path: "/scores" },
    { icon: Car, label: t("menu.vehicles"), path: "/veiculos" },
    { icon: Smartphone, label: t("menu.phone_sales"), path: "/vendas-telefone" },
    { icon: Database, label: t("menu.backup"), path: "/backup" },
    { icon: AlertTriangle, label: t("menu.risk_analysis"), path: "/analise-risco" },
    { icon: FileText, label: t("menu.contracts"), path: "/contratos" },
    { icon: CreditCard, label: t("menu.installments"), path: "/parcelas" },
    { icon: RefreshCw, label: t("menu.rescheduling"), path: "/reparcelamento" },
    { icon: Calculator, label: t("menu.simulator"), path: "/simulador" },
    { icon: Receipt, label: t("menu.accounts_payable"), path: "/contas-pagar" },
    { icon: ShoppingBag, label: t("menu.sales"), path: "/vendas" },
    { icon: FileCheck, label: t("menu.checks"), path: "/cheques" },
    { icon: Wallet, label: t("menu.cash"), path: "/caixa" },
    { icon: ClipboardList, label: i18n.language.startsWith('es') ? 'Cierre diario' : 'Fechamento diário', path: "/caixa/fechamento" },
    { icon: CalendarDays, label: t("menu.calendar"), path: "/calendario" },
    { icon: BarChart3, label: t("menu.reports"), path: "/relatorios" },
    { icon: UserCog, label: t("menu.collectors"), path: "/cobradores" },
    { icon: Settings, label: t("menu.settings"), path: "/configuracoes" },
    { icon: Tv2, label: t("menu.subscriptions"), path: "/assinaturas" },
    { icon: MessageCircle, label: t("menu.whatsapp_qr"), path: "/whatsapp" },
    { icon: ClipboardList, label: t("menu.daily_report"), path: "/relatorio-diario" },
    { icon: TrendingDown, label: t("menu.default"), path: "/inadimplencia" },
    { icon: ShieldAlert, label: "Blacklist", path: "/blacklist" },
    { icon: Bell, label: t("menu.auto_messages"), path: "/notificacoes-automaticas" },
    { icon: Smartphone, label: t('menu.install_app'), path: "/install" },
    { icon: CircleHelp, label: conteudoAjuda121(i18n.language).textos.menu, path: "/ajuda" },
    ...(isAdmin ? [{ icon: Shield, label: "Logs de Acesso", path: "/admin/login-logs" }] : []),
  ];
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const [prolongedAuthWait, setProlongedAuthWait] = useState(false);
  const [retryingAuthRead, setRetryingAuthRead] = useState(false);
  const authReadRetryInFlight = useRef(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  const [location, setLocation] = useLocation();

  // Prazo somente de apresentação: não cancela nem substitui auth.me.
  useEffect(() => {
    if (!loading || error !== null) {
      setProlongedAuthWait(false);
      return;
    }
    const timer = setTimeout(() => setProlongedAuthWait(true), 30_000);
    return () => clearTimeout(timer);
  }, [loading, error]);

  // Somente ausência sem erro é tratada como não autenticado.
  useEffect(() => {
    if (!loading && error === null && !user) {
      setLocation("/");
    }
  }, [loading, error, user, setLocation]);

  const retryAuthRead = async () => {
    if (loading || error === null || authReadRetryInFlight.current) return;
    authReadRetryInFlight.current = true;
    setRetryingAuthRead(true);
    try {
      await refresh();
    } catch {
      // A falha continua fechada pelo estado do hook, sem rejeição solta.
    } finally {
      authReadRetryInFlight.current = false;
      setRetryingAuthRead(false);
    }
  };

  // error também pode vir de logoutMutation; cache não confirma a sessão.
  if (error !== null) {
    return (
      <main className="min-h-screen bg-background text-foreground p-6">
        <section role="alert" className="max-w-lg space-y-4 rounded-lg border p-6">
          <h1 className="text-lg font-semibold">
            {t("authLayout.verificationError", { defaultValue: "Não foi possível confirmar o estado da sessão." })}
          </h1>
          <p>
            {t("authLayout.verificationErrorHelp", { defaultValue: "Uma operação de autenticação falhou. O conteúdo protegido permanece oculto. Reconsultar a sessão não repete a saída da conta nem garante recuperar uma falha de saída." })}
          </p>
          {!isAdmin && <ObservacaoDisponibilidade109 tipo="sessao" />}
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={retryAuthRead} disabled={loading || retryingAuthRead}>
              {t("authLayout.retryRead", { defaultValue: "Reconsultar sessão" })}
            </Button>
            <Button type="button" variant="outline" onClick={() => setLocation("/")}>
              {t("authLayout.backToLogin", { defaultValue: "Voltar para login" })}
            </Button>
          </div>
        </section>
      </main>
    );
  }

  if (loading && prolongedAuthWait) {
    return (
      <main className="min-h-screen bg-background text-foreground p-6">
        <section role="status" aria-live="polite" className="max-w-lg space-y-4 rounded-lg border p-6">
          <h1 className="text-lg font-semibold">
            {t("authLayout.stillChecking", { defaultValue: "Ainda verificando sua sessão" })}
          </h1>
          <p>
            {t("authLayout.longWaitHelp", { defaultValue: "A verificação está demorando mais que o esperado e continua em andamento. Isso não confirma que sua sessão terminou. O conteúdo protegido permanece oculto; uma resposta válida ainda pode liberar o acesso." })}
          </p>
          {!isAdmin && <ObservacaoDisponibilidade109 tipo="espera" />}
          <Button type="button" variant="outline" onClick={() => setLocation("/")}>
            {t("authLayout.backToLogin", { defaultValue: "Voltar para login" })}
          </Button>
        </section>
      </main>
    );
  }

  if (loading || !user) {
    return <DashboardLayoutSkeleton />;
  }

  // Mobile: layout sem sidebar, com bottom nav
  if (isMobile) {
    return (
      <DataGenerationBarrier131 user={user}>
      <div className="cp-shell129 flex flex-col min-h-screen bg-background">
        <WorkspaceThemeScope130 />
        <MobileHeader menuItems={menuItems} />
        <main
          className="flex-1 overflow-y-auto"
          style={{ paddingBottom: "calc(4rem + env(safe-area-inset-bottom))" }}
        >
          <div className="p-4">
            <ContextoObservacoes109.Provider value={!isAdmin}>
              <ObservacaoConsultas109 key={`${user.id}:${location}`} />
              {children}
            </ContextoObservacoes109.Provider>
          </div>
        </main>
        <BottomNav menuItems={menuItems} />
      </div>
      </DataGenerationBarrier131>
    );
  }

  return (
    <DataGenerationBarrier131 user={user}>
    <SidebarProvider
      className="cp-shell129"
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <WorkspaceThemeScope130 />
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth} menuItems={menuItems}>
        <ContextoObservacoes109.Provider value={!isAdmin}>
          <ObservacaoConsultas109 key={`${user.id}:${location}`} />
          {children}
        </ContextoObservacoes109.Provider>
      </DashboardLayoutContent>
    </SidebarProvider>
    </DataGenerationBarrier131>
  );
}

function MobileHeader({ menuItems }: { menuItems: any[] }) {
  const [location] = useLocation();
  const activeItem = menuItems.find((item: any) => item.path === location);
  const ajudaItem = menuItems.find((item: any) => item.path === '/ajuda');

  return (
    <header
      className="cp-mobile-header129 sticky top-0 z-40 backdrop-blur border-b flex min-w-0 items-center justify-between gap-2 px-4"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <MarcaCobraPro129 />
      <span className="min-w-0 truncate text-sm font-medium text-muted-foreground">
        {activeItem?.label ?? "CobraPro"}
      </span>
      <ThemeToggle130 />
      {ajudaItem && <nav aria-label={ajudaItem.label} className="shrink-0">
        <a href="/ajuda" aria-current={location === '/ajuda' ? 'page' : undefined} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <CircleHelp className="h-4 w-4" aria-hidden="true" />
          <span>{ajudaItem.label}</span>
        </a>
      </nav>}
    </header>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
  menuItems: any[];
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
  menuItems,
}: DashboardLayoutContentProps) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const [buscaNavegacao, setBuscaNavegacao] = useState('');
  const textos129 = textosNavegacao129(i18n.language);
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const [myPerfil, setMyPerfil] = useState<string | null>(null);
  const { data: myKoletor } = (trpc as any).cobradores?.me?.useQuery?.() ?? { data: null };
  
  useEffect(() => {
    if (myKoletor?.perfil) setMyPerfil(myKoletor.perfil);
  }, [myKoletor]);
  
  // Filtrar menu para cobradores
  const filteredMenuItems = menuItems.filter(item => {
    if (myPerfil === 'koletor') {
      const allowedPaths = ['/dashboard', '/clientes', '/emprestimos', '/parcelas', '/calendario', '/whatsapp', '/configuracoes', '/ajuda'];
      return allowedPaths.includes(item.path);
    }
    return true;
  });
  
  const activeMenuItem = itemAtivo129(filteredMenuItems, location);
  const displayMenuItems = filtrarRecursos129(filteredMenuItems, buscaNavegacao);

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
      setBuscaNavegacao('');
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="cp-sidebar129 border-r-0"
          disableTransition={isResizing}
        >
          <SidebarHeader className="border-b border-sidebar-border">
            <div className="flex items-center gap-2 px-2 py-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center justify-between flex-1 min-w-0">
                  <MarcaCobraPro129 />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <MarcaCobraPro129 compact />
                </div>
              )}
            </div>
            <div className={`flex pb-2 ${isCollapsed ? 'justify-center' : 'justify-end px-2'}`}>
              <LanguageSwitcher compact={true} />
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            {!isCollapsed && <label className="cp-nav-search129">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{textos129.buscar}</span>
              <input type="search" value={buscaNavegacao} onChange={e => setBuscaNavegacao(e.target.value)} placeholder={textos129.buscar} />
            </label>}
            <SidebarMenu className="px-2 py-1">
              {displayMenuItems.map((item, index) => {
                const isActive = activeMenuItem?.path === item.path;
                const grupo129 = grupoDoCaminho129(item.path);
                const primeiroDoGrupo129 = index === 0 || grupoDoCaminho129(displayMenuItems[index - 1].path).id !== grupo129.id;
                // item.label já é o resultado de t("menu.*") — usar diretamente
                const translatedLabel = item.label;
                return (
                  <SidebarMenuItem key={item.path}>
                    {!isCollapsed && primeiroDoGrupo129 && <div className="cp-nav-group129">{tituloGrupo129(grupo129, i18n.language)}</div>}
                    <SidebarMenuButton
                      isActive={isActive}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setLocation(item.path)}
                      tooltip={translatedLabel}
                      className={`h-10 transition-all font-normal`}
                    >
                      <item.icon
                        className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                      />
                      <span>{translatedLabel}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
            {displayMenuItems.length === 0 && !isCollapsed && <p role="status" className="cp-empty129">{textos129.semResultado}</p>}
          </SidebarContent>

          <SidebarFooter className="p-3 space-y-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => setLocation('/perfil')}
                  className="cursor-pointer"
                >
                  <User className="mr-2 h-4 w-4" />
                  <span>{t('menu.my_profile')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t('common.logout') || 'Sair'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        <WorkspaceHeader129 menuItems={filteredMenuItems} />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </>
  );
}
