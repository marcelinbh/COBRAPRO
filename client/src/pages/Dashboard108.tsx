import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { trpc } from "@/lib/trpc";
import { formatarMoeda } from "../../../shared/finance";
import { saudeCarteiraDashboard } from "../../../shared/dashboardPortfolio";
import {
  TrendingUp, TrendingDown, Wallet, Users, AlertTriangle,
  Clock, DollarSign, CalendarClock, ArrowUpRight, ArrowDownRight,
  Plus, ChevronRight, Send, Target, Zap, ShieldAlert, BarChart2
} from "lucide-react";
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ObservacaoConsultas109, ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
import { LeituraDashboard142 } from "@/components/LeituraDashboard142";
import { resumirLeituraDashboard142 } from "@/lib/leituraDashboard142";
import { useLocation } from "wouter";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from "recharts";

function KPICard({
  title, value, subtitle, icon: Icon, variant = "default", trend
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  variant?: "default" | "success" | "danger" | "warning" | "primary";
  trend?: { value: number; label: string };
}) {
  const variantStyles = {
    default: "border-border",
    success: "border-success/30 bg-success/5",
    danger: "border-danger/30 bg-danger/5",
    warning: "border-warning/30 bg-warning/5",
    primary: "border-primary/30 bg-primary/5",
  };
  const iconStyles = {
    default: "text-muted-foreground bg-muted",
    success: "text-success bg-success/15",
    danger: "text-primary bg-primary/15",
    warning: "text-warning bg-warning/15",
    primary: "text-primary bg-primary/15",
  };
  const valueStyles = {
    default: "text-foreground",
    success: "text-success",
    danger: "text-primary",
    warning: "text-warning",
    primary: "text-primary",
  };

  return (
    <Card className={`border ${variantStyles[variant]} transition-all hover:border-opacity-60`}>
      <CardContent className="p-3 sm:p-5">
        <div className="flex items-start justify-between mb-1.5">
          <div className={`p-1.5 rounded-lg ${iconStyles[variant]}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          {trend && (
            <div className={`flex items-center gap-1 text-xs ${trend.value >= 0 ? 'text-success' : 'text-primary'}`}>
              {trend.value >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {Math.abs(trend.value)}%
            </div>
          )}
        </div>
        <div className={`font-display text-sm sm:text-2xl mb-0.5 leading-tight ${valueStyles[variant]}`}>{value}</div>
        <div className="text-[9px] sm:text-xs text-muted-foreground font-medium uppercase tracking-wide leading-tight">{title}</div>
        {subtitle && <div className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 truncate">{subtitle}</div>}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useTranslation();
  const map: Record<string, { labelKey: string; className: string }> = {
    paga: { labelKey: 'loans.paid', className: "bg-success/15 text-success border-success/30" },
    pendente: { labelKey: 'loans.pending', className: "bg-muted text-muted-foreground border-border" },
    atrasada: { labelKey: 'loans.overdue', className: "bg-primary/15 text-primary border-primary/30" },
    vencendo_hoje: { labelKey: 'loans.dueToday', className: "bg-warning/15 text-warning border-warning/30" },
    parcial: { labelKey: 'loans.partial', className: "bg-warning/15 text-warning border-warning/30" },
  };
  const s = map[status] ?? map.pendente;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${s.className}`}>
      {t(s.labelKey)}
    </span>
  );
}

function ScoreCircle({ score }: { score: number }) {
  const { t } = useTranslation();
  const cor = score >= 75 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-primary';
  const label = score >= 75 ? t('dashboard.scoreExcellent') : score >= 50 ? t('dashboard.scoreGood') : score >= 25 ? t('dashboard.scoreRegular') : t('dashboard.scorePoor');
  const corBg = score >= 75 ? 'bg-success/10 border-success/30' : score >= 50 ? 'bg-warning/10 border-warning/30' : 'bg-primary/10 border-primary/30';
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor = score >= 75 ? 'oklch(0.55 0.18 145)' : score >= 50 ? 'oklch(0.75 0.18 80)' : 'oklch(0.55 0.22 25)';
  return (
    <div className={`flex flex-col items-center justify-center p-4 rounded-xl border ${corBg}`}>
      <div className="relative w-24 h-24">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="oklch(0.22 0.01 240)" strokeWidth="8" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={strokeColor} strokeWidth="8"
            strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-bold ${cor}`}>{score}</span>
          <span className="text-[10px] text-muted-foreground">/100</span>
        </div>
      </div>
      <div className={`text-xs font-semibold mt-1 ${cor}`}>{label}</div>
      <div className="text-[10px] text-muted-foreground mt-0.5">{t('dashboard.businessScore')}</div>
    </div>
  );
}

/** Confirma a sessão antes de montar qualquer consulta financeira e revoga o filho no refetch. */
export default function Dashboard108() {
  const auth = trpc.auth.me.useQuery(undefined, { retry: false, staleTime: 0 });
  const owner = auth.data?.id;
  if (auth.isFetching || auth.isLoading || auth.isPending || auth.isError ||
    typeof owner !== 'number' || !Number.isInteger(owner) || owner <= 0 || owner > 2147483647)
    return <section aria-label="Sessão do Dashboard" className="space-y-3">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p role={auth.isError ? 'alert' : 'status'}>{auth.isError || (!auth.isFetching && !auth.isLoading && !auth.isPending)
        ? 'Não foi possível confirmar a sessão; dados financeiros permanecem ocultos. Reconsulte a sessão.'
        : 'Confirmando a sessão para consultar os dados da sua empresa. A confirmação ainda em andamento não confirma saída da conta.'}</p>
      <ObservacaoDisponibilidade109 tipo="sessao" compacta />
      <Button disabled={auth.isFetching} onClick={() => { if (!auth.isFetching) void auth.refetch(); }}>Reconsultar sessão</Button>
    </section>;
  return <DashboardSessao108 key={owner} owner={owner} somenteConfirmados112={auth.data?.role === 'user'} />;
}

/** Cache privado de cada montagem confirmada; nunca adere a promessas da sessão anterior. */
export function DashboardSessao108({ owner, somenteConfirmados112 = false }: { owner: number; somenteConfirmados112?: boolean }) {
  const { client } = trpc.useUtils();
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, refetchOnWindowFocus: false } },
  }));
  useEffect(() => () => {
    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);
  return <trpc.Provider client={client} queryClient={queryClient} abortOnUnmount>
    <QueryClientProvider client={queryClient}>
      {!somenteConfirmados112 && <ObservacaoConsultas109 />}
      <DashboardConteudo108 owner={owner} somenteConfirmados112={somenteConfirmados112} />
    </QueryClientProvider>
  </trpc.Provider>;
}

export function DashboardConteudo108({ owner, somenteConfirmados112 = false }: { owner: number; somenteConfirmados112?: boolean }) {
  const { t, i18n } = useTranslation();
  const [, setLocation] = useLocation();
  const perfilQuery = trpc.dashboard.perfilSegura108.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const perfilConfirmado = !perfilQuery.isPending && !perfilQuery.isLoading && !perfilQuery.isFetching && !perfilQuery.isError && perfilQuery.data?.userId === owner;
  const gestor = perfilConfirmado && perfilQuery.data?.perfil === 'gestor';
  const isKoletor = perfilConfirmado && perfilQuery.data?.perfil === 'koletor';
  const carteiraQuery = trpc.dashboard.carteiraSegura108.useQuery(undefined, {
    retry: false, staleTime: 0, gcTime: 0, refetchOnMount: 'always', refetchOnWindowFocus: false,
  });
  const carteiraLoading = carteiraQuery.isPending || carteiraQuery.isLoading || carteiraQuery.isFetching;
  const carteiraFalhou = carteiraQuery.isError || (!!carteiraQuery.data && carteiraQuery.data.userId !== owner);
  const carteira = !carteiraFalhou && !carteiraLoading ? carteiraQuery.data : undefined;
  const parcial = !!carteira && !carteira.coverage.complete;
  const kpisLoading = carteiraLoading;
  const kpisFalhou = carteiraFalhou;
  const conferirKpis = carteiraQuery.refetch;
  const hojeLoading = carteiraLoading, hojeFetching = carteiraQuery.isFetching, hojeFalhou = carteiraFalhou;
  const atrasadasLoading = carteiraLoading, atrasadasFetching = carteiraQuery.isFetching, atrasadasFalhou = carteiraFalhou;
  const atencaoLoading = carteiraLoading, atencaoFetching = carteiraQuery.isFetching, atencaoFalhou = carteiraFalhou;
  const conferirHoje = carteiraQuery.refetch, conferirAtrasadas = carteiraQuery.refetch, conferirAtencao = carteiraQuery.refetch;
  const parcelasHojeData = carteira?.parcelasHoje, atrasadasData = carteira?.parcelasAtrasadas;
  const atencao = carteira?.atencao ?? undefined;
  const caixaQuery = trpc.dashboard.resumoCaixa.useQuery(undefined, { retry: false, enabled: gestor, refetchOnWindowFocus: false });
  const { data: resumoCaixa, isError: caixaFalhou, refetch: conferirCaixa } = caixaQuery;
  const caixaFetching = caixaQuery.isFetching;
  const caixaLoading = caixaQuery.isPending || caixaQuery.isLoading || caixaFetching;
  const caixa = !gestor || caixaFalhou || caixaLoading ? undefined : resumoCaixa;
  const graficosHabilitados = gestor && !!caixa;
  // Totais globais requerem carteira completa E Caixa confirmado; listas parciais são independentes.
  const kpis = gestor && carteira?.coverage.complete && caixa ? carteira.kpis ?? undefined : undefined;
  const { data: fluxoMensal, isLoading: fluxoCarregando, isFetching: fluxoFetching, isError: fluxoFalhou, refetch: conferirFluxo } = trpc.dashboard.fluxoMensal.useQuery(undefined, { retry: false, enabled: graficosHabilitados, refetchOnWindowFocus: false });
  const fluxoLoading = fluxoCarregando || fluxoFetching;
  const { data: tendencia, isLoading: tendenciaCarregando, isFetching: tendenciaFetching, isError: tendenciaFalhou, refetch: conferirTendencia } = trpc.dashboard.tendenciaJuros.useQuery(undefined, { retry: false, enabled: graficosHabilitados, refetchOnWindowFocus: false });
  const tendenciaLoading = tendenciaCarregando || tendenciaFetching;
  const scoreHabilitado = gestor && !!carteira?.coverage.complete && !!caixa;
  const { data: scoreData, isLoading: scoreCarregando, isFetching: scoreFetching, isError: scoreFalhou, refetch: conferirScore } = trpc.dashboard.scoreNegocio.useQuery(undefined, { retry: false, enabled: scoreHabilitado, refetchOnWindowFocus: false });
  const scoreLoading = scoreCarregando || scoreFetching;
  const relatorioDiarioMutation = trpc.whatsapp.relatorioDiario.useMutation({
    onSuccess: (data) => {
      window.open(data.whatsappUrl, '_blank');
      toast.success(`Relatório gerado! Recebido hoje: R$ ${data.totalRecebidoHoje.toFixed(2).replace('.', ',')}`);
    },
    onError: () => toast.error(t('toast_error.erro_ao_gerar_relatório_diário')),
  });

  const chartData = graficosHabilitados ? fluxoMensal ?? [] : [];
  const tendenciaData = graficosHabilitados ? tendencia ?? [] : [];
  const parcelasHoje = hojeFalhou || hojeLoading ? undefined : parcelasHojeData;
  const atrasadas = atrasadasFalhou || atrasadasLoading ? undefined : atrasadasData;
  const saude = kpis && !kpisFalhou && !kpisLoading ? saudeCarteiraDashboard(kpis.totalReceber, kpis.totalInadimplente) : null;
  const taxaInadimplencia = saude ? saude.taxaInadimplencia.toFixed(1) : '—';
  const kpisIndisponiveis = kpisFalhou || (!kpisLoading && !kpis) || (!!kpis && !kpisLoading && !saude);
  const fluxoIndisponivel = fluxoFalhou || (!fluxoLoading && !Array.isArray(fluxoMensal));
  const tendenciaIndisponivel = tendenciaFalhou || (!tendenciaLoading && !Array.isArray(tendencia));
  const consultasEmAndamento = carteiraQuery.isFetching || caixaFetching || fluxoFetching || tendenciaFetching || scoreFetching;
  const moedaCaixa = (valor: number | undefined) => valor !== undefined ? formatarMoeda(valor) : caixaLoading ? '...' : 'Indisponível';
  const numeroCaixa = (valor: number | undefined) => valor !== undefined ? String(valor) : caixaLoading ? '...' : 'Indisponível';
  const moedaKpi = (valor: number | undefined) => kpisIndisponiveis ? 'Indisponível' : kpisLoading ? '...' : valor === undefined ? 'Indisponível' : formatarMoeda(valor);
  const numeroKpi = (valor: number | undefined) => kpisIndisponiveis ? 'Indisponível' : kpisLoading ? '...' : valor === undefined ? 'Indisponível' : String(valor);
  const moedaAtencao = (valor: number | undefined) => atencaoFalhou ? 'Indisponível' : atencaoLoading ? '...' : valor === undefined ? 'Não confirmado' : formatarMoeda(valor);
  const numeroAtencao = (valor: number | undefined) => atencaoFalhou ? '—' : atencaoLoading ? '...' : valor === undefined ? 'Não confirmado' : String(valor);

  // Filtros de apresentação somente: não validam fontes nem flexibilizam guards108.
  // Zero numérico é dado; ausência, null e valores não finitos nunca viram zero.
  const numeroConfirmado112 = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor);
  const kpisConfirmados112 = !!kpis && !kpisIndisponiveis && !kpisLoading;
  const semanaConfirmada112 = !atencaoFalhou && !atencaoLoading && numeroConfirmado112(atencao?.venceSemana?.qtd) && numeroConfirmado112(atencao?.venceSemana?.valor);
  const atrasosConfirmados112 = !atencaoFalhou && !atencaoLoading && numeroConfirmado112(atencao?.atrasados30?.qtd) && numeroConfirmado112(atencao?.atrasados30?.valor);
  const fluxoConfirmado112 = somenteConfirmados112 && graficosHabilitados && !fluxoIndisponivel && !fluxoLoading && Array.isArray(fluxoMensal) && fluxoMensal.length > 0 && fluxoMensal.every(p => p && typeof p.dia === 'string' && numeroConfirmado112(p.valor));
  const tendenciaConfirmada112 = somenteConfirmados112 && graficosHabilitados && !tendenciaIndisponivel && !tendenciaLoading && Array.isArray(tendencia) && tendencia.length > 0 && tendencia.every(p => p && typeof p.mes === 'string' && numeroConfirmado112(p.valor));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-3xl text-foreground tracking-wide">{t('dashboard.title')}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 hidden sm:block">
            {new Date().toLocaleDateString(i18n.language === 'es' ? 'es-ES' : 'pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 sm:hidden">
            {new Date().toLocaleDateString(i18n.language === 'es' ? 'es-ES' : 'pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { if (gestor) relatorioDiarioMutation.mutate({}); }}
            disabled={!gestor || relatorioDiarioMutation.isPending}
            className="gap-1.5 border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 text-xs px-2.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{relatorioDiarioMutation.isPending ? t('common.generating') : t('dashboard.dailyReportButton')}</span>
            <span className="sm:hidden">{relatorioDiarioMutation.isPending ? '...' : t('dashboard.dailyReport')}</span>
          </Button>
          <Button size="sm" onClick={() => setLocation('/contratos/novo')} className="gap-1.5 text-xs px-2.5">
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('common.newContract')}</span>
            <span className="sm:hidden">{t('common.new')}</span>
          </Button>
        </div>
      </div>

      {somenteConfirmados112 && gestor && <LeituraDashboard142
        idioma={/^es(?:[-_]|$)/i.test(i18n.language) ? 'es' : 'pt'}
        leitura={resumirLeituraDashboard142({
          owner,
          carteiraEmConferencia: carteiraLoading,
          carteiraFalhou,
          carteira: carteira ? {
            version: carteira.version,
            userId: carteira.userId,
            dataReferencia: carteira.dataReferencia,
            coverage: { complete: carteira.coverage.complete },
          } : undefined,
          caixaEmConferencia: caixaLoading,
          caixaFalhou,
          caixaConfirmado: !!caixa,
        })}
      />}

      {relatorioDiarioMutation.isPending && <p role="status" className="text-sm text-warning">Aguardando a resposta da geração da prévia do relatório. O resultado ainda não está confirmado; este aviso não cancela nem repete a solicitação.</p>}
      {relatorioDiarioMutation.isError && <div role="status" className="text-sm text-warning">
        <ObservacaoDisponibilidade109 tipo="consulta" compacta />
        <p>Não foi possível confirmar a geração do relatório nesta tentativa. Este aviso não confirma envio, perda de registros nem autoriza reenvio.</p>
      </div>}
      {relatorioDiarioMutation.isSuccess && <p role="status" className="text-sm text-muted-foreground">Prévia gerada; confira o conteúdo no destino indicado pelo botão. A abertura e a conclusão manual não foram confirmadas pela plataforma.</p>}

      {!somenteConfirmados112 && !perfilConfirmado && <div role="status" className="text-sm text-warning">
        {perfilQuery.isFetching || perfilQuery.isLoading || perfilQuery.isPending
          ? 'Aguardando a leitura do perfil da sessão; dados globais não apresentados.'
          : 'Não foi possível confirmar a leitura do perfil da sessão; dados globais não apresentados.'} Isso não confirma mudança de permissão.
        <Button size="sm" variant="outline" disabled={perfilQuery.isFetching} onClick={() => { if (!perfilQuery.isFetching) void perfilQuery.refetch(); }}>Reconsultar perfil</Button>
      </div>}
      {/* Banner de acesso restrito para koletores */}
      {isKoletor && (
        <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 flex items-center gap-3">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
          <p className="text-sm text-warning">{t('dashboard.koletorBanner')}</p>
        </div>
      )}

      {(somenteConfirmados112 || parcial || (gestor && kpisIndisponiveis)) && (
        <div role={somenteConfirmados112 ? 'status' : 'alert'} className={somenteConfirmados112 ? 'text-sm text-muted-foreground space-y-2' : 'rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-warning space-y-2'}>
          {somenteConfirmados112 && <>
            <p>Exibindo apenas informações confirmadas. {carteira
              ? `${carteira.coverage.validatedContracts} contratos com valores incluídos neste resumo · ${carteira.coverage.unavailableContracts} fora dos valores deste resumo · ${carteira.coverage.scopedContracts} detectados.`
              : 'Contagens de contratos ainda não confirmadas nesta consulta.'}</p>
            <a href="/emprestimos" className="underline">Ver todos os empréstimos</a>
            {!perfilConfirmado && <Button size="sm" variant="outline" disabled={perfilQuery.isFetching} onClick={() => { if (!perfilQuery.isFetching) void perfilQuery.refetch(); }}>Reconsultar perfil</Button>}
          </>}
          {!somenteConfirmados112 && kpisFalhou && !carteiraQuery.isError && <ObservacaoDisponibilidade109 tipo="consulta" compacta />}
          {!somenteConfirmados112 && parcial && carteira && <>
            <ObservacaoDisponibilidade109 tipo="parcial" compacta />
            <p>Consulta parcial: {carteira.coverage.scopedContracts} contratos detectados, {carteira.coverage.validatedContracts} validados e {carteira.coverage.unavailableContracts} indisponíveis. Valores e listas apresentados abrangem apenas os validados.</p>
            {carteira.coverage.scopedContracts > 0 && carteira.coverage.validatedContracts === 0 && <p>A consulta detectou contratos, mas não conseguiu validar nenhum; valores e pendências não estão confirmados. Isso não é uma carteira vazia.</p>}
            {carteira.coverage.unavailableContracts > 0 && <p>A consulta encontrou registros de empréstimos indisponíveis, mas não confirmou seus vínculos ou valores. Confira-os em Empréstimos; não recadastre com base neste aviso.</p>}
            <a href="/emprestimos" className="underline">Conferir os contratos validados e os registros indisponíveis em Empréstimos</a>
          </>}
          {gestor && kpisIndisponiveis && <>
          {!somenteConfirmados112 && <p>{parcial ? 'Carteira parcial; totais globais ainda não confirmados.' : kpisFalhou ? 'Não foi possível confirmar a consulta da carteira desta sessão; isso não comprova ausência ou perda de registros.' : caixaLoading ? 'Aguardando conferência do Caixa; totais globais ainda não confirmados.' : caixaFalhou || !caixa ? 'Caixa não confirmado; totais globais indisponíveis.' : !kpis ? 'Não foi possível confirmar os dados financeiros desta consulta.' : 'Base da carteira inconsistente; conferência necessária.'} Totais globais, saúde e score da carteira não apresentados. O Caixa é conferido separadamente, sem recalcular dívidas. Reconsulte apenas a leitura; não recadastre uma dívida com base neste aviso.</p>}
          <Button size="sm" variant="outline" disabled={consultasEmAndamento} onClick={() => {
            if (!gestor || consultasEmAndamento) return;
            void conferirKpis(); void conferirCaixa();
            // Uma única consulta alimenta carteira, hoje, atrasos e atenção.
            if (caixa) { void conferirFluxo(); void conferirTendencia(); }
            if (scoreHabilitado) void conferirScore();
          }}>Reconsultar dados</Button>
          </>}
        </div>
      )}

      {gestor && caixaFalhou && <div role="alert" className="text-sm text-warning">{!somenteConfirmados112 && <>Consulta do Caixa indisponível para conferência. Saldo e recebimentos não estão confirmados; isso não confirma valores zerados nem perda de registros. </>}<Button size="sm" variant="outline" disabled={caixaFetching} onClick={() => { if (gestor && !caixaFetching) void conferirCaixa(); }}>Reconsultar Caixa</Button></div>}

      {/* KPI Cards - ocultos para koletores */}
      {gestor && <div className="grid grid-cols-3 md:grid-cols-3 xl:grid-cols-6 gap-2 sm:gap-4">
        {(!somenteConfirmados112 || numeroConfirmado112(caixa?.saldoTotal)) && <KPICard title={t('dashboard.balance')} value={moedaCaixa(caixa?.saldoTotal)} icon={Wallet} variant="default" subtitle={t('dashboard.allAccounts')} />}
        {(!somenteConfirmados112 || numeroConfirmado112(caixa?.capitalCirculacao)) && <KPICard title={t('dashboard.capital')} value={moedaCaixa(caixa?.capitalCirculacao)} icon={TrendingUp} variant="primary" subtitle={somenteConfirmados112 && !numeroConfirmado112(caixa?.contratosAtivos) ? undefined : `${numeroCaixa(caixa?.contratosAtivos)} ${t('dashboard.activeContracts')}`} />}
        {(!somenteConfirmados112 || (kpisConfirmados112 && numeroConfirmado112(kpis?.totalReceber))) && <KPICard title={t('dashboard.toReceive2')} value={moedaKpi(kpis?.totalReceber)} icon={DollarSign} variant="success" subtitle={t('dashboard.pendingInstallments')} />}
        {(!somenteConfirmados112 || (kpisConfirmados112 && numeroConfirmado112(kpis?.totalInadimplente))) && <KPICard title={t('dashboard.delinquency')} value={moedaKpi(kpis?.totalInadimplente)} icon={AlertTriangle} variant="danger" subtitle={somenteConfirmados112 && !numeroConfirmado112(kpis?.qtdInadimplentes) ? undefined : `${numeroKpi(kpis?.qtdInadimplentes)} clientes · ${taxaInadimplencia}%`} />}
        {(!somenteConfirmados112 || (kpisConfirmados112 && numeroConfirmado112(kpis?.jurosPendentes))) && <KPICard title={t('dashboard.interest')} value={moedaKpi(kpis?.jurosPendentes)} icon={TrendingDown} variant="warning" subtitle={t('dashboard.accumulated')} />}
        {(!somenteConfirmados112 || (kpisConfirmados112 && numeroConfirmado112(kpis?.qtdVenceHoje))) && <KPICard title={t('dashboard.dueToday')} value={numeroKpi(kpis?.qtdVenceHoje)} icon={CalendarClock} variant={!kpisFalhou && kpis?.qtdVenceHoje ? "warning" : "default"} subtitle={somenteConfirmados112 && !numeroConfirmado112(kpis?.valorVenceHoje) ? undefined : moedaKpi(kpis?.valorVenceHoje)} />}
      </div>}

      {gestor && parcial && carteira.kpis && (!somenteConfirmados112 || numeroConfirmado112(carteira.kpis.totalReceber) || numeroConfirmado112(carteira.kpis.totalInadimplente) || (numeroConfirmado112(carteira.kpis.qtdVenceHoje) && numeroConfirmado112(carteira.kpis.valorVenceHoje))) && <Card className="border-warning/30">
        <CardHeader><CardTitle className="text-sm">Subtotais — contratos validados somente</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>Não representam toda a carteira. Referência registrada51: {carteira.dataReferencia} (Brasília); não é cotação de baixa ou multa dinâmica.</p>
          {(!somenteConfirmados112 || numeroConfirmado112(carteira.kpis.totalReceber)) && <p>A receber (validados somente): {formatarMoeda(carteira.kpis.totalReceber)}</p>}
          {(!somenteConfirmados112 || numeroConfirmado112(carteira.kpis.totalInadimplente)) && <p>Em atraso (validados somente): {formatarMoeda(carteira.kpis.totalInadimplente)}</p>}
          {(!somenteConfirmados112 || (numeroConfirmado112(carteira.kpis.qtdVenceHoje) && numeroConfirmado112(carteira.kpis.valorVenceHoje))) && <p>Vencendo na data da consulta (validados somente): {carteira.kpis.qtdVenceHoje} · {formatarMoeda(carteira.kpis.valorVenceHoje)}</p>}
        </CardContent>
      </Card>}
      {!somenteConfirmados112 && gestor && parcial && !carteira.kpis && <p role="status">Nenhum contrato com valores confirmados nesta consulta. Dívidas e totais continuam desconhecidos.</p>}

      {/* Barra de saúde financeira */}
      {gestor && kpis && saude && kpis.totalReceber > 0 && (
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t('dashboard.portfolioHealth')}</span>
              <span className="text-xs text-muted-foreground">{t('dashboard.delinquencyRate')}: <span className={`font-bold ${parseFloat(taxaInadimplencia) > 15 ? 'text-primary' : parseFloat(taxaInadimplencia) > 8 ? 'text-warning' : 'text-success'}`}>{taxaInadimplencia}%</span></span>
            </div>
            <div className="flex gap-1 h-3 rounded-full overflow-hidden">
              <div className="bg-success rounded-l-full transition-all" style={{ width: `${100 - saude.taxaInadimplencia}%` }} />
              <div className="bg-primary rounded-r-full transition-all" style={{ width: `${saude.taxaInadimplencia}%` }} />
            </div>
            <div className="flex justify-between mt-1.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-success" /> {t('dashboard.onTime')}: {formatarMoeda(saude.emDia)}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-primary" /> {t('dashboard.delinquent')}: {formatarMoeda(kpis.totalInadimplente)}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {gestor && kpis && saude && kpis.totalReceber === 0 && <p className="text-xs text-muted-foreground">Sem valores em aberto na carteira.</p>}

      {/* Score do Negócio + Precisa de Atenção */}
      {gestor && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Score do Negócio */}
          {(!somenteConfirmados112 || (scoreHabilitado && !scoreFalhou && !scoreLoading && scoreData &&
            (scoreData.score === null || numeroConfirmado112(scoreData.score)) &&
            (scoreData.taxaRecebimento === null || numeroConfirmado112(scoreData.taxaRecebimento)) &&
            (scoreData.inadimplencia === null || numeroConfirmado112(scoreData.inadimplencia)) &&
            numeroConfirmado112(scoreData.totalRecebido) && numeroConfirmado112(scoreData.denominador) &&
            typeof scoreData.dataReferencia === 'string' && typeof scoreData.base === 'string')) && <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Target className="h-3.5 w-3.5" /> {t('dashboard.businessScore')}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3">
              {!scoreHabilitado ? <p className="text-sm text-warning">Score não confirmado: é necessária carteira completa e Caixa validado. Não é score zero.</p> : scoreFalhou || (!scoreLoading && !scoreData) ? <div role="alert" className="text-sm text-warning">Não foi possível confirmar o resultado da consulta do score; isso não confirma score zero. <Button size="sm" variant="outline" disabled={scoreFetching} onClick={() => { if (scoreHabilitado && !scoreFetching) void conferirScore(); }}>Reconsultar score</Button></div>
                : scoreLoading ? <p className="text-sm text-muted-foreground">Carregando score...</p>
                : !scoreData ? null
                : scoreData.score === null ? <p className="text-sm text-muted-foreground">Sem base financeira para score (leitura vazia confirmada).</p>
                : <ScoreCircle score={scoreData.score} />}
              {scoreHabilitado && !scoreFalhou && !scoreLoading && scoreData && (
              <div className="w-full space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Recebido / base histórica</span>
                  <span className="text-success font-medium">{scoreData.taxaRecebimento === null ? '—' : `${scoreData.taxaRecebimento.toFixed(1)}%`}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Atraso / mesma base histórica</span>
                  <span className="text-primary font-medium">{scoreData.inadimplencia === null ? '—' : `${scoreData.inadimplencia.toFixed(1)}%`}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Recebido no ledger (histórico)</span>
                  <span className="text-foreground font-medium">{formatarMoeda(scoreData.totalRecebido)}</span>
                </div>
                <p className="text-xs text-muted-foreground">Denominador: {formatarMoeda(scoreData.denominador)} = recebido + aberto validado. Referência: {scoreData.dataReferencia} (Brasília).</p>
                <p className="text-xs text-muted-foreground">{scoreData.base}</p>
              </div>
              )}
            </CardContent>
          </Card>}

          {/* Precisa de Atenção */}
          <Card className="border-warning/20 md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-warning uppercase tracking-wide flex items-center gap-2">
                <ShieldAlert className="h-3.5 w-3.5" /> {t('dashboard.needsAttention')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {parcial && <p className="text-xs text-warning">Alertas — parcelas confirmadas somente; pode haver outras pendências não confirmadas.</p>}
              {!somenteConfirmados112 && atencaoFalhou && <div role="alert" className="text-sm text-warning">Não foi possível confirmar a consulta dos alertas financeiros. <Button size="sm" variant="outline" disabled={atencaoFetching} onClick={() => { if (!atencaoFetching) void conferirAtencao(); }}>Reconsultar alertas</Button></div>}
              {/* Vence esta semana */}
              {(!somenteConfirmados112 || semanaConfirmada112) && <div
                className="flex items-center justify-between p-3 rounded-lg bg-warning/5 border border-warning/20 cursor-pointer hover:border-warning/40 transition-colors"
                onClick={() => setLocation('/parcelas')}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-warning/15">
                    <Clock className="h-4 w-4 text-warning" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">{t('dashboard.dueThisWeek')}</div>
                    <div className="text-xs text-muted-foreground">{numeroAtencao(atencao?.venceSemana.qtd)} {t('dashboard.installmentsNext7Days')}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-warning">{moedaAtencao(atencao?.venceSemana.valor)}</div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                </div>
              </div>}

              {/* Inadimplentes +30 dias */}
              {(!somenteConfirmados112 || atrasosConfirmados112) && <div
                className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20 cursor-pointer hover:border-primary/40 transition-colors"
                onClick={() => setLocation('/parcelas?status=atrasada')}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/15">
                    <AlertTriangle className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">{t('dashboard.overdueMore30Days')}</div>
                    <div className="text-xs text-muted-foreground">{numeroAtencao(atencao?.atrasados30.qtd)} {t('dashboard.clientsWithSeriousDelay')}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-primary">{moedaAtencao(atencao?.atrasados30.valor)}</div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground ml-auto" />
                </div>
              </div>}

              {/* Atalhos rápidos */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <Button variant="outline" size="sm" className="text-xs h-8 gap-1" onClick={() => setLocation('/emprestimos')}>
                  <Zap className="h-3 w-3" /> {t('dashboard.loans')}
                </Button>
                <Button variant="outline" size="sm" className="text-xs h-8 gap-1" onClick={() => setLocation('/clientes')}>
                  <Users className="h-3 w-3" /> {t('dashboard.clients2')}
                </Button>
                <Button variant="outline" size="sm" className="text-xs h-8 gap-1" onClick={() => setLocation('/caixa')}>
                  <Wallet className="h-3 w-3" /> {t('dashboard.cashbox')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts + Lists */}
      {gestor && <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Fluxo Mensal */}
        {(!somenteConfirmados112 || fluxoConfirmado112) && <Card className="xl:col-span-2 border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {t('dashboard.cashFlowWeek')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!graficosHabilitados ? <p className="text-sm text-warning">Fluxo não confirmado: Caixa validado necessário.</p> : fluxoIndisponivel ? <div role="alert" className="text-sm text-warning">Consulta do fluxo indisponível; valores não confirmados, não necessariamente zerados. <Button size="sm" variant="outline" disabled={fluxoFetching} onClick={() => { if (graficosHabilitados && !fluxoFetching) void conferirFluxo(); }}>Reconsultar fluxo</Button></div> : fluxoLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorEntrada" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="oklch(0.55 0.18 145)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="oklch(0.55 0.18 145)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.01 240)" />
                <XAxis dataKey="dia" tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: 'oklch(0.14 0.008 240)', border: '1px solid oklch(0.22 0.01 240)', borderRadius: '8px' }}
                  labelStyle={{ color: 'oklch(0.95 0.005 240)' }}
                  formatter={(v: number) => [formatarMoeda(v), t('dashboard.received')]}
                />
                <Area type="monotone" dataKey="valor" stroke="oklch(0.55 0.18 145)" strokeWidth={2} fill="url(#colorEntrada)" />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>}

        {/* Resumo Rápido */}
        {(!somenteConfirmados112 || numeroConfirmado112(caixa?.recebidoHoje) || numeroConfirmado112(caixa?.contratosAtivos) || (kpisConfirmados112 && numeroConfirmado112(kpis?.valorVenceHoje))) && <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {t('dashboard.dailySummary')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(!somenteConfirmados112 || numeroConfirmado112(caixa?.recebidoHoje)) && <div className="flex items-center justify-between p-3 rounded-lg bg-success/10 border border-success/20">
              <div>
                <div className="text-xs text-muted-foreground">{t('dashboard.received')}</div>
                <div className="font-display text-lg text-success">{moedaCaixa(caixa?.recebidoHoje)}</div>
              </div>
              <ArrowUpRight className="h-5 w-5 text-success" />
            </div>}
            {(!somenteConfirmados112 || (kpisConfirmados112 && numeroConfirmado112(kpis?.valorVenceHoje))) && <div className="flex items-center justify-between p-3 rounded-lg bg-primary/10 border border-primary/20">
              <div>
                <div className="text-xs text-muted-foreground">{t('dashboard.dueToday')}</div>
                <div className="font-display text-lg text-primary">{moedaKpi(kpis?.valorVenceHoje)}</div>
              </div>
              <Clock className="h-5 w-5 text-primary" />
            </div>}
            {(!somenteConfirmados112 || numeroConfirmado112(caixa?.contratosAtivos)) && <div className="flex items-center justify-between p-3 rounded-lg bg-muted border border-border">
              <div>
                <div className="text-xs text-muted-foreground">{t('dashboard.activeContracts2')}</div>
                <div className="font-display text-lg text-foreground">{numeroCaixa(caixa?.contratosAtivos)}</div>
              </div>
              <BarChart2 className="h-5 w-5 text-muted-foreground" />
            </div>}
          </CardContent>
        </Card>}
      </div>}

      {/* Tendência de Juros Recebidos (últimos 6 meses) */}
      {gestor && (!somenteConfirmados112 || tendenciaConfirmada112) && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-2">
              <BarChart2 className="h-3.5 w-3.5" /> {t('dashboard.receivingTrend')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!graficosHabilitados ? <p className="text-sm text-warning">Tendência não confirmada: Caixa validado necessário.</p> : tendenciaIndisponivel ? <div role="alert" className="text-sm text-warning">Consulta da tendência indisponível; valores não confirmados, não necessariamente zerados. <Button size="sm" variant="outline" disabled={tendenciaFetching} onClick={() => { if (graficosHabilitados && !tendenciaFetching) void conferirTendencia(); }}>Reconsultar tendência</Button></div> : tendenciaLoading ? <p className="text-sm text-muted-foreground">Carregando...</p> : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={tendenciaData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.01 240)" vertical={false} />
                <XAxis dataKey="mes" tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: 'oklch(0.14 0.008 240)', border: '1px solid oklch(0.22 0.01 240)', borderRadius: '8px' }}
                  labelStyle={{ color: 'oklch(0.95 0.005 240)' }}
                  formatter={(v: number) => [formatarMoeda(v), t('dashboard.received')]}
                />
                <Bar dataKey="valor" fill="oklch(0.55 0.22 25)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {/* Parcelas Vencendo Hoje + Atrasadas */}
      {(parcelasHoje !== undefined || atrasadas !== undefined) && <p className="text-xs text-muted-foreground">Até 5 parcelas exibidas por lista; a consulta retorna no máximo 20 por lista. As contagens dos títulos são da amostra, não de toda a carteira. Use Ver todas para conferir a lista.</p>}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Vencendo Hoje */}
        {(!somenteConfirmados112 || parcelasHoje !== undefined) && <Card className="border-warning/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-warning uppercase tracking-wide flex items-center gap-2">
                <Clock className="h-4 w-4" />
                {t('dashboard.dueTodayTitle')} ({hojeFalhou ? '—' : parcelasHoje?.length ?? '...'})
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => setLocation('/parcelas')}>
                {t('dashboard.viewAll')} <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {hojeFalhou && <div role="alert" className="text-sm text-warning">Consulta de parcelas não confirmada; isso não comprova ausência ou perda de registros. Reconsulte apenas a leitura. <Button size="sm" variant="outline" disabled={hojeFetching} onClick={() => { if (!hojeFetching) void conferirHoje(); }}>Reconsultar parcelas de hoje</Button></div>}
            {hojeLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
            {parcial && <p className="text-xs text-warning">Parcelas de hoje — validadas somente; lista parcial.</p>}
            {parcelasHoje?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">{parcial ? 'Nenhuma parcela confirmada nesta seleção; pode haver pendências nos registros indisponíveis.' : 'Nenhuma parcela vencendo nesta data na seleção validada.'}</p>
            )}
            {parcelasHoje?.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border hover:border-warning/30 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{p.clienteNome}</div>
                  <div className="text-xs text-muted-foreground">{t('common.installment')} {p.numeroParcela}/{p.totalParcelas}</div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <div className="text-sm font-semibold text-warning">{formatarMoeda(p.valorAtualizado)}</div>
                  <StatusBadge status="vencendo_hoje" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>}

        {/* Atrasadas */}
        {(!somenteConfirmados112 || atrasadas !== undefined) && <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-primary uppercase tracking-wide flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                {t('dashboard.overdueTitle')} ({atrasadasFalhou ? '—' : atrasadas?.length ?? '...'})
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => setLocation('/parcelas?status=atrasada')}>
                {t('dashboard.viewAll')} <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {atrasadasFalhou && <div role="alert" className="text-sm text-warning">Consulta de parcelas não confirmada; isso não comprova ausência ou perda de registros. Reconsulte apenas a leitura. <Button size="sm" variant="outline" disabled={atrasadasFetching} onClick={() => { if (!atrasadasFetching) void conferirAtrasadas(); }}>Reconsultar parcelas atrasadas</Button></div>}
            {atrasadasLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
            {parcial && <p className="text-xs text-warning">Parcelas atrasadas — validadas somente; lista parcial.</p>}
            {atrasadas?.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">{parcial ? 'Nenhuma parcela confirmada nesta seleção; pode haver pendências nos registros indisponíveis.' : 'Nenhuma parcela atrasada na seleção validada.'}</p>
            )}
            {atrasadas?.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20 hover:border-primary/40 transition-colors">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{p.clienteNome}</div>
                  <div className="text-xs text-muted-foreground">{p.diasAtraso} {t('dashboard.daysOverdue')}</div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <div className="text-sm font-semibold text-primary">{formatarMoeda(p.valorAtualizado)}</div>
                  <StatusBadge status="atrasada" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>}
      </div>
    </div>
  );
}
