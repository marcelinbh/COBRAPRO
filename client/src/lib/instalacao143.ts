// Ownership: apoio / finalização143. Apenas instalação local; sem dados privados.
export const INSTALL_PATH143 = '/install';
// Mesma marca oficial já utilizada em Login.tsx; não substituir por ícone genérico.
export const OFFICIAL_LOGO143 = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663380431118/BkqW4WQ4ndZHJQHLtTMfxv/cobrapro-logo_ca1f0d34.webp';

export type Device143 = 'iphone' | 'android' | 'xiaomi' | 'samsung';
export type InstallationStatus143 = 'unsupported' | 'ready' | 'prompting' | 'accepted' | 'cancelled' | 'error' | 'installed';
export interface InstallPrompt143 extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function detectDevice143(navigator?: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): Device143 {
  const ua = navigator?.userAgent ?? '';
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator?.maxTouchPoints ?? 0) > 1)) return 'iphone';
  if (/Xiaomi|Redmi|MIUI/.test(ua)) return 'xiaomi';
  if (/Samsung|SM-/.test(ua)) return 'samsung';
  return 'android';
}

function standalone143(host?: Window): boolean {
  return Boolean(host && ((host.navigator as Navigator & { standalone?: boolean }).standalone === true || host.matchMedia?.('(display-mode: standalone)').matches));
}

/** Um par de listeners por montagem, com cleanup simétrico (inclusive StrictMode).
 * Aceitar o prompt não prova instalação: só appinstalled ou standalone confirma.
 * O evento é consumido uma vez; cancelamento/erro não o reutiliza.
 */
export function createInstallation143(host?: Window) {
  let status: InstallationStatus143 = standalone143(host) ? 'installed' : 'unsupported';
  let deferredPrompt: InstallPrompt143 | null = null;
  let active = false;
  let generation = 0;
  let media: MediaQueryList | undefined;
  const subscribers = new Set<() => void>();
  const isInstalled = () => status === 'installed';
  const update = (next: InstallationStatus143) => {
    if (status === next) return;
    status = next;
    subscribers.forEach(notify => notify());
  };
  const onPrompt = (event: Event) => {
    if (!active || status === 'installed' || status === 'prompting') return;
    const candidate = event as Partial<InstallPrompt143>;
    if (typeof candidate.prompt !== 'function' || !candidate.userChoice) return;
    event.preventDefault();
    deferredPrompt = event as InstallPrompt143;
    update('ready');
  };
  const onInstalled = () => {
    if (!active) return;
    deferredPrompt = null;
    update('installed');
  };
  const onDisplayMode = () => { if (standalone143(host)) onInstalled(); };

  return {
    getSnapshot: () => status,
    subscribe(notify: () => void) {
      subscribers.add(notify);
      return () => { subscribers.delete(notify); };
    },
    start() {
      if (active || !host) return;
      active = true;
      generation += 1;
      if (standalone143(host)) update('installed');
      host.addEventListener('beforeinstallprompt', onPrompt);
      host.addEventListener('appinstalled', onInstalled);
      media = host.matchMedia?.('(display-mode: standalone)');
      media?.addEventListener?.('change', onDisplayMode);
    },
    stop() {
      if (!active || !host) return;
      active = false;
      generation += 1;
      deferredPrompt = null;
      host.removeEventListener('beforeinstallprompt', onPrompt);
      host.removeEventListener('appinstalled', onInstalled);
      media?.removeEventListener?.('change', onDisplayMode);
      media = undefined;
      if (status !== 'installed') update('unsupported');
    },
    async install() {
      if (!active || !deferredPrompt || status !== 'ready') return;
      const prompt = deferredPrompt;
      const requestGeneration = generation;
      deferredPrompt = null;
      update('prompting');
      try {
        await prompt.prompt();
        const { outcome } = await prompt.userChoice;
        if (!active || generation !== requestGeneration || isInstalled()) return;
        update(outcome === 'accepted' ? 'accepted' : 'cancelled');
      } catch {
        if (active && generation === requestGeneration && !isInstalled()) update('error');
      }
    },
  };
}

const pt143 = {
  title: 'Instalar CobraPro', intro: 'Um atalho para acessar o CobraPro pela tela inicial.',
  back: 'Voltar ao Dashboard', help: 'Ajuda', install: 'Instalar CobraPro',
  instructions: 'Como instalar no seu dispositivo', choose: 'Selecione o dispositivo e siga os passos no navegador.',
  tip: 'As opções podem variar conforme o navegador. Se não aparecerem, continue acessando o CobraPro pelo site.',
  url: 'Link de instalação', copy: 'Copiar link', copied: 'Link copiado.', copyError: 'Não foi possível copiar. Selecione e copie o link abaixo.',
  benefitsTitle: 'Acesso pela tela inicial',
  benefits: ['Abra pelo ícone depois de adicionar.', 'Instalação pelo navegador, sem baixar de uma loja.', 'A instalação não altera sua conta nem suas permissões.'],
  limits: 'As operações financeiras precisam de conexão e da confirmação de cada tela. Instalar não habilita notificações de cobrança nem automações.',
  statuses: {
    unsupported: 'A instalação por botão não está disponível agora. Use as instruções abaixo ou continue pelo navegador.',
    ready: 'O navegador disponibilizou a instalação. Use o botão para abrir a confirmação.',
    prompting: 'Confira a janela de instalação do navegador.',
    accepted: 'Pedido aceito pelo navegador. Aguarde a conclusão e confira o ícone na tela inicial.',
    cancelled: 'Instalação cancelada. Você pode continuar pelo navegador ou usar as instruções abaixo.',
    error: 'Não foi possível concluir o pedido de instalação. Use o menu do navegador ou as instruções abaixo.',
    installed: 'Instalação confirmada ou aplicativo aberto pela tela inicial. Você pode continuar usando o CobraPro.',
  },
};
const es143: typeof pt143 = {
  title: 'Instalar CobraPro', intro: 'Un acceso directo a CobraPro desde la pantalla de inicio.',
  back: 'Volver al Dashboard', help: 'Ayuda', install: 'Instalar CobraPro',
  instructions: 'Cómo instalar en su dispositivo', choose: 'Seleccione el dispositivo y siga los pasos en el navegador.',
  tip: 'Las opciones pueden variar según el navegador. Si no aparecen, siga accediendo a CobraPro desde el sitio.',
  url: 'Enlace de instalación', copy: 'Copiar enlace', copied: 'Enlace copiado.', copyError: 'No se pudo copiar. Seleccione y copie el enlace de abajo.',
  benefitsTitle: 'Acceso desde la pantalla de inicio',
  benefits: ['Abra desde el icono después de añadirlo.', 'Instalación desde el navegador, sin descargar de una tienda.', 'La instalación no cambia su cuenta ni sus permisos.'],
  limits: 'Las operaciones financieras necesitan conexión y la confirmación de cada pantalla. Instalar no activa notificaciones de cobro ni automatizaciones.',
  statuses: {
    unsupported: 'La instalación con botón no está disponible ahora. Siga las instrucciones de abajo o continúe en el navegador.',
    ready: 'El navegador permite instalar. Use el botón para abrir la confirmación.',
    prompting: 'Revise la ventana de instalación del navegador.',
    accepted: 'Solicitud aceptada por el navegador. Espere a que termine y compruebe el icono en la pantalla de inicio.',
    cancelled: 'Instalación cancelada. Puede continuar en el navegador o seguir las instrucciones de abajo.',
    error: 'No se pudo completar la solicitud de instalación. Use el menú del navegador o las instrucciones de abajo.',
    installed: 'Instalación confirmada o aplicación abierta desde la pantalla de inicio. Puede seguir usando CobraPro.',
  },
};
export function installationCopy143(language?: string) {
  return language?.toLowerCase().startsWith('es') ? es143 : pt143;
}

export function installationSteps143(device: Device143, language?: string): readonly string[] {
  const spanish = language?.toLowerCase().startsWith('es');
  if (device === 'iphone') return spanish ? [
    'Abra este enlace en Safari en su iPhone o iPad.',
    'Pulse Compartir (el cuadrado con una flecha) en la barra de Safari.',
    'Busque Añadir a la pantalla de inicio en el menú de compartir.',
    'Confirme el nombre CobraPro, pulse Añadir y compruebe el icono en la pantalla de inicio.',
  ] : [
    'Abra este link no Safari do iPhone ou iPad.',
    'Toque em Compartilhar (quadrado com uma seta) na barra do Safari.',
    'Procure Adicionar à Tela de Início no menu de compartilhamento.',
    'Confirme o nome CobraPro, toque em Adicionar e confira o ícone na tela inicial.',
  ];
  if (device === 'samsung') return spanish ? [
    'Abra CobraPro en Chrome o Samsung Internet.',
    'En Chrome, abra el menú de tres puntos. En Samsung Internet, abra el menú del navegador.',
    'Busque Instalar aplicación o Añadir a la pantalla de inicio. En Samsung Internet, puede estar en Añadir página a > Pantalla de inicio.',
    'Confirme en el navegador y compruebe el icono.',
  ] : [
    'Abra o CobraPro no Chrome ou Samsung Internet.',
    'No Chrome, abra o menu de três pontos. No Samsung Internet, abra o menu do navegador.',
    'Procure Instalar aplicativo ou Adicionar à tela inicial. No Samsung Internet, pode estar em Adicionar página à > Tela inicial.',
    'Confirme no navegador e confira o ícone.',
  ];
  return spanish ? [
    'Abra CobraPro en Google Chrome. También se recomienda Chrome para Xiaomi/Redmi.',
    'Abra el menú de tres puntos del navegador.',
    'Busque Instalar aplicación o Añadir a la pantalla de inicio. En un ordenador, compruebe también el icono de instalación en la barra de direcciones de Chrome o Edge.',
    'Confirme en el navegador y compruebe el icono. Si no aparece la opción, continúe en el sitio.',
  ] : [
    'Abra o CobraPro no Google Chrome. O Chrome também é recomendado no Xiaomi/Redmi.',
    'Abra o menu de três pontos do navegador.',
    'Procure Instalar aplicativo ou Adicionar à tela inicial. No computador, confira também o ícone de instalação na barra de endereços do Chrome ou Edge.',
    'Confirme no navegador e confira o ícone. Se a opção não aparecer, continue pelo site.',
  ];
}
