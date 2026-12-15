import { useTranslation } from 'react-i18next';
import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Calculator, TrendingUp, Calendar, DollarSign, FileText,
  ChevronDown, ChevronUp, GitCompare, Download
} from "lucide-react";
import { formatarMoeda, calcularParcelaPadrao, calcularParcelasPrice } from "../../../shared/finance";
import { simularDiario120, SimuladorDiario120Error } from "@/lib/simuladorDiario120";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Modalidade = "emprestimo_padrao" | "emprestimo_diario" | "emprestimo_semanal" | "emprestimo_quinzenal" | "tabela_price" | "desconto_cheque";

interface ResultadoSimulacao {
  modalidade: Modalidade;
  valorPrincipal: number;
  taxaJuros: number;
  tipoTaxa: string;
  numeroParcelas: number;
  valorParcela: number;
  totalJuros: number;
  totalPagar: number;
  parcelas: { numero: number; vencimento: string; valor: number }[];
}

// getModalidadeLabel usa t() para suportar i18n
function getModalidadeLabel(mod: Modalidade, t: (key: string) => string): string {
  const labels: Record<Modalidade, string> = {
    emprestimo_padrao: t('simulator.simpleInterest'),
    emprestimo_diario: t('common.daily'),
    emprestimo_semanal: t('common.weekly'),
    emprestimo_quinzenal: t('common.biweekly'),
    tabela_price: t('simulator.fixedInstallment'),
    desconto_cheque: t('simulator.checkDiscount'),
  };
  return labels[mod] ?? mod;
}

// Mapeia modalidade do simulador para modalidade do contrato
function mapModalidadeParaContrato(mod: Modalidade): string {
  switch (mod) {
    case "emprestimo_padrao": return "mensal";
    case "emprestimo_diario": return "diario";
    case "emprestimo_semanal": return "semanal";
    case "emprestimo_quinzenal": return "quinzenal";
    case "tabela_price": return "tabela_price";
    case "desconto_cheque": return "mensal";
    default: return "mensal";
  }
}

// Retorna o tipoTaxa automatico para modalidades fixas
function getTipoTaxaAuto(mod: Modalidade): string | null {
  switch (mod) {
    case "emprestimo_diario": return "diaria";
    case "emprestimo_semanal": return "semanal";
    case "emprestimo_quinzenal": return "quinzenal";
    default: return null;
  }
}

// Retorna o label da taxa conforme o tipo
function getTaxaLabel(tipoTaxa: string, t: (key: string) => string): string {
  switch (tipoTaxa) {
    case "diaria": return t('simulator.taxaLabel.diaria');
    case "semanal": return t('simulator.taxaLabel.semanal');
    case "quinzenal": return t('simulator.taxaLabel.quinzenal');
    case "anual": return t('simulator.taxaLabel.anual');
    default: return t('simulator.taxaLabel.mensal');
  }
}

// Retorna o label da taxa para exibicao no resultado
function getTaxaLabelCurto(tipoTaxa: string, t: (key: string) => string, mod: Modalidade): string {
  if (mod === "emprestimo_diario") return t('simulator.dailySingleRateShort');
  switch (tipoTaxa) {
    case "diaria": return t('simulator.taxaLabelCurto.diaria');
    case "semanal": return t('simulator.taxaLabelCurto.semanal');
    case "quinzenal": return t('simulator.taxaLabelCurto.quinzenal');
    case "anual": return t('simulator.taxaLabelCurto.anual');
    default: return t('simulator.taxaLabelCurto.mensal');
  }
}

export default function Simulador() {
  const { t, i18n } = useTranslation();
  const [, setLocation] = useLocation();
  const [modalidade, setModalidade] = useState<Modalidade>("emprestimo_padrao");
  const [valorPrincipal, setValorPrincipal] = useState("");
  const [taxaJuros, setTaxaJuros] = useState("");
  const [numeroParcelas, setNumeroParcelas] = useState("");
  const [dataInicio, setDataInicio] = useState(() => new Date().toISOString().split("T")[0]);
  const [diaVencimento, setDiaVencimento] = useState("5");
  const [resultado, setResultado] = useState<ResultadoSimulacao | null>(null);
  const [mostrarTabela, setMostrarTabela] = useState(false);
  const [tipoTaxaManual, setTipoTaxaManual] = useState("mensal");
  const [modoComparacao, setModoComparacao] = useState(false);
  const [comparacoes, setComparacoes] = useState<ResultadoSimulacao[]>([]);
  const [parcelaDesejada, setParcelaDesejada] = useState("");
  const [erroDiario, setErroDiario] = useState<string | null>(null);

  // tipoTaxa efetivo: automatico para diario/semanal/quinzenal, manual para os demais
  const tipoTaxaAuto = getTipoTaxaAuto(modalidade);
  const tipoTaxa = tipoTaxaAuto ?? tipoTaxaManual;

  // Mostrar seletor de periodicidade apenas para modalidades sem periodicidade fixa
  const mostrarPeriodicidade = !modoComparacao
    && modalidade !== "emprestimo_diario"
    && modalidade !== "emprestimo_semanal"
    && modalidade !== "emprestimo_quinzenal"
    && modalidade !== "desconto_cheque";

  // Buscar configuracoes para logo nos PDFs
  const { data: config } = trpc.configuracoes.get.useQuery();

  function gerarParcelas(
    numParcelas: number,
    valorParcela: number,
    dataInicio: string,
    diaVencimento: string,
    tipoTaxa: string
  ) {
    const parcelas = [];
    const inicio = new Date(dataInicio + "T00:00:00");
    for (let i = 1; i <= numParcelas; i++) {
      let vencimento: Date;
      if (tipoTaxa === "diaria") {
        vencimento = new Date(inicio);
        vencimento.setDate(inicio.getDate() + i);
      } else if (tipoTaxa === "semanal") {
        vencimento = new Date(inicio);
        vencimento.setDate(inicio.getDate() + i * 7);
      } else if (tipoTaxa === "quinzenal") {
        vencimento = new Date(inicio);
        vencimento.setDate(inicio.getDate() + i * 15);
      } else {
        vencimento = new Date(inicio);
        vencimento.setMonth(inicio.getMonth() + i);
        const dia = parseInt(diaVencimento) || inicio.getDate();
        vencimento.setDate(dia);
      }
      parcelas.push({
        numero: i,
        vencimento: vencimento.toLocaleDateString(i18n.language === "es" ? "es-ES" : "pt-BR"),
        valor: valorParcela,
      });
    }
    return parcelas;
  }

  function calcularResultado(mod: Modalidade): ResultadoSimulacao | null {
    if (mod === "emprestimo_diario") {
      const diario = simularDiario120({ valorPrincipal, taxaJuros, numeroParcelas, parcelaDesejada });
      const datas = gerarParcelas(diario.numeroParcelas, diario.valorParcela, dataInicio, diaVencimento, "diaria");
      return {
        ...diario, modalidade: mod, tipoTaxa: "diaria",
        parcelas: datas.map((p, i) => ({ ...p, valor: diario.parcelas[i].valor })),
      };
    }
    const principal = parseFloat(valorPrincipal.replace(",", "."));
    const taxa = parseFloat(taxaJuros.replace(",", "."));
    const parcelas = parseInt(numeroParcelas);
    // Se o usuario informou parcela desejada, calcular taxa automaticamente
    let taxaEfetiva = taxa;
    const parcelaDesejadaVal = parseFloat(parcelaDesejada.replace(",", "."));
    if (parcelaDesejadaVal > 0 && parcelas > 0 && principal > 0) {
      // taxa = ((parcela * n / principal) - 1) / n * 100
      taxaEfetiva = ((parcelaDesejadaVal * parcelas / principal) - 1) / parcelas * 100;
      if (taxaEfetiva < 0) taxaEfetiva = 0;
    }
    if (!principal || parcelas <= 0 || principal <= 0 || taxaEfetiva < 0 || isNaN(taxaEfetiva)) return null;
    if (!parcelas) return null;

    const tipoTaxaAuto = getTipoTaxaAuto(mod);
    const tipoT = tipoTaxaAuto ?? tipoTaxaManual;

    if (mod === "desconto_cheque") {
      const desconto = principal * (taxaEfetiva / 100) * (parcelas / 30);
      const parcelasGeradas = gerarParcelas(1, principal, dataInicio, diaVencimento, tipoT);
      return {
        modalidade: mod, valorPrincipal: principal - desconto, taxaJuros: taxaEfetiva, tipoTaxa: tipoT,
        numeroParcelas: 1, valorParcela: principal, totalJuros: desconto, totalPagar: principal,
        parcelas: parcelasGeradas,
      };
    }
    let valorParcela = 0;
    if (parcelaDesejadaVal > 0 && mod !== "tabela_price") {
      // Usar parcela desejada diretamente (taxa ja foi calculada para bater)
      valorParcela = Math.round(parcelaDesejadaVal * 100) / 100;
    } else if (mod === "tabela_price") {
      valorParcela = calcularParcelasPrice(principal, taxaEfetiva, parcelas);
    } else {
      // Padrão, semanal e quinzenal preservam o cálculo de juros simples.
      valorParcela = calcularParcelaPadrao(principal, taxaEfetiva, parcelas);
    }
    const totalPagar = valorParcela * parcelas;
    const totalJuros = totalPagar - principal;
    const parcelasGeradas = gerarParcelas(parcelas, valorParcela, dataInicio, diaVencimento, tipoT);
    return {
      modalidade: mod, valorPrincipal: principal, taxaJuros: taxaEfetiva, tipoTaxa: tipoT,
      numeroParcelas: parcelas, valorParcela, totalJuros, totalPagar, parcelas: parcelasGeradas,
    };
  }

  const calcular = useCallback(() => {
    setErroDiario(null);
    try {
      if (modoComparacao) {
        // Validar o limite diário antes de gerar qualquer agenda da comparação.
        const diario = calcularResultado("emprestimo_diario");
        const mods: Modalidade[] = ["emprestimo_padrao", "emprestimo_semanal", "emprestimo_quinzenal", "emprestimo_diario", "tabela_price"];
        const resultados = mods.map(m => m === "emprestimo_diario" ? diario : calcularResultado(m)).filter(Boolean) as ResultadoSimulacao[];
        setComparacoes(resultados);
        setResultado(resultados[0] || null);
      } else {
        const r = calcularResultado(modalidade);
        setResultado(r);
        setComparacoes([]);
      }
    } catch (error) {
      if (!(error instanceof SimuladorDiario120Error)) throw error;
      setErroDiario(error.message);
      setResultado(null);
      setComparacoes([]);
    }
  }, [valorPrincipal, taxaJuros, numeroParcelas, modalidade, dataInicio, diaVencimento, tipoTaxa, modoComparacao, parcelaDesejada]);

  function irParaNovoContrato() {
    if (!resultado) return;
    const modalidadeContrato = mapModalidadeParaContrato(resultado.modalidade);
    const params = new URLSearchParams({
      modalidade: modalidadeContrato,
      valorPrincipal: resultado.valorPrincipal.toString(),
      taxaJuros: resultado.taxaJuros.toString(),
      tipoTaxa: resultado.tipoTaxa,
      numeroParcelas: resultado.numeroParcelas.toString(),
      valorParcela: resultado.valorParcela.toString(),
      dataInicio,
      diaVencimento,
    });
    setLocation(`/contratos/novo?${params.toString()}`);
  }

  function exportarPDF(res?: ResultadoSimulacao) {
    const r = res || resultado;
    if (!r) return;

    const doc = new jsPDF();
    const nomeEmpresa = (config as any)?.nomeEmpresa || "CobraPro";
    const logoUrl = (config as any)?.logoUrl;

    // Cabecalho
    let yPos = 15;
    if (logoUrl && logoUrl.startsWith("data:image")) {
      try {
        const ext = logoUrl.includes("png") ? "PNG" : "JPEG";
        doc.addImage(logoUrl, ext, 14, yPos, 40, 15);
        yPos += 20;
      } catch { /* sem logo */ }
    }

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(t('simulator.simulacaoEmprestimo'), 14, yPos + 5);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text(`${nomeEmpresa} - ${t('simulator.geradoEm')} ${new Date().toLocaleDateString(i18n.language === "es" ? "es-ES" : "pt-BR")}`, 14, yPos + 12);
    doc.setTextColor(0, 0, 0);
    yPos += 20;

    // Parametros
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(t('simulator.parametrosSimulacao'), 14, yPos);
    yPos += 6;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const params = [
      [t('simulator.modality'), getModalidadeLabel(r.modalidade, t)],
      [t('simulator.loanedCapital'), formatarMoeda(r.valorPrincipal)],
      [t('simulator.interestRate'), `${parseFloat(r.taxaJuros.toFixed(4))}% ${getTaxaLabelCurto(r.tipoTaxa, t, r.modalidade)}`],
      [t('simulator.installments'), `${r.numeroParcelas}x`],
    ];
    params.forEach(([k, v]) => {
      doc.text(`${k}: ${v}`, 14, yPos);
      yPos += 5;
    });
    yPos += 4;

    // Resultado
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(t('simulator.result'), 14, yPos);
    yPos += 6;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const resultados = [
      [t('simulator.installmentValue'), formatarMoeda(r.valorParcela)],
      [t('simulator.totalToPay'), formatarMoeda(r.totalPagar)],
      [t('simulator.totalInterest'), formatarMoeda(r.totalJuros)],
      [t('simulator.effectiveCost'), `${r.valorPrincipal > 0 ? ((r.totalJuros / r.valorPrincipal) * 100).toFixed(2) : "0.00"}%`],
    ];
    resultados.forEach(([k, v]) => {
      doc.text(`${k}: ${v}`, 14, yPos);
      yPos += 5;
    });
    yPos += 4;

    // Tabela de parcelas
    if (r.parcelas.length > 0) {
      autoTable(doc, {
        startY: yPos,
        head: [[t('common.installment'), t('common.dueDate'), t('common.value')]],
        body: r.parcelas.map(p => [`${p.numero}a`, p.vencimento, formatarMoeda(p.valor)]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [16, 185, 129] },
        alternateRowStyles: { fillColor: [245, 245, 245] },
      });
    }

    doc.save(`simulacao-${r.modalidade}-${new Date().toISOString().split("T")[0]}.pdf`);
  }

  function exportarComparacaoPDF() {
    if (comparacoes.length === 0) return;
    const doc = new jsPDF();
    const nomeEmpresa = (config as any)?.nomeEmpresa || "CobraPro";
    const logoUrl = (config as any)?.logoUrl;

    let yPos = 15;
    if (logoUrl && logoUrl.startsWith("data:image")) {
      try {
        const ext = logoUrl.includes("png") ? "PNG" : "JPEG";
        doc.addImage(logoUrl, ext, 14, yPos, 40, 15);
        yPos += 20;
      } catch { /* sem logo */ }
    }

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Comparacao de Modalidades", 14, yPos + 5);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text(`${nomeEmpresa} - ${t('simulator.geradoEm')} ${new Date().toLocaleDateString(i18n.language === "es" ? "es-ES" : "pt-BR")}`, 14, yPos + 12);
    doc.setTextColor(0, 0, 0);
    yPos += 22;

    // Tabela comparativa
    autoTable(doc, {
      startY: yPos,
      head: [[t('simulator.modality'), t('simulator.periodicity'), t('common.installment'), t('simulator.totalInterest'), t('simulator.totalToPay'), t('simulator.cet')]],
      body: comparacoes.map(r => [
        getModalidadeLabel(r.modalidade, t),
        getTaxaLabelCurto(r.tipoTaxa, t, r.modalidade),
        formatarMoeda(r.valorParcela),
        formatarMoeda(r.totalJuros),
        formatarMoeda(r.totalPagar),
        `${r.valorPrincipal > 0 ? ((r.totalJuros / r.valorPrincipal) * 100).toFixed(2) : "0.00"}%`,
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [16, 185, 129] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`comparacao-modalidades-${new Date().toISOString().split("T")[0]}.pdf`);
  }

  const taxaLabel = modalidade === "emprestimo_diario"
    ? t('simulator.dailySingleRate') : getTaxaLabel(tipoTaxa, t);
  const parcelasLabel = modalidade === "emprestimo_diario" ? t('simulator.prazoEmDias')
    : modalidade === "emprestimo_semanal" ? t('simulator.numeroSemanas')
    : modalidade === "emprestimo_quinzenal" ? t('simulator.numeroQuinzenas')
    : modalidade === "desconto_cheque" ? t('simulator.prazoEmDias')
    : t('simulator.numeroParcelas');

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <Calculator className="h-6 w-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="cp-page143-title text-2xl font-bold text-foreground">{t('simulator.pageTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('simulator.pageSubtitle')}</p>
          </div>
        </div>
        {/* Modo Comparacao */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
          <GitCompare className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{t('simulator.compareModes')}</span>
          <Switch checked={modoComparacao} onCheckedChange={(ativo) => {
            if (ativo) setParcelaDesejada("");
            setErroDiario(null);
            setModoComparacao(ativo);
          }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulario */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              {t('simulator.parameters')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Modalidade - so mostra se nao estiver em modo comparacao */}
            {!modoComparacao && (
              <div className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">{t('simulator.modality')}</Label>
                <Select value={modalidade} onValueChange={(v) => setModalidade(v as Modalidade)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="emprestimo_padrao">{t('simulator.loanSimple')}</SelectItem>
                    <SelectItem value="emprestimo_diario">{t('simulator.loanDaily')}</SelectItem>
                    <SelectItem value="emprestimo_semanal">{t('simulator.loanWeekly')}</SelectItem>
                    <SelectItem value="emprestimo_quinzenal">{t('simulator.loanBiweekly')}</SelectItem>
                    <SelectItem value="tabela_price">{t('simulator.loanFixed')}</SelectItem>
                    <SelectItem value="desconto_cheque">{t('simulator.checkDiscount')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Badge informativo para modalidades com periodicidade fixa */}
            {!modoComparacao && tipoTaxaAuto && (
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
                {modalidade === "emprestimo_diario" ? t('simulator.dailyRule') : t('simulator.autoPeriodicidade', {
                  tipo: tipoTaxaAuto === "semanal" ? t('simulator.semanais') : t('simulator.quinzenais'),
                  periodo: getTaxaLabelCurto(tipoTaxaAuto, t, modalidade)
                })}
              </div>
            )}

            {modoComparacao && (
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400">
                <GitCompare className="h-3.5 w-3.5 inline mr-1.5" />
                {t('simulator.modoComparacaoAtivo')}
              </div>
            )}

            {/* Valor Principal */}
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">
                {modalidade === "desconto_cheque" ? t('simulator.checkNominalValue') : t('simulator.loanAmountLabel')}
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                <Input className="pl-8 bg-background border-border" placeholder="0,00"
                  value={valorPrincipal} onChange={(e) => setValorPrincipal(e.target.value)} />
              </div>
            </div>

            {/* Parcela Desejada (opcional) */}
            {modalidade !== "desconto_cheque" && !modoComparacao && (
              <div className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">{t('simulator.desiredInstallment')} <span className="text-xs text-emerald-400">({t('common.optional')})</span></Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                  <Input className="pl-8 bg-background border-border" placeholder="Ex: 300,00"
                    value={parcelaDesejada} onChange={(e) => { setParcelaDesejada(e.target.value); if (e.target.value) setTaxaJuros(""); }} />
                </div>
                {parcelaDesejada && <p className="text-xs text-emerald-400">{t('simulator.rateAutoCalculated')}</p>}
              </div>
            )}
            {/* Taxa */}
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">{taxaLabel} {parcelaDesejada && <span className="text-xs text-emerald-400">(calculada)</span>}</Label>
              <div className="relative">
                <Input className="pr-8 bg-background border-border" placeholder="0,00"
                  value={taxaJuros} onChange={(e) => { setTaxaJuros(e.target.value); if (e.target.value) setParcelaDesejada(""); }}
                  readOnly={!!parcelaDesejada} />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
              </div>
            </div>

            {/* Numero de Parcelas */}
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">{parcelasLabel}</Label>
              <Input className="bg-background border-border"
                placeholder={modalidade === "emprestimo_diario" ? "30" : modalidade === "emprestimo_semanal" ? "8" : modalidade === "emprestimo_quinzenal" ? "6" : "6"}
                value={numeroParcelas} onChange={(e) => setNumeroParcelas(e.target.value)}
                type="number" min="1" />
            </div>

            {/* Data de Inicio */}
            <div className="space-y-1.5">
              <Label className="text-sm text-muted-foreground">{t('simulator.startDate')}</Label>
              <Input type="date" className="bg-background border-border"
                value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
            </div>

            {/* Periodicidade - apenas para modalidades sem periodicidade fixa */}
            {mostrarPeriodicidade && (
              <div className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">{t('simulator.periodicity')}</Label>
                <Select value={tipoTaxaManual} onValueChange={setTipoTaxaManual}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diaria">{t('common.daily')}</SelectItem>
                    <SelectItem value="semanal">{t('common.weekly')}</SelectItem>
                    <SelectItem value="quinzenal">{t('common.biweekly')}</SelectItem>
                    <SelectItem value="mensal">{t('common.monthly')}</SelectItem>
                    <SelectItem value="anual">{t('common.annual')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Dia de Vencimento */}
            {tipoTaxa === "mensal" && !modoComparacao && modalidade !== "desconto_cheque" && (
              <div className="space-y-1.5">
                <Label className="text-sm text-muted-foreground">{t('simulator.dueDay')}</Label>
                <Select value={diaVencimento} onValueChange={setDiaVencimento}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 5, 10, 15, 20, 25, 28, 30].map((d) => (
                      <SelectItem key={d} value={String(d)}>{t('simulator.diaVencimento', { dia: d })}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold" onClick={calcular}>
              <Calculator className="h-4 w-4 mr-2" />
              {modoComparacao ? t('simulator.compareModalities') : t('simulator.calculate')}
            </Button>
            {erroDiario && <p role="alert" className="text-sm text-red-400">{t(erroDiario)}</p>}
          </CardContent>
        </Card>

        {/* Resultado - Modo Normal */}
        {!modoComparacao && resultado ? (
          <Card className="bg-card border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-emerald-400" />
                  {t('simulator.simulationResult')}
                </CardTitle>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => exportarPDF()}>
                  <Download className="h-3.5 w-3.5" /> {t('simulator.exportarPDF')}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                  <p className="text-xs text-muted-foreground mb-1">{t('simulator.installmentValue')}</p>
                  <p className="text-xl font-bold text-emerald-400">{formatarMoeda(resultado.valorParcela)}</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <p className="text-xs text-muted-foreground mb-1">{t('simulator.totalToPay')}</p>
                  <p className="text-xl font-bold text-blue-400">{formatarMoeda(resultado.totalPagar)}</p>
                </div>
              </div>

              <Separator className="bg-border/50" />

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('simulator.loanedCapital')}</span>
                  <span className="font-medium">{formatarMoeda(resultado.valorPrincipal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('simulator.totalInterest')}</span>
                  <span className="font-medium text-amber-400">{formatarMoeda(resultado.totalJuros)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('simulator.installments')}</span>
                  <span className="font-medium">{resultado.numeroParcelas}x</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('simulator.interestRate')}</span>
                  <span className="font-medium">{parseFloat(resultado.taxaJuros.toFixed(4))}% {getTaxaLabelCurto(resultado.tipoTaxa, t, resultado.modalidade)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t('simulator.effectiveCost')}</span>
                  <span className="font-medium text-red-400">
                    {resultado.valorPrincipal > 0 ? ((resultado.totalJuros / resultado.valorPrincipal) * 100).toFixed(2) : "0.00"}%
                  </span>
                </div>
              </div>

              <Separator className="bg-border/50" />

              <Button variant="outline" className="w-full border-border" onClick={() => setMostrarTabela(!mostrarTabela)}>
                <Calendar className="h-4 w-4 mr-2" />
                {mostrarTabela ? t('common.hide') : t('common.view')} {t('simulator.installmentPlan')}
                {mostrarTabela ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
              </Button>

              {mostrarTabela && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground">{t('common.installment')}</th>
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground">{t('common.dueDate')}</th>
                        <th className="px-3 py-2 text-right text-xs text-muted-foreground">{t('common.value')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resultado.parcelas.map((p) => (
                        <tr key={p.numero} className="border-t border-border/50 hover:bg-muted/20">
                          <td className="px-3 py-1.5 text-muted-foreground">{p.numero}a</td>
                          <td className="px-3 py-1.5">{p.vencimento}</td>
                          <td className="px-3 py-1.5 text-right font-medium text-emerald-400">{formatarMoeda(p.valor)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold" onClick={irParaNovoContrato}>
                <FileText className="h-4 w-4 mr-2" />
                {t('simulator.createContractWithData')}
              </Button>
            </CardContent>
          </Card>
        ) : !modoComparacao ? (
          <Card className="bg-card border-border flex items-center justify-center min-h-[300px]">
            <div className="text-center space-y-3 p-6">
              <div className="p-4 rounded-full bg-muted/30 w-16 h-16 mx-auto flex items-center justify-center">
                <Calculator className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">
                {t('simulator.fillParamsAndClick')}<br />
                <strong className="text-foreground">{t('simulator.calculate')}</strong> {t('simulator.toSeeResult')}
              </p>
            </div>
          </Card>
        ) : null}

        {/* Resultado - Modo Comparacao */}
        {modoComparacao && comparacoes.length === 0 && (
          <Card className="bg-card border-border flex items-center justify-center min-h-[300px]">
            <div className="text-center space-y-3 p-6">
              <div className="p-4 rounded-full bg-blue-500/10 w-16 h-16 mx-auto flex items-center justify-center">
                <GitCompare className="h-8 w-8 text-blue-400" />
              </div>
              <p className="text-muted-foreground text-sm">
                {t('simulator.fillParamsAndClick')}<br />
                <strong className="text-foreground">{t('simulator.compareModalities')}</strong>
              </p>
            </div>
          </Card>
        )}
      </div>

      {/* Tabela de Comparacao */}
      {modoComparacao && comparacoes.length > 0 && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-blue-400" />
                {t('simulator.modalityComparison')}
              </CardTitle>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={exportarComparacaoPDF}>
                <Download className="h-3.5 w-3.5" /> {t('simulator.exportarPDF')}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">{t('simulator.modality')}</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">{t('simulator.periodicity')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">{t('common.installment')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">{t('simulator.totalInterest')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">{t('simulator.totalToPay')}</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">{t('simulator.cet')}</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground uppercase">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparacoes.map((r) => {
                    const melhor = comparacoes.reduce((a, b) => a.totalPagar < b.totalPagar ? a : b);
                    const isMelhor = r.modalidade === melhor.modalidade;
                    return (
                      <tr key={r.modalidade} className={`border-b border-border/50 hover:bg-muted/20 ${isMelhor ? "bg-emerald-500/5" : ""}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Badge variant={isMelhor ? "default" : "outline"} className={`text-xs ${isMelhor ? "bg-emerald-600" : ""}`}>
                              {getModalidadeLabel(r.modalidade, t)}
                            </Badge>
                            {isMelhor && <span className="text-xs text-emerald-400">{t('simulator.lowestCost')}</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground capitalize">{getTaxaLabelCurto(r.tipoTaxa, t, r.modalidade)}</td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-400">{formatarMoeda(r.valorParcela)}</td>
                        <td className="px-4 py-3 text-right text-amber-400">{formatarMoeda(r.totalJuros)}</td>
                        <td className="px-4 py-3 text-right font-semibold">{formatarMoeda(r.totalPagar)}</td>
                        <td className="px-4 py-3 text-right text-red-400">
                          {r.valorPrincipal > 0 ? ((r.totalJuros / r.valorPrincipal) * 100).toFixed(2) : "0.00"}%
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => exportarPDF(r)}>
                              <Download className="h-3 w-3" /> PDF
                            </Button>
                            <Button size="sm" className="h-7 text-xs gap-1 bg-blue-600 hover:bg-blue-700 text-white"
                              onClick={() => { setResultado(r); setModoComparacao(false); }}>
                              <FileText className="h-3 w-3" /> {t('simulator.usar')}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Resumo visual */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {comparacoes.map((r) => {
                const melhor = comparacoes.reduce((a, b) => a.totalPagar < b.totalPagar ? a : b);
                const isMelhor = r.modalidade === melhor.modalidade;
                return (
                  <div key={r.modalidade} className={`p-3 rounded-lg border ${isMelhor ? "border-emerald-500/40 bg-emerald-500/10" : "border-border bg-muted/20"}`}>
                    <p className="text-xs font-medium text-muted-foreground mb-1">{getModalidadeLabel(r.modalidade, t)}</p>
                    <p className="text-xs text-muted-foreground/70 mb-2">{getTaxaLabelCurto(r.tipoTaxa, t, r.modalidade)}</p>
                    <p className="text-lg font-bold text-foreground">{formatarMoeda(r.valorParcela)}</p>
                    <p className="text-xs text-muted-foreground">{r.numeroParcelas}x - {formatarMoeda(r.totalPagar)} total</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info sobre modalidades */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm text-muted-foreground">{t('simulator.howEachModalityWorks')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.loanSimpleShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.loanSimpleDesc')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.loanDailyShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.loanDailyDesc')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.loanWeeklyShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.loanWeeklyDesc')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.loanBiweeklyShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.loanBiweeklyDesc')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.loanFixedShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.loanFixedDesc')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20">
              <Badge variant="outline" className="mb-2 text-xs">{t('simulator.checkDiscountShort')}</Badge>
              <p className="text-muted-foreground text-xs">{t('simulator.checkDiscountDesc')}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
