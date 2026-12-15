import React from 'react';
import { useTranslation } from 'react-i18next';
import { Search, ShieldCheck, History, Plug } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { INTEGRACAO_CONSULTAS136, textosConsultas136 } from '@/lib/consultas136';

export default function Consultas136() {
  const { i18n } = useTranslation();
  const t = textosConsultas136(i18n.language);
  return <div className="space-y-6 min-w-0" data-consultas136="nao-configurada">
    <header className="space-y-2">
      <h1 className="cp-page143-title text-2xl sm:text-3xl font-semibold tracking-tight">{t.titulo}</h1>
      <p className="text-sm text-muted-foreground">{t.subtitulo}</p>
    </header>
    <section aria-label={t.aviso} className="rounded-xl border bg-card text-card-foreground p-4 sm:p-5 flex items-start gap-3">
      <ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 space-y-2"><h2 className="font-semibold">{t.aviso}</h2><p className="text-sm text-muted-foreground">{t.descricao}</p></div>
    </section>
    <Tabs defaultValue="cpf" className="min-w-0">
      <TabsList className="grid grid-cols-2 sm:grid-cols-4 h-auto w-full sm:max-w-xl gap-1" aria-label={t.titulo}>
        {(['cpf','cnpj','historico','integracao'] as const).map((tab,index) => <TabsTrigger key={tab} value={tab} className="min-h-11 whitespace-normal">{t.tabs[index]}</TabsTrigger>)}
      </TabsList>
      {(['cpf','cnpj'] as const).map(tipo => <TabsContent key={tipo} value={tipo}>
        <Card className="min-w-0"><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><CardTitle className="text-lg flex items-center gap-2"><Search className="h-5 w-5 shrink-0" aria-hidden="true" />{tipo === 'cpf' ? t.cpf : t.cnpj}</CardTitle><Badge variant="secondary">{t.estado}</Badge></div></CardHeader>
          <CardContent className="space-y-4"><p className="text-sm text-muted-foreground">{t.preparado}</p><Button disabled={!INTEGRACAO_CONSULTAS136.permiteConsultar} className="min-h-11">{t.botao}</Button></CardContent>
        </Card>
      </TabsContent>)}
      <TabsContent value="historico"><Card><CardHeader><CardTitle className="text-lg flex items-center gap-2"><History className="h-5 w-5" aria-hidden="true" />{t.historico}</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">{t.semHistorico}</p></CardContent></Card></TabsContent>
      <TabsContent value="integracao"><Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><CardTitle className="text-lg flex items-center gap-2"><Plug className="h-5 w-5" aria-hidden="true" />{t.integracao}</CardTitle><Badge variant="secondary">{t.estado}</Badge></div></CardHeader><CardContent className="space-y-3 text-sm text-muted-foreground"><p>{t.backend}</p><p>{t.regras}</p></CardContent></Card></TabsContent>
    </Tabs>
    <p className="text-sm text-muted-foreground">{t.ajuda}</p>
  </div>;
}
