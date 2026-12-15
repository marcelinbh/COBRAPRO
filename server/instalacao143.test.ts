// Ownership: apoio / finalização143. Ensaios só em RAM; não são E2E/browser.
import React, { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createInstallation143, detectDevice143, installationCopy143, installationSteps143,
  INSTALL_PATH143, OFFICIAL_LOGO143, type InstallPrompt143,
} from '../client/src/lib/instalacao143';
import { memoryDom88, type MemoryNode88 } from '../client/src/lib/loan88.memory-dom';
import { conteudoAjuda121 } from '../client/src/lib/conteudoAjuda121';

const boundary143 = vi.hoisted(() => ({ language: 'pt-BR', navigate: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: boundary143.language } }) }));
vi.mock('wouter', () => ({ useLocation: () => ['/install', boundary143.navigate] }));
import Install from '../client/src/pages/Install';
import InstalarApp from '../client/src/pages/InstalarApp';
import Ajuda121 from '../client/src/pages/Ajuda121';

function pending143<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function host143(standalone = false, iosStandalone = false) {
  const events = new EventTarget();
  const mediaEvents = new EventTarget();
  const registered = new Map<string, Set<EventListenerOrEventListenerObject>>();
  const media: any = {
    matches: standalone,
    addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => mediaEvents.addEventListener(type, listener)),
    removeEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => mediaEvents.removeEventListener(type, listener)),
  };
  const host: any = {
    navigator: { standalone: iosStandalone, userAgent: 'Android Chrome', maxTouchPoints: 1 },
    location: { origin: 'https://app.example.invalid' },
    matchMedia: vi.fn(() => media),
    addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      if (!registered.has(type)) registered.set(type, new Set());
      registered.get(type)!.add(listener);
      events.addEventListener(type, listener);
    },
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      registered.get(type)?.delete(listener);
      events.removeEventListener(type, listener);
    },
  };
  return {
    host: host as Window,
    count: (type: string) => registered.get(type)?.size ?? 0,
    emit: (event: Event) => events.dispatchEvent(event),
    displayMode(value: boolean) { media.matches = value; mediaEvents.dispatchEvent(new Event('change')); },
    media,
  };
}
function prompt143(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const choice = pending143<{ outcome: 'accepted' | 'dismissed' }>();
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}), userChoice: choice.promise,
  }) as InstallPrompt143 & { prompt: ReturnType<typeof vi.fn> };
  return { event, choice, finish: () => choice.resolve({ outcome }) };
}

beforeEach(() => { boundary143.language = 'pt-BR'; boundary143.navigate.mockReset(); });
afterEach(() => { vi.unstubAllGlobals(); });

describe('instalacao143 — controlador local e eventos reais EventTarget', () => {
  it('SSR/unsupported não acessa globais nem finge suporte ou instalação', async () => {
    const controller = createInstallation143();
    expect(controller.getSnapshot()).toBe('unsupported');
    controller.start(); await controller.install(); controller.stop();
    expect(controller.getSnapshot()).toBe('unsupported');
    expect(detectDevice143()).toBe('android');
  });

  it.each([[true, false], [false, true]])('confirma standalone desktop/iOS (%s, %s)', (standalone, iosStandalone) => {
    const host = host143(standalone, iosStandalone);
    const controller = createInstallation143(host.host);
    expect(controller.getSnapshot()).toBe('installed');
    controller.start();
    const prompt = prompt143(); host.emit(prompt.event);
    expect(controller.getSnapshot()).toBe('installed');
    expect(prompt.event.defaultPrevented).toBe(false);
    controller.stop();
  });

  it('start idempotente e cleanup simétrico suportam remontagem/StrictMode', () => {
    const host = host143(); const controller = createInstallation143(host.host);
    const notify = vi.fn(); const unsubscribe = controller.subscribe(notify);
    controller.start(); controller.start();
    expect(host.count('beforeinstallprompt')).toBe(1); expect(host.count('appinstalled')).toBe(1);
    const prompt = prompt143(); host.emit(prompt.event);
    expect(prompt.event.defaultPrevented).toBe(true); expect(controller.getSnapshot()).toBe('ready');
    controller.stop(); controller.stop();
    expect(host.count('beforeinstallprompt')).toBe(0); expect(host.count('appinstalled')).toBe(0);
    expect(host.media.removeEventListener).toHaveBeenCalledTimes(1);
    controller.start(); expect(host.count('appinstalled')).toBe(1);
    host.displayMode(true); expect(controller.getSnapshot()).toBe('installed');
    unsubscribe(); notify.mockClear(); controller.stop();
    expect(notify).not.toHaveBeenCalled(); expect(host.count('appinstalled')).toBe(0);
  });

  it('aceitar consome o prompt uma vez, mas só appinstalled confirma a instalação', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const prompt = prompt143(); host.emit(prompt.event);
    const install = controller.install(); const duplicate = controller.install();
    expect(controller.getSnapshot()).toBe('prompting'); expect(prompt.event.prompt).toHaveBeenCalledTimes(1);
    prompt.finish(); await Promise.all([install, duplicate]);
    expect(controller.getSnapshot()).toBe('accepted');
    await controller.install(); expect(prompt.event.prompt).toHaveBeenCalledTimes(1);
    host.emit(new Event('appinstalled')); expect(controller.getSnapshot()).toBe('installed');
    controller.stop();
  });

  it('cancelamento não reutiliza evento; um novo beforeinstallprompt permite nova tentativa', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const prompt = prompt143('dismissed'); host.emit(prompt.event);
    const install = controller.install(); prompt.finish(); await install;
    expect(controller.getSnapshot()).toBe('cancelled');
    await controller.install(); expect(prompt.event.prompt).toHaveBeenCalledTimes(1);
    const retry = prompt143(); host.emit(retry.event); expect(controller.getSnapshot()).toBe('ready');
    const reinstall = controller.install(); retry.finish(); await reinstall;
    expect(controller.getSnapshot()).toBe('accepted'); controller.stop();
  });

  it('erro do prompt não vira sucesso e evento malformado não é tratado como disponível', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    host.emit(new Event('beforeinstallprompt')); expect(controller.getSnapshot()).toBe('unsupported');
    const prompt = prompt143(); prompt.event.prompt.mockRejectedValue(new Error('browser blocked'));
    host.emit(prompt.event); await controller.install();
    expect(controller.getSnapshot()).toBe('error');
    await controller.install(); expect(prompt.event.prompt).toHaveBeenCalledTimes(1); controller.stop();
  });

  it('rejeição de userChoice tem tratamento e não vaza erro', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const prompt = prompt143(); host.emit(prompt.event);
    const install = controller.install(); await Promise.resolve();
    prompt.choice.reject(new Error('choice unavailable')); await install;
    expect(controller.getSnapshot()).toBe('error'); controller.stop();
  });

  it('appinstalled prevalece sobre resposta tardia de cancelamento', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const prompt = prompt143('dismissed'); host.emit(prompt.event); const install = controller.install();
    host.emit(new Event('appinstalled')); prompt.finish(); await install;
    expect(controller.getSnapshot()).toBe('installed'); controller.stop();
  });

  it('não aplica respostas de geração anterior após desmontar e remontar', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const prompt = prompt143(); host.emit(prompt.event); const install = controller.install();
    controller.stop(); controller.start();
    const current = prompt143(); host.emit(current.event);
    prompt.finish(); await install; expect(controller.getSnapshot()).toBe('ready');
    const currentInstall = controller.install(); current.finish(); await currentInstall;
    expect(controller.getSnapshot()).toBe('accepted'); controller.stop();
  });

  it('não perde novo prompt enquanto o diálogo original está em curso', async () => {
    const host = host143(); const controller = createInstallation143(host.host); controller.start();
    const first = prompt143(); host.emit(first.event); const install = controller.install();
    const overlapping = prompt143(); host.emit(overlapping.event);
    expect(overlapping.event.defaultPrevented).toBe(false);
    first.finish(); await install; expect(controller.getSnapshot()).toBe('accepted'); controller.stop();
  });
});

describe('instalacao143 — detecção e conteúdo PT/ES', () => {
  it.each([
    ['iPhone Safari', 1, 'iphone'], ['iPad', 1, 'iphone'], ['Macintosh', 5, 'iphone'],
    ['Macintosh', 0, 'android'], ['Android Xiaomi', 1, 'xiaomi'],
    ['Android SM-G991', 1, 'samsung'], ['Android Chrome', 1, 'android'],
  ])('seleciona %s sem confundir iPad com desktop', (userAgent, maxTouchPoints, expected) => {
    expect(detectDevice143({ userAgent, maxTouchPoints })).toBe(expected);
  });

  it.each(['pt-BR', 'es-AR'])('instrui Safari/Chrome e expõe estados sem promessas exageradas em %s', language => {
    const copy = installationCopy143(language);
    const iphone = installationSteps143('iphone', language).join(' ');
    expect(iphone).toContain('Safari'); expect(iphone).toMatch(/Compartilhar|Compartir/); expect(iphone).toMatch(/Tela de Início|pantalla de inicio/);
    for (const device of ['android', 'xiaomi', 'samsung'] as const) {
      const steps = installationSteps143(device, language);
      expect(steps).toHaveLength(4); expect(steps.join(' ')).toContain('Chrome');
    }
    expect(copy.statuses.accepted).not.toMatch(/App instalado|App Instalado|Instalación confirmada/);
    expect(copy.limits).toMatch(/conexão|conexión/); expect(copy.limits).toMatch(/não habilita|no activa/);
    expect(copy.benefits.join(' ')).not.toMatch(/offline|criptograf|vencimento|vencimiento|Mais rápido|Más rápido/i);
    expect(Object.keys(copy.statuses)).toHaveLength(7);
  });

  it('marca oficial e entrada real preservadas; segunda página é o mesmo componente', () => {
    expect(InstalarApp).toBe(Install); expect(INSTALL_PATH143).toBe('/install');
    const login = fs.readFileSync(new URL('../client/src/pages/Login.tsx', import.meta.url), 'utf8');
    expect(login).toContain(OFFICIAL_LOGO143);
    const app = fs.readFileSync(new URL('../client/src/App.tsx', import.meta.url), 'utf8');
    expect(app).toContain('path="/install"'); expect(app).toContain('const InstallPage = () => <Install />');
    const helper = fs.readFileSync(new URL('../client/src/lib/instalacao143.ts', import.meta.url), 'utf8');
    expect(helper).not.toMatch(/localStorage|sessionStorage|fetch\(|trpc|supabase|serviceWorker|Notification\./);
  });

  it.each(['pt-BR', 'es'])('SSR das páginas reais mantém marca, ajuda e todos os guias em %s', language => {
    boundary143.language = language;
    const install = renderToStaticMarkup(React.createElement(Install));
    expect(install).toContain('cp-public143'); expect(install).toContain(OFFICIAL_LOGO143);
    expect(install).toContain('href="/install"'); expect(install).toContain('href="/ajuda"');
    expect(install).toContain('data-install-status143="unsupported"');
    const help = renderToStaticMarkup(React.createElement(Ajuda121));
    expect(help).toContain('href="/install"'); expect(help).toMatch(/aprovar cada solicitação|aprobar cada solicitud/);
    expect(help).toMatch(/sem login|sin login/); expect(help).not.toMatch(/<form|<iframe/);
    expect(help.match(/<article\b/g)).toHaveLength(conteudoAjuda121(language).guias.length);
    expect(help.match(/aria-pressed=/g)).toHaveLength(7);
  });
});

function descendants143(node: MemoryNode88): MemoryNode88[] { return [node, ...node.childNodes.flatMap(descendants143)]; }
function props143(node: MemoryNode88): any {
  const name = Object.keys(node).find(key => key.startsWith('__reactProps$'));
  if (!name) throw new Error(`React host props ausentes: ${node.nodeName}`);
  return (node as any)[name];
}
let root143: Root | undefined;
afterEach(async () => {
  if (root143) { await act(async () => root143!.unmount()); root143 = undefined; }
});
async function mount143(component: React.ComponentType = Install) {
  const dom = memoryDom88(); const eventHost = host143();
  Object.assign(dom.window, eventHost.host);
  const clipboard = vi.fn(async (_value: string) => {});
  dom.window.navigator.clipboard = { writeText: clipboard };
  vi.stubGlobal('window', dom.window); vi.stubGlobal('document', dom.document);
  vi.stubGlobal('navigator', dom.window.navigator); vi.stubGlobal('HTMLElement', dom.window.HTMLElement);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  root143 = createRoot(dom.container);
  await act(async () => root143!.render(React.createElement(StrictMode, null, React.createElement(component))));
  const button = (label: string) => {
    const node = descendants143(dom.container).find(node => node.nodeName === 'BUTTON' && node.textContent === label);
    if (!node) throw new Error(`Botão ausente: ${label}; ${dom.container.textContent}`);
    return node;
  };
  return {
    ...eventHost, dom, clipboard,
    text: () => dom.container.textContent,
    button,
    status: () => descendants143(dom.container).find(node => node.hasAttribute('data-install-status143'))?.getAttribute('data-install-status143'),
    click: async (label: string) => { await act(async () => { await props143(button(label)).onClick(); }); },
  };
}

describe('instalacao143 — React19 real montado em host RAM (sem E2E)', () => {
  it('StrictMode não duplica listeners; handlers originais instalam, copiam e navegam', async () => {
    const ui = await mount143();
    expect(ui.count('beforeinstallprompt')).toBe(1); expect(ui.count('appinstalled')).toBe(1);
    expect(ui.status()).toBe('unsupported');
    const prompt = prompt143(); await act(async () => { ui.emit(prompt.event); });
    expect(ui.status()).toBe('ready');
    let install!: Promise<void>;
    await act(async () => { install = props143(ui.button('Instalar CobraPro')).onClick(); });
    expect(ui.status()).toBe('prompting'); expect(props143(ui.button('Instalar CobraPro')).disabled).toBe(true);
    await act(async () => { prompt.finish(); await install; });
    expect(ui.status()).toBe('accepted'); expect(ui.text()).toContain('Pedido aceito');
    await act(async () => { ui.emit(new Event('appinstalled')); }); expect(ui.status()).toBe('installed');
    await ui.click('Copiar link'); expect(ui.clipboard).toHaveBeenCalledWith('https://app.example.invalid/install');
    expect(ui.text()).toContain('Link copiado.');
    const back = descendants143(ui.dom.container).find(n => n.nodeName === 'BUTTON' && n.textContent === 'Voltar ao Dashboard')!;
    await act(async () => props143(back).onClick()); expect(boundary143.navigate).toHaveBeenCalledWith('/dashboard');
    await act(async () => root143!.unmount()); root143 = undefined;
    expect(ui.count('beforeinstallprompt')).toBe(0); expect(ui.count('appinstalled')).toBe(0);
  });

  it('exibe cancelamento/erro, conserva passos iPhone e trata clipboard indisponível', async () => {
    const ui = await mount143(); const prompt = prompt143('dismissed');
    await act(async () => ui.emit(prompt.event));
    let install!: Promise<void>;
    await act(async () => { install = props143(ui.button('Instalar CobraPro')).onClick(); });
    await act(async () => { prompt.finish(); await install; });
    expect(ui.status()).toBe('cancelled'); expect(ui.text()).toContain('Instalação cancelada');
    const failing = prompt143(); failing.event.prompt.mockRejectedValue(new Error('blocked'));
    await act(async () => ui.emit(failing.event)); await ui.click('Instalar CobraPro');
    expect(ui.status()).toBe('error');
    await ui.click('iPhone/iPad · Safari'); expect(ui.text()).toContain('Compartilhar'); expect(ui.text()).toContain('Adicionar à Tela de Início');
    ui.clipboard.mockRejectedValue(new Error('denied')); await ui.click('Copiar link');
    expect(ui.text()).toContain('Não foi possível copiar');
  });

  it('render montado espanhol mantém estados e passos traduzidos', async () => {
    boundary143.language = 'es-AR'; const ui = await mount143();
    expect(ui.text()).toContain('La instalación con botón no está disponible');
    await ui.click('iPhone/iPad · Safari'); expect(ui.text()).toContain('Pulse Compartir');
    expect(ui.text()).toContain('Añadir a la pantalla de inicio');
    await ui.click('Copiar enlace'); expect(ui.text()).toContain('Enlace copiado.');
  });
});
