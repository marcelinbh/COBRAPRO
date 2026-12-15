import { useTranslation } from 'react-i18next';
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Plus, Search, FileText, ChevronRight } from "lucide-react";
import { formatarMoeda, formatarData, MODALIDADE_LABELS, STATUS_CONTRATO_LABELS } from "../../../shared/finance";
import { BotaoDocumento123 as BotaoPDF } from '@/components/BotaoDocumento123';

export default function Contratos() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [filtroModalidade, setFiltroModalidade] = useState("todas");

  const { data: contratos, isLoading, isError, refetch } = trpc.contratos.list.useQuery({
    status: filtroStatus !== "todos" ? filtroStatus : undefined,
    modalidade: filtroModalidade !== "todas" ? filtroModalidade : undefined,
  });

  const filtrados = isError ? undefined : contratos?.filter(c =>
    !busca || c.clienteNome.toLowerCase().includes(busca.toLowerCase())
  );

  const statusColors: Record<string, string> = {
    ativo: "bg-success/15 text-success border-success/30",
    quitado: "bg-muted text-muted-foreground border-border",
    inadimplente: "bg-primary/15 text-primary border-primary/30",
    cancelado: "bg-muted text-muted-foreground border-border",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="cp-page143-title font-display text-3xl text-foreground tracking-wide">CONTRATOS</h1>
          <p className="text-sm text-muted-foreground mt-1">{isLoading ? 'Carregando contratos...' : isError ? 'Consulta de contratos indisponível' : `${filtrados?.length ?? 0} contratos`}</p>
        </div>
        <Button className="gap-2" onClick={() => setLocation('/contratos/novo')}>
          <Plus className="h-4 w-4" />{t('common.newContract')}
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">Use Novo Contrato para selecionar a modalidade disponível para sua empresa. Abra o contrato para receber, editar, cancelar, arquivar ou conferir as opções de renovação. Cada operação confirma seus valores e preserva o histórico financeiro.</p>
      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder={t('contratos.searchPlaceholder')} value={busca} onChange={e => setBusca(e.target.value)} />
        </div>
        <Select value={filtroStatus} onValueChange={setFiltroStatus}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder={t('contracts.status')} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">{t('contratos.allStatuses')}</SelectItem>
            <SelectItem value="ativo">{t('contratos.active')}</SelectItem>
            <SelectItem value="quitado">{t('common.settled')}</SelectItem>
            <SelectItem value="inadimplente">{t('common.defaulter')}</SelectItem>
            <SelectItem value="cancelado">{t('common.cancelled')}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtroModalidade} onValueChange={setFiltroModalidade}>
          <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder={t('contratos.type')} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">{t('parcelas.allModalities')}</SelectItem>
            {Object.entries(MODALIDADE_LABELS).map(([modalidade, label]) => (
              <SelectItem key={modalidade} value={modalidade}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError && (
        <div role="alert" className="rounded-lg border border-destructive/30 p-4 space-y-3">
          <p>Não foi possível carregar os contratos. Nenhuma lista vazia será presumida.</p>
          <Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button>
        </div>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="border-border animate-pulse">
              <CardContent className="p-5 h-20" />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && !isError && filtrados?.length === 0 && (
        <div className="text-center py-16">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">{t('contratos.noContracts')}</p>
        </div>
      )}

      <div className="space-y-3">
        {filtrados?.map(contrato => (
          <Card
            key={contrato.id}
            className="border-border hover:border-primary/30 transition-all cursor-pointer"
            onClick={() => setLocation(`/emprestimos/${contrato.id}`)}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-10 w-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-medium text-foreground">{contrato.clienteNome}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[contrato.status] ?? ''}`}>
                        {STATUS_CONTRATO_LABELS[contrato.status] ?? contrato.status}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border border-border bg-muted text-muted-foreground">
                        {MODALIDADE_LABELS[contrato.modalidade] ?? contrato.modalidade}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {contrato.numeroParcelas}x de {formatarMoeda(contrato.valorParcela)} · {contrato.taxaJuros}% {contrato.tipoTaxa} · {t('contratos.startDate')}: {formatarData(contrato.dataInicio)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-4">
                  <div className="text-right hidden sm:block">
                    <div className="font-display text-lg text-foreground">{formatarMoeda(contrato.valorPrincipal)}</div>
                    <div className="text-xs text-muted-foreground">{t('common.capital')}</div>
                  </div>
                  <BotaoPDF contratoId={contrato.id} clienteId={contrato.clienteId} />
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
