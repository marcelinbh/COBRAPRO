import { arquivada51, parcelaAberta51, valorOperacional51, rotuloValorOperacional51, somaOperacional51, somaAdicional51, somaRecebidoHistorico51, contagensParcelas51, referenciaMonetaria51, valorConfirmado51, statusParcela51, REFERENCIA51, type Arquivo51 } from "@/lib/obrigacoes51Apresentacao";
import { useTranslation } from 'react-i18next';
import { useState, useMemo, useRef, useEffect } from "react";
import { hashKey } from "@tanstack/react-query";
import { int32_51 } from "../../../shared/obrigacoes51";
import { AVISO_COBERTURA90 } from "../../../shared/parcelas90Leitura";
import { consultaCalendarioPronta90, sessaoCalendario90, coberturaCalendario90, novoEpochCalendario90, selecaoCalendarioViva90, criterioCalendario90, filtrarCobradorCalendario91, type EpochCalendario90, type SelecaoCalendario90 } from "@/lib/calendarioCobertura90";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, Calendar, List, LayoutGrid, X, MessageCircle, CheckCircle } from "lucide-react";
import { dataHojeBrasilia, dataVencimentoCivil, formatarData, formatarMoeda } from "../../../shared/finance";
import { statusCalendarioParcela } from "../../../shared/parcelasCalendar";
import { useLocation, useSearch } from "wouter";
import { RecebimentoValidado } from "@/components/RecebimentoValidado";
import { ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
import { TriagemAgenda143 } from "@/components/TriagemAgenda143";
import { resumirTriagemAgenda143, rotulosTriagemAgenda143 } from "@/lib/triagemAgenda143";

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Parcela = any;

export function chaveCalendario(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function agruparParcelasCalendario(parcelas: Parcela[]): Map<string, Parcela[]> {
  const map = new Map<string, Parcela[]>();
  parcelas.forEach(p => {
    // DATE inválido não deve deslocar uma parcela para um dia inventado.
    try {
      const key = dataVencimentoCivil(p.dataVencimento);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    } catch { /* Sem vencimento civil válido, não incluir na agenda. */ }
  });
  return map;
}

export function semanaCalendario(hoje: string, offset = 0): Date[] {
  // Dates internos representam apenas dias civis; usar exclusivamente getters UTC.
  const inicio = new Date(`${hoje}T12:00:00Z`);
  inicio.setUTCDate(inicio.getUTCDate() - inicio.getUTCDay() + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const dia = new Date(inicio);
    dia.setUTCDate(dia.getUTCDate() + i);
    return dia;
  });
}

export function mensagemCalendario(parcela: Parcela, hoje = dataHojeBrasilia()): string {
  const vencimento = dataVencimentoCivil(parcela.dataVencimento);
  const data = formatarData(vencimento);
  const descricao = vencimento < hoje ? `está em atraso (vencimento: ${data})` :
    vencimento === hoje ? `vence hoje (${data})` : `vence em ${data}`;
  // A agenda não tem cotação autoritativa: não informar original/residual como total.
  return `Olá ${parcela.clienteNome || 'cliente'}, lembrete: sua parcela ${parcela.numeroParcela}/${parcela.totalParcelas ?? parcela.numeroParcelas} ${descricao}. O total e eventuais encargos devem ser confirmados na cotação atual antes do pagamento.`;
}

export default function Calendario() {
  const { t, i18n } = useTranslation();
  // Ownership143: agenda — textos locais PT/ES, sem alteração do catálogo global.
  const idiomaTriagem143 = i18n?.resolvedLanguage ?? i18n?.language;
  const textosTriagem143 = rotulosTriagemAgenda143(idiomaTriagem143);
  const hoje = dataHojeBrasilia();
  const [anoHoje, mesHoje, diaHoje] = hoje.split("-").map(Number);
  const [mes, setMes] = useState(mesHoje - 1);
  const [ano, setAno] = useState(anoHoje);
  const [modo, setModo] = useState<"mensal" | "semanal" | "lista">("mensal");
  const [semanaOffset, setSemanaOffset] = useState(0);
  const [arquivo, setArquivo] = useState<Arquivo51>("operacional");
  const [filtroKoletor, setFiltroKoletor] = useState<string>("todos");
  const [diaSelecionado, setDiaSelecionado] = useState<number | null>(null);
  const [route, navigate] = useLocation();
  const search = useSearch();
  const [mount] = useState(() => novoEpochCalendario90('calendario-mount'));
  // Mesma política auth existente; sem useAuth duplicar storage/defaults.
  // A identidade só é adotada após historicoSessao FRESCA própria desta montagem.
  const auth = trpc.auth.me.useQuery(undefined, {
    retry: false, refetchOnMount: false, refetchOnWindowFocus: false,
  });
  const parsedOwner = int32_51.safeParse(auth.data?.id);
  const ownerId = parsedOwner.success ? parsedOwner.data : null;
  const authPronta = ownerId !== null && consultaCalendarioPronta90(auth);
  const routePronta = route === '/calendario';
  const criterio = JSON.stringify([route, search, arquivo, filtroKoletor, ano, mes, modo, semanaOffset, diaSelecionado, hoje]);
  const sessaoRef = useRef<EpochCalendario90 | null>(null);
  const authKey = JSON.stringify([mount.epoch, ownerId, authPronta, routePronta, criterio]);
  if (sessaoRef.current?.key !== authKey) sessaoRef.current = novoEpochCalendario90(authKey);
  const sessaoEpoch = sessaoRef.current!;
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authPronta && routePronta, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false,
    queryKeyHashFn: key => hashKey(['calendario90-sessao', mount.epoch, sessaoEpoch.epoch, ownerId, key]),
    trpc: { abortOnUnmount: true },
  });
  const parsedSession = sessaoCalendario90.safeParse(session.data);
  const scope = parsedSession.success && parsedSession.data.ownerId === ownerId ? parsedSession.data : null;
  const identidadePronta = authPronta && routePronta && consultaCalendarioPronta90(session) && scope !== null;
  const dadosRef = useRef<EpochCalendario90 | null>(null);
  // Fetching da própria query NÃO participa da key; máscara não vira loop de remount.
  const dadosKey = JSON.stringify([sessaoEpoch.epoch, scope?.sessionScope, identidadePronta, criterio]);
  if (dadosRef.current?.key !== dadosKey) dadosRef.current = novoEpochCalendario90(dadosKey);
  const dadosEpoch = dadosRef.current!;
  // Sem range de mês no servidor: semanal original pode cruzar mês/ano.
  // Cobertura/A continuam pré-filtro; nenhum oitavo filtro/koletorId é inventado.
  const inputCobertura = useMemo(() => ({ arquivo, sessionScope: scope?.sessionScope ?? '' }), [arquivo, scope?.sessionScope]);
  const query = trpc.parcelas.listCobertura90.useQuery(inputCobertura, {
    enabled: identidadePronta, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false,
    queryKeyHashFn: key => hashKey(['calendario90-dados', mount.epoch, dadosEpoch.epoch, ownerId, scope?.sessionScope, criterio, key]),
    trpc: { abortOnUnmount: true },
  });
  const cobertura = identidadePronta && consultaCalendarioPronta90(query)
    ? coberturaCalendario90(query.data, ownerId, hoje) : null;
  const pronta = cobertura !== null;
  const selectionRef = useRef<SelecaoCalendario90 | null>(null);
  if (selectionRef.current?.epoch !== dadosEpoch || selectionRef.current?.data !== cobertura || selectionRef.current?.pronta !== pronta) {
    selectionRef.current = Object.freeze({ epoch: dadosEpoch, data: cobertura, pronta });
  }
  const selecao = selectionRef.current!;
  const live = useRef<SelecaoCalendario90 | null>(null);
  live.current = selecao; // Revoga antes de cleanup, inclusive máscara e ABA.
  useEffect(() => {
    live.current = selecao;
    return () => { if (live.current === selecao) live.current = null; };
  }, [selecao]);
  const atual = () => selecaoCalendarioViva90(live.current, selecao);
  const revogar = () => { live.current = null; };
  const trocarArquivo = (v: Arquivo51) => { if (v !== arquivo) { revogar(); setArquivo(v); } };
  const trocarKoletor = (v: string) => { if (v !== filtroKoletor) { revogar(); setFiltroKoletor(v); } };
  const trocarModo = (v: 'mensal' | 'semanal' | 'lista') => { if (v !== modo) { revogar(); setModo(v); } };
  const selecionarDia = (v: number | null) => { if (v !== diaSelecionado) { revogar(); setDiaSelecionado(v); } };
  const moverSemana = (v: number) => { if (v !== semanaOffset) { revogar(); setSemanaOffset(v); } };
  const retryFlight = useRef<SelecaoCalendario90 | null>(null);
  const isFetching = auth.isFetching || session.isFetching || query.isFetching;
  const isError = !!auth.isError || !!auth.error || !!session.isError || !!session.error || !!query.isError || !!query.error ||
    (authPronta && consultaCalendarioPronta90(session) && !scope) ||
    (identidadePronta && consultaCalendarioPronta90(query) && !cobertura) || !routePronta;
  // Apresentação apenas: resposta auth rejeitada não prova ausência de conta/registro.
  const leituraNaoConfirmada109 = isError || (consultaCalendarioPronta90(auth) && ownerId === null);
  // Retentar apenas auth: dados/sessão são montados automaticamente após readiness.
  // Não usa resultado tardio de Promise, não chama query antiga após await.
  const refetch = async () => {
    if (live.current !== selecao || retryFlight.current) return;
    retryFlight.current = selecao; revogar();
    try { await auth.refetch(); } catch { /* Observer mantém máscara; sem fallback. */ }
    finally { if (retryFlight.current === selecao) retryFlight.current = null; }
  };
  const parcelasRaw = cobertura?.rows;
  const parcial = cobertura?.coverage.complete === false;
  // Extensão91 pertence a contratos B pré-filtro; DTO de parcela continua alias51.
  const filtroCobrador = useMemo(() => filtrarCobradorCalendario91(cobertura, filtroKoletor), [cobertura, filtroKoletor]);
  const filtroKoletorBloqueado = filtroCobrador.bloqueado;
  const coletoresQuery = trpc.cobradores.list.useQuery(undefined, {
    enabled: identidadePronta, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false,
    queryKeyHashFn: (key: unknown) => hashKey(['calendario90-cobradores', mount.epoch, dadosEpoch.epoch, ownerId, scope?.sessionScope, key]),
    trpc: { abortOnUnmount: true },
  });
  const koletores = pronta && coletoresQuery && consultaCalendarioPronta90(coletoresQuery) && Array.isArray(coletoresQuery.data)
    ? coletoresQuery.data : [];
  // Observa a mesma consulta auxiliar; não corrige endpoint nem infere vínculos.
  const listaCobradoresConfirmada109 = !!(pronta && coletoresQuery && consultaCalendarioPronta90(coletoresQuery) && Array.isArray(coletoresQuery.data));
  // Mesmo se a leitura dos cobradores falhar, Todos precisa continuar acessível.
  const mostrarFiltroKoletor = koletores.length > 0 || filtroKoletor !== 'todos';
  // Filtrar por cobrador
  const parcelas = useMemo(() => {
    if (!parcelasRaw || filtroKoletorBloqueado) return [];
    return filtroCobrador.rows
      .map((p: Parcela) => {
        try {
          return { ...p, status: statusCalendarioParcela(statusParcela51(p), dataVencimentoCivil(p.dataVencimento), hoje) };
        } catch { return p; }
      });
  }, [parcelasRaw, filtroCobrador, filtroKoletorBloqueado, hoje]);

  // Agrupar parcelas por dia
  const parcelasPorDia = useMemo(() => agruparParcelasCalendario(parcelas), [parcelas]);

  // Gerar dias do mês
  const primeiroDia = new Date(Date.UTC(ano, mes, 1)).getUTCDay();
  const diasNoMes = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const dias: (number | null)[] = [...Array(primeiroDia).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => i + 1)];
  while (dias.length % 7 !== 0) dias.push(null);

  // Semana atual
  const diasSemana = useMemo(() => semanaCalendario(hoje, semanaOffset), [hoje, semanaOffset]);

  const navMes = (delta: number) => {
    revogar();
    let novoMes = mes + delta;
    let novoAno = ano;
    if (novoMes < 0) { novoMes = 11; novoAno--; }
    if (novoMes > 11) { novoMes = 0; novoAno++; }
    setMes(novoMes);
    setAno(novoAno);
  };

  const getDiaInfo = (diaNum: number, mesNum = mes, anoNum = ano) => {
    const key = chaveCalendario(anoNum, mesNum, diaNum);
    const ps = parcelasPorDia.get(key) ?? [];
    const atrasadas = ps.filter(p => p.status === 'atrasada').length;
    const vencendo = ps.filter(p => p.status === 'vencendo_hoje').length;
    const pendentes = ps.filter(p => p.status === 'pendente').length;
    const pagas = ps.filter(p => p.status === 'paga').length;
    const total = somaOperacional51(ps);
    const estado = cobertura ? criterioCalendario90(cobertura, ps.length, filtroKoletorBloqueado) : null;
    return { ps, atrasadas, vencendo, pendentes, pagas, total, desconhecido: estado?.desconhecido ?? true };
  };

  const getDiaInfoFromDate = (date: Date) => getDiaInfo(date.getUTCDate(), date.getUTCMonth(), date.getUTCFullYear());

  const isHoje = (dia: number, mesNum = mes, anoNum = ano) =>
    dia === diaHoje && mesNum === mesHoje - 1 && anoNum === anoHoje;

  // Resumo do mês
  const parcelasMes = Array.from(parcelasPorDia.entries())
    .filter(([data]) => data.startsWith(chaveCalendario(ano, mes, 1).slice(0, 7) + "-"))
    .flatMap(([, ps]) => ps);
  const contagens = contagensParcelas51(parcelasMes);
  const totalMes = somaOperacional51(parcelasMes); // Subtotal somente B; nunca total global.
  const estadoMes = cobertura ? criterioCalendario90(cobertura, parcelasMes.length, filtroKoletorBloqueado) : null;
  const adicionalMes = somaAdicional51(parcelasMes);
  const recebidoMes = somaRecebidoHistorico51(parcelasMes);

  // Parcelas do dia selecionado
  const parcelasDiaSelecionado = diaSelecionado
    ? (parcelasPorDia.get(chaveCalendario(ano, mes, diaSelecionado)) ?? [])
    : [];

  // Ownership143: usa as mesmas referências B já filtradas (arquivo AND cobrador).
  // Semanal cruza mês/ano; seleção de dia restringe o período, nunca o substitui.
  const diasTriagem143 = new Set(diasSemana.map(d => d.toISOString().slice(0, 10)));
  const periodoTriagem143 = modo === 'semanal'
    ? Array.from(parcelasPorDia.entries()).filter(([data]) => diasTriagem143.has(data)).flatMap(([, ps]) => ps)
    : parcelasMes;
  const diaTriagem143 = diaSelecionado === null ? null : chaveCalendario(ano, mes, diaSelecionado);
  const recorteTriagem143 = diaTriagem143 === null ? periodoTriagem143
    : periodoTriagem143.filter(p => dataVencimentoCivil(p.dataVencimento) === diaTriagem143);
  const busyTriagem143 = isFetching || coletoresQuery.isFetching || coletoresQuery.isLoading || coletoresQuery.isPending;
  const erroTriagem143 = leituraNaoConfirmada109 || !!coletoresQuery.error || coletoresQuery.isError;
  const resumoTriagem143 = resumirTriagemAgenda143(recorteTriagem143, {
    pronta, carregando: busyTriagem143, erro: erroTriagem143,
    filtroBloqueado: filtroKoletorBloqueado, parcial, hoje,
  });
  const nomePeriodoTriagem143 = modo === 'semanal'
    ? `${textosTriagem143.semanal} ${formatarData(diasSemana[0].toISOString().slice(0, 10))} — ${formatarData(diasSemana[6].toISOString().slice(0, 10))}`
    : `${textosTriagem143.mensal} ${String(mes + 1).padStart(2, '0')}/${ano}`;
  const nomeRecorteTriagem143 = `${nomePeriodoTriagem143}${diaTriagem143 ? ` AND ${textosTriagem143.dia} ${formatarData(diaTriagem143)}` : ''} · ${textosTriagem143[arquivo]} · ${textosTriagem143.cobrador}: ${filtroKoletor === 'todos' ? textosTriagem143.todos : `#${filtroKoletor}`}`;
  const conferirDiaTriagem143 = (dia: string) => {
    if (!atual() || busyTriagem143 || erroTriagem143 || filtroKoletorBloqueado || resumoTriagem143.estado !== 'pronto') return;
    if (!Object.values(resumoTriagem143.dias).includes(dia)) return;
    const [novoAno, novoMes, novoDia] = dia.split('-').map(Number);
    if (novoMes - 1 === mes && novoAno === ano) selecionarDia(novoDia);
    else if (modo === 'semanal' && diasTriagem143.has(dia)) {
      // Mesma seleção/navegação do clique semanal existente; revoga antes de mudar.
      revogar(); setMes(novoMes - 1); setAno(novoAno); setDiaSelecionado(novoDia);
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'cancelada') return <Badge variant="secondary">Cancelada</Badge>;
    if (status === 'renovada') return <Badge variant="secondary">Principal transferido</Badge>;
    if (status === 'parcial') return <Badge variant="secondary">Parcial</Badge>;
    if (status === 'paga' || status === 'pago') return <Badge className="bg-success/20 text-success border-success/30 text-[10px]">Paga</Badge>;
    if (status === 'atrasada') return <Badge className="bg-destructive/20 text-destructive border-destructive/30 text-[10px]">Atrasada</Badge>;
    if (status === 'vencendo_hoje') return <Badge className="bg-warning/20 text-warning border-warning/30 text-[10px]">Hoje</Badge>;
    return <Badge className="bg-muted text-muted-foreground text-[10px]">{status === 'pendente' ? 'Pendente' : 'Status não confirmado'}</Badge>;
  };

  const abrirWhatsApp = (parcela: Parcela) => {
    if (!atual() || !parcelas.includes(parcela) || !parcelaAberta51(parcela)) return;
    const msg = mensagemCalendario(parcela);
    if (!atual()) return;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  if (!pronta) return <div role={leituraNaoConfirmada109 ? 'alert' : 'status'} className="space-y-3">
    <h1>Calendário</h1><p>{leituraNaoConfirmada109 ? 'Não foi possível confirmar esta leitura do calendário. Isto não confirma presença, ausência ou perda de registros. Reconsulte a leitura; não repita cadastro ou recebimento por causa deste aviso. Se houve envio financeiro, confira a intenção original e o histórico.' : 'Confirmando calendário... A confirmação continua em andamento; valores e ações permanecem ocultos até uma resposta válida.'}</p>
    {leituraNaoConfirmada109 && <ObservacaoDisponibilidade109 tipo="consulta" compacta />}
    <Button disabled={isFetching} onClick={() => void refetch()}>Reconsultar calendário</Button>
  </div>;
  return (
    <div className="space-y-6" key={dadosEpoch.epoch}>
      {/* Obrigatório ANTES dos controles. Não filtrar/atribuir data a A. */}
      <section aria-label="Cobertura de leitura do calendário" className="space-y-2 border rounded p-3">
        <h2>Cobertura de leitura — pré-filtro</h2>
        <p>{cobertura!.coverage.scopedContracts} contratos no escopo · {cobertura!.coverage.validatedContracts} comprovados B · {cobertura!.coverage.unavailableContracts} indisponíveis A.</p>
        <p>{cobertura!.coverage.validatedParcelas} parcelas comprovadas de {cobertura!.coverage.scopedParcelas} no escopo; {cobertura!.coverage.returnedParcelas} B retornadas após arquivo.</p>
        <p>B: dados financeiros comprovados nesta leitura. A: contrato encontrado no escopo, cuja leitura financeira não foi validada.</p>
        {parcial ? <ObservacaoDisponibilidade109 tipo="parcial" compacta /> : (filtroKoletorBloqueado || !listaCobradoresConfirmada109) && <ObservacaoDisponibilidade109 tipo="consulta" compacta />}
        {parcial && <p role="alert">{AVISO_COBERTURA90}</p>}
        <p>Totais globais: {cobertura!.totals.global === null ? (parcial ? 'desconhecidos' : 'não calculados') : 'não confirmados'}.</p>
        {parcial && <p>Correspondência de A a qualquer dia, mês ou filtro: desconhecida. Contagens de pendências globais: desconhecidas. A não é colocado em nenhum dia.</p>}
        {cobertura!.unavailableContracts.map(a => <div key={a.contratoId} role="note" data-calendario90-placeholder="A">
          <span>Contrato #{a.contratoId} encontrado; não foi possível validar seus dados financeiros. Solicite revisão do contrato indicado antes de receber/cobrar; não recadastre a dívida.</span> · <span>{a.reason}</span> · <span>{a.message}</span>
        </div>)}
      </section>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-foreground tracking-wide">CALENDÁRIO</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('calendar.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Filtro por cobrador */}
          {mostrarFiltroKoletor && (
            <Select value={filtroKoletor} onValueChange={trocarKoletor}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <SelectValue placeholder="Todos cobradores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {koletores.map((k: any) => (
                  <SelectItem key={k.id} value={String(k.id)}>{k.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {/* Alternância de modo */}
          <div className="flex rounded-lg border border-border overflow-hidden">
            <Button
              variant={modo === "mensal" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs gap-1"
              onClick={() => trocarModo("mensal")}
            >
              <LayoutGrid className="h-3 w-3" /> Mensal
            </Button>
            <Button
              variant={modo === "semanal" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs gap-1 border-x border-border"
              onClick={() => trocarModo("semanal")}
            >
              <Calendar className="h-3 w-3" /> Semanal
            </Button>
            <Button
              variant={modo === "lista" ? "default" : "ghost"}
              size="sm"
              className="rounded-none h-8 px-3 text-xs gap-1"
              onClick={() => trocarModo("lista")}
            >
              <List className="h-3 w-3" /> Lista
            </Button>
          </div>
        </div>
      </div>

      {!listaCobradoresConfirmada109 && <p role="status">Lista de cobradores não confirmada; isso não comprova ausência de cobradores. Mantenha ou selecione Todos; nenhum vínculo será inferido.</p>}
      <div role="group" aria-label="Arquivo do calendário" className="flex gap-2">
        {(['operacional', 'historico', 'todos'] as const).map(a => <Button key={a} aria-pressed={arquivo === a} variant={arquivo === a ? 'default' : 'outline'} onClick={() => trocarArquivo(a)}>{a === 'operacional' ? 'Operacionais' : a === 'historico' ? 'Histórico' : 'Todos'}</Button>)}
      </div>
      {filtroKoletorBloqueado && <p role="alert">Filtro por cobrador não comprovável sem metadados B validados91; B não será exibido sob esse critério. Isso não é vazio confirmado. Selecione Todos. Nenhum vínculo foi inferido.</p>}
      <TriagemAgenda143 resumo={resumoTriagem143} recorte={nomeRecorteTriagem143} idioma={idiomaTriagem143} busy={busyTriagem143} onConferirDia={conferirDiaTriagem143} />
      <p className="text-xs text-muted-foreground">{REFERENCIA51}</p>
      {estadoMes?.desconhecido && parcelasMes.length === 0 && <p role="status">Sem B comprovado correspondente ao mês/filtro. Não é vazio confirmado; datas e correspondência de A são desconhecidas.</p>}
      {estadoMes?.vazioConfirmado && <p role="status">{cobertura!.coverage.scopedParcelas === 0 ? 'Escopo comprovado sem parcelas.' : 'Nenhuma parcela comprovada correspondente ao mês/filtro.'}</p>}
      <p className="text-sm">Adicional não desembolsado no mês — APENAS B exibido: {valorConfirmado51(adicionalMes)} (não é capital/juros/lucro). {contagens.canceladas} canceladas B · {contagens.arquivadas} arquivadas B (atributo separado).</p>
      {/* KPIs do mês */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Subtotal obrigação no mês — APENAS B comprovado exibido</div>
            <div className="font-display text-xl text-foreground">{valorConfirmado51(totalMes)}</div>
            <div className="text-xs text-muted-foreground mt-1">{parcelasMes.length} parcelas B comprovadas; não é contagem global</div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Já recebido histórico — APENAS B exibido</div>
            <div className="font-display text-xl text-success">{valorConfirmado51(recebidoMes)}</div>
            <div className="text-xs text-muted-foreground mt-1">{contagens.pagas} pagas reais B exibidas</div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Referência pendente — APENAS B exibido</div>
            <div className="font-display text-xl text-warning">{valorConfirmado51(totalMes)}</div>
            <div className="text-xs text-muted-foreground mt-1">{contagens.abertas} abertas B exibidas; {parcial || filtroKoletorBloqueado ? 'pendências globais desconhecidas' : 'referência, não cotação'}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        {/* Calendário principal */}
        <div className="flex-1">
          {/* MODO MENSAL */}
          {modo === "mensal" && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon" onClick={() => navMes(-1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <CardTitle className="font-display text-xl tracking-wide">
                    {MESES[mes]} {ano}
                  </CardTitle>
                  <Button variant="ghost" size="icon" onClick={() => navMes(1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-7 mb-2">
                  {DIAS_SEMANA.map(d => (
                    <div key={d} className="text-center text-xs font-medium text-muted-foreground py-2">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {dias.map((dia, i) => {
                    if (!dia) return <div key={i} />;
                    const { ps, atrasadas, vencendo, pendentes, pagas, total, desconhecido } = getDiaInfo(dia);
                    const temParcelas = ps.length > 0;
                    const isSelecionado = diaSelecionado === dia;
                    const corDia = atrasadas > 0 ? 'border-destructive/40 bg-destructive/5' :
                      vencendo > 0 ? 'border-warning/40 bg-warning/5' :
                      pendentes > 0 ? 'border-border bg-muted/20' :
                      pagas > 0 ? 'border-success/20 bg-success/5' :
                      'border-transparent';

                    return (
                      <div
                        key={i}
                        aria-label={`Dia ${chaveCalendario(ano, mes, dia)}: ${desconhecido ? "cobertura desconhecida" : temParcelas ? "parcelas comprovadas" : "vazio confirmado"}`}
                        onClick={() => { if (temParcelas || desconhecido) selecionarDia(isSelecionado ? null : dia); }}
                        className={`min-h-[72px] p-1.5 rounded-lg border transition-all cursor-pointer hover:border-primary/30 ${corDia} ${isHoje(dia) ? 'ring-2 ring-primary' : ''} ${isSelecionado ? 'ring-2 ring-primary/60 bg-primary/10' : ''}`}
                      >
                        <div className={`text-xs font-medium mb-1 ${isHoje(dia) ? 'text-primary' : 'text-foreground'}`}>
                          {dia}
                        </div>
                        {desconhecido && <p className="text-[10px]" role="note">A: dia desconhecido; contagens abaixo só B</p>}
                        {temParcelas && (
                          <div className="space-y-0.5">
                            {atrasadas > 0 && (
                              <div className="text-[10px] px-1 py-0.5 rounded bg-destructive/15 text-destructive font-medium">
                                {atrasadas} B atr.
                              </div>
                            )}
                            {vencendo > 0 && (
                              <div className="text-[10px] px-1 py-0.5 rounded bg-warning/15 text-warning font-medium">
                                {vencendo} B hoje
                              </div>
                            )}
                            {pendentes > 0 && (
                              <div className="text-[10px] px-1 py-0.5 rounded bg-muted text-muted-foreground">
                                {pendentes} B pend.
                              </div>
                            )}
                            {(total === null || total > 0) && (
                              <div className="text-[10px] text-muted-foreground truncate">
                                B: {valorConfirmado51(total)}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-border">
                  {[
                    { color: 'bg-destructive/20', label: 'Atrasada' },
                    { color: 'bg-warning/20', label: 'Vence Hoje' },
                    { color: 'bg-muted', label: 'Pendente' },
                    { color: 'bg-success/20', label: 'Paga' },
                  ].map(l => (
                    <div key={l.label} className="flex items-center gap-1.5">
                      <div className={`h-3 w-3 rounded ${l.color}`} />
                      <span className="text-xs text-muted-foreground">{l.label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* MODO SEMANAL */}
          {modo === "semanal" && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon" onClick={() => moverSemana(semanaOffset - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="text-center">
                    <CardTitle className="font-display text-lg tracking-wide">
                      {diasSemana[0].getUTCDate()}/{diasSemana[0].getUTCMonth() + 1} — {diasSemana[6].getUTCDate()}/{diasSemana[6].getUTCMonth() + 1}/{diasSemana[6].getUTCFullYear()}
                    </CardTitle>
                    {semanaOffset !== 0 && (
                      <Button variant="link" size="sm" className="text-xs h-5 p-0" onClick={() => moverSemana(0)}>
                        Voltar para hoje
                      </Button>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => moverSemana(semanaOffset + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-7 gap-2">
                  {diasSemana.map((date, i) => {
                    const { ps, atrasadas, vencendo, pendentes, pagas, total, desconhecido } = getDiaInfoFromDate(date);
                    const temParcelas = ps.length > 0;
                    const isHojeDate = date.toISOString().slice(0, 10) === hoje;
                    const corDia = atrasadas > 0 ? 'border-destructive/40 bg-destructive/5' :
                      vencendo > 0 ? 'border-warning/40 bg-warning/5' :
                      pendentes > 0 ? 'border-border bg-muted/20' :
                      pagas > 0 ? 'border-success/20 bg-success/5' :
                      'border-transparent';

                    return (
                      <div
                        key={i}
                        aria-label={`Dia ${date.toISOString().slice(0, 10)}: ${desconhecido ? "cobertura desconhecida" : temParcelas ? "parcelas comprovadas" : "vazio confirmado"}`}
                        onClick={() => {
                          if (temParcelas || desconhecido) {
                            // Mesmo critério é no-op: não desarmar ações sem render garantido.
                            const novoMes = date.getUTCMonth(), novoAno = date.getUTCFullYear(), novoDia = date.getUTCDate();
                            if (novoMes !== mes || novoAno !== ano || novoDia !== diaSelecionado) {
                              revogar();
                              setMes(novoMes);
                              setAno(novoAno);
                              setDiaSelecionado(novoDia);
                            }
                          }
                        }}
                        className={`min-h-[120px] p-2 rounded-lg border transition-all cursor-pointer hover:border-primary/30 ${corDia} ${isHojeDate ? 'ring-2 ring-primary' : ''}`}
                      >
                        <div className={`text-xs font-medium mb-1 ${isHojeDate ? 'text-primary' : 'text-foreground'}`}>
                          <div>{DIAS_SEMANA[i]}</div>
                          <div className="text-base">{date.getUTCDate()}</div>
                        </div>
                        {desconhecido && <p className="text-[10px]" role="note">A: dia desconhecido; contagens abaixo só B</p>}
                        {temParcelas && (
                          <div className="space-y-1 mt-2">
                            {ps.slice(0, 3).map((p: Parcela) => (
                              <div key={p.id} className="text-[10px] px-1 py-0.5 rounded bg-background/50 border border-border truncate">
                                {p.clienteNome || `Parcela ${p.numeroParcela}`}
                              </div>
                            ))}
                            {ps.length > 3 && (
                              <div className="text-[10px] text-muted-foreground">+{ps.length - 3} mais</div>
                            )}
                            {(total === null || total > 0) && (
                              <div className="text-[10px] font-medium text-foreground mt-1">B: {valorConfirmado51(total)}</div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* MODO LISTA */}
          {modo === "lista" && (
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Button variant="ghost" size="icon" onClick={() => navMes(-1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <CardTitle className="font-display text-xl tracking-wide">
                    {MESES[mes]} {ano}
                  </CardTitle>
                  <Button variant="ghost" size="icon" onClick={() => navMes(1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {Array.from({ length: diasNoMes }, (_, i) => i + 1).map(dia => {
                  const { ps, total, desconhecido } = getDiaInfo(dia);
                  if (ps.length === 0 && !desconhecido) return null;
                  return (
                    <div key={dia} className="border-b border-border last:border-0">
                      <div
                        className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-muted/30"
                        onClick={() => selecionarDia(diaSelecionado === dia ? null : dia)}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isHoje(dia) ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                            {dia}
                          </div>
                          <div>
                            <div className="text-sm font-medium">{DIAS_SEMANA[new Date(Date.UTC(ano, mes, dia)).getUTCDay()]}, {dia} de {MESES[mes]}</div>
                            <div className="text-xs text-muted-foreground">{ps.length} parcelas B comprovadas{desconhecido ? '; correspondência A desconhecida — não é vazio confirmado' : ''}</div>
                          </div>
                        </div>
                        <div className="text-sm font-display">B: {valorConfirmado51(total)}</div>
                      </div>
                      {diaSelecionado === dia && desconhecido && <p role="note">Correspondência de A a este dia desconhecida; nenhuma parcela de A foi atribuída aqui.</p>}
                      {diaSelecionado === dia && ps.map((p: Parcela) => (
                        <div key={`${dadosEpoch.epoch}:${p.id}`} onClickCapture={e => { if (!atual()) { e.preventDefault(); e.stopPropagation(); } }} className="flex items-center justify-between px-4 py-2 bg-muted/20 border-t border-border/50">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] text-primary font-bold">
                              {p.numeroParcela}
                            </div>
                            <div>
                              <div className="text-xs font-medium">{p.clienteNome || `Parcela ${p.numeroParcela}/${p.totalParcelas}`}</div>
                              <div className="text-[10px] text-muted-foreground">{valorConfirmado51(valorOperacional51(p))} · {rotuloValorOperacional51(p)}
                                <span className="block text-muted-foreground">Original histórico: {formatarMoeda(p.valorOriginal)} · Pago: {p.valorPago == null ? 'Não registrado' : formatarMoeda(p.valorPago)} · A: {referenciaMonetaria51(p.componenteAdicional)}</span></div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {statusBadge(statusParcela51(p))}{arquivada51(p) && <Badge variant="secondary">Arquivada</Badge>}
                            {parcelaAberta51(p) && (
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0" aria-label={textosTriagem143.abrirWhatsApp} title={`${textosTriagem143.abrirWhatsApp}. ${textosTriagem143.semEnvio}`} onClick={() => abrirWhatsApp(p)}>
                                <MessageCircle className="h-3 w-3 text-success" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Painel lateral de detalhes do dia */}
        {diaSelecionado && (parcelasDiaSelecionado.length > 0 || estadoMes?.desconhecido) && (
          <div className="w-72 shrink-0">
            <Card className="border-border sticky top-4">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium">
                    {DIAS_SEMANA[new Date(Date.UTC(ano, mes, diaSelecionado)).getUTCDay()]}, {diaSelecionado} de {MESES[mes]}
                  </CardTitle>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => selecionarDia(null)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <div className="text-xs text-muted-foreground">
                  {parcelasDiaSelecionado.length} parcelas B comprovadas • subtotal B: {valorConfirmado51(somaOperacional51(parcelasDiaSelecionado))}
                </div>
              </CardHeader>
              <CardContent className="p-3 space-y-2 max-h-[500px] overflow-y-auto">
                {estadoMes?.desconhecido && <p role="note">A: correspondência a este dia desconhecida. Sem B neste dia não é vazio confirmado.</p>}
                {/* Envio em massa: somente B; callbacks revogados a cada transição. */}
                {parcelasDiaSelecionado.filter((p: Parcela) => parcelaAberta51(p)).length > 1 && (
                  <button
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-green-600/15 border border-green-600/30 text-green-500 text-xs font-medium hover:bg-green-600/25 transition-colors"
                    onClick={() => {
                      if (!atual()) return;
                      const pendentes = parcelasDiaSelecionado.filter((p: Parcela) => parcelaAberta51(p));
                      pendentes.forEach((p: Parcela, idx: number) => {
                        setTimeout(() => {
                          if (!atual() || !parcelas.includes(p)) return;
                          const msg = mensagemCalendario(p);
                          if (!atual()) return;
                          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
                        }, idx * 500);
                      });
                    }}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {textosTriagem143.abrirTodos} ({parcelasDiaSelecionado.filter((p: Parcela) => parcelaAberta51(p)).length} {textosTriagem143.abertasB})
                  </button>
                )}
                {parcelasDiaSelecionado.some((p: Parcela) => parcelaAberta51(p)) && <p className="text-xs text-muted-foreground">{textosTriagem143.semEnvio}</p>}
                {parcelasDiaSelecionado.map((p: Parcela) => (
                  <div key={`${dadosEpoch.epoch}:${p.id}`} onClickCapture={e => { if (!atual()) { e.preventDefault(); e.stopPropagation(); } }} className="p-2 rounded-lg border border-border bg-muted/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-medium truncate flex-1">{p.clienteNome || `Contrato #${p.contratoId}`}</div>
                      {statusBadge(statusParcela51(p))}{arquivada51(p) && <Badge variant="secondary">Arquivada</Badge>}
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Parcela {p.numeroParcela}/{p.totalParcelas}</span>
                      <span className="font-medium text-foreground">{valorConfirmado51(valorOperacional51(p))} · {rotuloValorOperacional51(p)}
                                <span className="block text-muted-foreground">Original histórico: {formatarMoeda(p.valorOriginal)} · Pago: {p.valorPago == null ? 'Não registrado' : formatarMoeda(p.valorPago)} · A: {referenciaMonetaria51(p.componenteAdicional)}</span></span>
                    </div>
                    <div className="flex gap-1 pt-1">
                        {parcelaAberta51(p) && <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-6 text-[10px] gap-1"
                          onClick={() => abrirWhatsApp(p)}
                        >
                          <MessageCircle className="h-3 w-3" /> {textosTriagem143.abrirWhatsApp}
                        </Button>}
                        {Number.isInteger(p.contratoId) && p.contratoId > 0 && Number.isInteger(p.id) && p.id > 0
                          ? <RecebimentoValidado key={`${dadosEpoch.epoch}:${p.id}`} contratoId={p.contratoId} parcelaId={p.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={() => { if (atual()) void refetch(); }} />
                          : <span role="alert">Parcela sem identificação de contrato válida; atualize a consulta.</span>}
                      </div>
                    {p.contratoId && (
                      <Button
                        size="sm"
                        variant="link"
                        className="h-5 p-0 text-[10px] text-muted-foreground"
                        onClick={() => { if (atual()) { revogar(); navigate(`/emprestimos/${p.contratoId}`); } }}
                      >
                        Ver contrato →
                      </Button>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
