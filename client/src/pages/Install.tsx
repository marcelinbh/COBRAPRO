// Ownership: apoio / finalização143. Entrada única de instalação, sem alterar auth.
import { useState, useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLocation } from 'wouter';
import { ArrowLeft, CheckCircle, Download, Smartphone } from 'lucide-react';
import "./installVisual143.css";
import {
  createInstallation143, detectDevice143, installationCopy143, installationSteps143,
  INSTALL_PATH143, OFFICIAL_LOGO143, type Device143, type InstallationStatus143,
} from '@/lib/instalacao143';

const DEVICE_TABS143: readonly { id: Device143; label: string }[] = [
  { id: 'iphone', label: 'iPhone/iPad · Safari' },
  { id: 'android', label: 'Android · Chrome' },
  { id: 'xiaomi', label: 'Xiaomi/Redmi' },
  { id: 'samsung', label: 'Samsung' },
];

export default function Install() {
  const { i18n } = useTranslation();
  const copy = installationCopy143(i18n.language);
  const [activeTab, setActiveTab] = useState<Device143>(() => detectDevice143(typeof navigator === 'undefined' ? undefined : navigator));
  const [installation] = useState(() => createInstallation143(typeof window === 'undefined' ? undefined : window));
  const status = useSyncExternalStore<InstallationStatus143>(installation.subscribe, installation.getSnapshot, () => 'unsupported');
  const [copyStatus, setCopyStatus] = useState<'copied' | 'error' | null>(null);
  const [, setLocation] = useLocation();
  const installationUrl = typeof window === 'undefined' ? INSTALL_PATH143 : `${window.location.origin}${INSTALL_PATH143}`;

  useEffect(() => {
    installation.start();
    return () => installation.stop();
  }, [installation]);

  const handleInstall = async () => { await installation.install(); };
  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(installationUrl);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  };
  const steps = installationSteps143(activeTab, i18n.language);

  return (
    <div className="cp-public143 cp-install143 min-h-screen bg-background text-foreground">
      <header className="cp-public143-header border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <a href="/" aria-label="CobraPro" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <img src={OFFICIAL_LOGO143} alt="CobraPro" className="h-12 w-auto max-w-[180px] object-contain" />
          </a>
          <nav className="flex flex-wrap items-center gap-3" aria-label={copy.title}>
            <a href="/ajuda" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{copy.help}</a>
            <Button variant="outline" onClick={() => setLocation('/dashboard')} className="gap-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />{copy.back}
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" aria-labelledby="install143-title">
        <div className="min-w-0 space-y-5">
          <div className="space-y-3">
            <span className="inline-flex rounded-xl bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400"><Smartphone className="h-7 w-7" aria-hidden="true" /></span>
            <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">CobraPro 2.0</p>
            <h1 id="install143-title" className="text-3xl font-bold tracking-tight">{copy.title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{copy.intro}</p>
          </div>
          <Card className="cp-public143-card border-border">
            <CardContent className="space-y-4 p-5">
              <div role="status" aria-live="polite" className="flex items-start gap-2 text-sm leading-relaxed" data-install-status143={status}>
                {status === 'installed' && <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />}
                <p>{copy.statuses[status]}</p>
              </div>
              {(status === 'ready' || status === 'prompting') && <Button onClick={handleInstall} disabled={status === 'prompting'} className="w-full gap-2 bg-emerald-700 text-white hover:bg-emerald-800">
                <Download className="h-4 w-4" aria-hidden="true" />{copy.install}
              </Button>}
            </CardContent>
          </Card>
          <Card className="cp-public143-card border-border">
            <CardContent className="space-y-3 p-5">
              <h2 className="text-base font-semibold">{copy.benefitsTitle}</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                {copy.benefits.map(benefit => <li key={benefit}>{benefit}</li>)}
              </ul>
              <p className="border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">{copy.limits}</p>
            </CardContent>
          </Card>
          <Card className="cp-public143-card border-border">
            <CardContent className="space-y-3 p-5">
              <h2 className="text-base font-semibold">{copy.url}</h2>
              <a href={installationUrl} className="block break-all text-sm underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{installationUrl}</a>
              <Button size="sm" variant="outline" onClick={handleCopy}>{copy.copy}</Button>
              {copyStatus && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">{copyStatus === 'copied' ? copy.copied : copy.copyError}</p>}
            </CardContent>
          </Card>
        </div>

        <Card className="cp-public143-card min-w-0 self-start border-border">
          <CardContent className="space-y-5 p-5 sm:p-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">{copy.instructions}</h2>
              <p className="text-sm text-muted-foreground">{copy.choose}</p>
            </div>
            <div role="group" aria-label={copy.instructions} className="grid grid-cols-2 gap-2">
              {DEVICE_TABS143.map(tab => <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} aria-pressed={activeTab === tab.id}
                className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${activeTab === tab.id ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-border bg-background text-foreground hover:bg-muted/50'}`}>
                {tab.label}
              </button>)}
            </div>
            <ol className="space-y-4">
              {steps.map((step, index) => <li key={`${activeTab}-${index}`} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-semibold text-emerald-600 dark:text-emerald-400" aria-hidden="true">{index + 1}</span>
                <p className="pt-0.5 text-sm leading-relaxed">{step}</p>
              </li>)}
            </ol>
            <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-muted-foreground">{copy.tip}</p>
            <Button variant="outline" onClick={() => setLocation('/dashboard')} className="w-full gap-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />{copy.back}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
