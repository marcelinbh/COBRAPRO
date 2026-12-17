import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import "./styles/pages143.css"; // Ownership143: visual; apresentação somente.
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import AuthRetention143 from "./components/AuthRetention143"; // Opt-in: somente ficha143.
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { trpc } from "@/lib/trpc";

declare global {
  interface Window {
    __WOUTER_ROUTES__?: string[];
  }
}

// A infraestrutura de preview usa esta lista para identificar as rotas SPA.
// Mantê-la no app elimina a necessidade de alterar o pacote wouter em node_modules.
const APP_ROUTES = [
  "/portal/:token", "/", "/login", "/recuperar-senha", "/reset-senha",
  "/dashboard", "/clientes", "/clientes/:id", "/contratos", "/contratos/novo",
  "/parcelas", "/caixa", "/calendario", "/relatorios", "/configuracoes",
  "/usuarios", "/cobradores", "/reparcelamento", "/simulador", "/contas-pagar",
  "/vendas", "/cheques", "/emprestimos", "/emprestimos/novo", "/emprestimos/:id",
  "/scores", "/veiculos", "/backup", "/install", "/analise-risco", "/vendas-telefone",
  "/assinaturas", "/whatsapp", "/perfil", "/relatorio-diario", "/inadimplencia",
  "/notificacoes-automaticas", "/onboarding", "/admin/login-logs", "/blacklist",
  "/blacklist/nova", "/blacklist/meus", "/reconciliacao-vinculos", "/404",
  "/ajuda",
  "/consultas",
  "/emprestimos/excluidos", "/emprestimos/excluidos/:exclusaoId",
  "/caixa/fechamento",
  "/leads", "/leads/autocadastro", "/leads/:id",
];

if (typeof window !== "undefined") {
  window.__WOUTER_ROUTES__ = APP_ROUTES;
}

// Sincroniza o idioma salvo no banco com o i18n ao fazer login
function IdiomaSyncProvider({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  const isLoggedIn = Boolean(meQuery.data);
  const idiomaQuery = trpc.auth.getIdioma.useQuery(undefined, {
    enabled: isLoggedIn,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const appliedRef = useRef(false);

  useEffect(() => {
    if (idiomaQuery.data?.idioma && !appliedRef.current) {
      appliedRef.current = true;
      const idioma = idiomaQuery.data.idioma;
      if (idioma !== i18n.language) {
        i18n.changeLanguage(idioma);
        localStorage.setItem('i18nextLng', idioma);
      }
    }
  }, [idiomaQuery.data, i18n]);

  return <>{children}</>;
}

// Pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard108";
import Clientes from "./pages/Clientes";
import ClienteDetalhe from "./pages/ClienteDetalhe";
import Contratos from "./pages/Contratos";
import NovoContrato from "./pages/NovoContrato";
import Parcelas from "./pages/Parcelas";
import Caixa from "./pages/Caixa";
import Calendario from "./pages/Calendario";
import Relatorios from "./pages/Relatorios";
import Configuracoes from "./pages/Configuracoes";
import PortalCliente from "./pages/PortalCliente";
import Usuarios from "./pages/Usuarios";
import Reparcelamento from "./pages/Reparcelamento";
import Simulador from "./pages/Simulador";
import ContasPagar from "./pages/ContasPagar";
import Vendas from "./pages/Vendas";
import Cheques from "./pages/Cheques";
import RecuperarSenha from "./pages/RecuperarSenha";
import ResetSenha from "./pages/ResetSenha";
import Emprestimos from "./pages/Emprestimos";
import { Scores } from "./pages/Scores";
import Veiculos from "./pages/Veiculos";
import Backup from "./pages/Backup";
import Install from "./pages/Install";
import AnaliseRisco from "./pages/AnaliseRisco";
import EmprestimoDetalhes from "./pages/EmprestimoDetalhes";
import VendasTelefone from "./pages/VendasTelefone";
import Assinaturas from "./pages/Assinaturas";
import WhatsAppConfig from "./pages/WhatsAppConfig";
import MeuPerfil from "./pages/MeuPerfil";
import RelatorioDiario from "./pages/RelatorioDiario";
import NotificacoesAutomaticas from "./pages/NotificacoesAutomaticas";
import Onboarding from "./pages/Onboarding";
import Inadimplencia from "./pages/Inadimplencia";
import AdminLoginLogs from "./pages/AdminLoginLogs";
import Blacklist from "./pages/Blacklist";
import BlacklistNova from "./pages/BlacklistNova";
import BlacklistMeus from "./pages/BlacklistMeus";
import ReconciliacaoVinculos115 from "./pages/ReconciliacaoVinculos115";
import Ajuda121 from "./pages/Ajuda121";
import Consultas136 from "./pages/Consultas136";
import EmprestimosExcluidos145 from "./pages/EmprestimosExcluidos145";
import Fechamento146 from "./pages/Fechamento146";
import Leads151Retention from "./components/leads151/Leads151Retention";
import AutocadastroLeads151 from "./pages/AutocadastroLeads151";

// ─── Stable wrapper components (avoid inline functions in Route) ──────────────
const DashboardPage = () => <DashboardLayout><Dashboard /></DashboardLayout>;
const ClientesPage = () => <DashboardLayout><Clientes /></DashboardLayout>;
const ClienteDetalhePage = () => <DashboardLayout><ClienteDetalhe /></DashboardLayout>;
const ContratosPage = () => <DashboardLayout><Contratos /></DashboardLayout>;
const NovoContratoPage = () => <DashboardLayout><NovoContrato /></DashboardLayout>;
const ParcelasPage = () => <DashboardLayout><Parcelas /></DashboardLayout>;
const CaixaPage = () => <DashboardLayout><Caixa /></DashboardLayout>;
const CalendarioPage = () => <DashboardLayout><Calendario /></DashboardLayout>;
const RelatoriosPage = () => <DashboardLayout><Relatorios /></DashboardLayout>;
const ConfiguracoesPage = () => <DashboardLayout><Configuracoes /></DashboardLayout>;
const UsuariosPage = () => <DashboardLayout><Usuarios /></DashboardLayout>;
const ReparcelamentoPage = () => <DashboardLayout><Reparcelamento /></DashboardLayout>;
const SimuladorPage = () => <DashboardLayout><Simulador /></DashboardLayout>;
const ContasPagarPage = () => <DashboardLayout><ContasPagar /></DashboardLayout>;
const VendasPage = () => <DashboardLayout><Vendas /></DashboardLayout>;
const ChequesPage = () => <DashboardLayout><Cheques /></DashboardLayout>;
const EmprestimosPage = () => <DashboardLayout><Emprestimos /></DashboardLayout>;
const ScoresPage = () => <DashboardLayout><Scores /></DashboardLayout>;
const VeiculosPage = () => <DashboardLayout><Veiculos /></DashboardLayout>;
const BackupPage = () => <DashboardLayout><Backup /></DashboardLayout>;
const InstallPage = () => <Install />;
const AnaliseRiscoPage = () => <DashboardLayout><AnaliseRisco /></DashboardLayout>;
const EmprestimoDetalhesPage = () => <AuthRetention143><EmprestimoDetalhes /></AuthRetention143>;
const VendasTelefonePage = () => <VendasTelefone />;
const AssinaturasPage = () => <DashboardLayout><Assinaturas /></DashboardLayout>;
const WhatsAppConfigPage = () => <DashboardLayout><WhatsAppConfig /></DashboardLayout>;
const MeuPerfilPage = () => <DashboardLayout><MeuPerfil /></DashboardLayout>;
const RelatorioDiarioPage = () => <DashboardLayout><RelatorioDiario /></DashboardLayout>;
const NotificacoesAutomaticasPage = () => <NotificacoesAutomaticas />;
const OnboardingPage = () => <Onboarding />;
const InadimplenciaPage = () => <Inadimplencia />;
const AdminLoginLogsPage = () => <AdminLoginLogs />;
const BlacklistPage = () => <DashboardLayout><Blacklist /></DashboardLayout>;
const BlacklistNovaPage = () => <DashboardLayout><BlacklistNova /></DashboardLayout>;
const BlacklistMeusPage = () => <DashboardLayout><BlacklistMeus /></DashboardLayout>;
const ReconciliacaoVinculosPage = () => <DashboardLayout><ReconciliacaoVinculos115 /></DashboardLayout>;
const AjudaPage = () => <DashboardLayout><Ajuda121 /></DashboardLayout>;
const ConsultasPage = () => <DashboardLayout><Consultas136 /></DashboardLayout>;
const ExcluidosPage = () => <DashboardLayout><EmprestimosExcluidos145 /></DashboardLayout>;
const FechamentoPage = () => <DashboardLayout><Fechamento146 /></DashboardLayout>;
const LeadsPage = () => <Leads151Retention />;
const AutocadastroLeadsPage = () => <DashboardLayout><AutocadastroLeads151 /></DashboardLayout>;

function Router() {
  return (
    <Switch>
      {/* Portal do cliente - sem layout de dashboard */}
      <Route path="/portal/:token" component={PortalCliente} />

      {/* Landing page / Login */}
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/recuperar-senha" component={RecuperarSenha} />
      <Route path="/reset-senha" component={ResetSenha} />

      {/* Rotas autenticadas com DashboardLayout */}
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/clientes" component={ClientesPage} />
      <Route path="/clientes/:id" component={ClienteDetalhePage} />
      <Route path="/leads/autocadastro" component={AutocadastroLeadsPage} />
      <Route path="/leads/:id" component={LeadsPage} />
      <Route path="/leads" component={LeadsPage} />
      <Route path="/contratos" component={ContratosPage} />
      <Route path="/contratos/novo" component={NovoContratoPage} />
      <Route path="/parcelas" component={ParcelasPage} />
      <Route path="/caixa/fechamento" component={FechamentoPage} />
      <Route path="/caixa" component={CaixaPage} />
      <Route path="/calendario" component={CalendarioPage} />
      <Route path="/relatorios" component={RelatoriosPage} />
      <Route path="/configuracoes" component={ConfiguracoesPage} />
      <Route path="/usuarios" component={UsuariosPage} />
      <Route path="/cobradores" component={UsuariosPage} />
      <Route path="/reparcelamento" component={ReparcelamentoPage} />
      <Route path="/simulador" component={SimuladorPage} />
      <Route path="/contas-pagar" component={ContasPagarPage} />
      <Route path="/vendas" component={VendasPage} />
      <Route path="/cheques" component={ChequesPage} />
      <Route path="/emprestimos" component={EmprestimosPage} />
      <Route path="/emprestimos/novo" component={NovoContratoPage} />
      <Route path="/emprestimos/excluidos" component={ExcluidosPage} />
      <Route path="/emprestimos/excluidos/:exclusaoId" component={ExcluidosPage} />
      <Route path="/emprestimos/:id" component={EmprestimoDetalhesPage} />
      <Route path="/scores" component={ScoresPage} />
      <Route path="/veiculos" component={VeiculosPage} />
      <Route path="/backup" component={BackupPage} />
      <Route path="/install" component={InstallPage} />
      <Route path="/analise-risco" component={AnaliseRiscoPage} />
      <Route path="/vendas-telefone" component={VendasTelefonePage} />
      <Route path="/assinaturas" component={AssinaturasPage} />
      <Route path="/whatsapp" component={WhatsAppConfigPage} />
      <Route path="/perfil" component={MeuPerfilPage} />
      <Route path="/relatorio-diario" component={RelatorioDiarioPage} />
      <Route path="/inadimplencia" component={InadimplenciaPage} />
      <Route path="/notificacoes-automaticas" component={NotificacoesAutomaticasPage} />
      <Route path="/onboarding" component={OnboardingPage} />
      <Route path="/admin/login-logs" component={AdminLoginLogsPage} />
      <Route path="/blacklist" component={BlacklistPage} />
      <Route path="/blacklist/nova" component={BlacklistNovaPage} />
      <Route path="/blacklist/meus" component={BlacklistMeusPage} />
      <Route path="/reconciliacao-vinculos" component={ReconciliacaoVinculosPage} />
      <Route path="/ajuda" component={AjudaPage} />
      <Route path="/consultas" component={ConsultasPage} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark" switchable>
        <TooltipProvider>
          <Toaster richColors />
          <IdiomaSyncProvider>
            <Router />
          </IdiomaSyncProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

// Registrar Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch((err) => {
    console.warn('[SW] Registration failed:', err);
  });
}

export default App;
