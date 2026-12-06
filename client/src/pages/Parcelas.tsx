import { arquivada51, parcelaAberta51, valorOperacional51, rotuloValorOperacional51, somaOperacional51, contagensParcelas51, referenciaMonetaria51, valorConfirmado51, statusParcela51, REFERENCIA51, type Arquivo51 } from "@/lib/obrigacoes51Apresentacao";
import { useTranslation } from 'react-i18next';
import { useState, useMemo, useRef, useEffect } from "react";
import { hashKey } from "@tanstack/react-query";
import { int32_51 } from "../../../shared/obrigacoes51";
import { AVISO_COBERTURA90 } from "../../../shared/parcelas90Leitura";
import { idContratoAcao62 } from "@/lib/acoesListaEmprestimo62";
import { consultaPronta90, sessaoParcelas90, coberturaPropria90, geracaoParcelas90, iniciarExport90, exportVigente90, type Geracao90, type Selecao90, type TicketExport90 } from "@/lib/parcelasCobertura90Boundary";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Search, MessageCircle, CheckCircle, Clock, AlertTriangle, Filter, Download, FileSpreadsheet, FileText, ArrowLeft
} from "lucide-react";
import { formatarMoeda, formatarData, dataHojeBrasilia, dataVencimentoCivil, diferencaDiasCivis } from "../../../shared/finance";
import { protegerValorDePlanilha } from "@/lib/spreadsheetSafety";
import { RecebimentoValidado } from "@/components/RecebimentoValidado";
import { ObservacaoDisponibilidade109 } from "@/components/ObservacaoDisponibilidade109";
// Excel e PDF são carregados sob demanda para reduzir o bundle inicial.

// Templates padrão (mesmos do Cobra Fácil)
const TEMPLATE_ATRASO = `⚠️ *Atenção {CLIENTE}* ━━━━━━━━━━━━━━━━
🚨 *PARCELA EM ATRASO*
💵 *Valor original (referência, não cotação):* {VALOR}
📊 *{PARCELA}*
📅 *Vencimento:* {DATA}
⏰ *Dias em Atraso:* {DIAS_ATRASO}
O total, o saldo após pagamentos parciais e eventuais encargos devem ser confirmados na cotação atual antes do pagamento.
{PIX}
{FECHAMENTO}
{ASSINATURA}`;

const TEMPLATE_VENCE_HOJE = `🟡 *Olá {CLIENTE}!* ━━━━━━━━━━━━━━━━
📅 *SUA PARCELA VENCE HOJE!*
💵 *Valor original (referência, não cotação):* {VALOR}
📊 *{PARCELA}*
⏰ *Vencimento:* {DATA}
O total, o saldo após pagamentos parciais e eventuais encargos devem ser confirmados na cotação atual antes do pagamento.
{PIX}
{FECHAMENTO}
{ASSINATURA}`;

const TEMPLATE_ANTECIPADA = `🟢 *Olá {CLIENTE}!* ━━━━━━━━━━━━━━━━
📋 *LEMBRETE DE PARCELA*
💵 *Valor original (referência, não cotação):* {VALOR}
📊 *{PARCELA}*
📅 *Vencimento:* {DATA}
⏳ *Faltam:* {DIAS_PARA_VENCER} dias
O total, o saldo após pagamentos parciais e eventuais encargos devem ser confirmados na cotação atual antes do pagamento.
{PIX}
{FECHAMENTO}
{ASSINATURA}`;

function gerarMensagemCobranca(
  nome: string,
  numeroParcela: number,
  numeroParcelas: number,
  valorOriginal: string,
  dataVencimento: Date | string,
  diasAtraso: number,
  juros: number,
  multa: number,
  total: number,
  chavePix: string | null,
  assinatura = '',
  fechamento = 'Regularize hoje e evite mais juros!'
): string {
  const hoje = dataHojeBrasilia();
  const vencimento = dataVencimentoCivil(dataVencimento);
  const diferenca = diferencaDiasCivis(hoje, vencimento);
  const diasParaVencer = Math.max(0, diferenca);
  let template = TEMPLATE_ANTECIPADA;
  if (vencimento < hoje) template = TEMPLATE_ATRASO;
  else if (vencimento === hoje) template = TEMPLATE_VENCE_HOJE;
  const fechamentoCivil = vencimento > hoje && fechamento === 'Regularize hoje e evite mais juros!'
    ? 'Este é um lembrete do vencimento futuro.' : fechamento;
  const pixMsg = chavePix ? `🔑 *PIX:* \`${chavePix}\`` : '';
  return template
    .replace(/{CLIENTE}/g, nome)
    .replace(/{VALOR}/g, formatarMoeda(valorOriginal))
    .replace(/{PARCELA}/g, `Parcela ${numeroParcela}/${numeroParcelas}`)
    .replace(/{DATA}/g, formatarData(vencimento))
    .replace(/{DIAS_ATRASO}/g, String(Math.max(0, -diferenca)))
    .replace(/{DIAS_PARA_VENCER}/g, String(diasParaVencer))
    .replace(/{MULTA}/g, formatarMoeda(multa))
    .replace(/{JUROS}/g, formatarMoeda(juros))
    .replace(/{JUROS_MULTA}/g, formatarMoeda(juros + multa))
    .replace(/{TOTAL}/g, formatarMoeda(total))
    .replace(/{JUROS_CONTRATO}/g, '')
    .replace(/{PROGRESSO}/g, '')
    .replace(/{PARCELAS_STATUS}/g, '')
    .replace(/{PIX}/g, pixMsg)
    .replace(/{ASSINATURA}/g, assinatura ? `💼 *${assinatura}*` : '')
    .replace(/{FECHAMENTO}/g, fechamentoCivil ? `✅ ${fechamentoCivil}` : '')
    .trim();
}

function StatusBadge({ status }: { status: string }) {
  const { t, i18n } = useTranslation();
  const map: Record<string, { label: string; className: string; icon: React.ElementType }> = {
    paga: { label: t('parcelas.paid'), className: "bg-success/15 text-success border-success/30", icon: CheckCircle },
    pendente: { label: t('parcelas.pending'), className: "bg-muted text-muted-foreground border-border", icon: Clock },
    atrasada: { label: t('parcelas.overdue'), className: "bg-primary/15 text-primary border-primary/30", icon: AlertTriangle },
    vencendo_hoje: { label: t('installments.dueToday'), className: "bg-warning/15 text-warning border-warning/30", icon: Clock },
    parcial: { label: t('parcelas.partial'), className: "bg-warning/15 text-warning border-warning/30", icon: Clock },
    renovada: { label: "Renovada: principal transferido", className: "bg-muted text-muted-foreground border-border", icon: Clock },
    cancelada: { label: "Cancelada", className: "bg-muted text-muted-foreground border-border", icon: Clock },
    cancelado: { label: "Cancelada", className: "bg-muted text-muted-foreground border-border", icon: Clock },
  };
  const s = map[status] ?? { label: status, className: "bg-muted text-muted-foreground border-border", icon: Clock };
  const Icon = s.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${s.className}`}>
      <Icon className="h-3 w-3" />
      {s.label}
    </span>
  );
}

type ParcelaRow = {
  id: number;
  contratoId: number;
  clienteId: number;
  clienteNome: string;
  clienteWhatsapp: string | null;
  clienteChavePix: string | null;
  numeroParcela: number;
  valorOriginal: string;
  valorPago: string | null;
  valorJuros: string | null;
  valorMulta: string | null;
  saldoResidual?: string | null;
  dataVencimento: Date;
  dataPagamento: Date | null;
  status: string;
  statusObrigacao?: string;
  statusFinanceiroOriginal?: string;
  obrigacaoAtual?: string;
  componenteAdicional?: string;
  arquivada?: boolean;
  valorAtualizado?: number;
  modalidade: string;
  numeroParcelas: number;
  taxaJuros?: string | null;
  tipoTaxa?: string | null;
  valorPrincipalContrato?: string | null;
  valorPrincipal?: string | null;
};

export default function Parcelas() {
  const { t, i18n } = useTranslation();
  const [busca, setBusca] = useState("");
  const [arquivo, setArquivo] = useState<Arquivo51>("operacional");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [filtroModalidade, setFiltroModalidade] = useState("todas");

  // Bug #4 corrigido: ler contratoId da URL (?contratoId=X) para filtrar por contrato
  const contratoIdFiltro = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const val = params.get('contratoId');
    return val === null ? undefined : idContratoAcao62(val) ?? 0;
  }, []);

  // Observers locais: nenhum default global de auth ou writer é alterado.
  const auth = trpc.auth.me.useQuery(undefined, {
    retry: false, refetchOnMount: false, refetchOnWindowFocus: false,
  });
  const parsedOwner = int32_51.safeParse(auth.data?.id);
  const ownerId = parsedOwner.success ? parsedOwner.data : null;
  const authPronta = ownerId !== null && consultaPronta90(auth);
  const sessaoRef = useRef<Geracao90 | null>(null);
  const identidadeAuth = `${ownerId ?? 'sem-auth'}:${authPronta ? 'pronta' : 'aguardando'}`;
  if (sessaoRef.current?.key !== identidadeAuth) sessaoRef.current = geracaoParcelas90(identidadeAuth);
  const sessaoGeracao = sessaoRef.current!;
  const session = trpc.contratos.historicoSessao.useQuery(undefined, {
    enabled: authPronta, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false,
    // O fetching DA PRÓPRIA sessão não muda sua key: não cria remount circular.
    queryKeyHashFn: key => hashKey(['parcelas90-sessao', sessaoGeracao.epoch, ownerId, key]),
    trpc: { abortOnUnmount: true },
  });
  const parsedSession = sessaoParcelas90.safeParse(session.data);
  const scope = parsedSession.success && parsedSession.data.ownerId === ownerId ? parsedSession.data : null;
  const identidadePronta = authPronta && consultaPronta90(session) && scope !== null && contratoIdFiltro !== 0;
  const inputCobertura = useMemo(() => ({
    ...(filtroStatus !== 'todos' ? { status: filtroStatus } : {}),
    ...(filtroModalidade !== 'todas' ? { modalidade: filtroModalidade } : {}),
    ...(contratoIdFiltro !== undefined ? { contratoId: contratoIdFiltro } : {}),
    arquivo, sessionScope: scope?.sessionScope ?? '',
  }), [filtroStatus, filtroModalidade, contratoIdFiltro, arquivo, scope?.sessionScope]);
  // Critério remoto é o input estrito (filtros51/scope); busca só filtra B local.
  const filtroServidorChave = JSON.stringify(inputCobertura);
  const filtroChave = JSON.stringify([filtroServidorChave, busca]);
  const dadosRef = useRef<Geracao90 | null>(null);
  const identidadeDados = `${sessaoGeracao.epoch}:${scope?.sessionScope ?? ''}:${identidadePronta}:${filtroServidorChave}`;
  if (dadosRef.current?.key !== identidadeDados) dadosRef.current = geracaoParcelas90(identidadeDados);
  const geracao = dadosRef.current!;
  const query = trpc.parcelas.listCobertura90.useQuery(inputCobertura, {
    enabled: identidadePronta, retry: false, staleTime: 0, gcTime: 0,
    refetchOnMount: 'always', refetchOnWindowFocus: false,
    queryKeyHashFn: key => hashKey(['parcelas90-dados', geracao.epoch, ownerId, scope?.sessionScope, filtroServidorChave, key]),
    trpc: { abortOnUnmount: true },
  });
  const cobertura = identidadePronta && consultaPronta90(query) ? coberturaPropria90(query.data, ownerId) : null;
  const pronta = cobertura !== null;
  const visualRef = useRef<Geracao90 | null>(null);
  const identidadeVisual = `${geracao.epoch}:${filtroChave}`;
  if (visualRef.current?.key !== identidadeVisual) visualRef.current = geracaoParcelas90(identidadeVisual);
  const geracaoVisual = visualRef.current!; // Busca/ABA revogam tickets sem remontar a query.
  const live = useRef<Selecao90 | null>(null);
  const selectionRef = useRef<Selecao90 | null>(null);
  if (selectionRef.current?.geracao !== geracaoVisual || selectionRef.current?.data !== cobertura || selectionRef.current?.pronta !== pronta) {
    selectionRef.current = Object.freeze({ geracao: geracaoVisual, data: cobertura, filtro: filtroChave, pronta });
  }
  const selecao = selectionRef.current!;
  live.current = selecao; // Revoga callbacks no render, antes do cleanup (inclusive ABA).
  useEffect(() => {
    live.current = selecao;
    return () => { if (live.current === selecao) live.current = null; };
  }, [selecao]);
  const montado = useRef(false);
  useEffect(() => {
    montado.current = true;
    return () => { montado.current = false; };
  }, []);
  const exportFlight = useRef<TicketExport90 | null>(null);
  const [exportOcupado, setExportOcupado] = useState<TicketExport90 | null>(null);
  const retryFlight = useRef<Readonly<{ selecao: Selecao90 }> | null>(null);
  const [retryOcupado, setRetryOcupado] = useState<Readonly<{ selecao: Selecao90 }> | null>(null);
  const atual = () => live.current === selecao && selecao.pronta;
  const parcial = cobertura?.coverage.complete === false;
  const parcelas = cobertura?.rows;
  const filtradas = parcelas?.filter(p => !busca || p.clienteNome.toLowerCase().includes(busca.toLowerCase()));
  const isLoading = !pronta;
  const isFetching = auth.isFetching || session.isFetching || query.isFetching;
  const isError = !!auth.isError || !!auth.error || !!session.isError || !!session.error || !!query.isError || !!query.error ||
    (authPronta && consultaPronta90(session) && !scope) ||
    (identidadePronta && consultaPronta90(query) && !cobertura) || contratoIdFiltro === 0;
  // Retry só queries atuais, nunca listas financeiras antigas. A nova geração
  // monta o observer de cobertura automaticamente depois da identidade fresca.
  const refetch = async () => {
    if (live.current !== selecao || retryFlight.current) return;
    const ticket = Object.freeze({ selecao });
    retryFlight.current = ticket; setRetryOcupado(ticket);
    try {
      if (!authPronta || !consultaPronta90(session) || !scope) {
        const a = await auth.refetch();
        if (live.current !== selecao) return;
        if (!consultaPronta90(a) || a.data?.id !== ownerId) return;
        const fresh = await session.refetch();
        if (live.current !== selecao) return;
        const parsed = sessaoParcelas90.safeParse(fresh.data);
        if (!consultaPronta90(fresh) || !parsed.success || parsed.data.ownerId !== ownerId ||
          (scope && parsed.data.sessionScope !== scope.sessionScope)) return;
      } else {
        const fresh = await session.refetch();
        if (live.current !== selecao) return;
        const parsed = sessaoParcelas90.safeParse(fresh.data);
        if (!consultaPronta90(fresh) || !parsed.success || parsed.data.ownerId !== ownerId ||
          parsed.data.sessionScope !== scope.sessionScope) return;
        const result = await query.refetch();
        if (live.current !== selecao) return;
        if (!consultaPronta90(result) || !coberturaPropria90(result.data, ownerId)) return;
      }
    } catch {
      // Erros dos observers conservam a máscara global; não há fallback financeiro.
    } finally {
      if (retryFlight.current === ticket) {
        retryFlight.current = null;
        if (montado.current) setRetryOcupado(current => current === ticket ? null : current);
      }
    }
  };
  const iniciarExport = () => {
    const ticket = iniciarExport90(live.current, selecao, exportFlight.current);
    if (!ticket) { if (live.current === selecao && parcial) toast.error(AVISO_COBERTURA90); return null; }
    exportFlight.current = ticket; setExportOcupado(ticket); return ticket;
  };
  const exportAtual = (ticket: TicketExport90) => exportVigente90(live.current, ticket, exportFlight.current);
  const finalizarExport = (ticket: TicketExport90) => {
    if (exportFlight.current !== ticket) return;
    exportFlight.current = null;
    if (montado.current) setExportOcupado(current => current === ticket ? null : current);
  };

  const contagens = contagensParcelas51(filtradas ?? []);
  const statusCount = {
    atrasada: filtradas?.filter(p => p.status === 'atrasada').length ?? 0,
    vencendo_hoje: filtradas?.filter(p => p.status === 'vencendo_hoje').length ?? 0,
    pendente: filtradas?.filter(p => p.status === 'pendente').length ?? 0,
    paga: contagens.pagas,
    cancelada: contagens.canceladas,
    arquivada: contagens.arquivadas,
  };

  // Contadores por modalidade (apenas pendentes/atrasadas)
  const MODALIDADES = [
    { key: 'diario', label: t('loans.daily'), color: 'border-orange-500/30 bg-orange-500/5', textColor: 'text-orange-400' },
    { key: 'semanal', label: t('loans.weekly'), color: 'border-blue-500/30 bg-blue-500/5', textColor: 'text-blue-400' },
    { key: 'quinzenal', label: t('loans.biweekly'), color: 'border-purple-500/30 bg-purple-500/5', textColor: 'text-purple-400' },
    { key: 'mensal', label: t('loans.monthly'), color: 'border-teal-500/30 bg-teal-500/5', textColor: 'text-teal-400' },
  ];
  const modalidadeCount = MODALIDADES.map(m => ({
    ...m,
    qtd: filtradas?.filter(p => p.modalidade === m.key && ['pendente','atrasada','vencendo_hoje','parcial'].includes(p.status)).length ?? 0,
    valor: filtradas ? somaOperacional51(filtradas.filter(p => p.modalidade === m.key)) : null,
  }));

  // Funções de exportação (lazy loading para reduzir bundle inicial em ~1.1MB)
  const exportarExcel = async () => {
    const ticket = iniciarExport();
    if (!ticket) return;
    try {
    if (!filtradas || filtradas.length === 0) { toast.error(t('toast_error.nenhuma_parcela_para_exportar')); return; }
    const { default: ExcelJS } = await import('exceljs');
    if (!exportAtual(ticket)) return;
    const dados = filtradas.map(p => ({
      cliente: protegerValorDePlanilha(p.clienteNome),
      parcela: `${p.numeroParcela}/${p.numeroParcelas}`,
      modalidade: protegerValorDePlanilha(p.modalidade ?? '-'),
      vencimento: formatarData(p.dataVencimento),
      valorOriginal: parseFloat(p.valorOriginal),
      valorPago: p.valorPago == null ? 'Não registrado' : parseFloat(p.valorPago),
      obrigacaoAtual: protegerValorDePlanilha(String(p.obrigacaoAtual ?? 'Não confirmada')),
      adicional: protegerValorDePlanilha(String(p.componenteAdicional ?? 'Não confirmado')),
      arquivada: arquivada51(p) ? 'Sim' : 'Não',
      status: protegerValorDePlanilha(p.status),
      dataPagamento: p.dataPagamento ? formatarData(p.dataPagamento) : '-',
    }));
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Parcelas');
    worksheet.columns = [
      { header: 'Cliente', key: 'cliente', width: 32 },
      { header: 'Parcela', key: 'parcela', width: 14 },
      { header: 'Modalidade', key: 'modalidade', width: 15 },
      { header: 'Vencimento', key: 'vencimento', width: 16 },
      { header: 'Original histórico', key: 'valorOriginal', width: 17 },
      { header: 'Obrigação registrada51 (não cotação)', key: 'obrigacaoAtual', width: 35 },
      { header: 'A não desembolsada', key: 'adicional', width: 22 },
      { header: 'Arquivada', key: 'arquivada', width: 12 },
      { header: 'Valor Pago', key: 'valorPago', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Data Pagamento', key: 'dataPagamento', width: 18 },
    ];
    worksheet.addRows(dados);
    worksheet.getRow(1).font = { bold: true };
    worksheet.getColumn('valorOriginal').numFmt = 'R$ #,##0.00';
    worksheet.getColumn('valorPago').numFmt = 'R$ #,##0.00';

    const conteudo = await workbook.xlsx.writeBuffer();
    if (!exportAtual(ticket)) return;
    const blob = new Blob([new Uint8Array(conteudo)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    if (!exportAtual(ticket)) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parcelas_${new Date().toISOString().split('T')[0]}.xlsx`;
    document.body.appendChild(link);
    if (!exportAtual(ticket)) { document.body.removeChild(link); URL.revokeObjectURL(url); return; }
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (exportAtual(ticket)) toast.success(t('toast_success.excel_exportado_com_sucesso'));
    } catch { if (exportAtual(ticket)) toast.error('Não foi possível exportar parcelas.'); }
    finally { finalizarExport(ticket); }
  };

  const exportarPDF = async () => {
    const ticket = iniciarExport();
    if (!ticket) return;
    try {
    if (!filtradas || filtradas.length === 0) { toast.error(t('toast_error.nenhuma_parcela_para_exportar')); return; }
    const { default: jsPDF } = await import('jspdf');
    if (!exportAtual(ticket)) return;
    const { default: autoTable } = await import('jspdf-autotable');
    if (!exportAtual(ticket)) return;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.text('Relatório de Parcelas', 14, 16);
    doc.setFontSize(10);
    const filtroInfo = [
      filtroModalidade !== 'todas' ? `Modalidade: ${filtroModalidade}` : '',
      filtroStatus !== 'todos' ? `Status: ${filtroStatus}` : '',
      busca ? `Busca: ${busca}` : '',
    ].filter(Boolean).join(' | ');
    if (filtroInfo) doc.text(filtroInfo, 14, 24);
    doc.text(`Gerado em: ${new Date().toLocaleString(i18n.language === 'es' ? 'es-ES' : 'pt-BR')} — Total: ${filtradas.length} parcelas`, 14, filtroInfo ? 30 : 24);
    autoTable(doc, {
      startY: filtroInfo ? 36 : 30,
      head: [['Cliente', 'Parcela', 'Modalidade', 'Vencimento', 'Original histórico', 'Referência51', 'A', 'Status / arquivo']],
      body: filtradas.map(p => [
        p.clienteNome,
        `${p.numeroParcela}/${p.numeroParcelas}`,
        p.modalidade ?? '-',
        formatarData(p.dataVencimento),
        formatarMoeda(p.valorOriginal),
        referenciaMonetaria51(p.obrigacaoAtual),
        referenciaMonetaria51(p.componenteAdicional),
        statusParcela51(p) + (arquivada51(p) ? ' / Arquivada' : ''),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 30, 30] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });
    if (!exportAtual(ticket)) return;
    doc.save(`parcelas_${new Date().toISOString().split('T')[0]}.pdf`);
    if (!exportAtual(ticket)) return;
    toast.success(t('toast_success.pdf_exportado_com_sucesso'));
    } catch { if (exportAtual(ticket)) toast.error('Não foi possível exportar parcelas.'); }
    finally { finalizarExport(ticket); }
  };

  // Máscara financeira prevalece sobre stale/erro/pendência; controles não têm DTO.
  return (
    <div className="space-y-6">
      {/* Cobertura é PRÉ-FILTRO e aparece antes de qualquer controle comercial. */}
      <div key="cobertura90" aria-live="polite">
        {!pronta || cobertura === null ? <div role={isError ? 'alert' : 'status'} className="space-y-3">
          <h1>Parcelas</h1><p>{contratoIdFiltro === 0 ? 'Referência de contrato inválida no endereço; a consulta de parcelas não foi iniciada para esse filtro. Acesse Parcelas pelo menu; reconsultar não corrige a referência.' : isError ? 'Não foi possível validar esta consulta; valores não confirmados. Isso não confirma existência ou ausência de parcelas nem exclusão de registros. Reconsultar dados não repete um recebimento. Não cadastre novamente uma dívida existente.' : 'Confirmando parcelas... Valores e contagens ainda não confirmados; a verificação não confirma saldo zero nem exclusão de registros.'}</p>
          {isError && contratoIdFiltro !== 0 && <ObservacaoDisponibilidade109 tipo="consulta" compacta />}
          <Button disabled={isFetching || !!retryOcupado || !!retryFlight.current} onClick={() => void refetch()}>Reconsultar parcelas</Button>
        </div> : (
      <section aria-label="Cobertura de leitura" className="space-y-2 border rounded-lg p-3">
        {parcial && <p role="alert">{AVISO_COBERTURA90}</p>}
        {parcial && <ObservacaoDisponibilidade109 tipo="parcial" compacta />}
        <p>Cobertura antes dos filtros: {cobertura.coverage.scopedContracts} contratos no escopo · {cobertura.coverage.validatedContracts} comprovados · {cobertura.coverage.unavailableContracts} indisponíveis; {cobertura.coverage.validatedParcelas} de {cobertura.coverage.scopedParcelas} parcelas comprovadas.</p>
        <p>Totais globais da carteira: desconhecidos / não calculados (global null). Subtotal APENAS de B comprovado exibido: {valorConfirmado51(somaOperacional51(filtradas ?? []))} — referência51, não cotação.</p>
        {parcial && <p>Correspondência dos contratos indisponíveis aos filtros é desconhecida. A busca por nome filtra somente B; não exclui placeholders.</p>}
        {cobertura.unavailableContracts.map(a => <div key={a.contratoId} role="note">
          <p>Contrato #{a.contratoId} encontrado no escopo autorizado, mas sua leitura financeira não pôde ser validada. {a.message}</p>
          <p>Residual financeiro não validado nesta leitura; requer conferência. Código: {a.reason}. Preserve a referência e o histórico; não recadastre a dívida.</p>
        </div>)}
      </section>
        )}
      </div>
      {pronta && cobertura !== null && <div key="financeiro-cabecalho90" className="space-y-6">
      {/* Banner de filtro por contrato (Bug #4 corrigido) */}
      {contratoIdFiltro && (
        <div className="flex items-center gap-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
          <Filter className="h-4 w-4 text-primary shrink-0" />
          <span className="text-sm text-primary font-medium">
            Filtro por referência de contrato #{contratoIdFiltro}; não confirma sua existência.
          </span>
          <button
            className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => { window.location.href = '/parcelas'; }}
          >
            <ArrowLeft className="h-3 w-3" />
            Ver todas
          </button>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-foreground tracking-wide">{t('installments.title')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{filtradas?.length ?? 0} {t('installments.installments')} validadas exibidas{parcial ? ' · leitura parcial' : ''}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={parcial || !!exportFlight.current || exportOcupado?.selecao === selecao} onClick={exportarExcel} className="gap-1.5 text-xs">
            <FileSpreadsheet className="h-3.5 w-3.5 text-green-500" />
            <span className="hidden sm:inline">Excel</span>
          </Button>
          <Button variant="outline" size="sm" disabled={parcial || !!exportFlight.current || exportOcupado?.selecao === selecao} onClick={exportarPDF} className="gap-1.5 text-xs">
            <FileText className="h-3.5 w-3.5 text-red-500" />
            <span className="hidden sm:inline">PDF</span>
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">Recebimentos de empréstimos novos e parcelas antigas íntegras exigem cotação validada e disponibilidade do fluxo seguro. Registros inconsistentes ficam bloqueados para revisão. A primeira renovação mensal prospectiva elegível pode ser acessada em Receber / conferir; parcelas renovadas permitem somente conferir/repetir uma intenção já preservada na sessão, sem cobrar principal novamente. Descontos e alterações financeiras manuais continuam indisponíveis. Os valores originais da listagem não representam saldos atualizados após pagamentos parciais; confirme a cotação do diálogo. Cobrar nesta listagem permanece bloqueado porque não há cotação autoritativa vinculada à mensagem. Lembretes manuais sem total permanecem disponíveis.</p>
      <p className="text-sm text-muted-foreground">{REFERENCIA51} A é exibida separadamente, nunca como capital/juros/lucro.</p>
      <p className="text-sm text-muted-foreground">O status financeiro “Parcial” indica pagamento parcial e “Pendente” indica parcela pendente; não são estados da consulta. Leitura parcial indica cobertura incompleta dos dados.</p>
      <div role="group" aria-label="Arquivo das parcelas" className="flex gap-2">
        {(['operacional', 'historico', 'todos'] as const).map(a => <Button key={a} aria-pressed={arquivo === a} variant={arquivo === a ? 'default' : 'outline'} onClick={() => setArquivo(a)}>{a === 'operacional' ? 'Operacionais' : a === 'historico' ? 'Histórico' : 'Todos'}</Button>)}
      </div>
      <p>Contagens APENAS B exibido: {contagens.pagas} pagas reais · {contagens.canceladas} canceladas · {contagens.arquivadas} arquivadas (atributo separado).</p>
      {/* Contador por Modalidade */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {modalidadeCount.map(m => (
          <button
            key={m.key}
            className={`p-3 rounded-lg border ${m.color} text-left transition-all hover:opacity-80 ${filtroModalidade === m.key ? 'ring-2 ring-primary' : ''}`}
            onClick={() => setFiltroModalidade(filtroModalidade === m.key ? 'todas' : m.key)}
          >
            <div className={`font-display text-2xl ${m.textColor}`}>{m.qtd}</div>
            <div className="text-xs text-muted-foreground">{m.label}</div>
            {m.qtd > 0 && <div className={`text-xs font-medium ${m.textColor} mt-0.5`}>Subtotal B exibido: {valorConfirmado51(m.valor)}</div>}
          </button>
        ))}
      </div>

      {/* Status Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { key: "atrasada", label: t('installments.overdue'), color: "border-primary/30 bg-primary/5", textColor: "text-primary" },
          { key: "vencendo_hoje", label: t('installments.dueToday'), color: "border-warning/30 bg-warning/5", textColor: "text-warning" },
          { key: "pendente", label: t('installments.pending'), color: "border-border bg-muted/30", textColor: "text-foreground" },
          { key: "paga", label: t('installments.paid'), color: "border-success/30 bg-success/5", textColor: "text-success" },
        ].map(s => (
          <button
            key={s.key}
            className={`p-3 rounded-lg border ${s.color} text-left transition-all hover:opacity-80 ${filtroStatus === s.key ? 'ring-2 ring-primary' : ''}`}
            onClick={() => setFiltroStatus(filtroStatus === s.key ? "todos" : s.key)}
          >
            <div className={`font-display text-2xl ${s.textColor}`}>{statusCount[s.key as keyof typeof statusCount]}</div>
            <div className="text-xs text-muted-foreground">{s.label}</div>
          </button>
        ))}
      </div>
      </div>}
      <div key="filtros90">
      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={t('loans.searchByClient')} value={busca} onChange={e => setBusca(e.target.value)} />
        </div>
        <Select value={filtroModalidade} onValueChange={setFiltroModalidade}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder={t('novoContrato.modality')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">{t('parcelas.allModalities')}</SelectItem>
            <SelectItem value="diario">{t('common.daily')}</SelectItem>
            <SelectItem value="semanal">{t('common.weekly')}</SelectItem>
            <SelectItem value="quinzenal">{t('common.biweekly')}</SelectItem>
            <SelectItem value="mensal">{t('common.monthly')}</SelectItem>
            <SelectItem value="tabela_price">{t('parcelas.priceTable')}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtroStatus} onValueChange={setFiltroStatus}>
          <SelectTrigger className="w-full sm:w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder={t('parcelas.filterByStatus')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">{t('parcelas.allStatuses')}</SelectItem>
            <SelectItem value="atrasada">{t('parcelas.overduePlural')}</SelectItem>
            <SelectItem value="vencendo_hoje">{t('parcelas.dueTodayLabel')}</SelectItem>
            <SelectItem value="pendente">{t('parcelas.pending')}</SelectItem>
            <SelectItem value="paga">{t('parcelas.paidPlural')}</SelectItem>
            <SelectItem value="cancelada">Canceladas</SelectItem>
            <SelectItem value="parcial">{t('common.partial')}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      </div>
      {pronta && cobertura !== null && <div key="financeiro-linhas90" className="space-y-6">


      {isLoading && (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="border-border animate-pulse">
              <CardContent className="p-4 h-16" />
            </Card>
          ))}
        </div>
      )}

      {/* Bug #3 corrigido: só mostrar empty state quando dados já foram carregados (parcelas !== undefined) */}
      {!isLoading && parcelas !== undefined && filtradas?.length === 0 && (
        <div className="text-center py-16">
          <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">{parcial ? 'Nenhuma parcela B comprovada corresponde aos filtros; há contratos indisponíveis. Não é vazio confirmado. Revise busca, status, modalidade e a aba de arquivo.' : cobertura.coverage.scopedParcelas === 0 ? 'Nenhuma parcela no escopo autorizado desta leitura completa; isso não confirma ausência de contratos.' : 'Nenhuma parcela comprovada corresponde aos filtros. Revise busca, status, modalidade e a aba de arquivo.'}</p>
        </div>
      )}

      <div className="space-y-2">
        {filtradas?.map(parcela => {
          const valorAtual = valorOperacional51(parcela);
          const diasAtraso = parcelaAberta51(parcela) ? Math.max(0, -diferencaDiasCivis(dataHojeBrasilia(), dataVencimentoCivil(parcela.dataVencimento))) : 0;
          // Cobrança continua bloqueada: nenhum valor/encargo fictício monta mensagem.
          const temWhatsapp = !!parcela.clienteWhatsapp;

          return (
            <Card
              key={`${selecao.geracao.epoch}:${parcela.id}`}
              onClickCapture={event => { if (!atual()) { event.preventDefault(); event.stopPropagation(); } }}
              className={`border transition-all ${
                parcela.status === 'atrasada' ? 'border-primary/20 bg-primary/3' :
                parcela.status === 'vencendo_hoje' ? 'border-warning/20 bg-warning/3' :
                parcela.status === 'paga' ? 'border-success/10 opacity-60' :
                'border-border'
              }`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground text-sm">{parcela.clienteNome}</span>
                        <StatusBadge status={statusParcela51(parcela)} />
                        {arquivada51(parcela) && <span className="text-xs text-muted-foreground">Arquivada</span>}
                        {diasAtraso > 0 && (
                          <span className="text-xs text-primary">+{diasAtraso} dias</span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        Parcela {parcela.numeroParcela}/{parcela.numeroParcelas} · Vencimento: {formatarData(dataVencimentoCivil(parcela.dataVencimento))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <div className={`font-semibold text-sm ${diasAtraso > 0 ? 'text-primary' : 'text-foreground'}`}>
                        {valorConfirmado51(valorAtual)}
                      </div>
                      <div className="text-xs text-muted-foreground">{rotuloValorOperacional51(parcela)}</div>
                      <div className="text-xs text-muted-foreground">Original histórico: {formatarMoeda(parcela.valorOriginal)} · Pago: {parcela.valorPago == null ? 'Não registrado' : formatarMoeda(parcela.valorPago)}</div>
                      <div className="text-xs text-muted-foreground">A não desembolsada: {referenciaMonetaria51(parcela.componenteAdicional)}</div>
                    </div>

                    {parcela.status === 'paga' && <RecebimentoValidado contratoId={parcela.contratoId} parcelaId={parcela.id} permitirRenovacao revalidarSessaoAoMontar={false} onSuccess={() => { if (atual()) void refetch(); }} />}
                    {parcela.status !== 'paga' && (
                      <div className="flex gap-2">
                        {temWhatsapp && (
                          <span title="Cobrança bloqueada: a listagem não tem cotação autoritativa atual para validar total, encargos e saldo parcial.">
                            <Button disabled size="sm" variant="outline" className="gap-1 h-7 text-xs border-success/30 text-success">
                              <MessageCircle className="h-3 w-3" />
                              <span className="hidden sm:inline">Cobrar bloqueado</span>
                            </Button>
                          </span>
                        )}
                        <RecebimentoValidado
                          contratoId={parcela.contratoId}
                          parcelaId={parcela.id}
                          permitirRenovacao
                          revalidarSessaoAoMontar={false}
                          onSuccess={() => { if (atual()) void refetch(); }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      </div>}
    </div>
  );
}
