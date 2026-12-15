// Ownership143: documentos. Resumo somente de leitura sobre a fonte já confirmada pela tela.
import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resumirDocumentos143, textoResumoDocumentos143, type FonteResumoDocumentos143 } from "@/lib/resumoDocumentos143";

export interface ResumoDocumentos143Props extends FonteResumoDocumentos143 {
  onAbrir: () => void;
  atalhoDesabilitado?: boolean;
}

export function ResumoDocumentos143({ onAbrir, atalhoDesabilitado, ...fonte }: ResumoDocumentos143Props) {
  const { i18n } = useTranslation();
  const resumo = resumirDocumentos143(fonte);
  const texto = textoResumoDocumentos143(resumo, i18n.resolvedLanguage ?? i18n.language ?? "pt");
  return (
    <section aria-label={texto.titulo} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/30 p-3 text-foreground">
      <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1" role="status">
        <h3 className="text-xs font-medium text-muted-foreground">{texto.titulo}</h3>
        <p className="text-sm font-medium">{texto.principal}</p>
        <p className="text-xs text-muted-foreground">{texto.detalhe}</p>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onAbrir} disabled={atalhoDesabilitado || !fonte.fonteConfirmada}>
        {texto.atalho}
      </Button>
    </section>
  );
}
