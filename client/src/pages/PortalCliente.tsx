import { useTranslation } from 'react-i18next';
import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useRoute, useSearch } from "wouter";
import { resolverTokenPortal } from "@/lib/portalToken";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertTriangle, Copy, ExternalLink, Shield } from "lucide-react";
import { formatarMoeda, formatarData } from "../../../shared/finance";
import { toast } from "sonner";
import { MarcaCobraPro129 } from "@/components/Workspace129";
import { useTheme } from "@/contexts/ThemeContext";
import "./portalCliente143.css";

// Ownership143: portal — apresentação pública; contratos e ações preservados.

function StatusIcon({ status }: { status: string }) {
  if (status === 'paga') return <CheckCircle className="h-5 w-5 text-success" />;
  if (status === 'atrasada') return <AlertTriangle className="h-5 w-5 text-primary" />;
  return <Clock className="h-5 w-5 text-warning" />;
}

export default function PortalCliente() {
  const { t, i18n } = useTranslation();
  const es143 = i18n.language.toLowerCase().startsWith('es');
  const { theme } = useTheme();
  const search = useSearch();
  const [, paramsDaRota] = useRoute("/portal/:token");
  const token = resolverTokenPortal(paramsDaRota?.token, search);
  const tokenResgatado = useRef<string | null>(null);
  const resgatarPortal = trpc.portal.acessar.useMutation();

  useEffect(() => {
    if (!token || tokenResgatado.current === token) return;
    tokenResgatado.current = token;
    resgatarPortal.mutate({ token });
  }, [token, resgatarPortal.mutate]);

  const portalData = resgatarPortal.data;
  const isLoading = Boolean(token) && resgatarPortal.isPending;
  const error = resgatarPortal.error;

  const copiarPix = (chave: string) => {
    navigator.clipboard.writeText(chave);
    toast.success(t('toast_success.chave_pix_copiada'));
  };

  if (!token) {
    return (
      <main data-portal143-theme={theme} className="cp-public143 cp-public143-state min-h-screen bg-background flex items-center justify-center p-4">
        <div className="cp-public143-state-card text-center max-w-md">
          <div className="cp-public143-brand"><MarcaCobraPro129 /></div>
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <Shield className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl text-foreground mb-2">{es143 ? 'PORTAL DEL CLIENTE' : 'PORTAL DO CLIENTE'}</h1>
          <p className="text-muted-foreground text-sm">
            {es143 ? 'Acceda a este portal a través del enlace enviado por email o WhatsApp.' : 'Acesse este portal através do link enviado por email ou WhatsApp.'}
          </p>
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main data-portal143-theme={theme} className="cp-public143 cp-public143-state min-h-screen bg-background flex items-center justify-center p-4" aria-busy="true">
        <div className="cp-public143-state-card text-center" role="status">
          <div className="cp-public143-brand"><MarcaCobraPro129 /></div>
          <div className="cp-public143-spinner h-8 w-8 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-4" aria-hidden="true" />
          <p className="text-muted-foreground text-sm">{es143 ? 'Verificando acceso...' : 'Verificando acesso...'}</p>
        </div>
      </main>
    );
  }

  if (error || !portalData) {
    return (
      <main data-portal143-theme={theme} className="cp-public143 cp-public143-state min-h-screen bg-background flex items-center justify-center p-4">
        <div className="cp-public143-state-card text-center max-w-md" role="alert">
          <div className="cp-public143-brand"><MarcaCobraPro129 /></div>
          <div className="h-16 w-16 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-primary" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl text-foreground mb-2">{t('clientPortal.invalidLink')}</h1>
          <p className="text-muted-foreground text-sm">
            {es143 ? 'Este enlace no está disponible, ha caducado o ya se ha utilizado. Solicite un nuevo enlace a su acreedor.' : 'Este link está indisponível, expirou ou já foi utilizado. Solicite um novo link ao seu credor.'}
          </p>
        </div>
      </main>
    );
  }

  const { cliente, parcelas } = portalData;
  const chavePix = cliente.chavePix;
  const parcelasAtrasadas = parcelas.filter((p: any) => p.status === 'atrasada');
  const parcelasPendentes = parcelas.filter((p: any) => p.status === 'pendente' || p.status === 'vencendo_hoje');
  const totalPendente = [...parcelasAtrasadas, ...parcelasPendentes].reduce((sum: number, p: any) => sum + parseFloat(p.valorOriginal), 0);

  return (
    <div data-portal143-theme={theme} className="cp-public143 min-h-screen bg-background">
      {/* Header */}
      <header className="cp-public143-header border-b border-border sticky top-0 z-10">
        <div className="cp-public143-header-inner max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <MarcaCobraPro129 />
            <div className="cp-public143-subtitle text-xs">{es143 ? 'Portal del Cliente' : 'Portal do Cliente'}</div>
          </div>
          <div className="cp-public143-secure flex items-center gap-2 text-xs">
            <Shield className="h-4 w-4" aria-hidden="true" />
            {es143 ? 'Acceso Seguro' : 'Acesso Seguro'}
          </div>
        </div>
      </header>

      <main className="cp-public143-content max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Boas-vindas */}
        <div className="cp-public143-welcome">
          <h1 className="font-display text-2xl text-foreground">{es143 ? 'Hola' : 'Olá'}, {cliente.nome.split(' ')[0]}!</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('clientPortal.paymentInfo')}</p>
        </div>

        {/* Resumo */}
        {totalPendente > 0 && (
          <Card className={`cp-public143-summary border ${parcelasAtrasadas.length > 0 ? 'border-primary/30 bg-primary/5' : 'border-warning/30 bg-warning/5'}`}>
            <CardContent className="p-5">
              <div className="cp-public143-summary-row flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">
                    {parcelasAtrasadas.length > 0 ? (es143 ? 'Total Vencido' : 'Total em Atraso') : (es143 ? 'Total Pendiente' : 'Total Pendente')}
                  </div>
                  <div className={`font-display text-3xl ${parcelasAtrasadas.length > 0 ? 'text-primary' : 'text-warning'}`}>
                    {formatarMoeda(totalPendente)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {parcelasAtrasadas.length > 0 && (es143 ? `${parcelasAtrasadas.length} cuota(s) vencida(s)` : `${parcelasAtrasadas.length} parcela(s) atrasada(s)`)}
                    {parcelasPendentes.length > 0 && (es143 ? ` · ${parcelasPendentes.length} pendiente(s)` : ` · ${parcelasPendentes.length} pendente(s)`)}
                  </div>
                </div>
                {parcelasAtrasadas.length > 0 && (
                  <AlertTriangle className="h-8 w-8 text-primary opacity-50" />
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Chave PIX */}
        {chavePix && (
          <Card className="cp-public143-pix border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                {es143 ? 'Clave PIX para Pago' : 'Chave PIX para Pagamento'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="cp-public143-pix-row flex items-center gap-3 p-3 rounded-lg bg-muted border border-border">
                <div className="flex-1 font-mono text-sm text-foreground break-all">{chavePix}</div>
                <Button
                  size="sm"
                  variant="outline"
                  className="cp-public143-copy gap-1 shrink-0"
                  onClick={() => copiarPix(chavePix)}
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Copiar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {es143 ? 'Use esta clave PIX para realizar sus pagos. Después del pago, póngase en contacto para confirmar.' : 'Use esta chave PIX para realizar seus pagamentos. Após o pagamento, entre em contato para confirmar.'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Lista de Parcelas */}
        <div>
          <h2 id="cp-public143-parcelas" className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            {es143 ? 'Sus Cuotas' : 'Suas Parcelas'} ({parcelas.length})
          </h2>
          <div className="space-y-2" role="list" aria-labelledby="cp-public143-parcelas">
            {parcelas.map((parcela: any) => (
              <Card
                key={parcela.id}
                role="listitem"
                className={`cp-public143-installment border ${
                  parcela.status === 'atrasada' ? 'border-primary/20 bg-primary/3' :
                  parcela.status === 'vencendo_hoje' ? 'border-warning/20 bg-warning/3' :
                  parcela.status === 'paga' ? 'border-success/10 opacity-70' :
                  'border-border'
                }`}
              >
                <CardContent className="p-4">
                  <div className="cp-public143-installment-row flex items-center justify-between">
                    <div className="cp-public143-installment-info flex items-center gap-3">
                      <StatusIcon status={parcela.status} />
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {es143 ? 'Cuota' : 'Parcela'} {parcela.numeroParcela}{parcela.numeroParcelas ? `/${parcela.numeroParcelas}` : ''}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Vence: {formatarData(parcela.dataVencimento)}
                          {parcela.dataPagamento && (es143 ? ` · Pagado: ${formatarData(parcela.dataPagamento)}` : ` · Pago: ${formatarData(parcela.dataPagamento)}`)}
                        </div>
                      </div>
                    </div>
                    <div className="cp-public143-installment-amount text-right">
                      <div className={`font-semibold ${
                        parcela.status === 'atrasada' ? 'text-primary' :
                        parcela.status === 'paga' ? 'text-success' :
                        'text-foreground'
                      }`}>
                        {formatarMoeda(parcela.valorPago ?? parcela.valorOriginal)}
                      </div>
                      {parcela.status === 'paga' && parcela.valorPago && (
                        <div className="text-xs text-muted-foreground line-through">
                          {formatarMoeda(parcela.valorOriginal)}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Rodapé */}
        <footer className="cp-public143-footer text-center text-xs text-muted-foreground pt-4 pb-8">
          <p>{t('clientPortal.contactCreditor')}</p>
          <p className="mt-1">{t('clientPortal.systemName')}</p>
        </footer>
      </main>
    </div>
  );
}
